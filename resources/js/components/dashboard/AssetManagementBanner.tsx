import { useEffect, type ReactNode } from 'react';
import Icon from '../Icon';
import type { IconName } from '../Icon';
import DashboardImageBanner from './DashboardImageBanner';
import { usePage } from '@/lib/next-compat';
import { dashboardMenuIconForPath } from '../config/dashboard-menu';
import {
    useDashboardMetricVisibility,
    type DashboardMetric,
} from './DashboardMetricVisibility';

type Props = {
    title: string;
    description: string;
    contextLabel?: string;
    icon: IconName;
    statusLabel?: string;
    actions?: ReactNode;
    actionsClassName?: string;
    metrics?: DashboardMetric[];
};

export default function AssetManagementBanner({
    title,
    description,
    contextLabel = 'Manajemen Aset',
    icon,
    metrics,
}: Props) {
    const { url } = usePage();
    const metricVisibility = useDashboardMetricVisibility();
    const sidebarIcon = dashboardMenuIconForPath(url) ?? icon;
    const bannerMetrics = metricVisibility?.isBorrower
        ? []
        : metrics && metrics.length > 0
          ? metrics
          : (metricVisibility?.registeredMetrics ?? []);
    const hasMetrics = bannerMetrics.length > 0;
    useEffect(
        () => metricVisibility?.registerBanner(),
        [metricVisibility?.registerBanner],
    );

    return (
        <DashboardImageBanner
            icon={sidebarIcon}
            className="min-h-[150px] rounded-2xl sm:min-h-[176px]"
        >
            <div
                className={`relative z-10 grid min-h-[150px] grid-cols-1 items-center gap-5 p-4 sm:min-h-[176px] sm:p-6 lg:px-7 ${
                    hasMetrics
                        ? 'md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]'
                        : ''
                }`}
            >
                <div className="max-w-xl">
                    <div className="mb-2.5 inline-flex max-w-[calc(100%-3rem)] items-center gap-2 rounded-full border border-orange-200/80 bg-white/85 px-2.5 py-1 shadow-2xs backdrop-blur-sm md:max-w-none">
                        <span className="size-1.5 rounded-full bg-primary-500" />
                        <span className="min-w-0 text-[7px] font-semibold uppercase tracking-[0.14em] text-neutral-600 sm:text-[8px] md:text-[9px] md:tracking-[0.18em]">
                            Faculty Asset Management System
                        </span>
                    </div>

                    {contextLabel && (
                        <p className="text-[11px] font-semibold text-primary-600 md:text-xs">
                            {contextLabel}
                        </p>
                    )}
                    <h2
                        aria-label={title}
                        aria-live="off"
                        className="banner-title-typewriter mt-1 text-lg font-bold tracking-tight text-neutral-900 sm:text-xl md:text-2xl"
                        style={{
                            animationDuration: `${title.length * 35}ms`,
                            animationTimingFunction: `steps(${title.length}, end)`,
                        }}
                    >
                        {title}
                    </h2>
                    <p className="mt-1.5 max-w-lg text-[11px] leading-4 text-neutral-600 sm:text-xs sm:leading-5 md:text-[13px]">
                        {description}
                    </p>
                </div>

                {hasMetrics && (
                    <div
                        className={`grid w-full grid-cols-2 gap-2 rounded-2xl border border-neutral-200/80 bg-[var(--palette-surface-primary)]/90 p-2 shadow-[0_8px_24px_var(--palette-black-alpha-10)] backdrop-blur-md md:mt-16 md:justify-self-end md:gap-2.5 md:p-2.5 ${
                            bannerMetrics.length === 2
                                ? 'max-w-[340px] md:grid-cols-2'
                                : bannerMetrics.length === 3
                                  ? 'max-w-[480px] md:grid-cols-3'
                                  : 'max-w-[600px] md:grid-cols-4'
                        }`}
                    >
                        {bannerMetrics.map((metric, idx) => (
                            <div
                                key={`${metric.label}-${idx}`}
                                className="flex min-w-0 items-center gap-2 rounded-xl border border-neutral-200/80 bg-[var(--palette-surface-primary)] px-2.5 py-2 sm:gap-2.5 sm:px-3 sm:py-2.5 md:flex-col md:items-start md:gap-1.5 md:px-2.5"
                            >
                                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-orange-200/80 bg-primary-50 text-primary-500 sm:size-8">
                                    <Icon
                                        name={
                                            metric.icon ??
                                            (idx === 0
                                                ? sidebarIcon
                                                : 'check-circle')
                                        }
                                        size={15}
                                    />
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate text-[9px] font-medium text-neutral-500 sm:text-[10px] md:overflow-visible md:text-clip md:text-[11px] md:whitespace-normal">
                                        {metric.label}
                                    </p>
                                    <p className="text-base leading-tight font-bold text-neutral-900 sm:text-lg">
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
