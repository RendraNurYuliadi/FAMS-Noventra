import Icon from '../Icon';
import type { IconName } from '../Icon';

type Props = {
    label: string;
    value: number | string;
    icon: IconName;
    index: number;
    description?: string;
    trend?: string;
};

const tones = [
    {
        surface: 'bg-white',
        border: 'border-neutral-200/90 hover:border-primary-300',
        label: 'text-neutral-500',
        value: 'text-neutral-900',
        description: 'text-neutral-500',
        icon: 'border border-primary-200/80 bg-primary-50 text-primary-600',
        badge: 'border-neutral-200/80 bg-neutral-50 text-neutral-600',
        trend: 'border-primary-200/80 bg-primary-50/80 text-primary-700',
        accentGlow: 'bg-primary-100/50',
        texture: 'dots' as const,
    },
    {
        surface: 'bg-gradient-to-br from-[var(--palette-primary-500)] via-[var(--palette-primary-600)] to-[var(--palette-primary-700)]',
        border: 'border-[var(--palette-primary-600)] hover:border-[var(--palette-primary-700)]',
        label: 'text-white',
        value: 'text-white',
        description: 'text-white/90',
        icon: 'border border-white/25 bg-white/15 text-white backdrop-blur-sm',
        badge: 'border-white/25 bg-white/15 text-white',
        trend: 'border-white/25 bg-white/20 text-white',
        accentGlow: 'bg-white/20',
        texture: 'stripes' as const,
    },
    {
        surface: 'bg-white',
        border: 'border-neutral-200/90 hover:border-primary-300',
        label: 'text-neutral-500',
        value: 'text-neutral-900',
        description: 'text-neutral-500',
        icon: 'border border-orange-200/80 bg-gradient-to-br from-orange-50 to-amber-50 text-primary-600',
        badge: 'border-neutral-200/80 bg-neutral-50 text-neutral-600',
        trend: 'border-orange-200/70 bg-primary-50/60 text-primary-700',
        accentGlow: 'bg-orange-100/45',
        texture: 'rings' as const,
    },
    {
        surface: 'bg-gradient-to-tl from-[var(--palette-primary-50)]/95 via-white to-white',
        border: 'border-amber-200/80 hover:border-primary-300',
        label: 'text-neutral-600',
        value: 'text-neutral-900',
        description: 'text-neutral-500',
        icon: 'bg-gradient-to-br from-amber-400 to-primary-500 text-white shadow-sm shadow-amber-500/20',
        badge: 'border-neutral-200/80 bg-white/90 text-neutral-600',
        trend: 'border-amber-200/80 bg-amber-50 text-amber-800',
        accentGlow: 'bg-amber-100/55',
        texture: 'grid' as const,
    },
];

export default function DashboardMetricCard({
    label,
    value,
    icon,
    index,
    description,
    trend,
}: Props) {
    const tone = tones[index % tones.length];
    const isAvailableAssetsCard = label === 'Aset Tersedia';
    const surface = isAvailableAssetsCard
        ? 'bg-gradient-to-br from-[#f97316] via-[#ea580c] to-[#c2410c]'
        : tone.surface;
    const border = isAvailableAssetsCard
        ? 'border-[#ea580c] hover:border-[#c2410c]'
        : tone.border;

    return (
        <article
            className={`dashboard-metric-card group relative isolate overflow-hidden rounded-2xl border ${surface} ${border} p-3 shadow-[0_3px_14px_var(--palette-slate-900-alpha-04)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_var(--palette-primary-500-alpha-12)] md:p-5`}
        >
            {tone.texture === 'dots' && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -z-10 opacity-[0.22]"
                    style={{
                        backgroundImage:
                            'radial-gradient(var(--palette-primary-500) 1px, transparent 1px)',
                        backgroundSize: '14px 14px',
                        maskImage:
                            'radial-gradient(circle at 90% 15%, black 0%, transparent 62%)',
                    }}
                />
            )}

            {tone.texture === 'stripes' && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -z-10 opacity-[0.14] text-white"
                    style={{
                        backgroundImage:
                            'repeating-linear-gradient(135deg, currentColor 0, currentColor 1px, transparent 1px, transparent 12px)',
                        maskImage:
                            'linear-gradient(135deg, transparent 25%, black 100%)',
                    }}
                />
            )}

            {tone.texture === 'rings' && (
                <>
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-10 -bottom-10 -z-10 size-32 rounded-full border border-orange-200/70 transition-transform duration-500 group-hover:scale-110"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-4 -bottom-4 -z-10 size-20 rounded-full border border-primary-200/60"
                    />
                </>
            )}

            {tone.texture === 'grid' && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -z-10 opacity-[0.14]"
                    style={{
                        backgroundImage:
                            'linear-gradient(var(--palette-primary-500-alpha-35) 1px, transparent 1px), linear-gradient(90deg, var(--palette-primary-500-alpha-35) 1px, transparent 1px)',
                        backgroundSize: '18px 18px',
                        maskImage:
                            'radial-gradient(circle at 85% 85%, black 0%, transparent 65%)',
                    }}
                />
            )}

            <div
                aria-hidden="true"
                className={`pointer-events-none absolute -right-8 -top-8 -z-10 size-24 rounded-full blur-2xl transition-opacity duration-300 group-hover:opacity-90 ${tone.accentGlow}`}
            />

            <div className="flex items-start justify-between gap-2">
                <p className={`dashboard-metric-card-label text-[11px] font-medium md:text-sm ${tone.label}`}>
                    {label}
                </p>
                <span className={`dashboard-metric-card-icon flex size-7 shrink-0 items-center justify-center rounded-xl md:size-9 ${tone.icon}`}>
                    <Icon name={icon} size={17} />
                </span>
            </div>

            <p className={`dashboard-metric-card-value mt-2 text-lg font-bold tracking-tight md:mt-2.5 md:text-3xl ${tone.value}`}>
                {typeof value === 'number' ? value.toLocaleString('id-ID') : value}
            </p>

            {description && (
                <p className={`dashboard-metric-card-description mt-1 text-[11px] md:text-xs ${tone.description}`}>
                    {description}
                </p>
            )}

            <div className="dashboard-metric-card-footer mt-2 flex items-center justify-between gap-2 md:mt-4">
                <span className={`dashboard-metric-card-badge rounded-full border px-2.5 py-1 text-[9px] font-semibold tracking-wide ${tone.badge}`}>
                    FAMS
                </span>
                {trend && (
                    <span className={`dashboard-metric-card-badge truncate rounded-full border px-2.5 py-1 text-[9px] font-medium ${tone.trend}`}>
                        {trend}
                    </span>
                )}
            </div>
        </article>
    );
}
