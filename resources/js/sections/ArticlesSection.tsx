import { useEffect, useState } from 'react';
import SectionHeading from '../components/SectionHeading';
import Pagination from '../components/Pagination';
import LandingArticleCard from '../components/landing/LandingArticleCard';
import LandingArticleModal from '../components/landing/LandingArticleModal';
import {
    managementErrorMessage,
    managementRequest,
} from '../lib/management-client';
import type { LandingArticle } from '../types/landing-content';

export default function ArticlesSection() {
    const [articles, setArticles] = useState<LandingArticle[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [page, setPage] = useState(1);
    const [selectedArticle, setSelectedArticle] =
        useState<LandingArticle | null>(null);

    const pageSize = 3;
    const total = articles.length;
    const totalPages = Math.ceil(total / pageSize);
    const visibleArticles = articles.slice(
        (page - 1) * pageSize,
        page * pageSize,
    );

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
                            title="Memahami pengelolaan aset lebih jauh."
                            description="Materi edukasi seputar pengelolaan dan pemanfaatan fasilitas fakultas."
                            centered={false}
                            landingBadge
                        />
                    </div>

                    <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:mt-16 lg:grid-cols-3">
                        {visibleArticles.map((article, index) => {
                            return (
                                <LandingArticleCard
                                    key={article.id}
                                    article={article}
                                    number={(page - 1) * pageSize + index + 1}
                                    onClick={() =>
                                        setSelectedArticle(article)
                                    }
                                />
                            );
                        })}
                    </div>

                    {!articles.length && (
                        <div className="mt-8 rounded-2xl border border-orange-100 bg-white/80 p-8 text-center">
                            <p className="text-sm text-gray-600">
                                {loading
                                    ? 'Memuat artikel...'
                                    : loadError
                                      ? `Artikel belum dapat dimuat: ${loadError}`
                                      : 'Belum ada artikel yang dipublikasikan.'}
                            </p>
                        </div>
                    )}

                    <div className="mt-space-2xl">
                        <Pagination
                            page={page}
                            totalPages={totalPages}
                            onChange={setPage}
                        />
                    </div>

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
