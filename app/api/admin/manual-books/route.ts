import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { withActivity } from '@/lib/server/activity';
import { getDb } from '@/lib/server/db';
import {
    handleManagementImageError,
    removeOldManagementImage,
    reportManagementError,
    requireAdmin,
    storeManagementImage,
} from '@/lib/server/management';
import {
    displayManualBook,
    InvalidManualBookUploadError,
    readManualBookFields,
    removeManualBookDoc,
    storeManualBookDoc,
    type ManualBookDocument,
} from '@/lib/server/manual-books';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler() {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;

        const db = await getDb();
        const docs = await db
            .collection<ManualBookDocument>('manual_books')
            .find({})
            .sort({ sortOrder: 1, createdAt: -1 })
            .toArray();

        return NextResponse.json({
            manualBooks: docs.map(displayManualBook),
        });
    } catch (error) {
        return reportManagementError('manual book listing', error);
    }
}

async function POSTHandler(request: Request) {
    let storedCover = '';
    let storedDoc = '';
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;

        const form = await request.formData();
        const parsed = readManualBookFields(form);
        if (parsed.error || !parsed.data) {
            return NextResponse.json(
                { message: parsed.error ?? 'Data tidak valid.' },
                { status: 422 },
            );
        }

        const coverFile = form.get('coverImage');
        const docFile = form.get('docFile');
        const hasCoverFile = coverFile instanceof File && coverFile.size > 0;
        const hasDocFile = docFile instanceof File && docFile.size > 0;

        if (!hasDocFile && !parsed.data.docUrl) {
            return NextResponse.json(
                {
                    message:
                        'Wajib melampirkan file dokumentasi atau URL dokumentasi.',
                },
                { status: 422 },
            );
        }

        if (hasCoverFile) {
            storedCover = await storeManagementImage(coverFile, 'articles');
        }

        let storedDocMeta: { path: string; originalName: string } | null = null;
        if (hasDocFile) {
            storedDocMeta = await storeManualBookDoc(docFile);
            storedDoc = storedDocMeta.path;
        }

        const now = new Date();
        const document: ManualBookDocument = {
            _id: new ObjectId(),
            title: parsed.data.title,
            summary: parsed.data.summary,
            description: parsed.data.description,
            role: parsed.data.role,
            coverImage: storedCover || undefined,
            coverImageUrl: parsed.data.coverImageUrl || undefined,
            docFile: storedDocMeta?.path || undefined,
            docFileName: storedDocMeta?.originalName || undefined,
            docUrl: parsed.data.docUrl || undefined,
            sortOrder: parsed.data.sortOrder,
            isPublished: parsed.data.isPublished,
            createdAt: now,
            updatedAt: now,
        };

        const db = await getDb();
        await db
            .collection<ManualBookDocument>('manual_books')
            .insertOne(document);

        storedCover = '';
        storedDoc = '';

        return NextResponse.json(
            { manualBook: displayManualBook(document) },
            { status: 201 },
        );
    } catch (error) {
        if (storedCover) await removeOldManagementImage(storedCover).catch(() => {});
        if (storedDoc) await removeManualBookDoc(storedDoc).catch(() => {});
        if (error instanceof InvalidManualBookUploadError) {
            return NextResponse.json({ message: error.message }, { status: 422 });
        }
        const imageError = handleManagementImageError(error);
        if (imageError) return imageError;
        return reportManagementError('manual book create', error);
    }
}

export const GET = withActivity(GETHandler);
export const POST = withActivity(POSTHandler);
