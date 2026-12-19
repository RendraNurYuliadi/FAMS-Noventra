import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import LandingSectionBadge from '../components/LandingSectionBadge';
import {
    managementErrorMessage,
    managementRequest,
} from '../lib/management-client';

type Faculty = {
    id: string;
    code: string;
    name: string;
    description: string;
};

export default function FacultiesSection() {
    const [faculties, setFaculties] = useState<Faculty[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let active = true;
        async function loadFaculties() {
            try {
                const result = await managementRequest<{
                    faculties: Faculty[];
                }>('/api/landing/faculties');
                if (!active) return;
                setFaculties(result.faculties);
                setError('');
            } catch (loadError: unknown) {
                if (active) setError(managementErrorMessage(loadError));
            } finally {
                if (active) setLoading(false);
            }
        }
        function reloadWhenVisible() {
            if (document.visibilityState === 'visible') {
                void loadFaculties();
            }
        }

        void loadFaculties();
        window.addEventListener('focus', reloadWhenVisible);
        window.addEventListener('fams:data-changed', reloadWhenVisible);
        document.addEventListener('visibilitychange', reloadWhenVisible);
        return () => {
            active = false;
            window.removeEventListener('focus', reloadWhenVisible);
            window.removeEventListener('fams:data-changed', reloadWhenVisible);
            document.removeEventListener(
                'visibilitychange',
                reloadWhenVisible,
            );
        };
    }, [refreshKey]);

    return (
        <section
            id="fakultas"
            className="landing-section relative overflow-hidden bg-white py-space-section-sm sm:py-space-section lg:py-space-section-lg"
        >
            {/* Soft Background Accent */}
            <div className="pointer-events-none absolute -top-32 -right-32 size-[420px] rounded-full bg-orange-200/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-40 -left-32 size-[420px] rounded-full bg-white/80 blur-3xl" />

            <div className="relative mx-auto max-w-7xl px-5 sm:px-space-2xl lg:px-10">
                {/* Section Heading */}
                <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-2xl">
                        <LandingSectionBadge
                            label="Fakultas UNSAP"
                            className="mb-3"
                        />
                        <h2 className="text-display-sm leading-tight font-semibold tracking-tight text-[var(--palette-text-primary)] sm:text-display-md lg:text-display-lg">
                            Mengenal Fakultas
                            <br />
                            <span className="text-[var(--palette-primary-500)]">
                                di lingkungan UNSAP.
                            </span>
                        </h2>

                        <p className="mt-5 max-w-xl text-body leading-7 text-gray-600">
                            Beragam fakultas dengan bidang keilmuan yang beragam
                            sebagai bagian dari lingkungan akademik Universitas
                            Sebelas April.
                        </p>
                    </div>

                </div>

                {/* Faculty Cards */}
                <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:mt-16 lg:grid-cols-3">
                    {faculties.map((faculty, index) => (
                            <article
                                key={faculty.id}
                                className="group relative flex min-h-[310px] flex-col overflow-hidden rounded-2xl border border-border-default bg-surface-primary p-6 text-text-primary shadow-[0_8px_25px_var(--palette-text-primary-alpha-06)] transition-all duration-300 hover:-translate-y-1 hover:border-primary-500/40 hover:shadow-[0_15px_35px_var(--palette-text-primary-alpha-16)] sm:p-7"
                            >
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
                                    style={{
                                        backgroundImage:
                                            'repeating-linear-gradient(135deg, var(--palette-primary-500-alpha-06) 0, var(--palette-primary-500-alpha-06) 1px, transparent 1px, transparent 13px), radial-gradient(circle at 88% 16%, var(--palette-primary-500-alpha-10), transparent 34%), radial-gradient(circle at 5% 95%, var(--palette-primary-500-alpha-06), transparent 38%)',
                                    }}
                                >
                                    <span
                                        className="absolute -top-14 -right-14 size-48 rounded-full border-[24px] border-primary-500 opacity-10"
                                    />
                                    <span
                                        className="absolute -right-3 -bottom-20 size-36 rounded-full border-[18px] border-primary-500 opacity-[0.07]"
                                    />
                                </div>
                                <div className="relative z-10 flex flex-1 flex-col">
                                    {/* Card Header */}
                                    <div className="flex items-center justify-between">
                                        <span
                                            className="text-caption font-semibold tracking-widest text-text-secondary"
                                        >
                                            {String(index + 1).padStart(2, '0')}
                                        </span>

                                        <span
                                            className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-500/10 text-primary-600 transition-all duration-300 group-hover:bg-primary-500 group-hover:text-white"
                                        >
                                            <Icon
                                                name="arrow-up-right"
                                                size={17}
                                            />
                                        </span>
                                    </div>

                                    {/* Faculty Acronym */}
                                    <div className="mt-8">
                                        <h3
                                            className="text-display-md font-bold tracking-tight text-text-primary sm:text-display-lg"
                                        >
                                            {faculty.code}
                                            <span
                                                className="text-primary-500"
                                            >
                                                .
                                            </span>
                                        </h3>

                                        <div
                                            className="mt-4 h-1 w-10 rounded-full bg-primary-500 transition-all duration-300 group-hover:w-16"
                                        />
                                    </div>

                                    {/* Faculty Information */}
                                    <div className="mt-5 flex-1">
                                        <p
                                            className="text-body leading-6 font-semibold text-text-primary"
                                        >
                                            {faculty.name}
                                        </p>

                                        <p
                                            className="mt-3 text-caption leading-6 text-text-secondary"
                                        >
                                            {faculty.description}
                                        </p>
                                    </div>

                                </div>
                            </article>
                    ))}
                </div>
                {(error || loading || faculties.length === 0) && (
                    <div
                        role={error ? 'alert' : 'status'}
                        className={`mt-5 rounded-xl border p-4 text-sm ${
                            error
                                ? 'border-red-200 bg-red-50 text-red-800'
                                : 'border-orange-100 bg-white/80 text-gray-600'
                        }`}
                    >
                        {error
                            ? `Data fakultas gagal dimuat: ${error}`
                            : loading
                              ? 'Memuat data fakultas...'
                              : 'Belum ada data fakultas aktif.'}
                        {!loading && (
                            <button
                                type="button"
                                onClick={() =>
                                    setRefreshKey((current) => current + 1)
                                }
                                className="ml-3 inline-flex items-center gap-1.5 font-semibold text-primary-700 underline underline-offset-2"
                            >
                                <Icon name="refresh-cw" size={14} />
                                Muat ulang
                            </button>
                        )}
                    </div>
                )}

                <div className="mt-10 flex flex-col items-start justify-between gap-6 rounded-2xl border border-orange-200/80 bg-gradient-to-r from-white via-[var(--palette-surface-warm)] to-[var(--palette-surface-warm-end)] p-6 text-neutral-900 shadow-xs sm:flex-row sm:items-center sm:p-8">
                    <div>
                        <h3 className="text-subheading font-bold text-neutral-900">
                            Kenali lingkungan akademik UNSAP
                        </h3>
                        <p className="mt-2 text-caption leading-6 text-neutral-600">
                            Informasi fakultas dan program studi tersedia di
                            situs resmi universitas.
                        </p>
                    </div>

                    <a
                        href="https://unsap.ac.id/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex h-11 shrink-0 items-center gap-3 rounded-xl border border-neutral-300 bg-white px-5 text-caption font-semibold text-neutral-700 transition-all duration-300 hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
                    >
                        <span>Website UNSAP</span>

                        <Icon
                            name="arrow-up-right"
                            size={15}
                            className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        />
                    </a>
                </div>
            </div>
        </section>
    );
}
