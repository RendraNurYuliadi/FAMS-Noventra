'use client';

import { useEffect, useState } from 'react';
import { Head, Link, usePage } from '@/lib/next-compat';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import DashboardPageBanner from '../../components/dashboard/DashboardPageBanner';
import FallbackImage from '../../components/FallbackImage';
import Icon, { type IconName } from '../../components/Icon';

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
                            ? 'Unduh atau kelola panduan penggunaan untuk seluruh role (Admin, Pengelola, dan Peminjam).'
                            : 'Unduh panduan penggunaan sesuai role Anda.'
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

                <div className="grid gap-5 lg:grid-cols-3">
                    {sourceBooks.map((manualBook) => {
                        const meta = roleMeta[manualBook.role];
                        return (
                            <article
                                key={manualBook.id}
                                className="group flex min-h-[320px] flex-col overflow-hidden rounded-2xl border border-primary-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                            >
                                {manualBook.displayCover && (
                                    <div className="h-44 overflow-hidden bg-neutral-100">
                                        <FallbackImage
                                            src={manualBook.displayCover}
                                            fallback="content"
                                            alt={manualBook.title}
                                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                        />
                                    </div>
                                )}
                                <div className="flex flex-1 flex-col p-6">
                                    <div className="flex items-start justify-between gap-3">
                                        {!manualBook.displayCover && (
                                            <span className="flex size-14 items-center justify-center rounded-2xl border border-primary-200 bg-primary-50 text-primary-700">
                                                <Icon
                                                    name={meta.icon}
                                                    size={24}
                                                />
                                            </span>
                                        )}
                                        <span className="rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-primary-700">
                                            {meta.label}
                                        </span>
                                    </div>

                                    <h2 className="mt-4 text-xl font-bold text-neutral-950">
                                        {manualBook.title}
                                    </h2>
                                    <p className="mt-2 text-sm font-medium text-neutral-700">
                                        {manualBook.summary}
                                    </p>
                                    <p className="mt-2 text-sm leading-6 text-neutral-600">
                                        {manualBook.description}
                                    </p>

                                    <a
                                        href={manualBook.displayDoc}
                                        target="_blank"
                                        rel="noreferrer"
                                        download={manualBook.docFileName || undefined}
                                        className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-primary-600 bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700"
                                    >
                                        <Icon name="download" size={17} />
                                        Unduh Manual Book
                                    </a>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </div>
        </DashboardLayout>
    );
}
