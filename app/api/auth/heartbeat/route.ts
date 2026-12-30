import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import {
    getSessionId,
    getSessionUser,
    type AuthSessionDocument,
} from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
    const user = await getSessionUser();
    if (!user || !ObjectId.isValid(user.id)) {
        return NextResponse.json(
            { ok: false, message: 'Sesi telah berakhir.' },
            { status: 401 },
        );
    }

    const token = (await cookies()).get('fams_session')?.value;
    const sessionId = getSessionId(token);
    if (!sessionId) {
        return NextResponse.json(
            { ok: false, message: 'Sesi tidak valid.' },
            { status: 401 },
        );
    }

    const now = new Date();
    const db = await getDb();
    await db
        .collection<AuthSessionDocument>('auth_sessions')
        .updateOne(
            {
                _id: sessionId,
                userId: new ObjectId(user.id),
                expiresAt: { $gt: now },
            },
            { $set: { lastSeenAt: now } },
        );

    return NextResponse.json({ ok: true, lastSeenAt: now.toISOString() });
}
