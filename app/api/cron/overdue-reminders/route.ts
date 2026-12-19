import { NextRequest, NextResponse } from 'next/server';
import { processOverdueBorrowingReminders } from '@/lib/server/overdue-reminders';

function isAuthorized(request: NextRequest): boolean {
    const secret = process.env.CRON_SECRET;
    if (!secret) return process.env.NODE_ENV !== 'production';
    const auth = request.headers.get('authorization');
    return auth === `Bearer ${secret}`;
}

export async function GET(request: NextRequest) {
    if (process.env.NODE_ENV === 'production' && !process.env.CRON_SECRET) {
        return NextResponse.json(
            { error: 'CRON_SECRET harus dikonfigurasi untuk menjalankan pengingat.' },
            { status: 503 },
        );
    }
    if (!isAuthorized(request)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const result = await processOverdueBorrowingReminders();
    return NextResponse.json({ ok: true, ...result });
}

export async function POST(request: NextRequest) {
    return GET(request);
}
