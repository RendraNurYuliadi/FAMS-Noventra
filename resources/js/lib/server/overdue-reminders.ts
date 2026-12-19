import 'server-only';
import { getDb } from '@/lib/server/db';
import type { BorrowingDocument } from '@/lib/server/borrowings';
import { ObjectId } from 'mongodb';
import type { AssetDocument } from './assets';
import type { UserNotification } from './activity';

type OverdueBorrowing = BorrowingDocument & {
    returnedAt?: Date;
    lastOverdueMorningReminderDate?: string;
    lastOverdueAfternoonReminderDate?: string;
};

function jakartaDateParts(now: Date) {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(now);
    const part = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((item) => item.type === type)?.value ?? '';
    return {
        date: `${part('year')}-${part('month')}-${part('day')}`,
        hour: part('hour'),
    };
}

function getReminderSlot(hour: string) {
    if (hour === '09') {
        return {
            field: 'lastOverdueMorningReminderDate',
            time: '09.00',
        } as const;
    }
    if (hour === '15') {
        return {
            field: 'lastOverdueAfternoonReminderDate',
            time: '15.00',
        } as const;
    }
    return null;
}

export async function processOverdueBorrowingReminders() {
    const now = new Date();
    const { date: today, hour } = jakartaDateParts(now);
    const slot = getReminderSlot(hour);
    if (!slot) {
        return {
            today,
            checked: 0,
            notifiedBorrowings: 0,
            notifiedUsers: 0,
            skippedNoBorrowedAssets: 0,
            skippedOutsideSchedule: true,
        };
    }

    const db = await getDb();
    const borrowings = db.collection<OverdueBorrowing>('borrowings');
    const dueDateFilter = {
        $or: [
            { returnDate: { $lt: today } },
            {
                returnDate: { $exists: false },
                endDate: { $lt: today },
            },
        ],
    };
    const candidates = await borrowings
        .find({
            approvalStatus: 'Disetujui',
            pickedUpAt: { $exists: true },
            returnedAt: { $exists: false },
            ...dueDateFilter,
            [slot.field]: { $ne: today },
        })
        .toArray();
    const assetIds = Array.from(
        new Set(
            candidates.flatMap((borrowing) =>
                (borrowing.assets ?? [])
                    .map((asset) => asset.id)
                    .filter(ObjectId.isValid),
            ),
        ),
    ).map((id) => new ObjectId(id));
    const assetDocuments = assetIds.length
        ? await db
              .collection<AssetDocument>('assets')
              .find({ _id: { $in: assetIds } })
              .toArray()
        : [];
    const assetsById = new Map(
        assetDocuments.map((asset) => [asset._id.toString(), asset]),
    );
    const managers = await db
        .collection<{ _id: ObjectId }>('users')
        .find(
            { role: { $in: ['admin', 'pengelola'] } },
            { projection: { _id: 1 } },
        )
        .toArray();
    const notifications = db.collection<UserNotification>('notifications');

    let notifiedBorrowings = 0;
    let notifiedUsers = 0;
    let skippedNoBorrowedAssets = 0;

    for (const borrowing of candidates) {
        const borrowedAssets = (borrowing.assets ?? []).filter((snapshot) => {
            const asset = assetsById.get(snapshot.id);
            if (!asset) return false;
            if (snapshot.unitIds?.length) {
                return snapshot.unitIds.some((unitId) =>
                    asset.units?.some(
                        (unit) =>
                            unit.id === unitId &&
                            unit.status === 'Dipinjam',
                    ),
                );
            }
            return asset.status === 'Dipinjam';
        });
        if (!borrowedAssets.length) {
            skippedNoBorrowedAssets += 1;
            continue;
        }

        const borrowedAssetNames = borrowedAssets
            .map((asset) => asset.name)
            .join(', ');
        const notificationPath =
            `/events/overdue-borrowings/${borrowing._id.toString()}/` +
            `${today}/${slot.time.replace('.', '')}`;
        const recipients = [
            {
                userId: borrowing.userId,
                title: 'Peringatan: aset belum dikembalikan',
                description:
                    `Peminjaman ${borrowing.code} telah melewati tanggal pengembalian ` +
                    `${borrowing.returnDate || borrowing.endDate}. ` +
                    `Aset: ${borrowedAssetNames}. Segera kembalikan kepada pengelola ` +
                    'dan tunjukkan QR peminjaman untuk dipindai.',
                href: '/dashboard/peminjaman',
            },
            ...managers.map((manager) => ({
                userId: manager._id,
                title: 'Peminjaman terlambat perlu ditindaklanjuti',
                description:
                    `${borrowing.borrower} (${borrowing.identity}) belum mengembalikan ` +
                    `${borrowedAssetNames} pada peminjaman ${borrowing.code}, melewati batas ` +
                    `${borrowing.returnDate || borrowing.endDate}. ` +
                    'Mohon hubungi peminjam dan ingatkan untuk mengembalikan aset serta menunjukkan QR.',
                href: '/dashboard/peminjaman/persetujuan',
            })),
        ];

        const claimed = await borrowings.updateOne(
            {
                _id: borrowing._id,
                approvalStatus: 'Disetujui',
                pickedUpAt: { $exists: true },
                returnedAt: { $exists: false },
                ...dueDateFilter,
                [slot.field]: { $ne: today },
            },
            { $set: { [slot.field]: today } },
        );
        if (claimed.modifiedCount !== 1) continue;

        try {
            let notificationsForBorrowing = 0;
            for (const recipient of recipients) {
                const exists = await notifications.findOne(
                    {
                        userId: recipient.userId,
                        path: notificationPath,
                    },
                    { projection: { _id: 1 } },
                );
                if (exists) continue;

                await notifications.insertOne({
                    userId: recipient.userId,
                    title: recipient.title,
                    description:
                        `${recipient.description} Pengingat otomatis pukul ${slot.time} WIB.`,
                    severity: 'warning',
                    href: recipient.href,
                    actorName: 'Sistem FAMS',
                    method: '',
                    path: notificationPath,
                    status: 'unread',
                    createdAt: now,
                    readAt: null,
                });
                notificationsForBorrowing += 1;
            }
            notifiedBorrowings += 1;
            notifiedUsers += notificationsForBorrowing;
        } catch (error) {
            const released = await borrowings.updateOne(
                {
                    _id: borrowing._id,
                    [slot.field]: today,
                },
                { $unset: { [slot.field]: '' } },
            );
            if (released.modifiedCount !== 1) {
                throw new Error(
                    'Notifikasi keterlambatan gagal dibuat dan penanda jadwal tidak dapat dipulihkan.',
                    { cause: error },
                );
            }
            throw error;
        }
    }

    return {
        today,
        checked: candidates.length,
        notifiedBorrowings,
        notifiedUsers,
        skippedNoBorrowedAssets,
        skippedOutsideSchedule: false,
    };
}
