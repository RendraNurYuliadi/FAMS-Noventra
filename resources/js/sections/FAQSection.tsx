import { useEffect, useState } from 'react';
import SectionHeading from '../components/SectionHeading';
import Icon from '../components/Icon';
import {
    managementErrorMessage,
    managementRequest,
} from '../lib/management-client';
import type { LandingFAQ } from '../types/landing-content';

export default function FAQSection() {
    const [faqs, setFaqs] = useState<LandingFAQ[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [openIndex, setOpenIndex] = useState<number | null>(0);

    useEffect(() => {
        let current = true;
        managementRequest<{ faqs: LandingFAQ[] }>('/api/landing/faqs')
            .then((result) => {
                if (!current) return;
                setFaqs(result.faqs);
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
        <section
            id="faq"
            className="landing-section relative isolate overflow-hidden bg-[var(--palette-surface-subtle)] px-space-lg py-space-section sm:py-space-section-lg lg:px-space-2xl"
        >
            {/* Background decoration */}
            <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                <div
                    className="absolute inset-0 opacity-40"
                    style={{
                        backgroundImage:
                            'linear-gradient(var(--palette-primary-500-alpha-055) 1px, transparent 1px), linear-gradient(90deg, var(--palette-primary-500-alpha-055) 1px, transparent 1px)',
                        backgroundSize: '40px 40px',
                        maskImage:
                            'radial-gradient(ellipse at 75% 45%, black 5%, transparent 75%)',
                    }}
                />

                <div className="absolute top-1/4 -right-40 size-[28rem] rounded-full bg-[var(--palette-primary-200)]/50 blur-3xl" />
                <div className="absolute bottom-0 -left-40 size-96 rounded-full bg-white/80 blur-3xl" />
                <div className="absolute top-0 right-[35%] size-64 rounded-full bg-[var(--palette-surface-warm-soft)]/80 blur-3xl" />
            </div>

            <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.75fr_1.25fr]">
                {/* Left information */}
                <div className="flex flex-col items-start">
                    <SectionHeading
                        title="Pertanyaan yang sering diajukan."
                        description="Informasi dasar tentang tujuan, proses, dan rancangan sistem FAMS."
                        centered={false}
                        landingBadge
                        badgeLabel="FAQ"
                    />

                    {/* Additional information */}
                    <div className="mt-8 w-full max-w-sm rounded-2xl border border-orange-100 bg-white/80 p-5 shadow-[0_8px_25px_var(--palette-primary-900-alpha-04)]">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--palette-surface-warm-soft)] text-[var(--palette-primary-600)]">
                                <Icon name="arrow-right" size={21} />
                            </div>

                            <div>
                                <p className="text-sm font-semibold text-[var(--palette-text-primary)]">
                                    Butuh informasi lainnya?
                                </p>
                                <p className="mt-1 text-xs text-gray-500">
                                    Kami siap membantu menjelaskan FAMS.
                                </p>
                            </div>
                        </div>

                        <a
                            href="/kontak"
                            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[var(--palette-primary-600)] transition-colors hover:text-[var(--palette-primary-700)]"
                        >
                            Hubungi kami
                            <Icon name="arrow-right" size={16} />
                        </a>
                    </div>
                </div>

                {/* FAQ Accordion */}
                <div className="space-y-space-md">
                    {faqs.map((faq, index) => {
                        const isOpen = openIndex === index;

                        return (
                            <article
                                key={faq.question}
                                className={`group relative overflow-hidden rounded-card border transition-all duration-300 ${
                                    isOpen
                                        ? 'border-primary-300 bg-gradient-to-br from-white via-[var(--palette-surface-warm-alt)] to-[var(--palette-surface-warm-highlight)] text-neutral-900 shadow-[0_12px_32px_var(--palette-primary-500-alpha-10)]'
                                        : 'border-neutral-200/85 bg-white text-neutral-900 shadow-[0_2px_12px_var(--palette-slate-900-alpha-03)] hover:border-primary-300 hover:shadow-[0_10px_25px_var(--palette-primary-500-alpha-07)]'
                                }`}
                            >
                                {/* Active accent */}
                                {isOpen && (
                                    <div className="absolute top-0 bottom-0 left-0 w-1 bg-[var(--palette-primary-500)]" />
                                )}

                                <button
                                    type="button"
                                    aria-expanded={isOpen}
                                    onClick={() =>
                                        setOpenIndex(isOpen ? null : index)
                                    }
                                    className="flex w-full items-center justify-between gap-5 px-5 py-5 text-left sm:px-space-xl"
                                >
                                    <span className="flex items-start gap-space-lg text-body leading-6 font-medium">
                                        <span
                                            className={`pt-0.5 text-caption font-semibold tracking-wider ${
                                                isOpen
                                                    ? 'text-primary-600'
                                                    : 'text-primary-500/75'
                                            }`}
                                        >
                                            {String(index + 1).padStart(2, '0')}
                                        </span>

                                        <span className="font-semibold text-neutral-900">
                                            {faq.question}
                                        </span>
                                    </span>

                                    <span
                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${
                                            isOpen
                                                ? 'rotate-180 bg-[var(--palette-primary-500)] text-white'
                                                : 'rotate-0 bg-[var(--palette-surface-warm-soft)] text-[var(--palette-primary-600)] group-hover:bg-[var(--palette-primary-500)] group-hover:text-white'
                                        }`}
                                    >
                                        <Icon
                                            name={isOpen ? 'minus' : 'plus'}
                                            size={17}
                                        />
                                    </span>
                                </button>

                                <div
                                    aria-hidden={!isOpen}
                                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
                                        isOpen
                                            ? 'grid-rows-[1fr] opacity-100'
                                            : 'grid-rows-[0fr] opacity-0'
                                    }`}
                                >
                                    <div className="overflow-hidden">
                                        <div className="px-5 pb-space-xl pl-12 sm:px-space-xl sm:pl-14">
                                            <div className="mb-4 h-px w-full bg-orange-200/70" />

                                            <p className="max-w-2xl text-body leading-7 text-neutral-600">
                                                {faq.answer}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                    {!faqs.length && (
                        <div className="rounded-2xl border border-orange-100 bg-white p-7 text-center">
                            <p className="text-sm leading-6 text-gray-600">
                                {loading
                                    ? 'Memuat pertanyaan...'
                                    : loadError
                                      ? `FAQ belum dapat dimuat: ${loadError}`
                                      : 'Belum ada pertanyaan yang dipublikasikan.'}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
