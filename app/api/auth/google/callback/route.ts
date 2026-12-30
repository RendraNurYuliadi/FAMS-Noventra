import { randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { ObjectId } from 'mongodb';
import {
    createSession,
    findActiveUserSession,
    hashSecret,
    notifyBlockedLoginAttempt,
    type AuthSessionDocument,
} from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const STATE_COOKIE = 'fams_google_state';
const VERIFIER_COOKIE = 'fams_google_verifier';
const COOKIE_PATH = '/api/auth/google';

type GoogleUserDocument = {
    _id: ObjectId;
    name: string;
    email: string;
    passwordHash: string;
    role: 'admin' | 'pengelola' | 'peminjam';
    emailVerified?: boolean;
    phone?: string;
    borrower_type?: string;
    createdAt?: Date;
    updatedAt?: Date;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function redirect(
    request: NextRequest,
    path: string,
    status?: string,
) {
    const url = new URL(path, request.url);
    if (status) url.searchParams.set('status', status);
    const response = NextResponse.redirect(url);
    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax' as const,
        path: COOKIE_PATH,
        maxAge: 0,
        expires: new Date(0),
    };
    response.cookies.set(STATE_COOKIE, '', cookieOptions);
    response.cookies.set(VERIFIER_COOKIE, '', cookieOptions);
    return response;
}

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        if (searchParams.has('error')) {
            return redirect(
                request,
                '/login',
                'Login Google dibatalkan atau tidak dapat dilanjutkan.',
            );
        }

        const code = searchParams.get('code');
        const state = searchParams.get('state');
        const savedState = request.cookies.get(STATE_COOKIE)?.value;
        const verifier = request.cookies.get(VERIFIER_COOKIE)?.value;
        if (!code || !state || !savedState || state !== savedState || !verifier) {
            return redirect(
                request,
                '/login',
                'Sesi login Google tidak valid atau sudah kedaluwarsa. Silakan coba lagi.',
            );
        }

        const clientId = process.env.GOOGLE_CLIENT_ID;
        const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
        const redirectUri = process.env.GOOGLE_REDIRECT_URI;
        if (!clientId || !clientSecret || !redirectUri) {
            return redirect(
                request,
                '/login',
                'Login Google belum dikonfigurasi. Silakan hubungi administrator.',
            );
        }

        const tokenResponse = await fetch(
            'https://oauth2.googleapis.com/token',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: new URLSearchParams({
                    code,
                    client_id: clientId,
                    client_secret: clientSecret,
                    redirect_uri: redirectUri,
                    grant_type: 'authorization_code',
                    code_verifier: verifier,
                }),
                cache: 'no-store',
            },
        );
        const tokenPayload: unknown = await tokenResponse.json();
        if (
            !tokenResponse.ok ||
            !isRecord(tokenPayload) ||
            typeof tokenPayload.access_token !== 'string'
        ) {
            throw new Error('Google authorization code exchange failed.');
        }

        const profileResponse = await fetch(
            'https://www.googleapis.com/oauth2/v3/userinfo',
            {
                headers: {
                    Authorization: `Bearer ${tokenPayload.access_token}`,
                },
                cache: 'no-store',
            },
        );
        const profile: unknown = await profileResponse.json();
        if (
            !profileResponse.ok ||
            !isRecord(profile) ||
            typeof profile.email !== 'string' ||
            typeof profile.name !== 'string' ||
            profile.email_verified !== true
        ) {
            throw new Error('Google did not return a verified email profile.');
        }

        const email = profile.email.trim().toLowerCase();
        const name = profile.name.trim();
        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            email.length > 255 ||
            !name ||
            name.length > 255
        ) {
            throw new Error('Google profile details are invalid.');
        }

        const db = await getDb();
        const users = db.collection<GoogleUserDocument>('users');
        let user = await users.findOne({ email });
        let isNewUser = false;

        if (!user) {
            try {
                const passwordHash = await hashSecret(
                    randomBytes(32).toString('base64url'),
                );
                const result = await users.insertOne({
                    _id: new ObjectId(),
                    name,
                    email,
                    passwordHash,
                    role: 'peminjam',
                    emailVerified: true,
                    phone: '',
                    borrower_type: 'mahasiswa',
                    createdAt: new Date(),
                    updatedAt: new Date(),
                });
                user = {
                    _id: result.insertedId,
                    name,
                    email,
                    passwordHash,
                    role: 'peminjam',
                    emailVerified: true,
                };
                isNewUser = true;
            } catch (error) {
                if (
                    !isRecord(error) ||
                    !('code' in error) ||
                    error.code !== 11000
                ) {
                    throw error;
                }
                user = await users.findOne({ email });
                if (!user) throw error;
            }
        }

        if (user.emailVerified === false) {
            await users.updateOne(
                { _id: user._id },
                { $set: { emailVerified: true, updatedAt: new Date() } },
            );
        }

        const activeSession = await findActiveUserSession(db, user._id);
        if (activeSession) {
            const clientIp =
                request.headers.get('x-forwarded-for')?.split(',').pop()?.trim() ||
                request.headers.get('x-real-ip') ||
                'unknown';
            await notifyBlockedLoginAttempt(db, user._id, {
                ip: clientIp,
                userAgent: request.headers.get('user-agent') ?? '',
            });
            return redirect(
                request,
                '/login',
                'Akun ini sedang aktif digunakan di perangkat lain. Keluar dari perangkat sebelumnya terlebih dahulu atau tunggu sesi berakhir pukul 00:00 WIB.',
            );
        }

        const now = new Date();
        const session = createSession(
            {
                id: user._id.toString(),
                name: user.name,
                email: user.email,
                role: user.role,
            },
            false,
        );
        const response = redirect(
            request,
            isNewUser
                ? '/dashboard/pengaturan/profil'
                : '/dashboard?welcome=1',
            isNewUser
                ? 'google-profile'
                : undefined,
        );
        await db
            .collection<AuthSessionDocument>('auth_sessions')
            .insertOne({
                _id: session.sessionId,
                userId: user._id,
                expiresAt: session.expiresAt,
                createdAt: now,
                lastSeenAt: now,
                userAgent: request.headers.get('user-agent') ?? '',
                ip:
                    request.headers
                        .get('x-forwarded-for')
                        ?.split(',')
                        .pop()
                        ?.trim() ||
                    request.headers.get('x-real-ip') ||
                    'unknown',
            });
        response.cookies.set(session.name, session.value, session.options);
        return response;
    } catch (error) {
        console.error('FAMS Google authentication failed:', error);
        return redirect(
            request,
            '/login',
            'Login Google gagal diproses. Silakan coba lagi.',
        );
    }
}
