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
import Icon from '../Icon';

type DashboardMetricVisibilityContextValue = {
    visible: boolean;
    hasBanner: boolean;
    hasMetricGroups: boolean;
    toggleVisibility: () => void;
    registerBanner: () => () => void;
    registerMetricGroup: () => () => void;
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
    const [visible, setVisible] = useState(pathname === '/dashboard');
    const [bannerCount, setBannerCount] = useState(0);
    const [metricGroupCount, setMetricGroupCount] = useState(0);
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
    const value = useMemo(
        () => ({
            visible,
            hasBanner: bannerCount > 0,
            hasMetricGroups: metricGroupCount > 0,
            toggleVisibility,
            registerBanner,
            registerMetricGroup,
        }),
        [
            bannerCount,
            metricGroupCount,
            registerBanner,
            registerMetricGroup,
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
}: {
    children: ReactNode;
    actions?: ReactNode;
    alignActionsOnMobile?: boolean;
    mobileToolbarRows?: boolean;
    mobileSecondaryActions?: ReactNode;
}) {
    const { url } = usePage();
    const pathname = url.split('?')[0].replace(/\/$/, '') || '/dashboard';
    const sharedVisibility = useDashboardMetricVisibility();
    const [fallbackVisible, setFallbackVisible] = useState(
        pathname === '/dashboard',
    );
    const visible = sharedVisibility?.visible ?? fallbackVisible;
    const toggleVisibility =
        sharedVisibility?.toggleVisibility ??
        (() => setFallbackVisible((current) => !current));
    const showLocalButton = !sharedVisibility?.hasBanner;
    const toolbarRowsEnabled =
        mobileToolbarRows && mobileSecondaryActions !== undefined;

    useEffect(
        () => sharedVisibility?.registerMetricGroup(),
        [sharedVisibility?.registerMetricGroup],
    );

    const visibilityButton = (
        <button
            type="button"
            aria-label="Ringkasan Data"
            aria-expanded={visible}
            title="Ringkasan Data"
            onClick={toggleVisibility}
            className={`dashboard-metric-visibility-button inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50 ${
                alignActionsOnMobile ? '' : 'self-start sm:self-center'
            }`}
        >
            <Icon name={visible ? 'eye-off' : 'eye'} size={15} />
            <span className="dashboard-metric-visibility-label">
                Ringkasan Data
            </span>
        </button>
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
                            {showLocalButton && visibilityButton}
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
                        {showLocalButton && visibilityButton}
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
            {visible && children}
        </div>
    );
}
