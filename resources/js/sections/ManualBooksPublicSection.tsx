'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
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
    const [selectedBook, setSelectedBook] = useState<PublicManualBook | null>(
        null,
    );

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

    useEffect(() => {
        if (loading || books.length === 0) return;
        if (window.location.hash !== '#manual-book') return;
        const target = document.getElementById('manual-book');
        if (!target) return;
        window.requestAnimationFrame(() => {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    }, [loading, books.length]);

    if (loading || books.length === 0) return null;

    return (
        <section
            id="manual-book"
            className="landing-section relative bg-surface-primary px-space-lg py-space-section lg:px-space-2xl"
        >
            <div className="mx-auto max-w-7xl">
                <SectionHeading
                    title="Manual Book Peminjam"
                    description="Klik buku panduan untuk membaca deskripsi lengkap dan mengunduh dokumentasinya."
                    centered={false}
                    landingBadge
                    badgeLabel="Panduan Pengguna"
                />

                <div className="mt-10 grid grid-cols-2 gap-5 lg:grid-cols-3">
                    {books.map((book) => (
                        <button
                            key={book.id}
                            type="button"
                            onClick={() => setSelectedBook(book)}
                            className="mobile-compact-card group flex h-full w-full min-w-0 flex-col overflow-hidden rounded-3xl border border-border-default bg-surface-primary text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-primary-300 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                        >
                            <div className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-100">
                                <FallbackImage
                                    src={book.displayCover}
                                    fallback="content"
                                    alt={book.title}
                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                />
                                <span className="absolute top-3 left-3 rounded-full bg-primary-500 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                                    Peminjam
                                </span>
                            </div>
                            <div className="flex flex-1 flex-col p-5">
                                <h3 className="line-clamp-2 min-h-[3.25rem] text-base font-bold leading-snug text-text-primary sm:text-lg">
                                    {book.title}
                                </h3>
                                <p className="mt-2 line-clamp-2 flex-1 text-xs leading-5 text-text-secondary sm:text-sm sm:leading-6">
                                    {book.summary}
                                </p>
                                <span className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 py-2.5 text-xs font-semibold text-white transition group-hover:bg-primary-600 sm:text-sm">
                                    Lihat Detail
                                    <Icon name="arrow-right" size={15} />
                                </span>
                            </div>
                        </button>
                    ))}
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
                                        Peminjam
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
                                        <FallbackImage
                                            src={selectedBook.displayCover}
                                            fallback="content"
                                            alt={selectedBook.title}
                                            className="h-full w-full object-cover"
                                        />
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
                                        Unduh Panduan
                                    </a>
                                )}
                            </footer>
                        </section>
                    </div>,
                    document.body,
                )}
        </section>
    );
}
