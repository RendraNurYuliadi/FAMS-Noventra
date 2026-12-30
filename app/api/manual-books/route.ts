import { NextResponse, type NextRequest } from 'next/server';
import { getSessionUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import { reportManagementError } from '@/lib/server/management';
import {
    displayManualBook,
    type ManualBookDocument,
} from '@/lib/server/manual-books';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const scope = request.nextUrl.searchParams.get('scope');
        const db = await getDb();
        const collection = db.collection<ManualBookDocument>('manual_books');

        let roleFilter: Record<string, unknown> = { isPublished: true };
        if (scope === 'public') {
            // Landing / About page hanya menampilkan manual book Peminjam
            roleFilter = { isPublished: true, role: 'peminjam' };
        } else {
            const user = await getSessionUser();
            if (!user) {
                roleFilter = { isPublished: true, role: 'peminjam' };
            } else if (user.role === 'admin') {
                // Admin melihat ketiga role
                roleFilter = { isPublished: true };
            } else if (user.role === 'pengelola') {
                roleFilter = { isPublished: true, role: 'pengelola' };
            } else {
                roleFilter = { isPublished: true, role: 'peminjam' };
            }
        }

        const docs = await collection
            .find(roleFilter)
            .sort({ sortOrder: 1, createdAt: -1 })
            .toArray();

        return NextResponse.json({
            manualBooks: docs.map(displayManualBook),
        });
    } catch (error) {
        return reportManagementError('manual book public listing', error);
    }
}
