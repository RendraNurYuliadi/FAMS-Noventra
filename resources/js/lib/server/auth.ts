import 'server-only';
import {
    createHmac,
    randomBytes,
    randomUUID,
    scrypt,
    timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';
import { cookies } from 'next/headers';
import { ObjectId } from 'mongodb';
import { getDb } from './db';
import { getRequestActivityContext } from './request-activity-context';
import {
    isManagementImageUrl,
    safeExternalImageUrls,
} from './image-url';

const scryptAsync = promisify(scrypt);
const SESSION_COOKIE = 'fams_session';
const RESET_COOKIE = 'fams_password_reset';
export const ONLINE_WINDOW_MS = 2 * 60 * 1000;

export function getNextJakartaMidnight(now = new Date()): Date {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(now);
    const part = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((item) => item.type === type)?.value ?? '';
    const todayWib = `${part('year')}-${part('month')}-${part('day')}`;
    const todayStartUtcMs = new Date(`${todayWib}T00:00:00.000+07:00`).getTime();
    return new Date(todayStartUtcMs + 24 * 60 * 60 * 1000);
}

export type SessionUser = {
    id: string;
    name: string;
    email: string;
    role: 'admin' | 'pengelola' | 'peminjam';
    avatar?: string;
};

type SignedPayload = {
    email?: string;
    exp: number;
    scope: 'session' | 'password-reset';
    jti?: string;
    id?: string;
    name?: string;
    role?: SessionUser['role'];
    avatar?: string;
};

function getSecret() {
    const secret = process.env.SESSION_SECRET;
    if (!secret || Buffer.byteLength(secret) < 32) {
        throw new Error(
            'SESSION_SECRET harus diatur dengan nilai acak minimal 32 karakter.',
        );
    }
    return secret;
}

function signature(payload: string) {
    return createHmac('sha256', getSecret()).update(payload).digest('base64url');
}

function sign(payload: SignedPayload) {
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    return `${encoded}.${signature(encoded)}`;
}

function verify(token: string | undefined, scope: SignedPayload['scope']) {
    if (!token) return null;
    const [encoded, suppliedSignature] = token.split('.');
    if (!encoded || !suppliedSignature) return null;

    const expected = Buffer.from(signature(encoded));
    const supplied = Buffer.from(suppliedSignature);
    if (
        expected.length !== supplied.length ||
        !timingSafeEqual(expected, supplied)
    ) {
        return null;
    }

    try {
        const payload = JSON.parse(
            Buffer.from(encoded, 'base64url').toString('utf8'),
        ) as SignedPayload;
        if (
            payload.scope !== scope ||
            typeof payload.exp !== 'number' ||
            payload.exp <= Date.now()
        ) {
            return null;
        }
        return payload;
    } catch {
        return null;
    }
}

export async function hashSecret(value: string) {
    const salt = randomBytes(16);
    const digest = (await scryptAsync(value, salt, 64)) as Buffer;
    return `scrypt$${salt.toString('hex')}$${digest.toString('hex')}`;
}

export async function verifySecret(value: string, stored: string) {
    const [algorithm, saltHex, digestHex] = stored.split('$');
    if (
        algorithm !== 'scrypt' ||
        !saltHex ||
        !digestHex ||
        !/^[a-f0-9]{32}$/i.test(saltHex) ||
        !/^[a-f0-9]{128}$/i.test(digestHex)
    ) {
        return false;
    }
    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(digestHex, 'hex');
    const actual = (await scryptAsync(value, salt, expected.length)) as Buffer;
    return (
        expected.length === actual.length && timingSafeEqual(expected, actual)
    );
}

function cookieOptions(maxAge: number) {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax' as const,
        path: '/',
        maxAge,
    };
}

export function createSession(user: SessionUser, _remember: boolean) {
    const now = new Date();
    const expiresAt = getNextJakartaMidnight(now);
    const maxAge = Math.max(
        1,
        Math.floor((expiresAt.getTime() - now.getTime()) / 1000),
    );
    const sessionId = randomUUID();
    return {
        sessionId,
        expiresAt,
        name: SESSION_COOKIE,
        value: sign({
            id: user.id,
            jti: sessionId,
            scope: 'session',
            exp: expiresAt.getTime(),
        }),
        options: {
            ...cookieOptions(maxAge),
            expires: expiresAt,
        },
    };
}

export type AuthSessionDocument = {
    _id: string;
    userId: ObjectId;
    expiresAt: Date;
    createdAt: Date;
    lastSeenAt?: Date;
    userAgent?: string;
    ip?: string;
};

