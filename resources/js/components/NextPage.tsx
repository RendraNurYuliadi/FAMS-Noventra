'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import { useEffect } from 'react';
import { LegacyPageContext } from '../lib/next-compat';
import { registerRouteLoader } from '../lib/route-prefetch';
import DashboardLayout from './layouts/DashboardLayout';
import { useTheme } from './ThemeProvider';
import type { ReportTab } from '../pages/dashboard/laporan';

type SessionUser = {
    id: string;
    name: string;
    email: string;
    role: string;
    avatar?: string;
};

type PageProps = {
    email: string;
    status?: string;
    title?: string;
    code?: string;
};

function PageLoading() {
    return (
        <div
            role="status"
            className="mx-auto min-h-[40vh] w-full max-w-7xl px-4 py-8"
        >
            <span className="sr-only">Memuat halaman...</span>
            <div className="h-8 w-1/3 animate-pulse rounded-lg bg-neutral-200" />
            <div className="mt-6 h-48 animate-pulse rounded-2xl bg-neutral-100" />
        </div>
    );
}

function loadPage(
    loader: () => Promise<{ default: ComponentType<PageProps> }>,
    paths: string[] = [],
): ComponentType<PageProps> {
    for (const path of paths) registerRouteLoader(path, loader);
    return dynamic<PageProps>(loader, { loading: PageLoading });
}

function loadPageWithProps<P>(
    loader: () => Promise<{ default: ComponentType<P> }>,
    paths: string[] = [],
): ComponentType<P> {
    for (const path of paths) registerRouteLoader(path, loader);
    return dynamic<P>(loader, { loading: PageLoading });
}

const Welcome = loadPage(() => import('../pages/welcome'), ['/']);
const InclusiveDesign = loadPage(() => import('../pages/inclusive-design'), ['/inclusive-design']);
const ResponsiveDesign = loadPage(() => import('../pages/responsive-design'), ['/responsive-design']);
const Login = loadPage(() => import('../pages/auth/login'), ['/login']);
const Register = loadPage(() => import('../pages/auth/register'), ['/register']);
const ForgotPassword = loadPage(() => import('../pages/auth/forgot-password'), ['/forgot-password']);
const PasswordResetSent = loadPage(
    () => import('../pages/auth/password-reset-sent'),
    ['/forgot-password/verify'],
);
const ResetPassword = loadPage(() => import('../pages/auth/reset-password'), ['/reset-password']);
const VerifyEmail = loadPage(() => import('../pages/auth/verify-email'), ['/verify-email']);
const Dashboard = loadPage(() => import('../pages/dashboard/index'), ['/dashboard']);
const DashboardOverview = loadPage(
    () => import('../pages/dashboard/overview'),
    ['/dashboard/overview'],
);
const PublicAssetDetail = loadPageWithProps<{ code: string }>(
    () => import('../pages/public/asset-detail'),
    ['/asset-public'],
);
const PublicCatalogPage = loadPage(() => import('../pages/public/catalog'), ['/katalog']);
const PublicArticlesPage = loadPage(() => import('../pages/public/articles'), ['/artikel']);
const PublicContactPage = loadPage(() => import('../pages/public/contact'), ['/kontak']);
const PublicAboutPage = loadPage(() => import('../pages/public/about'), ['/tentang']);
const PrivacyPolicyPage = loadPage(() => import('../pages/public/privacy'), ['/privacy']);
const Placeholder = loadPageWithProps<{ title: string }>(
    () => import('../pages/dashboard/Placeholder'),
    ['/dashboard/pengaturan'],
);
const Asset = loadPage(() => import('../pages/dashboard/aset/index'), ['/dashboard/aset']);
const AssetCatalog = loadPage(
    () => import('../pages/dashboard/aset/katalog'),
    ['/dashboard/aset/katalog'],
);
const ReportDashboard = loadPageWithProps<{ initialTab: ReportTab }>(
    () => import('../pages/dashboard/laporan'),
    [
        '/dashboard/laporan',
        '/dashboard/laporan/aset',
        '/dashboard/laporan/peminjaman',
        '/dashboard/laporan/pengembalian',
        '/dashboard/laporan/kerusakan',
        '/dashboard/laporan/pemeliharaan',
        '/dashboard/laporan/pengguna',
        '/dashboard/laporan/organisasi',
    ],
);
const Borrowing = loadPageWithProps<{}>(
    () => import('../pages/dashboard/peminjaman/index'),
    ['/dashboard/peminjaman'],
);
const BorrowingCalendar = loadPage(
    () => import('../pages/dashboard/peminjaman/kalender'),
    ['/dashboard/peminjaman/kalender'],
);
const BorrowingApproval = loadPage(
    () => import('../pages/dashboard/peminjaman/persetujuan'),
    ['/dashboard/peminjaman/persetujuan'],
);
const BorrowingQrScan = loadPage(
    () => import('../pages/dashboard/peminjaman/qr-scan'),
    ['/dashboard/peminjaman/qr-scan'],
);
const Returns = loadPage(() => import('../pages/dashboard/pengembalian/index'), ['/dashboard/pengembalian']);
const ReturnInspection = loadPage(
    () => import('../pages/dashboard/pengembalian/pemeriksaan'),
    ['/dashboard/pengembalian/pemeriksaan'],
);
const Complaints = loadPage(
    () => import('../pages/dashboard/pengaduan/index'),
    ['/dashboard/pengaduan', '/dashboard/pengaduan/riwayat'],
);
const Maintenance = loadPage(
    () => import('../pages/dashboard/pemeliharaan/index'),
    ['/dashboard/pemeliharaan'],
);
const Users = loadPageWithProps<{}>(
    () => import('../pages/dashboard/pengguna/index'),
    ['/dashboard/pengguna'],
);
const Organizations = loadPageWithProps<{}>(
    () => import('../pages/dashboard/pengguna/organisasi/index'),
    ['/dashboard/pengguna/organisasi'],
);
const Faculties = loadPage(
    () => import('../pages/dashboard/pengguna/fakultas'),
    ['/dashboard/pengguna/fakultas'],
);
const StudyPrograms = loadPage(
    () => import('../pages/dashboard/pengguna/prodi'),
    ['/dashboard/pengguna/prodi'],
);
const Profile = loadPage(() => import('../pages/dashboard/pengaturan/profil'), ['/dashboard/pengaturan/profil']);
const ContactSubmissions = loadPage(
    () => import('../pages/dashboard/pengaturan/pesan-kontak'),
    ['/dashboard/pengaturan/pesan-kontak'],
);
const LandingArticles = loadPage(
    () => import('../pages/dashboard/pengaturan/artikel'),
    ['/dashboard/pengaturan/artikel'],
);
const ManualBookAdmin = loadPage(
    () => import('../pages/dashboard/pengaturan/manual-book'),
    ['/dashboard/pengaturan/manual-book'],
);
const ArticleLibrary = loadPage(() => import('../pages/dashboard/artikel'), ['/dashboard/artikel']);
const LandingFAQs = loadPage(
    () => import('../pages/dashboard/pengaturan/faq'),
    ['/dashboard/pengaturan/faq'],
);
const LandingTestimonials = loadPage(
    () => import('../pages/dashboard/pengaturan/testimoni'),
    ['/dashboard/pengaturan/testimoni'],
);
const EmailSubscribers = loadPage(
    () => import('../pages/dashboard/pengaturan/subscriber'),
    ['/dashboard/pengaturan/subscriber'],
);
const AssetDataSettings = loadPage(() => import('../pages/dashboard/setting'), ['/dashboard/setting']);
const TestimonialSubmission = loadPage(
    () => import('../pages/dashboard/pengembalian/testimoni'),
    ['/dashboard/pengembalian/testimoni'],
);
const Notifications = loadPage(
    () => import('../pages/dashboard/notifikasi'),
    ['/dashboard/notifikasi'],
);
const ActivityLogs = loadPage(
    () => import('../pages/dashboard/log-aktivitas'),
    ['/dashboard/log-aktivitas'],
);

