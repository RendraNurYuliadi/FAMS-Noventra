'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Head } from '@/lib/next-compat';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import AssetManagementBanner from '../../../components/dashboard/AssetManagementBanner';
import DashboardMetricGrid from '../../../components/dashboard/DashboardMetricGrid';
import ImageUrlInputList from '../../../components/dashboard/ImageUrlInputList';
import FallbackImage from '../../../components/FallbackImage';
import Icon from '../../../components/Icon';
import { useUserViewMode } from '@/components/UserPreferencesProvider';
import {
    getAdaptiveAssetCardClass,
    getAdaptiveAssetGridClass,
} from '../../../lib/asset-grid';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';

type ManualBookRole = 'admin' | 'pengelola' | 'peminjam';

type ManualBook = {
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

const roleLabels: Record<ManualBookRole, string> = {
    admin: 'Admin',
    pengelola: 'Pengelola',
    peminjam: 'Peminjam',
};

const emptyForm = {
    title: '',
    summary: '',
    description: '',
    role: 'peminjam' as ManualBookRole,
    coverImageUrl: '',
    docUrl: '',
    sortOrder: '1',
    isPublished: true,
};

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-primary-500';

export default function ManualBookAdminPage() {
    const [books, setBooks] = useState<ManualBook[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [editorOpen, setEditorOpen] = useState(false);
    const [editingBook, setEditingBook] = useState<ManualBook | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<ManualBook | null>(null);
    const [form, setForm] = useState(emptyForm);
    const [coverFile, setCoverFile] = useState<File | null>(null);
    const [removeCover, setRemoveCover] = useState(false);
    const [docFile, setDocFile] = useState<File | null>(null);
    const [removeDoc, setRemoveDoc] = useState(false);
    const [docMode, setDocMode] = useState<'file' | 'url'>('file');
    const [viewMode] = useUserViewMode('/dashboard/pengaturan/artikel');

    const loadBooks = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const result = await managementRequest<{
                manualBooks: ManualBook[];
            }>('/api/admin/manual-books', { cacheDurationMs: 0 });
            setBooks(result.manualBooks ?? []);
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadBooks();
    }, [loadBooks]);

    function openCreate() {
        setEditingBook(null);
        setForm({
            ...emptyForm,
            sortOrder: String(books.length + 1),
        });
        setCoverFile(null);
        setRemoveCover(false);
        setDocFile(null);
        setRemoveDoc(false);
        setDocMode('file');
        setError('');
        setEditorOpen(true);
    }

    function openEdit(book: ManualBook) {
        setEditingBook(book);
        setForm({
            title: book.title,
            summary: book.summary,
            description: book.description,
            role: book.role,
            coverImageUrl: book.coverImageUrl,
            docUrl: book.docUrl,
            sortOrder: String(book.sortOrder),
            isPublished: book.isPublished,
        });
        setCoverFile(null);
        setRemoveCover(false);
        setDocFile(null);
        setRemoveDoc(false);
        setDocMode(book.docFile ? 'file' : book.docUrl ? 'url' : 'file');
        setError('');
        setEditorOpen(true);
    }

    function closeEditor() {
        setEditorOpen(false);
        setEditingBook(null);
        setCoverFile(null);
        setDocFile(null);
        setError('');
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving) return;

        setSaving(true);
        setError('');
        try {
            const payload = new FormData();
            payload.set('title', form.title.trim());
            payload.set('summary', form.summary.trim());
            payload.set('description', form.description.trim());
            payload.set('role', form.role);
            payload.set('sortOrder', form.sortOrder || '1');
            payload.set('isPublished', String(form.isPublished));
            payload.set('coverImageUrl', form.coverImageUrl.trim());
            payload.set('docUrl', form.docUrl.trim());
            if (removeCover) payload.set('removeCover', 'true');
            if (removeDoc) payload.set('removeDoc', 'true');
            if (coverFile) payload.set('coverImage', coverFile);
            if (docFile) payload.set('docFile', docFile);

            await managementRequest(
                editingBook
                    ? `/api/admin/manual-books/${editingBook.id}`
                    : '/api/admin/manual-books',
                {
                    method: editingBook ? 'PATCH' : 'POST',
                    body: payload,
                },
            );
            closeEditor();
            await loadBooks();
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        if (!deleteTarget || saving) return;
        setSaving(true);
        setError('');
        try {
            await managementRequest(
                `/api/admin/manual-books/${deleteTarget.id}`,
                { method: 'DELETE' },
            );
            setDeleteTarget(null);
            await loadBooks();
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            setSaving(false);
        }
    }

    const adminCount = books.filter((b) => b.role === 'admin').length;
    const managerCount = books.filter((b) => b.role === 'pengelola').length;
    const borrowerCount = books.filter((b) => b.role === 'peminjam').length;

    return (
        <DashboardLayout>
            <Head title="Kelola Manual Book | FAMS" />
            <div className="space-y-6 pb-8">
                <AssetManagementBanner
                    contextLabel="Panduan & Pengaturan"
                    title="Kelola Manual Book"
                    description="Atur buku panduan dokumentasi per role (Admin, Pengelola, Peminjam). Manual Book Peminjam juga tampil otomatis di halaman Tentang (About)."
                    icon="book"
                />

                <DashboardMetricGrid
                    alignActionsOnMobile
                    mobileToolbarRows
                    actions={
                        <button
                            type="button"
                            onClick={openCreate}
                            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-semibold text-white transition hover:bg-primary-600"
                        >
                            <Icon name="plus" size={17} />
                            Tambah Manual Book
                        </button>
                    }
                    metrics={[
                        {
                            label: 'Total Panduan',
                            value: books.length,
                            icon: 'book',
                        },
                        {
                            label: 'Peminjam',
                            value: borrowerCount,
                            icon: 'user',
                        },
                        {
                            label: 'Pengelola',
                            value: managerCount,
                            icon: 'settings',
                        },
                        {
                            label: 'Admin',
                            value: adminCount,
                            icon: 'shield-check',
                        },
                    ]}
                />

                {error && !editorOpen && (
                    <p
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                        {error}
                    </p>
                )}

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div className="border-b border-neutral-100 p-5">
                        <h2 className="text-lg font-bold text-neutral-900">
                            Daftar Manual Book
                        </h2>
                        <p className="mt-1 text-xs text-neutral-500">
                            Role Peminjam tampil di halaman About & dashboard
                            Peminjam. Pengelola hanya di dashboard Pengelola.
                            Admin melihat ketiganya.
                        </p>
                    </div>

                    {loading ? (
                        <p className="p-10 text-center text-sm text-neutral-500">
                            Memuat manual book...
                        </p>
                    ) : books.length === 0 ? (
                        <p className="p-10 text-center text-sm text-neutral-500">
                            Belum ada manual book. Klik{' '}
                            <strong>Tambah Manual Book</strong> untuk membuat
                            panduan pertama.
                        </p>
                    ) : viewMode === 'card' ? (
                        <div
                            className={`grid gap-5 p-5 ${getAdaptiveAssetGridClass(books.length)}`}
                        >
                            {books.map((book) => (
                                <article
                                    key={book.id}
                                    className={`flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:border-primary-200 hover:shadow-md ${getAdaptiveAssetCardClass(books.length)}`}
                                >
                                    <div className="relative h-44 bg-neutral-100">
                                        <FallbackImage
                                            src={book.displayCover}
                                            fallback="content"
                                            alt={book.title}
                                            className="h-full w-full object-cover"
                                        />
                                        <span className="absolute top-3 left-3 rounded-full bg-primary-500 px-2.5 py-1 text-[10px] font-bold uppercase text-white shadow">
                                            {roleLabels[book.role]}
                                        </span>
                                        <span
                                            className={`absolute top-3 right-3 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                                                book.isPublished
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : 'bg-neutral-100 text-neutral-600'
                                            }`}
                                        >
                                            {book.isPublished ? 'Publik' : 'Draf'}
                                        </span>
                                    </div>
                                    <div className="flex flex-1 flex-col p-4">
                                        <h3 className="text-base font-bold text-neutral-900">
                                            {book.title}
                                        </h3>
                                        <p className="mt-1 line-clamp-2 text-xs text-neutral-500">
                                            {book.summary}
                                        </p>
                                        <div className="mt-4 flex items-center gap-2 pt-3 border-t border-neutral-100">
                                            {book.displayDoc && (
                                                <a
                                                    href={book.displayDoc}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-primary-200 bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700 hover:bg-primary-100"
                                                >
                                                    <Icon name="download" size={14} />
                                                    Buka File
                                                </a>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => openEdit(book)}
                                                className="inline-flex items-center justify-center rounded-xl border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                                            >
                                                <Icon name="pencil" size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setDeleteTarget(book)}
                                                className="inline-flex items-center justify-center rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                                            >
                                                <Icon name="trash-2" size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[820px] text-left text-sm">
                                <thead className="bg-neutral-50 text-xs text-neutral-500">
                                    <tr>
                                        <th className="px-5 py-3 font-semibold">
                                            Sampul & Judul
                                        </th>
                                        <th className="px-5 py-3 font-semibold">
                                            Role
                                        </th>
                                        <th className="px-5 py-3 font-semibold">
                                            Dokumentasi
                                        </th>
                                        <th className="px-5 py-3 font-semibold">
                                            Status
                                        </th>
                                        <th className="px-5 py-3 text-right font-semibold">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-neutral-100">
                                    {books.map((book) => (
                                        <tr key={book.id}>
                                            <td className="px-5 py-3">
                                                <div className="flex items-center gap-3">
                                                    <FallbackImage
                                                        src={book.displayCover}
                                                        fallback="content"
                                                        alt={book.title}
                                                        className="size-12 shrink-0 rounded-xl object-cover ring-1 ring-neutral-200"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="font-semibold text-neutral-900">
                                                            {book.title}
                                                        </p>
                                                        <p className="line-clamp-1 text-xs text-neutral-500">
                                                            {book.summary}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-5 py-3">
                                                <span className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700">
                                                    {roleLabels[book.role]}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3 text-xs">
                                                {book.displayDoc ? (
                                                    <a
                                                        href={book.displayDoc}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="inline-flex items-center gap-1.5 font-semibold text-primary-600 hover:underline"
                                                    >
                                                        <Icon
                                                            name="file-text"
                                                            size={14}
                                                        />
                                                        {book.docFile
                                                            ? book.docFileName ||
                                                              'File dokumen'
                                                            : 'URL dokumen'}
                                                    </a>
                                                ) : (
                                                    '-'
                                                )}
                                            </td>
                                            <td className="px-5 py-3 text-xs">
                                                <span
                                                    className={`rounded-full px-2.5 py-1 font-semibold ${
                                                        book.isPublished
                                                            ? 'bg-emerald-50 text-emerald-700'
                                                            : 'bg-neutral-100 text-neutral-600'
                                                    }`}
                                                >
                                                    {book.isPublished
                                                        ? 'Publik'
                                                        : 'Draf'}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3 text-right">
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openEdit(book)
                                                        }
                                                        className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setDeleteTarget(book)
                                                        }
                                                        className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                                                    >
                                                        Hapus
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>

            {editorOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) closeEditor();
                    }}
                >
                    <form
                        onSubmit={handleSubmit}
                        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                    >
                        <header className="flex items-center justify-between gap-3 border-b border-neutral-100 px-6 py-4">
                            <div>
                                <h2 className="text-lg font-bold text-neutral-900">
                                    {editingBook
                                        ? 'Edit Manual Book'
                                        : 'Tambah Manual Book'}
                                </h2>
                                <p className="mt-0.5 text-xs text-neutral-500">
                                    Lengkapi gambar sampul, judul, ringkasan,
                                    deskripsi, dan file dokumentasi.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeEditor}
                                aria-label="Tutup form"
                                className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100"
                            >
                                <Icon name="x" size={18} />
                            </button>
                        </header>

                        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
                            {error && (
                                <p
                                    role="alert"
                                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                                >
                                    {error}
                                </p>
                            )}

                            {/* Cover Image (File & URL via reusable modal) */}
                            <div className="space-y-2">
                                <p className="text-sm font-semibold text-neutral-900">
                                    Gambar Sampul (File / URL)
                                </p>
                                <ImageUrlInputList
                                    value={
                                        form.coverImageUrl
                                            ? [form.coverImageUrl]
                                            : []
                                    }
                                    max={1}
                                    label="Upload Gambar Sampul"
                                    files={coverFile ? [coverFile] : []}
                                    fileCount={coverFile ? 1 : 0}
                                    fileMultiple={false}
                                    fileAccept="image/jpeg,image/png,image/webp"
                                    onFilesSelected={(files) => {
                                        const picked = files[0];
                                        if (picked) {
                                            setCoverFile(picked);
                                            setRemoveCover(false);
                                        }
                                    }}
                                    onRemoveFile={() => {
                                        setCoverFile(null);
                                        setRemoveCover(true);
                                    }}
                                    onChange={(urls) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            coverImageUrl: urls[0] ?? '',
                                        }))
                                    }
                                />
                                {!coverFile &&
                                    !removeCover &&
                                    editingBook?.coverImage && (
                                        <div className="flex items-center gap-3 rounded-xl border border-neutral-200 p-2.5 text-xs">
                                            <FallbackImage
                                                src={editingBook.coverImage}
                                                fallback="content"
                                                alt="Sampul tersimpan"
                                                className="size-12 rounded-lg object-cover"
                                            />
                                            <span className="flex-1 text-neutral-600">
                                                Sampul file saat ini tersimpan.
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setRemoveCover(true)
                                                }
                                                className="font-semibold text-red-600 hover:underline"
                                            >
                                                Hapus
                                            </button>
                                        </div>
                                    )}
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <label className="space-y-1.5 sm:col-span-2">
                                    <span className="text-sm font-semibold text-neutral-700">
                                        Judul Manual Book *
                                    </span>
                                    <input
                                        required
                                        value={form.title}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                title: e.target.value,
                                            }))
                                        }
                                        placeholder="Contoh: Panduan Peminjam FAMS"
                                        className={inputClass}
                                    />
                                </label>

                                <label className="space-y-1.5">
                                    <span className="text-sm font-semibold text-neutral-700">
                                        Target Role *
                                    </span>
                                    <select
                                        value={form.role}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                role: e.target
                                                    .value as ManualBookRole,
                                            }))
                                        }
                                        className={inputClass}
                                    >
                                        <option value="peminjam">
                                            Peminjam (About & Dashboard)
                                        </option>
                                        <option value="pengelola">
                                            Pengelola (Dashboard)
                                        </option>
                                        <option value="admin">
                                            Admin (Dashboard)
                                        </option>
                                    </select>
                                </label>

                                <label className="space-y-1.5">
                                    <span className="text-sm font-semibold text-neutral-700">
                                        Urutan Tampil
                                    </span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={9999}
                                        value={form.sortOrder}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                sortOrder: e.target.value,
                                            }))
                                        }
                                        className={inputClass}
                                    />
                                </label>
                            </div>

                            <label className="block space-y-1.5">
                                <span className="text-sm font-semibold text-neutral-700">
                                    Ringkasan *
                                </span>
                                <input
                                    required
                                    value={form.summary}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            summary: e.target.value,
                                        }))
                                    }
                                    placeholder="Ringkasan singkat isi buku panduan"
                                    className={inputClass}
                                />
                            </label>

                            <label className="block space-y-1.5">
                                <span className="text-sm font-semibold text-neutral-700">
                                    Deskripsi Lengkap *
                                </span>
                                <textarea
                                    required
                                    rows={4}
                                    value={form.description}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            description: e.target.value,
                                        }))
                                    }
                                    placeholder="Jelaskan cakupan materi di dalam buku panduan ini..."
                                    className={inputClass}
                                />
                            </label>

                            {/* File Dokumentasi (File atau URL) */}
                            <div className="space-y-3 rounded-xl border border-neutral-200 p-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-sm font-semibold text-neutral-900">
                                        File Dokumentasi (Wajib File atau URL) *
                                    </p>
                                    <div className="flex gap-1 rounded-lg bg-neutral-100 p-1">
                                        <button
                                            type="button"
                                            onClick={() => setDocMode('file')}
                                            className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                                docMode === 'file'
                                                    ? 'bg-primary-500 text-white'
                                                    : 'text-neutral-600'
                                            }`}
                                        >
                                            Via File
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setDocMode('url')}
                                            className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                                docMode === 'url'
                                                    ? 'bg-primary-500 text-white'
                                                    : 'text-neutral-600'
                                            }`}
                                        >
                                            Via URL
                                        </button>
                                    </div>
                                </div>

                                {docMode === 'file' ? (
                                    <div className="space-y-2">
                                        <input
                                            type="file"
                                            accept=".pdf,.md,.txt,.doc,.docx"
                                            onChange={(e) => {
                                                const picked =
                                                    e.target.files?.[0] ?? null;
                                                setDocFile(picked);
                                                if (picked) setRemoveDoc(false);
                                            }}
                                            className="block w-full text-xs text-neutral-600 file:mr-3 file:rounded-lg file:border-0 file:bg-primary-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-primary-700"
                                        />
                                        <p className="text-[11px] text-neutral-500">
                                            Format: PDF, MD, TXT, DOC, atau DOCX
                                            (maks. 25 MB).
                                        </p>
                                        {!docFile &&
                                            !removeDoc &&
                                            editingBook?.docFile && (
                                                <div className="flex items-center justify-between rounded-lg bg-neutral-50 px-3 py-2 text-xs">
                                                    <span className="truncate text-neutral-700">
                                                        File saat ini:{' '}
                                                        {editingBook.docFileName ||
                                                            editingBook.docFile}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setRemoveDoc(true)
                                                        }
                                                        className="font-semibold text-red-600 hover:underline"
                                                    >
                                                        Hapus
                                                    </button>
                                                </div>
                                            )}
                                    </div>
                                ) : (
                                    <input
                                        type="url"
                                        value={form.docUrl}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                docUrl: e.target.value,
                                            }))
                                        }
                                        placeholder="https://drive.google.com/... atau tautan PDF HTTPS"
                                        className={inputClass}
                                    />
                                )}
                            </div>

                            <label className="flex items-center gap-2.5 text-sm font-medium text-neutral-700">
                                <input
                                    type="checkbox"
                                    checked={form.isPublished}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            isPublished: e.target.checked,
                                        }))
                                    }
                                    className="size-4 accent-primary-500"
                                />
                                Publikasikan (tampilkan sesuai target role)
                            </label>
                        </div>

                        <footer className="flex justify-end gap-2 border-t border-neutral-100 px-6 py-4">
                            <button
                                type="button"
                                disabled={saving}
                                onClick={closeEditor}
                                className="rounded-xl border border-neutral-200 px-4 py-2.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="rounded-xl bg-primary-500 px-5 py-2.5 text-xs font-semibold text-white hover:bg-primary-600 disabled:opacity-50"
                            >
                                {saving
                                    ? 'Menyimpan...'
                                    : editingBook
                                      ? 'Simpan Perubahan'
                                      : 'Simpan Manual Book'}
                            </button>
                        </footer>
                    </form>
                </div>
            )}

            {deleteTarget && (
                <div
                    className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setDeleteTarget(null);
                        }
                    }}
                >
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
                        <h3 className="text-base font-bold text-neutral-900">
                            Hapus Manual Book?
                        </h3>
                        <p className="mt-2 text-sm text-neutral-600">
                            Manual book <strong>{deleteTarget.title}</strong>{' '}
                            akan dihapus permanen.
                        </p>
                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => setDeleteTarget(null)}
                                className="rounded-xl border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-700"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => void handleDelete()}
                                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                                {saving ? 'Menghapus...' : 'Ya, Hapus'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}
