import { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import FloatingActions from '../components/FloatingActions';
import SplashScreen from '../components/SplashScreen';

import HeroSection from '../sections/HeroSection';
import OverviewSection from '../sections/OverviewSection';
import AssetCatalogSection from '../sections/AssetCatalogSection';
import ArticlesSection from '../sections/ArticlesSection';
import AboutSummarySection from '../sections/AboutSummarySection';
import BookingCalendarSection from '../sections/BookingCalendarSection';
import FAQSection from '../sections/FAQSection';
import {
    managementErrorMessage,
    managementRequest,
} from '../lib/management-client';
import type { Asset } from '../data/landing';
import type { OverviewMetrics } from '../sections/OverviewSection';
import {
    mapLandingAsset,
    type PublicCatalogResponse,
} from '../lib/landing-catalog';

function getOverviewMetrics(assets: Asset[]): OverviewMetrics {
    return {
        totalAssets: assets.length,
        borrowedAssets: assets.filter(
            (asset) => asset.status === 'Dipinjam',
        ).length,
        inspectionRequired: assets.filter(
            (asset) =>
                asset.status === 'Diproses Pengembalian' ||
                asset.condition === 'Rusak Ringan' ||
                asset.condition === 'Rusak Berat',
        ).length,
        maintenanceAssets: assets.filter(
            (asset) => asset.status === 'Maintenance',
        ).length,
    };
}

export default function Welcome() {
    const [publicCatalogAssets, setPublicCatalogAssets] = useState<Asset[] | null>(
        null,
    );
    const [publicOverviewMetrics, setPublicOverviewMetrics] =
        useState<OverviewMetrics | null>(null);
    const [publicCatalogLoading, setPublicCatalogLoading] = useState(true);
    const [publicCatalogError, setPublicCatalogError] = useState('');
    const [scrollProgress, setScrollProgress] = useState(0);

    useEffect(() => {
        let frameId = 0;

        const updateScrollProgress = () => {
            window.cancelAnimationFrame(frameId);
            frameId = window.requestAnimationFrame(() => {
                const scrollableHeight =
                    document.documentElement.scrollHeight -
                    window.innerHeight;
                const progress =
                    scrollableHeight > 0
                        ? Math.min(
                              100,
                              Math.max(
                                  0,
                                  (window.scrollY / scrollableHeight) * 100,
                              ),
                          )
                        : 0;
                setScrollProgress(progress);
            });
        };

        updateScrollProgress();
        window.addEventListener('scroll', updateScrollProgress, {
            passive: true,
        });
        window.addEventListener('resize', updateScrollProgress);

        return () => {
            window.cancelAnimationFrame(frameId);
            window.removeEventListener('scroll', updateScrollProgress);
            window.removeEventListener('resize', updateScrollProgress);
        };
    }, []);

    useEffect(() => {
        let active = true;
        setPublicCatalogAssets(null);
        setPublicOverviewMetrics(null);
        setPublicCatalogLoading(true);
        setPublicCatalogError('');

        managementRequest<PublicCatalogResponse>(
            '/api/public/assets',
            { cacheDurationMs: 0 },
        )
            .then((response) => {
                if (!Array.isArray(response.assets)) {
                    throw new Error('Data ringkasan publik tidak valid.');
                }
                if (active) {
                    const assets = response.assets.map(mapLandingAsset);
                    setPublicCatalogAssets(assets);
                    setPublicOverviewMetrics(getOverviewMetrics(assets));
                }
            })
            .catch((error: unknown) => {
                if (active) {
                    setPublicCatalogError(
                        managementErrorMessage(error),
                    );
                }
            })
            .finally(() => {
                if (active) setPublicCatalogLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        const revealTargets = document.querySelectorAll<HTMLElement>(
            'main section > div:not([class*="pointer-events-none"]), main section article, main section form, main section [class*="grid"] > button, main > footer > div',
        );

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        if (!('IntersectionObserver' in window)) {
            revealTargets.forEach((element) => {
                element.classList.add('scroll-reveal-visible');
            });
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    entry.target.classList.toggle(
                        'scroll-reveal-visible',
                        entry.isIntersecting,
                    );
                });
            },
            {
                rootMargin: '0px 0px -10% 0px',
                threshold: 0.08,
            },
        );

        revealTargets.forEach((element, index) => {
            element.classList.add('scroll-reveal');
            element.style.setProperty(
                '--scroll-reveal-delay',
                `${(index % 6) * 65}ms`,
            );
            observer.observe(element);
        });

        return () => observer.disconnect();
    }, []);

    return (
        <main className="landing-page min-h-screen overflow-x-clip bg-surface-primary text-text-primary">
            <div
                className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-1 bg-transparent"
                aria-hidden="true"
            >
                <div
                    className="h-full origin-left bg-primary-500 shadow-[0_0_12px_var(--palette-primary-500-alpha-45)] transition-[width] duration-150 ease-out"
                    style={{ width: `${scrollProgress}%` }}
                />
            </div>

            <Navbar />

            <HeroSection />
            <OverviewSection
                metrics={publicOverviewMetrics ?? undefined}
                isLoading={publicCatalogLoading}
                loadError={publicCatalogError}
            />
            <BookingCalendarSection />
            <AssetCatalogSection
                assets={publicCatalogAssets ?? []}
                isLive={publicCatalogAssets !== null}
                isLoading={publicCatalogLoading}
                loadError={publicCatalogError}
                preview
            />
            <AboutSummarySection />
            <ArticlesSection preview />
            <FAQSection />
            <Footer />
            <FloatingActions />
            <SplashScreen />
        </main>
    );
}
