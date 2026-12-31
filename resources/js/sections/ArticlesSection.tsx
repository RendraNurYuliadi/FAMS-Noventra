'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import SectionHeading from '../components/SectionHeading';
import Pagination from '../components/Pagination';
import Icon from '../components/Icon';
import LandingArticleCard from '../components/landing/LandingArticleCard';
import LandingArticleModal from '../components/landing/LandingArticleModal';
import {
    managementErrorMessage,
    managementRequest,
} from '../lib/management-client';
import type { LandingArticle } from '../types/landing-content';

function useVisibleCount() {
    const [visibleCount, setVisibleCount] = useState(3);

    useEffect(() => {
        const update = () => {
            if (window.innerWidth < 640) {
                setVisibleCount(1);
            } else if (window.innerWidth < 1024) {
                setVisibleCount(2);
            } else {
                setVisibleCount(3);
            }
        };
        update();
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, []);

    return visibleCount;
}

export default function ArticlesSection({
    preview = false,
}: {
    preview?: boolean;
}) {
    const [articles, setArticles] = useState<LandingArticle[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('Semua kategori');
    const [selectedArticle, setSelectedArticle] =
        useState<LandingArticle | null>(null);
    const [isPaused, setIsPaused] = useState(false);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isTransitioning, setIsTransitioning] = useState(true);
    const visibleCount = useVisibleCount();

    const pageSize = preview ? 3 : 9;
    const categories = useMemo(
        () => [...new Set(articles.map((article) => article.category))].sort(),
        [articles],
    );
    const filteredArticles = useMemo(() => {
        const query = search.trim().toLocaleLowerCase('id-ID');
        return articles.filter((article) => {
            const matchesCategory =
                category === 'Semua kategori' ||
                article.category === category;
            const searchableText = [
                article.title,
                article.category,
                article.excerpt,
                article.content,
                ...(article.tags ?? []),
            ]
                .join(' ')
                .toLocaleLowerCase('id-ID');
            return matchesCategory && searchableText.includes(query);
        });
    }, [articles, category, search]);
    const totalPages = Math.ceil(filteredArticles.length / pageSize);
    const visibleArticles = filteredArticles.slice(
        (page - 1) * pageSize,
        page * pageSize,
    );
    const totalPreview = filteredArticles.length;
    const canSlide = preview && totalPreview > visibleCount;

    const handleNext = useCallback(() => {
        if (!canSlide) return;
        setIsTransitioning(true);
        setCurrentIndex((prev) => prev + 1);
    }, [canSlide]);

    const handlePrev = useCallback(() => {
        if (!canSlide) return;
        if (currentIndex === 0) {
            setIsTransitioning(false);
            setCurrentIndex(totalPreview);
            window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => {
                    setIsTransitioning(true);
                    setCurrentIndex(totalPreview - 1);
                });
            });
            return;
        }
        setIsTransitioning(true);
        setCurrentIndex((prev) => prev - 1);
    }, [canSlide, currentIndex, totalPreview]);

    useEffect(() => {
        if (!canSlide || isPaused || selectedArticle) return;
        const timer = window.setInterval(handleNext, 4500);
        return () => window.clearInterval(timer);
    }, [canSlide, isPaused, selectedArticle, handleNext]);

    const handleTransitionEnd = () => {
        if (!canSlide) return;
        if (currentIndex >= totalPreview) {
            setIsTransitioning(false);
            setCurrentIndex(currentIndex % totalPreview);
        }
    };

    useEffect(() => {
        if (!isTransitioning) {
            const raf = window.requestAnimationFrame(() => {
                setIsTransitioning(true);
            });
            return () => window.cancelAnimationFrame(raf);
        }
    }, [isTransitioning]);

    const loopArticles = canSlide
        ? [...filteredArticles, ...filteredArticles.slice(0, visibleCount)]
        : filteredArticles;
    const stepPercent = 100 / visibleCount;

    useEffect(() => {
        setPage(1);
    }, [search, category]);

    useEffect(() => {
        let current = true;
        managementRequest<{ articles: LandingArticle[] }>(
            '/api/landing/articles',
        )
            .then((result) => {
                if (!current) return;
                setArticles(result.articles);
                setLoadError('');
            })
            .catch((error: unknown) => {
                if (current) setLoadError(managementErrorMessage(error));
            })
            .finally(() => {
                if (current) setLoading(false);
            });

        return () => {
            current = false;
        };
    }, []);

    return (
        <>
            <section
                id="artikel"
                className="landing-section relative overflow-hidden bg-[var(--palette-surface-subtle)] px-space-lg py-space-section-sm sm:py-space-section lg:px-space-2xl lg:py-space-section-lg"
            >
                <div className="pointer-events-none absolute -top-32 -right-32 size-[420px] rounded-full bg-orange-200/30 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-40 -left-32 size-[420px] rounded-full bg-white/80 blur-3xl" />

                <div className="relative mx-auto max-w-7xl">
                    <div className="flex flex-col gap-space-xl sm:flex-row sm:items-end sm:justify-between">
                        <SectionHeading
                            title={
                                preview
                                    ? 'Wawasan pengelolaan aset.'
                                    : 'Artikel dan wawasan FAMS.'
                            }
                            description={
                                preview
                                    ? 'Baca pilihan artikel seputar pengelolaan dan pemanfaatan fasilitas.'
                                    : 'Cari artikel dan saring berdasarkan kategori untuk menemukan informasi yang dibutuhkan.'
                            }
                            centered={false}
                            landingBadge
                            badgeLabel="Artikel"
                        />
                    </div>

                    {!preview && (
                        <div className="mt-8 grid gap-3 rounded-2xl border border-orange-100 bg-white p-4 sm:grid-cols-[1fr_240px_auto]">
                            <label className="sr-only" htmlFor="landing-article-search">
                                Cari artikel
                            </label>
                            <input
                                id="landing-article-search"
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Cari judul, isi, atau tag..."
                                className="h-11 min-w-0 rounded-xl border border-neutral-200 bg-neutral-50 px-4 text-sm outline-none focus:border-primary-400 focus:bg-white focus:ring-2 focus:ring-primary-100"
                            />
                            <label className="sr-only" htmlFor="landing-article-category">
                                Filter kategori artikel
                            </label>
                            <select
                                id="landing-article-category"
                                value={category}
                                onChange={(event) => setCategory(event.target.value)}
                                className="h-11 rounded-xl border border-neutral-200 bg-neutral-50 px-4 text-sm outline-none focus:border-primary-400 focus:bg-white"
                            >
                                <option>Semua kategori</option>
                                {categories.map((item) => (
                                    <option key={item}>{item}</option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    setCategory('Semua kategori');
                                }}
                                disabled={!search && category === 'Semua kategori'}
                                className="h-11 rounded-xl border border-neutral-200 px-4 text-sm font-semibold text-neutral-600 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Hapus filter
                            </button>
                        </div>
                    )}

                    {preview ? (
                        filteredArticles.length > 0 && (
                            <div
                                className="relative mt-8 lg:mt-10"
                                onMouseEnter={() => setIsPaused(true)}
                                onMouseLeave={() => setIsPaused(false)}
                            >
                                {canSlide && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={handlePrev}
                                            aria-label="Artikel sebelumnya"
                                            className="absolute top-1/2 -left-2 z-20 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-orange-200/80 bg-white/95 text-neutral-700 shadow-md backdrop-blur-sm transition hover:scale-105 hover:border-primary-400 hover:bg-primary-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 sm:-left-5"
                                        >
                                            <Icon name="chevron-left" size={20} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleNext}
                                            aria-label="Artikel berikutnya"
                                            className="absolute top-1/2 -right-2 z-20 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-orange-200/80 bg-white/95 text-neutral-700 shadow-md backdrop-blur-sm transition hover:scale-105 hover:border-primary-400 hover:bg-primary-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 sm:-right-5"
                                        >
                                            <Icon name="chevron-right" size={20} />
                                        </button>
                                    </>
                                )}

                                <div className="overflow-hidden px-1 py-4">
                                    <div
                                        onTransitionEnd={handleTransitionEnd}
                                        className={`flex ${
                                            isTransitioning
                                                ? 'transition-transform duration-700 ease-in-out'
                                                : ''
                                        }`}
                                        style={{
                                            transform: `translateX(-${currentIndex * stepPercent}%)`,
                                        }}
                                    >
                                        {loopArticles.map((article, idx) => (
                                            <div
                                                key={`${article.id}-${idx}`}
                                                className="shrink-0 px-2.5"
                                                style={{ width: `${stepPercent}%` }}
                                            >
                                                <div className="h-full">
                                                    <LandingArticleCard
                                                        article={article}
                                                        number={(idx % totalPreview) + 1}
                                                        onClick={() =>
                                                            setSelectedArticle(article)
                                                        }
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )
                    ) : (
                        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:mt-10 lg:grid-cols-3">
                            {visibleArticles.map((article, index) => (
                                <LandingArticleCard
                                    key={article.id}
                                    article={article}
                                    number={
                                        (page - 1) * pageSize + index + 1
                                    }
                                    onClick={() =>
                                        setSelectedArticle(article)
                                    }
                                />
                            ))}
                        </div>
                    )}

                    {!filteredArticles.length && (
                        <div className="mt-8 rounded-2xl border border-orange-100 bg-white/80 p-8 text-center">
                            <p className="text-sm text-gray-600">
                                {loading
                                    ? 'Memuat artikel...'
                                    : loadError
                                      ? `Artikel belum dapat dimuat: ${loadError}`
                                      : search || category !== 'Semua kategori'
                                        ? 'Tidak ada artikel yang cocok dengan pencarian atau kategori.'
                                        : 'Belum ada artikel yang dipublikasikan.'}
                            </p>
                        </div>
                    )}

                    {!preview && totalPages > 1 && (
                      <div className="mt-space-2xl">
                        <Pagination
                            page={page}
                            totalPages={totalPages}
                            onChange={setPage}
                        />
                      </div>
                    )}

                    {preview && (
                        <div className="mt-space-2xl flex justify-center">
                            <a
                                href="/artikel"
                                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary-500 px-5 text-sm font-semibold text-white transition hover:bg-primary-600"
                            >
                                Lihat semua artikel
                                <span aria-hidden="true">→</span>
                            </a>
                        </div>
                    )}

                    {loadError && articles.length > 0 && (
                        <p
                            role="status"
                            className="mt-5 text-center text-caption text-gray-500"
                        >
                            Sebagian konten tidak dapat diperbarui saat ini.
                        </p>
                    )}
                </div>
            </section>

            {selectedArticle && (
                <LandingArticleModal
                    article={selectedArticle}
                    onClose={() => setSelectedArticle(null)}
                />
            )}
        </>
    );
}
