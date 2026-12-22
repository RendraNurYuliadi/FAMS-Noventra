import { createHash, randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const STATE_COOKIE = 'fams_google_state';
const VERIFIER_COOKIE = 'fams_google_verifier';
const COOKIE_MAX_AGE = 10 * 60;

function loginRedirect(request: NextRequest, status: string) {
    const url = new URL('/login', request.url);
    url.searchParams.set('status', status);
    return NextResponse.redirect(url);
}

export function GET(request: NextRequest) {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;
    if (!clientId || !clientSecret || !redirectUri) {
        return loginRedirect(
            request,
            'Login Google belum dikonfigurasi. Silakan hubungi administrator.',
        );
    }

    const state = randomBytes(32).toString('base64url');
    const verifier = randomBytes(32).toString('base64url');
    const challenge = createHash('sha256')
        .update(verifier)
        .digest('base64url');
    const authorizationUrl = new URL(
        'https://accounts.google.com/o/oauth2/v2/auth',
    );
    authorizationUrl.search = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        state,
        code_challenge: challenge,
        code_challenge_method: 'S256',
        prompt: 'select_account',
    }).toString();

    const response = NextResponse.redirect(authorizationUrl);
    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax' as const,
        path: '/api/auth/google',
        maxAge: COOKIE_MAX_AGE,
    };
    response.cookies.set(STATE_COOKIE, state, cookieOptions);
    response.cookies.set(VERIFIER_COOKIE, verifier, cookieOptions);
    return response;
}
