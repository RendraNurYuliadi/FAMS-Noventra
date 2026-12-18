import { useEffect, useState } from 'react';
import SectionHeading from '../components/SectionHeading';
import FallbackImage from '../components/FallbackImage';
import Icon from '../components/Icon';
import Pagination from '../components/Pagination';
import {
    managementErrorMessage,
    managementRequest,
} from '../lib/management-client';
import type { PublicLandingTestimonial } from '../types/landing-content';

const testimonialTones = [
    {
        card: 'from-white via-[var(--palette-surface-warm-alt)] to-[var(--palette-surface-warm-highlight)] text-neutral-900 border-orange-200/80',
        number: 'text-primary-600/80',
        quote: 'text-neutral-800',
        divider: 'border-orange-200/70',
        initials: 'bg-primary-500 text-white',
        name: 'text-neutral-900',
        role: 'text-neutral-500',
        decoration: 'border-orange-200/70 bg-white/70',
        accent: 'bg-primary-500',
    },
    {
        card: 'from-white via-white to-[var(--palette-surface-warm-soft)] text-[var(--palette-text-primary)]',
        number: 'text-[var(--palette-primary-600)]/70',
        quote: 'text-[var(--palette-charcoal-800)]',
        divider: 'border-orange-100',
        initials: 'bg-[var(--palette-surface-warm-soft)] text-[var(--palette-primary-600)]',
        name: 'text-[var(--palette-text-primary)]',
        role: 'text-gray-500',
        decoration: 'border-orange-200/60 bg-[var(--palette-primary-50)]/70',
        accent: 'bg-[var(--palette-primary-500)]',
    },
    {
        card: 'from-[var(--palette-primary-200)] via-[var(--palette-surface-warm-soft)] to-[var(--palette-primary-50)] text-[var(--palette-text-primary)]',
        number: 'text-[var(--palette-primary-700)]/70',
        quote: 'text-[var(--palette-primary-950)]',
        divider: 'border-orange-200',
        initials: 'bg-[var(--palette-primary-600)] text-white',
        name: 'text-[var(--palette-text-primary)]',
        role: 'text-[var(--palette-primary-800)]/70',
        decoration: 'border-orange-300/50 bg-white/30',
        accent: 'bg-[var(--palette-primary-600)]',
    },
];

export default function TestimonialsSection() {
    const [page, setPage] = useState(1);
    const [testimonials, setTestimonials] = useState<
        PublicLandingTestimonial[]
    >([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');

    useEffect(() => {
        let current = true;
        managementRequest<{ testimonials: PublicLandingTestimonial[] }>(
            '/api/landing/testimonials',
        )
            .then((result) => {
                if (!current) return;
                setTestimonials(result.testimonials);
                setPage(1);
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
    const pageSize = 3;
    const totalPages = Math.ceil(total / pageSize);
    const visibleTestimonials = testimonials.slice(
        (page - 1) * pageSize,
        page * pageSize,
    );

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

                {/* Carousel */}
                <div className="mt-12">
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {visibleTestimonials.map((item, index) => {
                            const tone = testimonialTones[index];

                            return (
                                <article
                                    key={item.id}
                                    className={`group relative isolate flex min-h-[300px] flex-col overflow-hidden rounded-panel border border-white/60 bg-gradient-to-br ${tone.card} p-7 shadow-[0_12px_35px_var(--palette-primary-900-alpha-08)] transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_20px_45px_var(--palette-primary-900-alpha-15)] sm:p-space-2xl`}
                                >
                                    {/* Decorative circles */}
                                    <div
                                        className={`pointer-events-none absolute -top-14 -right-12 -z-10 size-44 rounded-full border ${tone.decoration}`}
                                    />

                                    <div
                                        className={`pointer-events-none absolute -top-6 -right-4 -z-10 size-28 rounded-full border ${tone.decoration}`}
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
                                            className={`text-caption font-semibold tracking-[0.2em] ${tone.number}`}
                                        >
                                            {String(
                                                (page - 1) * pageSize +
                                                    index +
                                                    1,
                                            ).padStart(2, '0')}
                                        </span>
                                    </div>

                                    {/* Quote */}
                                    <blockquote
                                        className={`mt-7 flex-1 text-body leading-relaxed font-medium tracking-tight sm:text-subheading ${tone.quote}`}
                                    >
                                        “{item.quote}”
                                    </blockquote>

                                    {/* User information */}
                                    <div
                                        className={`mt-space-2xl flex items-center gap-space-md border-t pt-space-xl ${tone.divider}`}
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
                                                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-caption font-bold ${tone.initials}`}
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
                                                className={`truncate text-body font-semibold ${tone.name}`}
                                            >
                                                {item.name}
                                            </p>

                                            <p
                                                className={`mt-space-xs truncate text-caption ${tone.role}`}
                                            >
                                                {[item.position, item.institution]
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
                                        className={`absolute right-7 bottom-0 left-7 h-[3px] origin-left scale-x-0 rounded-full transition-transform duration-500 group-hover:scale-x-100 ${tone.accent}`}
                                    />
                                </article>
                            );
                        })}
                    </div>

                    <div className="mt-space-2xl">
                        <Pagination
                            page={page}
                            totalPages={totalPages}
                            onChange={setPage}
                        />
                    </div>
                </div>

            </div>
        </section>
    );
}
