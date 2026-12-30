import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { usePage } from '@/lib/next-compat';
import Sidebar from '../dashboard/Sidebar';
import Header from '../dashboard/Header';
import MutationToasts from '../dashboard/MutationToasts';
import DashboardWelcomePopup from '../dashboard/DashboardWelcomePopup';
import { DashboardMetricVisibilityProvider } from '../dashboard/DashboardMetricVisibility';
import FloatingActions from '../FloatingActions';
import { useTheme } from '../ThemeProvider';
import { UserPreferencesProvider } from '../UserPreferencesProvider';

type DashboardLayoutProps = {
    children: ReactNode;
};

const DashboardLayoutContext = createContext(false);

export default function DashboardLayout({ children }: DashboardLayoutProps) {
    const isInsideDashboardLayout = useContext(DashboardLayoutContext);

    if (isInsideDashboardLayout) return children;

    return (
        <DashboardLayoutContext.Provider value={true}>
            <UserPreferencesProvider>
                <DashboardShell>{children}</DashboardShell>
            </UserPreferencesProvider>
        </DashboardLayoutContext.Provider>
    );
}

function DashboardShell({ children }: DashboardLayoutProps) {
    const [collapsed, setCollapsed] = useState(false);
    const [sidebarPreferenceLoaded, setSidebarPreferenceLoaded] =
        useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const { url } = usePage();
    const { theme } = useTheme();

    useEffect(() => {
        setCollapsed(
            window.localStorage.getItem('fams-dashboard-sidebar-collapsed') ===
                'true',
        );
        setSidebarPreferenceLoaded(true);
    }, []);

    useEffect(() => {
        if (!sidebarPreferenceLoaded) return;
        window.localStorage.setItem(
            'fams-dashboard-sidebar-collapsed',
            String(collapsed),
        );
    }, [collapsed, sidebarPreferenceLoaded]);

    useEffect(() => {
        const sendHeartbeat = async () => {
            if (document.visibilityState !== 'visible') return;
            try {
                const response = await fetch('/api/auth/heartbeat', {
                    method: 'POST',
                    cache: 'no-store',
                });
                if (response.status === 401) {
                    window.location.assign(
                        '/login?status=' +
                            encodeURIComponent(
                                'Sesi login Anda telah berakhir (reset pukul 00:00 WIB). Silakan masuk kembali.',
                            ),
                    );
                }
            } catch {
                // Ignore transient network errors
            }
        };

        void sendHeartbeat();
        const timer = window.setInterval(() => {
            void sendHeartbeat();
        }, 60_000);
        const onVisibility = () => {
            if (document.visibilityState === 'visible') {
                void sendHeartbeat();
            }
        };
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, []);

    return (
        <div
            className="dashboard-theme relative min-h-screen bg-[var(--palette-surface-subtle)] text-neutral-900"
            data-theme={theme}
        >
            {/* Subtle dotted background texture & soft ambient glow */}
            <div className="pointer-events-none fixed inset-0 z-0 transform-gpu overflow-hidden">
                <div className="absolute -top-24 -right-24 h-[420px] w-[420px] rounded-full bg-orange-100/45 blur-[120px]" />
                <div className="absolute bottom-0 left-1/4 h-[380px] w-[380px] rounded-full bg-primary-100/35 blur-[120px]" />
                <div
                    className="absolute inset-0 opacity-50"
                    style={{
                        backgroundImage:
                            'radial-gradient(var(--palette-primary-300) 0.85px, transparent 0.85px)',
                        backgroundSize: '24px 24px',
                    }}
                />
            </div>

            <MutationToasts />
            <DashboardWelcomePopup />
            <div className="relative flex min-h-screen items-start">
                <Sidebar
                    collapsed={collapsed}
                    onToggle={() => setCollapsed((current) => !current)}
                    mobileOpen={mobileOpen}
                    onCloseMobile={() => setMobileOpen(false)}
                />

                <div className="flex min-h-screen w-full min-w-0 flex-1 flex-col">
                    <Header onOpenSidebar={() => setMobileOpen(true)} />

                    <main className="w-full min-w-0 flex-1 px-3 pt-4 pb-6 sm:px-6 sm:pt-5 sm:pb-8 lg:px-8">
                        <div key={url} className="dashboard-page-enter w-full min-w-0">
                            <DashboardMetricVisibilityProvider
                                pathname={
                                    url.split('?')[0].replace(/\/$/, '') ||
                                    '/dashboard'
                                }
                            >
                                {children}
                            </DashboardMetricVisibilityProvider>
                        </div>
                    </main>

                    <footer className="border-t border-neutral-200/70 bg-white/60 px-4 py-4 text-center text-xs text-neutral-400 sm:px-6 lg:px-8">
                        © {new Date().getFullYear()} FAMS - Faculty Asset
                        Management System.
                    </footer>
                </div>
            </div>
            <FloatingActions showScrollTop={false} />
        </div>
    );
}