function reportPage(initialTab: ReportTab): ComponentType<PageProps> {
    return function DashboardReportPage() {
        return <ReportDashboard initialTab={initialTab} />;
    };
}

const pages: Record<string, ComponentType<PageProps>> = {
    '/': Welcome,
    '/katalog': PublicCatalogPage,
    '/artikel': PublicArticlesPage,
    '/kontak': PublicContactPage,
    '/tentang': PublicAboutPage,
    '/privacy': PrivacyPolicyPage,
    '/inclusive-design': InclusiveDesign,
    '/responsive-design': ResponsiveDesign,
    '/login': Login,
    '/register': Register,
    '/forgot-password': ForgotPassword,
    '/forgot-password/verify': PasswordResetSent,
    '/reset-password': ResetPassword,
    '/verify-email': VerifyEmail,
    '/dashboard': Dashboard,
    '/dashboard/overview': DashboardOverview,
    '/asset-public': ({ code }) => (
        <PublicAssetDetail code={code ?? ''} />
    ),
    '/dashboard/artikel': ArticleLibrary,
    '/dashboard/aset': Asset,
    '/dashboard/aset/katalog': AssetCatalog,
    '/dashboard/peminjaman': () => <Borrowing />,
    '/dashboard/peminjaman/kalender': BorrowingCalendar,
    '/dashboard/peminjaman/persetujuan': BorrowingApproval,
    '/dashboard/peminjaman/qr-scan': BorrowingQrScan,
    '/dashboard/pengembalian': Returns,
    '/dashboard/pengembalian/pemeriksaan': ReturnInspection,
    '/dashboard/pengembalian/testimoni': TestimonialSubmission,
    '/dashboard/pengaduan': Complaints,
    '/dashboard/pengaduan/riwayat': Complaints,
    '/dashboard/pengguna': () => <Users />,
    '/dashboard/pengguna/organisasi': () => <Organizations />,
    '/dashboard/pengguna/fakultas': Faculties,
    '/dashboard/pengguna/prodi': StudyPrograms,
    '/dashboard/pemeliharaan': Maintenance,
    '/dashboard/laporan': reportPage('overview'),
    '/dashboard/laporan/aset': reportPage('assets'),
    '/dashboard/laporan/peminjaman': reportPage('borrowings'),
    '/dashboard/laporan/pengembalian': reportPage('returns'),
    '/dashboard/laporan/kerusakan': reportPage('damages'),
    '/dashboard/laporan/pemeliharaan': reportPage('maintenance'),
    '/dashboard/laporan/pengguna': reportPage('users'),
    '/dashboard/laporan/organisasi': reportPage('organizations'),
    '/dashboard/pengaturan': ({ title }) => (
        <Placeholder title={title ?? 'Manual Book'} />
    ),
    '/dashboard/pengaturan/profil': Profile,
    '/dashboard/pengaturan/pesan-kontak': ContactSubmissions,
    '/dashboard/pengaturan/artikel': LandingArticles,
    '/dashboard/pengaturan/manual-book': ManualBookAdmin,
    '/dashboard/pengaturan/faq': LandingFAQs,
    '/dashboard/pengaturan/testimoni': LandingTestimonials,
    '/dashboard/pengaturan/subscriber': EmailSubscribers,
    '/dashboard/setting': AssetDataSettings,
    '/dashboard/notifikasi': Notifications,
    '/dashboard/log-aktivitas': ActivityLogs,
};

