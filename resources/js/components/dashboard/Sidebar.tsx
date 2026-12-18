import { useEffect, useState } from 'react';
import { Link, usePage } from '@/lib/next-compat';
import Icon from '../Icon';
import SidebarMenu from './SidebarMenu';
import { dashboardMenu, settingsMenu } from '../config/dashboard-menu';
import { filterDashboardMenu } from '../../lib/dashboard-access';
import LogoutAction from './LogoutAction';
import {
    managementErrorMessage,
    managementRequest,
} from '@/lib/management-client';
import famsLogo from '../../../images/fams-logo.png';

type SidebarProps = {
    collapsed: boolean;
    onToggle: () => void;
    mobileOpen: boolean;
    onCloseMobile: () => void;
};

export default function Sidebar({
    collapsed,
    onToggle,
    mobileOpen,
    onCloseMobile,
}: SidebarProps) {
    const page = usePage<{
        auth: {
            user: {
                name: string;
                role: string;
                avatar?: string;
            } | null;
        };
    }>();
    const { auth } = page.props;
    const role = auth.user?.role;
    const isCollapsed = collapsed && !mobileOpen;
    const [badgeCounts, setBadgeCounts] = useState<Record<string, number>>({});
    const [badgeError, setBadgeError] = useState('');

    useEffect(() => {
        let active = true;
        const loadCounts = async () => {
            try {
                const result = await managementRequest<{
                    counts: Record<string, number>;
                }>('/api/dashboard/menu-counts');
                if (
                    !result.counts ||
                    typeof result.counts !== 'object' ||
                    Array.isArray(result.counts) ||
                    Object.values(result.counts).some(
                        (count) =>
                            !Number.isSafeInteger(count) || count < 0,
                    )
                ) {
                    throw new Error('Data pengingat menu tidak valid.');
                }
                if (active) {
                    setBadgeCounts(result.counts);
                    setBadgeError('');
                }
            } catch (error: unknown) {
                if (active) {
                    setBadgeError(managementErrorMessage(error));
                }
            }
        };

        const onDataChanged = () => {
            void loadCounts();
        };
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                void loadCounts();
            }
        };

        void loadCounts();
        const refreshTimer = window.setInterval(() => {
            if (document.visibilityState === 'visible') {
                void loadCounts();
            }
        }, 60_000);
        window.addEventListener('fams:data-changed', onDataChanged);
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            active = false;
            window.clearInterval(refreshTimer);
            window.removeEventListener('fams:data-changed', onDataChanged);
            document.removeEventListener(
                'visibilitychange',
                onVisibilityChange,
            );
        };
    }, [role]);
    const visibleDashboardMenu = filterDashboardMenu(
        dashboardMenu,
        role ?? '',
    ).filter((item) => item.href !== '/dashboard/notifikasi');
    const visibleSettingsMenu = filterDashboardMenu(settingsMenu, role ?? '');
    const mainMenu = visibleDashboardMenu.filter(
        (item) => item.section === 'main',
    );
    const operationsMenu = visibleDashboardMenu.filter(
        (item) => item.section === 'operations',
    );
    const systemMenu = [
        ...visibleDashboardMenu.filter(
            (item) => item.section === 'settings',
        ),
        ...visibleSettingsMenu,
    ];
    const sections = [
        {
            label: 'MENU UTAMA',
            collapsedLabel: 'UTAMA',
            items: mainMenu,
        },
        {
            label: 'OPERASIONAL',
            collapsedLabel: 'OPERASI',
            items: operationsMenu,
        },
        {
            label: 'PENGATURAN & SISTEM',
            collapsedLabel: 'SISTEM',
            items: systemMenu,
        },
    ].filter((section) => section.items.length > 0);
    return (
        <>
            {/* Mobile overlay */}
            {mobileOpen && (
                <button
                    type="button"
                    aria-label="Tutup sidebar"
                    onClick={onCloseMobile}
                    className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] lg:hidden"
                />
            )}

            <aside
                className={`dashboard-mobile-sidebar fixed inset-y-3 left-3 z-50 flex h-[calc(100dvh-1.5rem)] w-[min(86vw,272px)] flex-col rounded-2xl border border-neutral-200/85 bg-white text-neutral-800 shadow-[0_12px_36px_var(--palette-slate-900-alpha-08)] transition-[width,transform] duration-300 ease-in-out lg:sticky lg:inset-y-auto lg:top-4 lg:left-auto lg:z-40 lg:my-4 lg:mr-0 lg:ml-4 lg:h-[calc(100dvh-2rem)] lg:translate-x-0 lg:shadow-[0_4px_24px_var(--palette-slate-900-alpha-04)] ${isCollapsed ? 'lg:w-[82px]' : 'lg:w-[272px]'} ${mobileOpen ? 'translate-x-0' : '-translate-x-[calc(100%_+_1rem)] lg:translate-x-0'} `}
            >
                {/* Logo: fixed at top */}
                <div
                    className={`dashboard-sidebar-header flex h-[72px] shrink-0 items-center rounded-t-2xl border-b border-neutral-100 ${
                        isCollapsed
                            ? 'justify-center px-3'
                            : 'justify-between px-5'
                    }`}
                >
                    <Link
                        href="/dashboard"
                        onClick={onCloseMobile}
                        className="flex min-w-0 items-center gap-3"
                    >
                        <img
                            src={famsLogo.src}
                            alt={isCollapsed ? 'FAMS' : ''}
                            className="h-10 w-10 shrink-0 scale-[1.5] object-contain"
                        />

                        {!isCollapsed && (
                            <div className="min-w-0">
                                <p className="text-base leading-tight font-bold tracking-tight text-neutral-900">
                                    FAMS
                                    <span className="text-primary-500">.</span>
                                </p>
                                <p className="mt-0.5 truncate text-[9px] font-semibold tracking-[0.12em] text-neutral-400">
                                    FACULTY ASSET MANAGEMENT
                                </p>
                            </div>
                        )}
                    </Link>

                    {!isCollapsed && (
                        <button
                            type="button"
                            onClick={onToggle}
                            title="Ciutkan sidebar"
                            className="hidden h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 lg:flex"
                        >
                            <Icon name="chevron-left" className="h-4 w-4" />
                        </button>
                    )}

                    {isCollapsed && (
                        <button
                            type="button"
                            onClick={onToggle}
                            title="Perluas sidebar"
                            className="absolute top-6 right-[-13px] hidden h-7 w-7 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-500 shadow-sm transition hover:border-primary-200 hover:text-primary-600 lg:flex"
                        >
                            <Icon name="chevron-right" className="h-4 w-4" />
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={onCloseMobile}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 lg:hidden"
                        aria-label="Tutup sidebar"
                    >
                        <Icon name="close" className="h-5 w-5" />
                    </button>
                </div>

                {/* Scrollable menu area only */}
                <div
                    className="dashboard-sidebar-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-5"
                    style={{
                        scrollbarWidth: 'thin',
                        scrollbarColor: 'var(--palette-border-dashboard) transparent',
                    }}
                >
                    {sections.map((section, sectionIndex) => (
                        <div
                            key={section.label}
                            className={`dashboard-sidebar-section ${
                                sectionIndex > 0
                                    ? 'mt-5 border-t border-neutral-100 pt-5'
                                    : ''
                            }`}
                        >
                            <p
                                className={`dashboard-sidebar-section-title mb-2.5 px-3 text-[10px] font-bold tracking-[0.14em] text-neutral-400 ${
                                    isCollapsed ? 'text-center' : ''
                                }`}
                            >
                                {isCollapsed
                                    ? section.collapsedLabel
                                    : section.label}
                            </p>
                            <nav className="sidebar-menu-enter space-y-1">
                                {section.items.map((item) => (
                                    <SidebarMenu
                                        key={`${item.title}:${item.href}`}
                                        item={item}
                                        badgeCounts={badgeCounts}
                                        collapsed={isCollapsed}
                                        onNavigate={onCloseMobile}
                                    />
                                ))}
                            </nav>
                        </div>
                    ))}
                    {badgeError && (
                        <p
                            role="status"
                            title={badgeError}
                            className="mt-3 rounded-lg bg-amber-50 px-3 py-1.5 text-[10px] leading-4 text-amber-700"
                        >
                            Pengingat menu belum dapat dimuat.
                        </p>
                    )}
                </div>

                <div className="dashboard-sidebar-footer shrink-0 rounded-b-2xl border-t border-neutral-100 p-3">
                    <LogoutAction
                        user={{
                            name: auth.user?.name ?? 'Pengguna',
                            role: auth.user?.role ?? '',
                            avatar: auth.user?.avatar,
                        }}
                    >
                        {(requestLogout) => (
                            <button
                                type="button"
                                onClick={() => {
                                    onCloseMobile();
                                    requestLogout();
                                }}
                                title={
                                    isCollapsed
                                        ? 'Keluar dari akun'
                                        : undefined
                                }
                                aria-label="Keluar dari akun"
                                className={`dashboard-sidebar-logout flex h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-primary-500 text-sm font-semibold text-white shadow-sm shadow-primary-500/20 transition hover:bg-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 active:bg-red-700 ${
                                    isCollapsed ? 'px-0' : 'px-4'
                                }`}
                            >
                                <Icon
                                    name="arrow-right"
                                    className="h-4 w-4 shrink-0"
                                />
                                {!isCollapsed && <span>Keluar</span>}
                            </button>
                        )}
                    </LogoutAction>
                </div>
            </aside>
        </>
    );
}
