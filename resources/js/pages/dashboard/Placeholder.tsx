'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, Link, usePage } from '@/lib/next-compat';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import DashboardPageBanner from '../../components/dashboard/DashboardPageBanner';
import FallbackImage from '../../components/FallbackImage';
import Icon, { type IconName } from '../../components/Icon';
import {
    getAdaptiveAssetCardClass,
    getAdaptiveAssetGridClass,
} from '../../lib/asset-grid';

type PlaceholderProps = {
    title: string;
};

type ManualBookItem = {
    id: string;
    role: 'admin' | 'pengelola' | 'peminjam';
    title: string;
    summary: string;
    description: string;
    displayCover?: string;
    displayDoc: string;
    docFileName?: string;
};

const roleMeta: Record<
    ManualBookItem['role'],
    { label: string; icon: IconName }
> = {
    admin: { label: 'Administrator', icon: 'shield-check' },
    pengelola: { label: 'Pengelola', icon: 'settings' },
    peminjam: { label: 'Peminjam', icon: 'user' },
};

const fallbackManualBooks: ManualBookItem[] = [
    {
        id: 'static-admin',
        role: 'admin',
        title: 'Manual Book Admin',
        summary: 'Panduan lengkap pengelolaan sistem untuk Administrator.',
        description:
            'Panduan lengkap pengelolaan data induk, pengguna, aset, transaksi, konten, dan laporan.',
        displayDoc: '/docs/fams-admin-guide.md',
        docFileName: 'Manual-Book-Admin-FAMS.md',
    },
    {
        id: 'static-pengelola',
        role: 'pengelola',
        title: 'Manual Book Pengelola',
        summary: 'Panduan operasional aset dan transaksi untuk Pengelola.',
        description:
            'Panduan operasional aset, persetujuan peminjaman, pengembalian, dan pemeliharaan.',
        displayDoc: '/docs/fams-manager-guide.md',
        docFileName: 'Manual-Book-Pengelola-FAMS.md',
    },
    {
        id: 'static-peminjam',
        role: 'peminjam',
        title: 'Manual Book Peminjam',
        summary: 'Panduan mencari aset dan mengajukan peminjaman.',
        description:
            'Panduan mencari aset, mengajukan peminjaman, memantau status, pengembalian, dan pelaporan.',
        displayDoc: '/docs/fams-borrower-guide.md',
        docFileName: 'Manual-Book-Peminjam-FAMS.md',
    },
];

