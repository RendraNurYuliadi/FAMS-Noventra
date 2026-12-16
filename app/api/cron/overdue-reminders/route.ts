import { NextRequest, NextResponse } from 'next/server';
import { processOverdueBorrowingReminders } from '@/lib/server/overdue-reminders';

function isAuthorized(request: NextRequest): boolean {
    const secret = process.env.CRON_SECRET;
    if (!secret) return true;
    const auth = request.headers.get('authorization');
    return auth === `Bearer ${secret}`;
}

export async function GET(request: NextRequest) {
    if (!isAuthorized(request)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const result = await processOverdueBorrowingReminders();
    return NextResponse.json({ ok: true, ...result });
}

export async function POST(request: NextRequest) {
    return GET(request);
}
