'use client';

import { useCallback, useEffect, useState } from 'react';
import SectionHeading from '../components/SectionHeading';
import FallbackImage from '../components/FallbackImage';
import Icon from '../components/Icon';
import {
    managementErrorMessage,
    managementRequest,
} from '../lib/management-client';
import type { PublicLandingTestimonial } from '../types/landing-content';

const cardTone = {
    card: 'from-white via-[var(--palette-surface-warm-alt)] to-[var(--palette-surface-warm-highlight)] text-neutral-900 border-orange-200/80',
    number: 'text-primary-600/80',
    quote: 'text-neutral-800',
    divider: 'border-orange-200/70',
    initials: 'bg-primary-500 text-white',
    name: 'text-neutral-900',
    role: 'text-neutral-500',
    decoration: 'border-orange-200/70 bg-white/70',
    accent: 'bg-primary-500',
};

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

export default function TestimonialsSection() {
    const [testimonials, setTestimonials] = useState<
        PublicLandingTestimonial[]
    >([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [isPaused, setIsPaused] = useState(false);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isTransitioning, setIsTransitioning] = useState(true);
    const visibleCount = useVisibleCount();

    useEffect(() => {
        let current = true;
        managementRequest<{ testimonials: PublicLandingTestimonial[] }>(
            '/api/landing/testimonials',
        )
            .then((result) => {
                if (!current) return;
                setTestimonials(result.testimonials);
                setCurrentIndex(0);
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

    const total = testimonials.length;
    const canSlide = total > visibleCount;

    const handleNext = useCallback(() => {
        if (!canSlide) return;
        setIsTransitioning(true);
        setCurrentIndex((prev) => prev + 1);
    }, [canSlide]);

    const handlePrev = useCallback(() => {
        if (!canSlide) return;
        if (currentIndex === 0) {
            setIsTransitioning(false);
            setCurrentIndex(total);
            window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => {
                    setIsTransitioning(true);
                    setCurrentIndex(total - 1);
                });
            });
            return;
        }
        setIsTransitioning(true);
        setCurrentIndex((prev) => prev - 1);
    }, [canSlide, currentIndex, total]);

    useEffect(() => {
        if (!canSlide || isPaused) return;
        const timer = window.setInterval(handleNext, 4500);
        return () => window.clearInterval(timer);
    }, [canSlide, isPaused, handleNext]);

    const handleTransitionEnd = () => {
        if (!canSlide) return;
        if (currentIndex >= total) {
            setIsTransitioning(false);
            setCurrentIndex(currentIndex % total);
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

    if (loading) return null;

    if (loadError) {
        return (
            <section
                role="alert"
                className="landing-section bg-white px-space-lg py-space-section text-center sm:py-space-section-lg lg:px-space-2xl"
            >
                <p className="mx-auto max-w-2xl rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                    Testimoni belum dapat dimuat: {loadError}
                </p>
            </section>
        );
    }

    if (total === 0) return null;

    const loopItems = canSlide
        ? [...testimonials, ...testimonials.slice(0, visibleCount)]
        : testimonials;
    const stepPercent = 100 / visibleCount;

    return (
        <section className="landing-section relative isolate overflow-hidden bg-white px-space-lg py-space-section sm:py-space-section-lg lg:px-space-2xl">
            {/* Background decoration */}
            <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                <div
                    className="absolute inset-0 opacity-40"
                    style={{
                        backgroundImage:
                            'linear-gradient(var(--palette-primary-500-alpha-055) 1px, transparent 1px), linear-gradient(90deg, var(--palette-primary-500-alpha-055) 1px, transparent 1px)',
                        backgroundSize: '42px 42px',
                        maskImage:
                            'radial-gradient(ellipse at center, black 10%, transparent 78%)',
                    }}
                />

                <div className="absolute top-0 -left-36 size-96 rounded-full bg-[var(--palette-primary-200)]/50 blur-3xl" />
                <div className="absolute -right-36 -bottom-36 size-96 rounded-full bg-[var(--palette-primary-300)]/30 blur-3xl" />
                <div className="absolute top-20 right-[20%] size-48 rounded-full bg-white/70 blur-3xl" />
            </div>

            <div className="mx-auto max-w-7xl">
                <SectionHeading
                    title="Pengelolaan yang lebih mudah dipahami."
                    description="FAMS dirancang berdasarkan kebutuhan pengelola, peminjam, dan petugas perawatan."
                    landingBadge
                    badgeLabel="Testimoni"
                />

                {/* Smooth Carousel */}
                <div
                    className="relative mt-12"
                    onMouseEnter={() => setIsPaused(true)}
                    onMouseLeave={() => setIsPaused(false)}
                >
                    {canSlide && (
                        <>
                            <button
                                type="button"
                                onClick={handlePrev}
                                aria-label="Testimoni sebelumnya"
                                className="absolute top-1/2 -left-2 z-20 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-orange-200/80 bg-white/95 text-neutral-700 shadow-md backdrop-blur-sm transition hover:scale-105 hover:border-primary-400 hover:bg-primary-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 sm:-left-5"
                            >
                                <Icon name="chevron-left" size={20} />
                            </button>
                            <button
                                type="button"
                                onClick={handleNext}
                                aria-label="Testimoni berikutnya"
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
                            {loopItems.map((item, idx) => {
                                const displayNumber = (idx % total) + 1;
                                return (
                                    <div
                                        key={`${item.id}-${idx}`}
                                        className="shrink-0 px-2.5"
                                        style={{ width: `${stepPercent}%` }}
                                    >
                                        <article
                                            className={`group relative isolate flex h-full min-h-[300px] flex-col overflow-hidden rounded-panel border border-orange-200/80 bg-gradient-to-br ${cardTone.card} p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary-300 hover:shadow-md sm:p-space-2xl`}
                                        >
                                            {/* Decorative circles */}
                                            <div
                                                className={`pointer-events-none absolute -top-14 -right-12 -z-10 size-44 rounded-full border ${cardTone.decoration}`}
                                            />
                                            <div
                                                className={`pointer-events-none absolute -top-6 -right-4 -z-10 size-28 rounded-full border ${cardTone.decoration}`}
                                            />

                                            {/* Pattern */}
                                            <div
                                                className="pointer-events-none absolute inset-0 -z-10 opacity-[0.09]"
                                                style={{
                                                    backgroundImage:
                                                        'repeating-linear-gradient(135deg, currentColor 0, currentColor 1px, transparent 1px, transparent 13px)',
                                                    maskImage:
                                                        'linear-gradient(135deg, black, transparent 55%)',
                                                }}
                                            />

                                            {/* Card header */}
                                            <div className="flex items-center justify-between">
                                                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
                                                    <Icon
                                                        name="quote"
                                                        size={24}
                                                        className="opacity-80 transition-opacity group-hover:opacity-100"
                                                    />
                                                </div>

                                                <span
                                                    className={`text-caption font-semibold tracking-[0.2em] ${cardTone.number}`}
                                                >
                                                    {String(
                                                        displayNumber,
                                                    ).padStart(2, '0')}
                                                </span>
                                            </div>

                                            {/* Quote */}
                                            <blockquote
                                                className={`mt-7 flex-1 text-body leading-relaxed font-medium tracking-tight sm:text-subheading ${cardTone.quote}`}
                                            >
                                                “{item.quote}”
                                            </blockquote>

                                            {/* User information */}
                                            <div
                                                className={`mt-space-2xl flex items-center gap-space-md border-t pt-space-xl ${cardTone.divider}`}
                                            >
                                                {item.image ? (
                                                    <FallbackImage
                                                        src={item.image}
                                                        fallback="profile"
                                                        alt={`Foto ${item.name}`}
                                                        className="size-12 shrink-0 rounded-2xl border border-white/50 object-cover"
                                                    />
                                                ) : (
                                                    <span
                                                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-caption font-bold ${cardTone.initials}`}
                                                    >
                                                        {item.name
                                                            .trim()
                                                            .split(/\s+/)
                                                            .slice(0, 2)
                                                            .map((part) =>
                                                                part
                                                                    .charAt(0)
                                                                    .toLocaleUpperCase(
                                                                        'id-ID',
                                                                    ),
                                                            )
                                                            .join('')}
                                                    </span>
                                                )}

                                                <div className="min-w-0">
                                                    <p
                                                        className={`truncate text-body font-semibold ${cardTone.name}`}
                                                    >
                                                        {item.name}
                                                    </p>

                                                    <p
                                                        className={`mt-space-xs truncate text-caption ${cardTone.role}`}
                                                    >
                                                        {[
                                                            item.position,
                                                            item.institution,
                                                        ]
                                                            .filter(Boolean)
                                                            .join(' · ') ||
                                                            'Pengguna FAMS'}
                                                    </p>
                                                </div>

                                                <div className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 opacity-0 transition-all duration-300 group-hover:opacity-100">
                                                    <Icon
                                                        name="arrow-up-right"
                                                        size={15}
                                                    />
                                                </div>
                                            </div>

                                            {/* Bottom accent */}
                                            <div
                                                className={`absolute right-7 bottom-0 left-7 h-[3px] origin-left scale-x-0 rounded-full transition-transform duration-500 group-hover:scale-x-100 ${cardTone.accent}`}
                                            />
                                        </article>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