export default function Placeholder({ title }: PlaceholderProps) {
    const { auth } = usePage<{
        auth: {
            user: {
                role?: 'admin' | 'pengelola' | 'peminjam';
            } | null;
        };
    }>().props;
    const role = auth.user?.role ?? 'peminjam';
    const [books, setBooks] = useState<ManualBookItem[]>([]);
    const [loaded, setLoaded] = useState(false);
    const [selectedBook, setSelectedBook] = useState<ManualBookItem | null>(
        null,
    );

    useEffect(() => {
        let active = true;
        fetch('/api/manual-books', { cache: 'no-store' })
            .then(async (res) => {
                if (!res.ok) return null;
                return (await res.json()) as { manualBooks?: ManualBookItem[] };
            })
            .then((result) => {
                if (active && Array.isArray(result?.manualBooks)) {
                    setBooks(result.manualBooks);
                }
            })
            .catch(() => {})
            .finally(() => {
                if (active) setLoaded(true);
            });
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (!selectedBook) return;
        const previousOverflow = document.body.style.overflow;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setSelectedBook(null);
        };
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [selectedBook]);

    const sourceBooks =
        loaded && books.length > 0
            ? books
            : fallbackManualBooks.filter((item) =>
                  role === 'admin' ? true : item.role === role,
              );

    return (
        <DashboardLayout>
            <Head title={`${title || 'Manual Book'} | FAMS`} />

            <div className="space-y-6 pb-8">
                <DashboardPageBanner
                    icon="book"
                    eyebrow="Panduan Pengguna"
                    eyebrowAsLabel
                    title="Manual Book FAMS"
                    description={
                        role === 'admin'
                            ? 'Klik buku panduan untuk membaca deskripsi lengkap dan mengunduh dokumentasinya.'
                            : 'Klik buku panduan untuk membaca deskripsi lengkap dan mengunduhnya sesuai role Anda.'
                    }
                />

                {role === 'admin' && (
                    <div className="flex justify-end">
                        <Link
                            href="/dashboard/pengaturan/manual-book"
                            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary-500 px-4 text-xs font-semibold text-white transition hover:bg-primary-600"
                        >
                            <Icon name="settings" size={15} />
                            Kelola Manual Book
                        </Link>
                    </div>
                )}

                <div
                    className={`grid gap-5 ${getAdaptiveAssetGridClass(sourceBooks.length)}`}
                >
                    {sourceBooks.map((manualBook) => {
                        const meta = roleMeta[manualBook.role];
                        return (
                            <button
                                key={manualBook.id}
                                type="button"
                                onClick={() => setSelectedBook(manualBook)}
                                className={`group flex h-full flex-col overflow-hidden rounded-2xl border border-primary-200 bg-white text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-primary-400 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 ${getAdaptiveAssetCardClass(sourceBooks.length)}`}
                            >
                                <div className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-100">
                                    {manualBook.displayCover ? (
                                        <FallbackImage
                                            src={manualBook.displayCover}
                                            fallback="content"
                                            alt={manualBook.title}
                                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-primary-50 text-primary-600">
                                            <Icon name={meta.icon} size={48} />
                                        </div>
                                    )}
                                    <span className="absolute top-3 left-3 rounded-full bg-primary-500 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white shadow">
                                        {meta.label}
                                    </span>
                                </div>
                                <div className="flex flex-1 flex-col p-5">
                                    <h2 className="line-clamp-2 min-h-[3rem] text-base font-bold leading-snug text-neutral-900 sm:text-lg">
                                        {manualBook.title}
                                    </h2>
                                    <p className="mt-2 line-clamp-2 flex-1 text-xs leading-5 text-neutral-600 sm:text-sm sm:leading-6">
                                        {manualBook.summary}
                                    </p>
                                    <span className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 py-2.5 text-xs font-semibold text-white transition group-hover:bg-primary-600 sm:text-sm">
                                        Lihat Detail
                                        <Icon name="arrow-right" size={15} />
                                    </span>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {selectedBook &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-6"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setSelectedBook(null);
                            }
                        }}
                    >
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-label={selectedBook.title}
                            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-2xl"
                        >
                            <header className="flex items-start justify-between gap-3 border-b border-neutral-100 px-6 py-4">
                                <div className="min-w-0">
                                    <span className="inline-flex rounded-full bg-primary-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-700">
                                        {roleMeta[selectedBook.role].label}
                                    </span>
                                    <h2 className="mt-2 text-lg font-bold text-neutral-900 sm:text-xl">
                                        {selectedBook.title}
                                    </h2>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedBook(null)}
                                    aria-label="Tutup detail manual book"
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                                >
                                    <Icon name="x" size={18} />
                                </button>
                            </header>

                            <div className="min-h-0 flex-1 overflow-y-auto p-6">
                                <div className="grid gap-6 sm:grid-cols-[minmax(260px,0.9fr)_1.1fr] sm:items-stretch">
                                    <div className="aspect-[3/4] w-full overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 sm:aspect-auto sm:h-full sm:min-h-[360px]">
                                        {selectedBook.displayCover ? (
                                            <FallbackImage
                                                src={selectedBook.displayCover}
                                                fallback="content"
                                                alt={selectedBook.title}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center bg-primary-50 text-primary-600">
                                                <Icon
                                                    name={
                                                        roleMeta[
                                                            selectedBook.role
                                                        ].icon
                                                    }
                                                    size={48}
                                                />
                                            </div>
                                        )}
                                    </div>
                                    <div className="space-y-4">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wider text-primary-600">
                                                Ringkasan
                                            </p>
                                            <p className="mt-1.5 text-sm font-medium leading-6 text-neutral-800">
                                                {selectedBook.summary}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                                                Deskripsi Lengkap
                                            </p>
                                            <p className="mt-1.5 whitespace-pre-line text-sm leading-7 text-neutral-600">
                                                {selectedBook.description}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-neutral-100 px-6 py-4">
                                <button
                                    type="button"
                                    onClick={() => setSelectedBook(null)}
                                    className="rounded-xl border border-neutral-200 px-4 py-2.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                                >
                                    Tutup
                                </button>
                                {selectedBook.displayDoc && (
                                    <a
                                        href={selectedBook.displayDoc}
                                        target="_blank"
                                        rel="noreferrer"
                                        download={
                                            selectedBook.docFileName ||
                                            undefined
                                        }
                                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-primary-600"
                                    >
                                        <Icon name="download" size={16} />
                                        Unduh Manual Book
                                    </a>
                                )}
                            </footer>
                        </section>
                    </div>,
                    document.body,
                )}
        </DashboardLayout>
    );
}
