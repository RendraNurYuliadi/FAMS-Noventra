import 'server-only';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { ObjectId } from 'mongodb';
import { isExternalImageUrl, isManagementImageUrl } from './image-url';

export type ManualBookRole = 'admin' | 'pengelola' | 'peminjam';

export type ManualBookDocument = {
    _id: ObjectId;
    title: string;
    summary: string;
    description: string;
    role: ManualBookRole;
    coverImage?: string;
    coverImageUrl?: string;
    docFile?: string;
    docFileName?: string;
    docUrl?: string;
    sortOrder: number;
    isPublished: boolean;
    createdAt: Date;
    updatedAt: Date;
};

export type ManualBookDisplay = {
    id: string;
    title: string;
    summary: string;
    description: string;
    role: ManualBookRole;
    coverImage: string;
    coverImageUrl: string;
    displayCover: string;
    docFile: string;
    docFileName: string;
    docUrl: string;
    displayDoc: string;
    sortOrder: number;
    isPublished: boolean;
    createdAt: string;
    updatedAt: string;
};

export class InvalidManualBookUploadError extends Error {}

const maxDocSize = 25 * 1024 * 1024;
const docUploadRoot = path.join(
    process.cwd(),
    'public',
    'assets',
    'uploads',
    'manual-books',
);
const allowedDocExtensions = ['.pdf', '.md', '.txt', '.doc', '.docx'];

export function isValidManualBookRole(value: unknown): value is ManualBookRole {
    return value === 'admin' || value === 'pengelola' || value === 'peminjam';
}

export function isExternalHttpsUrl(value: unknown): value is string {
    return isExternalImageUrl(value);
}

export function readManualBookFields(form: FormData) {
    const text = (key: string) => {
        const value = form.get(key);
        return typeof value === 'string' ? value.trim() : '';
    };

    const title = text('title');
    const summary = text('summary');
    const description = text('description');
    const role = text('role');
    const sortOrderRaw = text('sortOrder');
    const sortOrder = sortOrderRaw ? Number(sortOrderRaw) : 1;
    const isPublished = text('isPublished') !== 'false';
    const coverImageUrl = text('coverImageUrl');
    const docUrl = text('docUrl');

    if (title.length < 3 || title.length > 150) {
        return { error: 'Judul manual book harus berisi 3–150 karakter.' };
    }
    if (summary.length < 5 || summary.length > 300) {
        return { error: 'Ringkasan harus berisi 5–300 karakter.' };
    }
    if (description.length < 5 || description.length > 5000) {
        return { error: 'Deskripsi harus berisi 5–5.000 karakter.' };
    }
    if (!isValidManualBookRole(role)) {
        return { error: 'Pilih role target yang valid.' };
    }
    if (
        !Number.isSafeInteger(sortOrder) ||
        sortOrder < 0 ||
        sortOrder > 9999
    ) {
        return { error: 'Urutan harus berupa angka 0–9999.' };
    }
    if (coverImageUrl && !isExternalHttpsUrl(coverImageUrl)) {
        return { error: 'URL gambar sampul harus berupa URL HTTPS yang valid.' };
    }
    if (docUrl && !isExternalHttpsUrl(docUrl)) {
        return { error: 'URL file dokumentasi harus berupa URL HTTPS yang valid.' };
    }

    return {
        error: null,
        data: {
            title,
            summary,
            description,
            role,
            sortOrder,
            isPublished,
            coverImageUrl,
            docUrl,
        },
    };
}

export async function storeManualBookDoc(file: File) {
    if (file.size < 1 || file.size > maxDocSize) {
        throw new InvalidManualBookUploadError(
            'File dokumentasi maksimal berukuran 25 MB.',
        );
    }

    const extension = path.extname(file.name).toLowerCase();
    if (!allowedDocExtensions.includes(extension)) {
        throw new InvalidManualBookUploadError(
            'Format file dokumentasi harus PDF, MD, TXT, DOC, atau DOCX.',
        );
    }

    const contents = Buffer.from(await file.arrayBuffer());
    if (extension === '.pdf' && contents.toString('ascii', 0, 5) !== '%PDF-') {
        throw new InvalidManualBookUploadError(
            'Isi file PDF tidak valid.',
        );
    }

    const filename = `${randomUUID()}${extension}`;
    await mkdir(docUploadRoot, { recursive: true });
    await writeFile(path.join(docUploadRoot, filename), contents, {
        flag: 'wx',
        mode: 0o644,
    });

    return {
        path: `/assets/uploads/manual-books/${filename}`,
        originalName: file.name,
    };
}

export async function removeManualBookDoc(value: string) {
    if (!value.startsWith('/assets/uploads/manual-books/')) return;
    const filename = value.replace('/assets/uploads/manual-books/', '');
    if (!/^[0-9a-f-]{36}\.(pdf|md|txt|doc|docx)$/i.test(filename)) return;
    try {
        await unlink(path.join(docUploadRoot, filename));
    } catch (error) {
        if (
            typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            error.code === 'ENOENT'
        ) {
            return;
        }
        throw error;
    }
}

export function displayManualBook(doc: ManualBookDocument): ManualBookDisplay {
    const coverImage =
        doc.coverImage && isManagementImageUrl(doc.coverImage, 'articles')
            ? doc.coverImage
            : '';
    const coverImageUrl =
        doc.coverImageUrl && isExternalHttpsUrl(doc.coverImageUrl)
            ? doc.coverImageUrl
            : '';
    const docFile =
        doc.docFile && doc.docFile.startsWith('/assets/uploads/manual-books/')
            ? doc.docFile
            : '';
    const docUrl =
        doc.docUrl && isExternalHttpsUrl(doc.docUrl) ? doc.docUrl : '';

    return {
        id: doc._id.toString(),
        title: doc.title,
        summary: doc.summary,
        description: doc.description,
        role: doc.role,
        coverImage,
        coverImageUrl,
        // Prioritas tampil: 1. File, 2. URL
        displayCover: coverImage || coverImageUrl,
        docFile,
        docFileName: doc.docFileName ?? '',
        docUrl,
        displayDoc: docFile || docUrl,
        sortOrder: doc.sortOrder,
        isPublished: doc.isPublished,
        createdAt: doc.createdAt?.toISOString?.() ?? '',
        updatedAt: doc.updatedAt?.toISOString?.() ?? '',
    };
}
