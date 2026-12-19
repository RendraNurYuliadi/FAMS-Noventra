import 'server-only';
import { getDb } from '@/lib/server/db';
import type { BorrowingDocument } from '@/lib/server/borrowings';
import { ObjectId } from 'mongodb';
import type { AssetDocument } from './assets';
import type { UserNotification } from './activity';
import { createSmtpTransport } from './smtp';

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

function escapeHtml(value: string) {
    const replacements: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    };
    return value.replace(/[&<>"']/g, (character) => replacements[character]);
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
    const userIds = candidates.map((borrowing) => borrowing.userId);
    const reminderUsers = await db
        .collection<{ _id: ObjectId; email?: string; role?: string }>('users')
        .find(
            {
                $or: [
                    { role: { $in: ['admin', 'pengelola'] } },
                    { _id: { $in: userIds } },
                ],
            },
            { projection: { _id: 1, email: 1, role: 1 } },
        )
        .toArray();
    const managers = reminderUsers.filter((user) =>
        ['admin', 'pengelola'].includes(user.role ?? ''),
    );
    const emailByUserId = new Map(
        reminderUsers.map((user) => [
            user._id.toString(),
            typeof user.email === 'string' ? user.email.trim() : '',
        ]),
    );
    const notifications = db.collection<UserNotification>('notifications');
    const transporter = createSmtpTransport();

    let notifiedBorrowings = 0;
    let notifiedUsers = 0;
    let emailedBorrowings = 0;
    let emailedUsers = 0;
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
                email:
                    borrowing.email?.trim() ||
                    emailByUserId.get(borrowing.userId.toString()) ||
                    '',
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
                email:
                    typeof manager.email === 'string'
                        ? manager.email.trim()
                        : '',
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

            const emailRecipients = Array.from(
                new Set(
                    recipients
                        .map(({ email }) => email.trim())
                        .filter(Boolean),
                ),
            );
            if (!transporter) {
                throw new Error(
                    'SMTP belum dikonfigurasi untuk pengiriman pengingat keterlambatan.',
                );
            }
            if (emailRecipients.length === 0) {
                throw new Error(
                    'Alamat email penerima pengingat keterlambatan tidak tersedia.',
                );
            }

            const dueDate = borrowing.returnDate || borrowing.endDate;
            const emailText =
                `Peminjaman ${borrowing.code} atas nama ${borrowing.borrower} telah melewati ` +
                `tanggal pengembalian ${dueDate}. Aset: ${borrowedAssetNames}. ` +
                'Segera kembalikan aset atau tindak lanjuti melalui aplikasi FAMS.';
            const emailHtml = `
                <!doctype html>
                <html lang="id">
                    <head>
                        <meta charset="utf-8">
                        <meta name="viewport" content="width=device-width, initial-scale=1">
                        <title>Pengingat pengembalian aset FAMS</title>
                    </head>
                    <body style="margin:0;padding:32px 16px;background:#f8f9fb;font-family:Arial,sans-serif;color:#111827;">
                        <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                            <tr>
                                <td align="center">
                                    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:520px;background:#fff;border:1px solid #e5e7eb;border-radius:16px;">
                                        <tr>
                                            <td style="padding:28px 32px 12px;">
                                                <p style="margin:0;color:#f97316;font-size:12px;font-weight:700;letter-spacing:2px;">FAMS</p>
                                                <h1 style="margin:14px 0 8px;font-size:20px;">Pengingat pengembalian aset</h1>
                                                <p style="margin:0;color:#4b5563;font-size:14px;line-height:1.6;">${escapeHtml(emailText)}</p>
                                                <p style="margin:18px 0 0;color:#4b5563;font-size:14px;line-height:1.6;">Silakan buka aplikasi FAMS untuk melihat dan menindaklanjuti peminjaman ini.</p>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td style="padding:16px 32px 24px;border-top:1px solid #f3f4f6;color:#9ca3af;font-size:12px;">
                                                Pengingat otomatis FAMS · ${slot.time} WIB
                                            </td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                        </table>
                    </body>
                </html>
            `;
            const [to, ...bcc] = emailRecipients;
            const mailResult = await transporter.sendMail({
                from: process.env.SMTP_FROM,
                to,
                ...(bcc.length > 0 ? { bcc } : {}),
                subject: 'Pengingat pengembalian aset FAMS',
                text: emailText,
                html: emailHtml,
            });
            if (mailResult.accepted.length === 0) {
                throw new Error(
                    'SMTP tidak menerima email pengingat untuk penerima mana pun.',
                );
            }
            if (mailResult.rejected.length > 0) {
                console.warn('SMTP rejected some FAMS overdue reminder recipients.', {
                    borrowingId: borrowing._id.toString(),
                    rejectedRecipients: mailResult.rejected.length,
                });
            }
            emailedBorrowings += 1;
            emailedUsers += mailResult.accepted.length;
            console.info('FAMS overdue reminder email accepted by SMTP.', {
                borrowingId: borrowing._id.toString(),
                acceptedRecipients: mailResult.accepted.length,
                messageId: mailResult.messageId,
            });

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
        emailedBorrowings,
        emailedUsers,
        skippedNoBorrowedAssets,
        skippedOutsideSchedule: false,
    };
}
