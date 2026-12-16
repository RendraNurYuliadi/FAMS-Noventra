import { useEffect, type ReactNode } from 'react';
import Icon from '../Icon';
import type { IconName } from '../Icon';
import DashboardImageBanner from './DashboardImageBanner';
import { usePage } from '@/lib/next-compat';
import { dashboardMenuIconForPath } from '../config/dashboard-menu';
import { useDashboardMetricVisibility } from './DashboardMetricVisibility';

type Props = {
    title: string;
    description: string;
    contextLabel?: string;
    icon: IconName;
    statusLabel?: string;
    actions?: ReactNode;
    actionsClassName?: string;
    metrics?: {
        label: string;
        value: number | string;
    }[];
};

export default function AssetManagementBanner({
    title,
    description,
    contextLabel = 'Manajemen Aset',
    icon,
    actions,
    actionsClassName = '',
    metrics,
}: Props) {
    const { url } = usePage();
    const metricVisibility = useDashboardMetricVisibility();
    const sidebarIcon = dashboardMenuIconForPath(url) ?? icon;
    const hasMetrics = Boolean(metrics && metrics.length > 0);
    const visibilityButton =
        metricVisibility?.hasBanner && metricVisibility.hasMetricGroups ? (
            <button
                type="button"
                aria-label="Ringkasan Data"
                aria-expanded={metricVisibility.visible}
                title="Ringkasan Data"
                onClick={metricVisibility.toggleVisibility}
                className="dashboard-metric-visibility-button inline-flex items-center gap-2 rounded-xl border border-orange-200/90 bg-white/90 px-3 py-2 text-xs font-semibold text-neutral-700 shadow-xs backdrop-blur-sm transition hover:border-orange-300 hover:bg-white"
            >
                <Icon
                    name={metricVisibility.visible ? 'eye-off' : 'eye'}
                    size={15}
                />
                <span className="dashboard-metric-visibility-label">
                    Ringkasan Data
                </span>
            </button>
        ) : null;

    useEffect(
        () => metricVisibility?.registerBanner(),
        [metricVisibility?.registerBanner],
    );

    return (
        <DashboardImageBanner
            icon={sidebarIcon}
            hideCornerIcon={hasMetrics}
            className="min-h-[150px] rounded-2xl sm:min-h-[176px]"
        >
            <div className="relative z-10 flex min-h-[150px] flex-col justify-center gap-5 p-4 sm:min-h-[176px] sm:p-6 lg:flex-row lg:items-center lg:justify-between lg:px-7">
                <div className="max-w-xl">
                    <div className="mb-2.5 inline-flex max-w-[calc(100%-3rem)] items-center gap-2 rounded-full border border-orange-200/80 bg-white/85 px-2.5 py-1 shadow-2xs backdrop-blur-sm md:max-w-none">
                        <span className="size-1.5 rounded-full bg-primary-500" />
                        <span className="min-w-0 text-[8px] font-semibold uppercase tracking-[0.18em] text-neutral-600 md:text-[9px]">
                            Faculty Asset Management System
                        </span>
                    </div>

                    {contextLabel && (
                        <p className="text-xs font-semibold text-primary-600">
                            {contextLabel}
                        </p>
                    )}
                    <h2
                        aria-label={title}
                        aria-live="off"
                        className="banner-title-typewriter mt-1 text-xl font-bold tracking-tight text-neutral-900 sm:text-2xl"
                        style={{
                            animationDuration: `${title.length * 35}ms`,
                            animationTimingFunction: `steps(${title.length}, end)`,
                        }}
                    >
                        {title}
                    </h2>
                    <p className="mt-1.5 max-w-lg text-xs leading-5 text-neutral-600 sm:text-[13px]">
                        {description}
                    </p>

                    {(actions || visibilityButton) && (
                        <div
                            className={`dashboard-banner-actions mt-4 flex flex-wrap items-center gap-2 ${actionsClassName}`}
                        >
                            {actions}
                            {visibilityButton}
                        </div>
                    )}
                </div>

                {hasMetrics && metrics && (
                    <div className="hidden shrink-0 items-stretch gap-2.5 rounded-2xl border border-white/90 bg-white/85 p-2.5 shadow-sm backdrop-blur-md lg:flex">
                        {metrics.slice(0, 4).map((metric, idx) => (
                            <div
                                key={`${metric.label}-${idx}`}
                                className="flex min-w-[116px] items-center gap-2.5 rounded-xl border border-orange-100/80 bg-white px-3.5 py-2.5"
                            >
                                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-500">
                                    <Icon
                                        name={idx === 0 ? sidebarIcon : 'check-circle'}
                                        size={15}
                                    />
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate text-[10px] font-medium text-neutral-500">
                                        {metric.label}
                                    </p>
                                    <p className="text-lg leading-tight font-bold text-neutral-900">
                                        {typeof metric.value === 'number'
                                            ? metric.value.toLocaleString('id-ID')
                                            : metric.value}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </DashboardImageBanner>
    );
}
