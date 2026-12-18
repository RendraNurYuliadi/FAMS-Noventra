import Icon from '../components/Icon';
import LandingSectionBadge from '../components/LandingSectionBadge';
import { howItWorksSteps } from './HowItWorksSection';

export default function AboutSummarySection() {
    return (
        <section
            id="tentang"
            className="landing-section relative overflow-hidden bg-[var(--palette-surface-primary)] px-space-lg py-space-section sm:py-space-section-lg lg:px-space-2xl"
        >
            <div className="pointer-events-none absolute -top-32 -right-36 size-96 rounded-full bg-orange-200/25 blur-3xl" />

            <div className="relative mx-auto max-w-7xl">
                <div className="mb-9 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-2xl">
                        <LandingSectionBadge label="Tentang FAMS" />
                        <h2 className="mt-3 text-display-sm leading-tight font-bold tracking-tight text-neutral-900 sm:text-display-md">
                            Kelola aset dengan alur yang jelas.
                        </h2>
                        <p className="mt-4 max-w-xl text-body leading-7 text-neutral-600">
                            FAMS menyatukan pencarian aset, pengajuan
                            peminjaman, persetujuan, hingga pengembalian dalam
                            satu sistem yang terstruktur.
                        </p>
                    </div>

                    <a
                        href="/tentang"
                        className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-neutral-300 bg-[var(--palette-surface-primary)] px-5 text-sm font-semibold text-neutral-700 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
                    >
                        Lihat lebih banyak
                        <Icon name="arrow-up-right" size={16} />
                    </a>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {howItWorksSteps.map((step) => (
                        <a
                            key={step.n}
                            href="/tentang#cara-kerja"
                            aria-label={`${step.title}, lihat detail alur kerja`}
                            className="group relative overflow-hidden rounded-2xl border border-neutral-200/80 bg-[var(--palette-surface-primary)] p-5 transition hover:-translate-y-1 hover:border-primary-300 hover:shadow-[0_12px_30px_var(--palette-black-alpha-10)]"
                        >
                            <span className="absolute top-3 right-4 text-4xl leading-none font-black tracking-tight text-neutral-200 transition group-hover:text-orange-200">
                                {step.n}
                            </span>
                            <span className="flex size-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                                <Icon name={step.icon} size={20} />
                            </span>
                            <p className="mt-5 text-[10px] font-bold tracking-[0.15em] text-primary-600 uppercase">
                                Tahap {step.n}
                            </p>
                            <h3 className="mt-2 text-base font-bold text-neutral-900">
                                {step.title}
                            </h3>
                            <p className="mt-1 text-sm leading-6 text-neutral-500">
                                {step.subtitle}
                            </p>
                        </a>
                    ))}
                </div>
            </div>
        </section>
    );
}
