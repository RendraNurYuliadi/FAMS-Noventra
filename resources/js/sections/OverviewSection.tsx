import Icon from '../components/Icon';
import LandingSectionBadge from '../components/LandingSectionBadge';

export type OverviewMetrics = {
    totalAssets: number;
    borrowedAssets: number;
    inspectionRequired: number;
    maintenanceAssets: number;
};

const statTones = [
    {
        card: 'from-[var(--palette-primary-500)] via-[var(--palette-primary-600)] to-[var(--palette-primary-700)] text-white',
        value: 'text-white',
        label: 'text-white',
        icon: 'bg-white/15 text-white ring-1 ring-white/20',
        arrow: 'text-white/70',
        description: 'text-white/80',
        motif: 'text-white',
    },
    {
        card: 'from-white via-white to-[var(--palette-primary-50)] text-neutral-900 border border-orange-200/80',
        value: 'text-neutral-900',
        label: 'text-neutral-900',
        icon: 'bg-primary-500 text-white shadow-xs shadow-primary-500/20',
        arrow: 'text-primary-500',
        description: 'text-neutral-500',
        motif: 'text-primary-500',
    },
    {
        card: 'from-[var(--palette-primary-50)] via-white to-[var(--palette-primary-100)] text-neutral-900 border border-orange-200/80',
        value: 'text-neutral-900',
        label: 'text-neutral-900',
        icon: 'bg-primary-500 text-white shadow-xs shadow-primary-500/20',
        arrow: 'text-primary-500',
        description: 'text-neutral-500',
        motif: 'text-orange-500',
    },
    {
        card: 'from-white via-[var(--palette-surface-warm-light)] to-[var(--palette-surface-warm-highlight)] text-neutral-900 border border-orange-200/80',
        value: 'text-neutral-900',
        label: 'text-neutral-900',
        icon: 'bg-primary-50 text-primary-600 ring-1 ring-primary-200',
        arrow: 'text-primary-500',
        description: 'text-neutral-500',
        motif: 'text-primary-500',
    },
];

