import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { usePage } from '@/lib/next-compat';
import Sidebar from '../dashboard/Sidebar';
import Header from '../dashboard/Header';
import MutationToasts from '../dashboard/MutationToasts';
import DashboardWelcomePopup from '../dashboard/DashboardWelcomePopup';

type DashboardLayoutProps = {
    children: ReactNode;
};

const DashboardLayoutContext = createContext(false);

export default function DashboardLayout({ children }: DashboardLayoutProps) {
    const isInsideDashboardLayout = useContext(DashboardLayoutContext);

    if (isInsideDashboardLayout) return children;

    return (
        <DashboardLayoutContext.Provider value={true}>
            <DashboardShell>{children}</DashboardShell>
        </DashboardLayoutContext.Provider>
    );
}

function DashboardShell({ children }: DashboardLayoutProps) {
    const [collapsed, setCollapsed] = useState(false);
    const [sidebarPreferenceLoaded, setSidebarPreferenceLoaded] =
        useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const { url } = usePage();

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

    return (
        <div className="dashboard-theme min-h-screen bg-[#F8F9FB] text-neutral-900">
            <MutationToasts />
            <DashboardWelcomePopup />
            <div className="flex min-h-screen items-start">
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
                            {children}
                        </div>
                    </main>

                    <footer className="border-t border-neutral-200/70 bg-white/60 px-4 py-4 text-center text-xs text-neutral-400 sm:px-6 lg:px-8">
                        © {new Date().getFullYear()} FAMS — Faculty Asset
                        Management System.
                    </footer>
                </div>
            </div>
        </div>
    );
}
