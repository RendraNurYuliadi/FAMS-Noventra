import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import { reportManagementError } from '@/lib/server/management';
import {
    sanitizeMenuViewModes,
    type UserDisplayPreferences,
} from '@/lib/user-preferences';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type UserPreferencesDocument = {
    _id: ObjectId;
    preferences?: UserDisplayPreferences;
    updatedAt?: Date;
};

async function GETHandler() {
    try {
        const user = await getSessionUser();
        if (!user || !ObjectId.isValid(user.id)) {
            return NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            );
        }

        const db = await getDb();
        const doc = await db
            .collection<UserPreferencesDocument>('users')
            .findOne(
                { _id: new ObjectId(user.id) },
                { projection: { preferences: 1 } },
            );

        const raw = doc?.preferences;
        const theme =
            raw?.theme === 'dark' || raw?.theme === 'light'
                ? raw.theme
                : undefined;
        const menuViewModes = sanitizeMenuViewModes(raw?.menuViewModes);

        return NextResponse.json({
            preferences: {
                ...(theme ? { theme } : {}),
                menuViewModes,
            },
        });
    } catch (error) {
        return reportManagementError('user preferences fetch', error);
    }
}

async function PATCHHandler(request: Request) {
    try {
        const user = await getSessionUser();
        if (!user || !ObjectId.isValid(user.id)) {
            return NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            );
        }

        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return NextResponse.json(
                { message: 'Format preferensi tidak valid.' },
                { status: 400 },
            );
        }

        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
            return NextResponse.json(
                { message: 'Data preferensi tidak valid.' },
                { status: 422 },
            );
        }

        const body = payload as {
            theme?: unknown;
            menuViewModes?: unknown;
            resetMenuViewModes?: unknown;
        };

        const db = await getDb();
        const users = db.collection<UserPreferencesDocument>('users');
        const userId = new ObjectId(user.id);
        const existing = await users.findOne(
            { _id: userId },
            { projection: { preferences: 1 } },
        );

        const currentTheme =
            existing?.preferences?.theme === 'dark' ||
            existing?.preferences?.theme === 'light'
                ? existing.preferences.theme
                : undefined;
        const nextTheme =
            body.theme === 'dark' || body.theme === 'light'
                ? body.theme
                : currentTheme;

        const currentMenuViews = sanitizeMenuViewModes(
            existing?.preferences?.menuViewModes,
        );
        const nextMenuViews =
            body.resetMenuViewModes === true
                ? {}
                : body.menuViewModes !== undefined
                  ? {
                        ...currentMenuViews,
                        ...sanitizeMenuViewModes(body.menuViewModes),
                    }
                  : currentMenuViews;

        const nextPreferences: UserDisplayPreferences = {
            ...(nextTheme ? { theme: nextTheme } : {}),
            menuViewModes: nextMenuViews,
        };

        await users.updateOne(
            { _id: userId },
            {
                $set: {
                    preferences: nextPreferences,
                    updatedAt: new Date(),
                },
            },
        );

        const response = NextResponse.json({
            preferences: nextPreferences,
        });

        if (body.theme === 'dark' || body.theme === 'light') {
            response.cookies.set('fams-theme', body.theme, {
                path: '/',
                maxAge: 31536000,
                sameSite: 'lax',
                secure: process.env.NODE_ENV === 'production',
            });
        }

        return response;
    } catch (error) {
        return reportManagementError('user preferences update', error);
    }
}

export const GET = GETHandler;
export const PATCH = PATCHHandler;