export default function OverviewSection({
    metrics,
    isLoading = false,
    loadError = '',
}: {
    metrics?: OverviewMetrics;
    isLoading?: boolean;
    loadError?: string;
}) {
    const valueOrPlaceholder = (value?: number) =>
        metrics ? String(value) : isLoading ? '...' : '-';
    const stats = [
        {
            icon: 'box' as const,
            label: 'Total Aset',
            value: valueOrPlaceholder(metrics?.totalAssets),
            description: 'Seluruh aset terdaftar',
        },
        {
            icon: 'calendar' as const,
            label: 'Dipinjam',
            value: valueOrPlaceholder(metrics?.borrowedAssets),
            description: 'Aset sedang digunakan',
        },
        {
            icon: 'search' as const,
            label: 'Perlu Diperiksa',
            value: valueOrPlaceholder(metrics?.inspectionRequired),
            description: 'Menunggu pemeriksaan',
        },
        {
            icon: 'wrench' as const,
            label: 'Maintenance',
            value: valueOrPlaceholder(metrics?.maintenanceAssets),
            description: 'Dalam pemeliharaan',
        },
    ];
    return (
        <section
            id="overview"
            className="landing-section relative overflow-hidden bg-white px-space-lg py-space-section-sm lg:px-space-2xl lg:py-space-section"
        >
            {/* Background Decoration */}
            <div className="pointer-events-none absolute -top-40 -right-40 size-96 rounded-full bg-orange-200/40 blur-3xl" />

            <div className="pointer-events-none absolute -bottom-40 -left-40 size-96 rounded-full bg-[var(--palette-surface-primary)]/80 blur-3xl" />

            <div className="relative mx-auto max-w-7xl">
                {/* Section Introduction */}
                <div className="grid gap-space-2xl lg:grid-cols-[0.7fr_1.3fr] lg:items-end">
                    <div>
                        <LandingSectionBadge
                            label="Ringkasan Aset"
                            className="mb-space-lg"
                        />
                        <h2 className="text-heading leading-snug font-semibold tracking-tight text-[var(--palette-text-primary)] sm:text-display-sm">
                            Ringkasan Aset FAMS
                        </h2>
                    </div>

                    <div className="lg:max-w-xl lg:justify-self-end">
                        <p className="text-body leading-7 text-gray-600">
                            Gambaran publik mengenai total aset, peminjaman,
                            pemeriksaan, dan pemeliharaan yang tercatat di FAMS.
                        </p>
                    </div>
                </div>

                {/* Asset Dashboard */}
                <div className="mt-12 overflow-hidden rounded-panel border border-orange-100 bg-[var(--palette-surface-stone-soft)] shadow-[0_15px_45px_var(--palette-black-alpha-18)]">
                    {/* Dashboard Header */}
                    <div className="flex flex-col gap-5 border-b border-orange-100 bg-white px-5 py-space-xl sm:flex-row sm:items-center sm:justify-between sm:px-space-2xl">
                        <div className="flex items-center gap-space-lg">
                            <div className="flex h-12 w-12 items-center justify-center rounded-card bg-[var(--palette-primary-500)] text-white shadow-[0_6px_15px_var(--palette-primary-500-alpha-25)]">
                                <Icon name="chart" size={23} />
                            </div>

                            <div>
                                <p className="text-micro font-semibold tracking-[0.2em] text-orange-600 uppercase">
                                    DATA PUBLIK
                                </p>

                                <h3 className="mt-space-xs text-subheading font-semibold tracking-tight text-[var(--palette-text-primary)]">
                                    Ringkasan Aset
                                </h3>
                            </div>
                        </div>

                        <div className="flex items-center gap-space-sm self-start rounded-pill border border-orange-200 bg-orange-50 px-space-md py-space-sm sm:self-center">
                            <span className="h-2 w-2 rounded-pill bg-[var(--palette-primary-500)]" />

                            <span className="text-micro font-medium text-orange-700">
                                {isLoading
                                    ? 'MEMUAT DATA'
                                    : metrics
                                      ? 'DATA TERKINI'
                                      : 'DATA TIDAK TERSEDIA'}
                            </span>
                        </div>
                    </div>

                    <div
                        className="p-5 sm:p-space-2xl"
                        aria-busy={isLoading}
                    >
                        {loadError && (
                            <p
                                role="status"
                                className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900"
                            >
                                Ringkasan aset tidak dapat dimuat. {loadError}
                                {' '}Muat ulang halaman untuk mencoba kembali.
                            </p>
                        )}

                        {/* Main Statistics */}
                        <div className="grid grid-cols-2 gap-space-md md:grid-cols-4 md:gap-space-lg">
                            {stats.map((stat, index) => {
                                const tone =
                                    statTones[index % statTones.length];

                                return (
                                    <article
                                        key={stat.label}
                                        className={`group relative isolate min-h-[240px] overflow-hidden rounded-card border border-white/50 bg-gradient-to-br ${tone.card} p-4 shadow-[0_12px_35px_var(--palette-black-alpha-10)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_45px_var(--palette-black-alpha-18)] sm:p-5`}
                                    >
                                        <div
                                            className={`pointer-events-none absolute inset-0 -z-10 opacity-[0.12] transition-opacity duration-300 group-hover:opacity-20 ${tone.motif}`}
                                            style={{
                                                backgroundImage:
                                                    'repeating-linear-gradient(135deg, currentColor 0, currentColor 1px, transparent 1px, transparent 13px)',
                                                maskImage:
                                                    'linear-gradient(135deg, black, transparent 60%)',
                                            }}
                                        />

                                        <div className="pointer-events-none absolute -top-12 -right-10 -z-10 size-36 rounded-pill border border-current opacity-10 transition-transform duration-500 group-hover:scale-125" />

                                        <div className="pointer-events-none absolute -top-5 -right-3 -z-10 size-24 rounded-pill border border-current opacity-10" />

                                        <div className="flex items-center justify-between">
                                            <span
                                                className={`flex h-10 w-10 items-center justify-center rounded-card ${tone.icon} transition group-hover:scale-105`}
                                            >
                                                <Icon
                                                    name={stat.icon}
                                                    size={20}
                                                />
                                            </span>

                                            <span
                                                className={`text-caption ${tone.arrow}`}
                                            >
                                                <Icon
                                                    name="arrow-up-right"
                                                    size={14}
                                                />
                                            </span>
                                        </div>

                                        <p
                                            className={`mt-space-xl text-display-sm font-semibold tracking-tight ${tone.value}`}
                                        >
                                            {stat.value}
                                        </p>

                                        <h4
                                            className={`mt-space-sm text-body font-semibold ${tone.label}`}
                                        >
                                            {stat.label}
                                        </h4>

                                        <p
                                            className={`mt-space-xs text-caption ${tone.description}`}
                                        >
                                            {stat.description}
                                        </p>
                                    </article>
                                );
                            })}
                        </div>

                    </div>
                </div>
            </div>
        </section>
    );
}
