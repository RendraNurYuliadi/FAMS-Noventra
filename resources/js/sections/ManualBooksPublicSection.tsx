'use client';

import { useEffect, useState } from 'react';
import FallbackImage from '../components/FallbackImage';
import Icon from '../components/Icon';
import SectionHeading from '../components/SectionHeading';

type PublicManualBook = {
    id: string;
    title: string;
    summary: string;
    description: string;
    displayCover: string;
    displayDoc: string;
    docFileName: string;
};

export default function ManualBooksPublicSection() {
    const [books, setBooks] = useState<PublicManualBook[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        fetch('/api/manual-books?scope=public', { cache: 'no-store' })
            .then(async (res) => {
                if (!res.ok) return null;
                return (await res.json()) as {
                    manualBooks?: PublicManualBook[];
                };
            })
            .then((result) => {
                if (active && Array.isArray(result?.manualBooks)) {
                    setBooks(result.manualBooks);
                }
            })
            .catch(() => {})
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    if (loading || books.length === 0) return null;

    return (
        <section
            id="manual-book"
            className="landing-section relative bg-surface-primary px-space-lg py-space-section lg:px-space-2xl"
        >
            <div className="mx-auto max-w-7xl">
                <SectionHeading
                    title="Manual Book Peminjam"
                    description="Unduh panduan resmi untuk membantu Anda mencari aset, mengajukan peminjaman, hingga proses pengembalian."
                    centered={false}
                    landingBadge
                    badgeLabel="Panduan Pengguna"
                />

                <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {books.map((book) => (
                        <article
                            key={book.id}
                            className="flex flex-col overflow-hidden rounded-3xl border border-border-default bg-surface-primary shadow-sm transition hover:-translate-y-1 hover:border-primary-300 hover:shadow-lg"
                        >
                            <div className="relative h-48 bg-neutral-100">
                                <FallbackImage
                                    src={book.displayCover}
                                    fallback="content"
                                    alt={book.title}
                                    className="h-full w-full object-cover"
                                />
                                <span className="absolute top-3 left-3 rounded-full bg-primary-500 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                                    Peminjam
                                </span>
                            </div>
                            <div className="flex flex-1 flex-col p-6">
                                <h3 className="text-lg font-bold text-text-primary">
                                    {book.title}
                                </h3>
                                <p className="mt-2 text-sm font-medium text-text-primary/80">
                                    {book.summary}
                                </p>
                                <p className="mt-2 text-sm leading-6 text-text-secondary">
                                    {book.description}
                                </p>
                                {book.displayDoc && (
                                    <a
                                        href={book.displayDoc}
                                        target="_blank"
                                        rel="noreferrer"
                                        download={book.docFileName || undefined}
                                        className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-600"
                                    >
                                        <Icon name="download" size={16} />
                                        Unduh Panduan
                                    </a>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
