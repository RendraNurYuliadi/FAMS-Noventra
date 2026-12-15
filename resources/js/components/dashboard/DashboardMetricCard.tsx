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
        border: 'border-neutral-200/85 hover:border-primary-200',
        label: 'text-neutral-500',
        value: 'text-neutral-900',
        description: 'text-neutral-500',
        icon: 'border border-primary-100 bg-primary-50 text-primary-600',
        badge: 'border-neutral-200/80 bg-neutral-50 text-neutral-600',
        trend: 'border-primary-100 bg-primary-50/70 text-primary-700',
        accentGlow: 'bg-primary-100/40',
    },
    {
        surface: 'bg-white',
        border: 'border-orange-200/80 hover:border-primary-300',
        label: 'text-neutral-500',
        value: 'text-neutral-900',
        description: 'text-neutral-500',
        icon: 'bg-primary-500 text-white shadow-sm shadow-primary-500/25',
        badge: 'border-orange-200/70 bg-primary-50/60 text-primary-700',
        trend: 'border-orange-200/70 bg-primary-50 text-primary-700',
        accentGlow: 'bg-orange-100/50',
    },
    {
        surface: 'bg-white',
        border: 'border-neutral-200/85 hover:border-primary-200',
        label: 'text-neutral-500',
        value: 'text-neutral-900',
        description: 'text-neutral-500',
        icon: 'border border-neutral-200/80 bg-neutral-100 text-neutral-700',
        badge: 'border-neutral-200/80 bg-neutral-50 text-neutral-600',
        trend: 'border-neutral-200/80 bg-neutral-50 text-neutral-600',
        accentGlow: 'bg-neutral-100/60',
    },
    {
        surface: 'bg-white',
        border: 'border-amber-200/70 hover:border-amber-300',
        label: 'text-neutral-500',
        value: 'text-neutral-900',
        description: 'text-neutral-500',
        icon: 'border border-amber-200/80 bg-amber-50 text-amber-600',
        badge: 'border-neutral-200/80 bg-neutral-50 text-neutral-600',
        trend: 'border-amber-200/70 bg-amber-50 text-amber-700',
        accentGlow: 'bg-amber-100/40',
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

    return (
        <article
            className={`dashboard-metric-card group relative isolate overflow-hidden rounded-2xl border ${tone.surface} ${tone.border} p-3 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(249,115,22,0.09)] sm:p-5`}
        >
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute -right-8 -top-8 -z-10 size-24 rounded-full blur-2xl transition-opacity duration-300 group-hover:opacity-90 ${tone.accentGlow}`}
            />

            <div className="flex items-start justify-between gap-2">
                <p className={`dashboard-metric-card-label text-xs font-medium sm:text-sm ${tone.label}`}>
                    {label}
                </p>
                <span className={`dashboard-metric-card-icon flex size-8 shrink-0 items-center justify-center rounded-xl sm:size-9 ${tone.icon}`}>
                    <Icon name={icon} size={17} />
                </span>
            </div>

            <p className={`dashboard-metric-card-value mt-2 text-xl font-bold tracking-tight sm:mt-2.5 sm:text-3xl ${tone.value}`}>
                {typeof value === 'number' ? value.toLocaleString('id-ID') : value}
            </p>

            {description && (
                <p className={`dashboard-metric-card-description mt-1 text-xs ${tone.description}`}>
                    {description}
                </p>
            )}

            <div className="dashboard-metric-card-footer mt-3 flex items-center justify-between gap-2 sm:mt-4">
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
