import 'server-only';
import { createTransport } from 'nodemailer';
import { getDb } from '@/lib/server/db';
import type { BorrowingDocument } from '@/lib/server/borrowings';

const MAX_OVERDUE_REMINDERS = 3;
const MIN_REMINDER_INTERVAL_MS = 20 * 60 * 60 * 1000; // ~1x sehari

function jakartaTodayDate(now = new Date()): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(now);
    const part = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((item) => item.type === type)?.value ?? '';
    return `${part('year')}-${part('month')}-${part('day')}`;
}

function configuredTransport() {
    const { SMTP_HOST, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env;
    if (!SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD || !SMTP_FROM) return null;
    return createTransport({
        host: SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 10_000,
    });
}

export async function processOverdueBorrowingReminders() {
    const db = await getDb();
    const borrowings = db.collection<
        BorrowingDocument & {
            lastOverdueNotifiedAt?: Date;
            overdueNotifiedCount?: number;
        }
    >('borrowings');
    const returns = db.collection('returns');

    const now = new Date();
    const today = jakartaTodayDate(now);
    const cutoff = new Date(now.getTime() - MIN_REMINDER_INTERVAL_MS);

    // Cari peminjaman yang sudah disetujui, sudah diambil (Dipinjam), belum dikembalikan,
    // dan melewati batas tanggal pengembalian (endDate < today)
    const candidates = await borrowings
        .find({
            approvalStatus: 'Disetujui',
            pickedUpAt: { $exists: true },
            returnedAt: { $exists: false },
            endDate: { $lt: today },
            $and: [
                {
                    $or: [
                        { overdueNotifiedCount: { $exists: false } },
                        { overdueNotifiedCount: { $lt: MAX_OVERDUE_REMINDERS } },
                    ],
                },
                {
                    $or: [
                        { lastOverdueNotifiedAt: { $exists: false } },
                        { lastOverdueNotifiedAt: { $lte: cutoff } },
                    ],
                },
            ],
        })
        .toArray();

    const transport = configuredTransport();
    const fromAddress = process.env.SMTP_FROM || 'no-reply@fams.local';
    const adminEmail = process.env.ADMIN_EMAIL || process.env.SMTP_FROM;

    let notified = 0;
    let escalated = 0;
    let skippedReturnSubmitted = 0;

    for (const item of candidates) {
        // Berhenti otomatis jika peminjam sudah mengisi form pengajuan pengembalian
        // (status Diproses Pengembalian atau Dikembalikan)
        const existingReturn = await returns.findOne({
            borrowingId: item._id,
            status: { $in: ['Diproses Pengembalian', 'Menunggu Pemeriksaan', 'Dikembalikan', 'Selesai'] },
        });
        if (existingReturn) {
            skippedReturnSubmitted += 1;
            continue;
        }

        const nextCount = (item.overdueNotifiedCount ?? 0) + 1;
        const assetNames = (item.assets ?? []).map((a: { name: string }) => a.name).join(', ') || item.asset;

        if (transport && item.email) {
            await transport.sendMail({
                from: fromAddress,
                to: item.email,
                subject: `Pengingat Pengembalian Aset Terlambat (${item.code})`,
                text: [
                    `Halo ${item.borrower},`,
                    '',
                    `Peminjaman aset Anda (${assetNames}) dengan kode ${item.code} untuk jadwal ${item.borrowDate} s/d ${item.endDate} telah melewati batas waktu pengembalian.`,
                    'Mohon segera ajukan form pengembalian di sistem FAMS dan kembalikan aset kepada petugas.',
                    '',
                    `Ini adalah pengingat ke-${nextCount} dari maksimal ${MAX_OVERDUE_REMINDERS} pengingat otomatis.`,
                    'Terima kasih.',
                ].join('\n'),
            });

            if (nextCount >= MAX_OVERDUE_REMINDERS && adminEmail) {
                await transport.sendMail({
                    from: fromAddress,
                    to: adminEmail,
                    subject: `[Eskalasi Admin] Peminjaman Overdue ${MAX_OVERDUE_REMINDERS}x (${item.code})`,
                    text: [
                        `Peminjaman ${item.code} atas nama ${item.borrower} (${item.email}) untuk aset ${assetNames} telah melewati batas pengembalian (${item.endDate}) dan sudah dikirimi ${MAX_OVERDUE_REMINDERS}x pengingat otomatis tanpa pengajuan pengembalian.`,
                        'Mohon tindak lanjut manual oleh Admin/Petugas.',
                    ].join('\n'),
                });
                escalated += 1;
            }
        }

        await borrowings.updateOne(
            { _id: item._id },
            {
                $set: { lastOverdueNotifiedAt: now },
                $inc: { overdueNotifiedCount: 1 },
            },
        );
        notified += 1;
    }

    return {
        today,
        checked: candidates.length,
        notified,
        escalated,
        skippedReturnSubmitted,
        emailConfigured: Boolean(transport),
    };
}