const placeholderTitles: Record<string, string> = {
    '/dashboard/pemeliharaan': 'Data Pemeliharaan',
    '/dashboard/laporan/aset': 'Laporan Aset',
    '/dashboard/laporan/peminjaman': 'Laporan Peminjaman',
    '/dashboard/laporan/kerusakan': 'Laporan Kerusakan',
    '/dashboard/laporan/pengembalian': 'Laporan Pengembalian',
    '/dashboard/laporan/pemeliharaan': 'Laporan Pemeliharaan',
    '/dashboard/laporan/pengguna': 'Laporan Pengguna',
    '/dashboard/laporan/organisasi': 'Laporan Organisasi',
    '/dashboard/pengaturan': 'Manual Book',
    '/dashboard/pengaturan/profil': 'Profil Saya',
    '/dashboard/pengaturan/pesan-kontak': 'Pesan Kontak',
    '/dashboard/pengaturan/artikel': 'Kelola Artikel',
    '/dashboard/pengaturan/manual-book': 'Kelola Manual Book',
    '/dashboard/pengaturan/faq': 'Kelola FAQ',
    '/dashboard/pengaturan/testimoni': 'Kelola Testimoni',
    '/dashboard/pengaturan/subscriber': 'Email Subscriber',
    '/dashboard/setting': 'Setting',
    '/dashboard/notifikasi': 'Notifikasi',
    '/dashboard/log-aktivitas': 'Log Aktivitas',
};

const authPaths = new Set([
    '/login',
    '/register',
    '/forgot-password',
    '/forgot-password/verify',
    '/reset-password',
    '/verify-email',
]);

export default function NextPage({
    pathname,
    email,
    status,
    user,
}: {
    pathname: string;
    email: string;
    status: string;
    user: SessionUser | null;
}) {
    const { theme } = useTheme();
    const isDashboardPage =
        pathname === '/dashboard' || pathname.startsWith('/dashboard/');
    const isThemeScopedPage = isDashboardPage || authPaths.has(pathname);

    useEffect(() => {
        if (isThemeScopedPage && theme === 'dark') {
            document.body.dataset.famsThemeScope = 'dark';
        } else {
            delete document.body.dataset.famsThemeScope;
        }

        return () => {
            delete document.body.dataset.famsThemeScope;
        };
    }, [isThemeScopedPage, theme]);

    const PageComponent = pages[pathname];
    const publicAssetMatch = pathname.match(/^\/aset\/([^/]+)$/);
    const PublicPageComponent = publicAssetMatch
        ? pages['/asset-public']
        : null;

    if (!PageComponent && !PublicPageComponent) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-surface-warm p-6 text-center">
                <div>
                    <h1 className="text-2xl font-semibold">
                        Halaman tidak ditemukan
                    </h1>
                    <a className="mt-4 inline-block text-primary-600" href="/">
                        Kembali ke beranda
                    </a>
                </div>
            </main>
        );
    }

    return (
        <LegacyPageContext pathname={pathname} user={user}>
            {PublicPageComponent && publicAssetMatch ? (
                <PublicPageComponent
                    code={decodeURIComponent(publicAssetMatch[1])}
                    email={email}
                    status={status || undefined}
                />
            ) : isDashboardPage ? (
                <DashboardLayout>
                    <PageComponent
                        email={email}
                        status={status || undefined}
                        title={placeholderTitles[pathname]}
                    />
                </DashboardLayout>
            ) : authPaths.has(pathname) ? (
                <div className="auth-theme" data-theme={theme}>
                    <PageComponent
                        email={email}
                        status={status || undefined}
                        title={placeholderTitles[pathname]}
                    />
                </div>
            ) : (
                <PageComponent
                    email={email}
                    status={status || undefined}
                    title={placeholderTitles[pathname]}
                />
            )}
        </LegacyPageContext>
    );
}
