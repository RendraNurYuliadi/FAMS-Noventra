import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import { usePage } from '@/lib/next-compat';
import type { IconName } from '../Icon';

type DashboardMetricVisibilityContextValue = {
    visible: boolean;
    isBorrower: boolean;
    hasBanner: boolean;
    hasMetricGroups: boolean;
    registeredMetrics: DashboardMetric[];
    toggleVisibility: () => void;
    registerBanner: () => () => void;
    registerMetricGroup: () => () => void;
    registerMetrics: (
        id: string,
        metrics: DashboardMetric[],
    ) => () => void;
};

export type DashboardMetric = {
    label: string;
    value: number | string;
    icon?: IconName;
    description?: string;
    trend?: string;
};

const DashboardMetricVisibilityContext =
    createContext<DashboardMetricVisibilityContextValue | null>(null);

export function useDashboardMetricVisibility() {
    return useContext(DashboardMetricVisibilityContext);
}

export function DashboardMetricVisibilityProvider({
    children,
    pathname,
}: {
    children: ReactNode;
    pathname: string;
}) {
    const { props } = usePage<{
        auth: { user: { role?: string } | null };
    }>();
    const isBorrower =
        props.auth.user?.role?.trim().toLowerCase() === 'peminjam';
    const [visible, setVisible] = useState(pathname === '/dashboard');
    const [bannerCount, setBannerCount] = useState(0);
    const [metricGroupCount, setMetricGroupCount] = useState(0);
    const [metricGroups, setMetricGroups] = useState<
        { id: string; metrics: DashboardMetric[] }[]
    >([]);
    const toggleVisibility = useCallback(
        () => setVisible((current) => !current),
        [],
    );
    const registerBanner = useCallback(() => {
        setBannerCount((current) => current + 1);
        return () => setBannerCount((current) => Math.max(0, current - 1));
    }, []);
    const registerMetricGroup = useCallback(() => {
        setMetricGroupCount((current) => current + 1);
        return () =>
            setMetricGroupCount((current) => Math.max(0, current - 1));
    }, []);
    const registerMetrics = useCallback(
        (id: string, metrics: DashboardMetric[]) => {
            setMetricGroups((current) => [
                ...current.filter((group) => group.id !== id),
                { id, metrics },
            ]);
            return () =>
                setMetricGroups((current) =>
                    current.filter((group) => group.id !== id),
                );
        },
        [],
    );
    const registeredMetrics = useMemo(
        () => metricGroups.flatMap((group) => group.metrics),
        [metricGroups],
    );
    const value = useMemo(
        () => ({
            visible,
            isBorrower,
            hasBanner: bannerCount > 0,
            hasMetricGroups: metricGroupCount > 0,
            registeredMetrics,
            toggleVisibility,
            registerBanner,
            registerMetricGroup,
            registerMetrics,
        }),
        [
            bannerCount,
            isBorrower,
            metricGroupCount,
            registerBanner,
            registerMetricGroup,
            registerMetrics,
            registeredMetrics,
            toggleVisibility,
            visible,
        ],
    );

    return (
        <DashboardMetricVisibilityContext.Provider value={value}>
            {children}
        </DashboardMetricVisibilityContext.Provider>
    );
}

export default function DashboardMetricVisibility({
    children,
    actions,
    alignActionsOnMobile = false,
    mobileToolbarRows = false,
    mobileSecondaryActions,
    showChildrenOnNonDashboard = false,
    showChildrenForBorrower = false,
}: {
    children: ReactNode;
    actions?: ReactNode;
    alignActionsOnMobile?: boolean;
    mobileToolbarRows?: boolean;
    mobileSecondaryActions?: ReactNode;
    showChildrenOnNonDashboard?: boolean;
    showChildrenForBorrower?: boolean;
}) {
    const { url } = usePage();
    const pathname = url.split('?')[0].replace(/\/$/, '') || '/dashboard';
    const sharedVisibility = useDashboardMetricVisibility();
    const [fallbackVisible] = useState(
        pathname === '/dashboard',
    );
    const isDashboard = pathname === '/dashboard';
    const visible = isDashboard
        ? (sharedVisibility?.visible ?? fallbackVisible)
        : false;
    const toolbarRowsEnabled =
        mobileToolbarRows && mobileSecondaryActions !== undefined;

    useEffect(
        () => sharedVisibility?.registerMetricGroup(),
        [sharedVisibility?.registerMetricGroup],
    );

    return (
        <div className="space-y-3">
            <div
                className={`flex ${
                    alignActionsOnMobile
                        ? 'flex-row items-center justify-start gap-2 md:justify-between'
                        : 'flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'
                } ${toolbarRowsEnabled ? 'dashboard-mobile-toolbar-layout' : ''}`}
            >
                {toolbarRowsEnabled ? (
                    <>
                        <div className="dashboard-mobile-toolbar-primary">
                            {actions && (
                                <div className="dashboard-mobile-toolbar-actions flex flex-wrap items-center justify-start gap-2 md:justify-end">
                                    {actions}
                                </div>
                            )}
                        </div>
                        <div className="dashboard-mobile-toolbar-secondary">
                            {mobileSecondaryActions}
                        </div>
                    </>
                ) : (
                    <>
                        {actions && (
                            <div
                                className={`flex flex-wrap items-center justify-start gap-2 ${
                                    alignActionsOnMobile
                                        ? 'md:justify-end'
                                        : 'sm:justify-end'
                                }`}
                            >
                                {actions}
                            </div>
                        )}
                    </>
                )}
            </div>
            {(!sharedVisibility?.isBorrower || showChildrenForBorrower) &&
                (visible || (!isDashboard && showChildrenOnNonDashboard)) &&
                children}
        </div>
    );
}
