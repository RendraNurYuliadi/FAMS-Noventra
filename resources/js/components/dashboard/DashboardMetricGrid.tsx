import DashboardMetricCard from './DashboardMetricCard';
import DashboardMetricVisibility from './DashboardMetricVisibility';
import type { IconName } from '../Icon';
import Icon from '../Icon';
import { useDashboardMetricVisibility } from './DashboardMetricVisibility';
import { usePage } from '@/lib/next-compat';
import { useEffect, useId, useRef, type ReactNode } from 'react';

type Metric = {
    label: string;
    value: number | string;
    icon: IconName;
    description?: string;
    trend?: string;
};

export default function DashboardMetricGrid({
    metrics,
    actions,
    alignActionsOnMobile = false,
    mobileToolbarRows = false,
    mobileSecondaryActions,
}: {
    metrics: Metric[];
    actions?: ReactNode;
    alignActionsOnMobile?: boolean;
    mobileToolbarRows?: boolean;
    mobileSecondaryActions?: ReactNode;
}) {
    const { url } = usePage();
    const pathname = url.split('?')[0].replace(/\/$/, '') || '/dashboard';
    const visibility = useDashboardMetricVisibility();
    const metricGroupId = useId();
    const metricsSignature = JSON.stringify(metrics);
    const latestMetrics = useRef(metrics);
    latestMetrics.current = metrics;
    const showCompactWidget =
        pathname !== '/dashboard' && !visibility?.hasBanner;

    useEffect(
        () =>
            visibility?.registerMetrics(
                metricGroupId,
                latestMetrics.current,
            ),
        [metricGroupId, metricsSignature, visibility?.registerMetrics],
    );

    if (!metrics.length) return null;

    const layoutClass =
        metrics.length === 1
            ? 'max-w-md grid-cols-1'
            : `grid-cols-2 ${
                  metrics.length === 2
                      ? 'md:grid-cols-2'
                      : metrics.length === 3
                        ? 'md:grid-cols-3'
                        : 'md:grid-cols-4'
              }`;

    return (
        <DashboardMetricVisibility
            actions={actions}
            alignActionsOnMobile={alignActionsOnMobile}
            mobileToolbarRows={mobileToolbarRows}
            mobileSecondaryActions={mobileSecondaryActions}
            showChildrenOnNonDashboard={showCompactWidget}
        >
            {pathname === '/dashboard' ? (
                <section
                    aria-label="Statistik menu"
                    className={`grid gap-3 sm:gap-4 ${layoutClass}`}
                >
                    {metrics.map((metric, index) => (
                        <DashboardMetricCard
                            key={`${metric.label}-${index}`}
                            {...metric}
                            index={index}
                        />
                    ))}
                </section>
            ) : (
                <div
                    aria-label="Ringkasan statistik"
                    className="grid w-full grid-cols-2 gap-2 rounded-2xl border border-orange-100/90 bg-white/90 p-2 shadow-sm md:grid-cols-4 md:gap-2.5 md:p-2.5"
                >
                    {metrics.map((metric, index) => (
                        <div
                            key={`${metric.label}-${index}`}
                            className="flex min-w-0 items-center gap-2 rounded-xl border border-orange-100/80 bg-white px-2.5 py-2 sm:gap-2.5 sm:px-3 sm:py-2.5 md:flex-col md:items-start md:gap-1.5 md:px-2.5"
                        >
                            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-orange-200/80 bg-primary-50 text-primary-500 sm:size-8">
                                <Icon
                                    name={metric.icon}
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
        </DashboardMetricVisibility>
    );
}