export async function findActiveUserSession(
    db: Awaited<ReturnType<typeof getDb>>,
    userId: ObjectId,
) {
    const now = new Date();
    const staleBefore = new Date(now.getTime() - ONLINE_WINDOW_MS);
    const sessions = db.collection<AuthSessionDocument>('auth_sessions');

    await sessions.deleteMany({
        userId,
        $or: [
            { expiresAt: { $lte: now } },
            { lastSeenAt: { $lt: staleBefore } },
            {
                lastSeenAt: { $exists: false },
                createdAt: { $lt: staleBefore },
            },
        ],
    });

    return sessions.findOne({
        userId,
        expiresAt: { $gt: now },
        $or: [
            { lastSeenAt: { $gte: staleBefore } },
            {
                lastSeenAt: { $exists: false },
                createdAt: { $gte: staleBefore },
            },
        ],
    });
}

function summarizeUserAgent(userAgent: string): string {
    if (!userAgent) return 'Perangkat tidak diketahui';
    const ua = userAgent.toLowerCase();
    const browser = ua.includes('edg/')
        ? 'Edge'
        : ua.includes('chrome/')
          ? 'Chrome'
          : ua.includes('firefox/')
            ? 'Firefox'
            : ua.includes('safari/')
              ? 'Safari'
              : 'Browser';
    const os = ua.includes('windows')
        ? 'Windows'
        : ua.includes('android')
          ? 'Android'
          : ua.includes('iphone') || ua.includes('ipad')
            ? 'iOS'
            : ua.includes('mac os')
              ? 'macOS'
              : ua.includes('linux')
                ? 'Linux'
                : 'Perangkat lain';
    return `${browser} di ${os}`;
}

export async function notifyBlockedLoginAttempt(
    db: Awaited<ReturnType<typeof getDb>>,
    userId: ObjectId,
    meta: { ip: string; userAgent: string },
) {
    const now = new Date();
    const timeLabel = new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(now);
    const device = summarizeUserAgent(meta.userAgent);
    const ipText = meta.ip && meta.ip !== 'unknown' ? ` (IP: ${meta.ip})` : '';

    await db.collection('notifications').insertOne({
        userId,
        title: 'Percobaan login dari perangkat lain diblokir',
        description: `Seseorang mencoba masuk ke akun Anda dari ${device}${ipText} pada ${timeLabel} WIB saat sesi perangkat ini masih aktif. Akses tersebut otomatis diblokir.`,
        severity: 'warning',
        href: '/dashboard/notifikasi',
        actorName: 'Sistem Keamanan',
        method: 'POST',
        path: '/events/security/blocked-login',
        status: 'unread',
        createdAt: now,
        readAt: null,
    });
}

export async function getSessionUser(): Promise<SessionUser | null> {
    const requestContext = getRequestActivityContext();
    if (requestContext?.resolved) return requestContext.user;
    const resolveForRequest = (user: SessionUser | null) => {
        if (requestContext) {
            requestContext.user = user;
            requestContext.resolved = true;
        }
        return user;
    };

    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    const payload = verify(token, 'session');
    if (
        !payload?.id ||
        !payload.jti ||
        !ObjectId.isValid(payload.id)
    ) {
        return resolveForRequest(null);
    }
    const db = await getDb();
    const session = await db
        .collection<{
            _id: string;
            userId: ObjectId;
            expiresAt: Date;
        }>('auth_sessions')
        .findOne({
            _id: payload.jti,
            userId: new ObjectId(payload.id),
            expiresAt: { $gt: new Date() },
        });
    if (!session) return resolveForRequest(null);
    const user = await db
        .collection<{
            _id: ObjectId;
            name: string;
            email: string;
            role: SessionUser['role'];
            hasAvatar?: boolean;
            avatar?: string;
            imageUrls?: string[];
        }>('users')
        .findOne(
            { _id: new ObjectId(payload.id) },
            {
                projection: {
                    name: 1,
                    email: 1,
                    role: 1,
                    hasAvatar: 1,
                    avatar: 1,
                    imageUrls: 1,
                },
            },
        );
    if (!user || !['admin', 'pengelola', 'peminjam'].includes(user.role)) {
        return resolveForRequest(null);
    }
    const avatar = isManagementImageUrl(user.avatar, 'users')
        ? user.avatar
        : user.avatar || user.hasAvatar
          ? '/api/profile/avatar'
          : safeExternalImageUrls(user.imageUrls, 1)[0];
    return resolveForRequest({
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        avatar,
    });
}

export function getSessionId(token: string | undefined) {
    return verify(token, 'session')?.jti ?? null;
}

export function createPasswordResetGrant(email: string) {
    const maxAge = 10 * 60;
    return {
        name: RESET_COOKIE,
        value: sign({
            email,
            scope: 'password-reset',
            exp: Date.now() + maxAge * 1000,
        }),
        options: cookieOptions(maxAge),
    };
}

export async function getPasswordResetEmail() {
    const token = (await cookies()).get(RESET_COOKIE)?.value;
    return verify(token, 'password-reset')?.email ?? null;
}

export function clearPasswordResetGrant() {
    return {
        name: RESET_COOKIE,
        value: '',
        options: { ...cookieOptions(0), expires: new Date(0) },
    };
}
