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

type RouteContext = {
    params: Promise<{ id: string }>;
};

async function PATCHHandler(request: Request, { params }: RouteContext) {
    let newCover = '';
    let newDoc = '';
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;

        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: 'ID manual book tidak valid.' },
                { status: 400 },
            );
        }

        const db = await getDb();
        const collection = db.collection<ManualBookDocument>('manual_books');
        const existing = await collection.findOne({ _id: new ObjectId(id) });
        if (!existing) {
            return NextResponse.json(
                { message: 'Manual book tidak ditemukan.' },
                { status: 404 },
            );
        }

        const form = await request.formData();
        const parsed = readManualBookFields(form);
        if (parsed.error || !parsed.data) {
            return NextResponse.json(
                { message: parsed.error ?? 'Data tidak valid.' },
                { status: 422 },
            );
        }

        const removeCover = form.get('removeCover') === 'true';
        const removeDoc = form.get('removeDoc') === 'true';
        const coverFile = form.get('coverImage');
        const docFile = form.get('docFile');
        const hasCoverFile = coverFile instanceof File && coverFile.size > 0;
        const hasDocFile = docFile instanceof File && docFile.size > 0;

        let nextCover = removeCover ? '' : existing.coverImage ?? '';
        if (hasCoverFile) {
            newCover = await storeManagementImage(coverFile, 'articles');
            nextCover = newCover;
        }

        let nextDoc = removeDoc ? '' : existing.docFile ?? '';
        let nextDocName = removeDoc ? '' : existing.docFileName ?? '';
        if (hasDocFile) {
            const uploaded = await storeManualBookDoc(docFile);
            newDoc = uploaded.path;
            nextDoc = uploaded.path;
            nextDocName = uploaded.originalName;
        }

        if (!nextDoc && !parsed.data.docUrl) {
            if (newCover) await removeOldManagementImage(newCover).catch(() => {});
            if (newDoc) await removeManualBookDoc(newDoc).catch(() => {});
            return NextResponse.json(
                {
                    message:
                        'Wajib melampirkan file dokumentasi atau URL dokumentasi.',
                },
                { status: 422 },
            );
        }

        const updatedAt = new Date();
        await collection.updateOne(
            { _id: existing._id },
            {
                $set: {
                    title: parsed.data.title,
                    summary: parsed.data.summary,
                    description: parsed.data.description,
                    role: parsed.data.role,
                    coverImage: nextCover || undefined,
                    coverImageUrl: parsed.data.coverImageUrl || undefined,
                    docFile: nextDoc || undefined,
                    docFileName: nextDocName || undefined,
                    docUrl: parsed.data.docUrl || undefined,
                    sortOrder: parsed.data.sortOrder,
                    isPublished: parsed.data.isPublished,
                    updatedAt,
                },
            },
        );

        if (existing.coverImage && existing.coverImage !== nextCover) {
            await removeOldManagementImage(existing.coverImage).catch(() => {});
        }
        if (existing.docFile && existing.docFile !== nextDoc) {
            await removeManualBookDoc(existing.docFile).catch(() => {});
        }

        newCover = '';
        newDoc = '';

        const updated: ManualBookDocument = {
            ...existing,
            title: parsed.data.title,
            summary: parsed.data.summary,
            description: parsed.data.description,
            role: parsed.data.role,
            coverImage: nextCover || undefined,
            coverImageUrl: parsed.data.coverImageUrl || undefined,
            docFile: nextDoc || undefined,
            docFileName: nextDocName || undefined,
            docUrl: parsed.data.docUrl || undefined,
            sortOrder: parsed.data.sortOrder,
            isPublished: parsed.data.isPublished,
            updatedAt,
        };

        return NextResponse.json({ manualBook: displayManualBook(updated) });
    } catch (error) {
        if (newCover) await removeOldManagementImage(newCover).catch(() => {});
        if (newDoc) await removeManualBookDoc(newDoc).catch(() => {});
        if (error instanceof InvalidManualBookUploadError) {
            return NextResponse.json({ message: error.message }, { status: 422 });
        }
        const imageError = handleManagementImageError(error);
        if (imageError) return imageError;
        return reportManagementError('manual book update', error);
    }
}

async function DELETEHandler(_request: Request, { params }: RouteContext) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;

        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: 'ID manual book tidak valid.' },
                { status: 400 },
            );
        }

        const db = await getDb();
        const collection = db.collection<ManualBookDocument>('manual_books');
        const existing = await collection.findOneAndDelete({
            _id: new ObjectId(id),
        });
        if (!existing) {
            return NextResponse.json(
                { message: 'Manual book tidak ditemukan.' },
                { status: 404 },
            );
        }

        if (existing.coverImage) {
            await removeOldManagementImage(existing.coverImage).catch(() => {});
        }
        if (existing.docFile) {
            await removeManualBookDoc(existing.docFile).catch(() => {});
        }

        return NextResponse.json({ ok: true });
    } catch (error) {
        return reportManagementError('manual book delete', error);
    }
}

export const PATCH = withActivity(PATCHHandler);
export const DELETE = withActivity(DELETEHandler);
