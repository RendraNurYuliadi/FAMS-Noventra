import { after } from 'next/server';
import { notFound, redirect } from 'next/navigation';
import {
    getPasswordResetEmail,
    getSessionUser,
} from '@/lib/server/auth';
import { recordPageActivity } from '@/lib/server/activity';
import { canAccessDashboardPath } from '@/lib/dashboard-access';
import NextPage from '@/components/NextPage';

const dashboardPaths = [
    '/dashboard',
    '/dashboard/overview',
    '/dashboard/artikel',
    '/dashboard/aset',
    '/dashboard/aset/katalog',
    '/dashboard/peminjaman',
    '/dashboard/peminjaman/kalender',
    '/dashboard/peminjaman/persetujuan',
    '/dashboard/peminjaman/qr-scan',
    '/dashboard/pengembalian/pemeriksaan',
    '/dashboard/pengembalian/testimoni',
    '/dashboard/pengaduan',
    '/dashboard/pengaduan/riwayat',
    '/dashboard/pemeliharaan',
    '/dashboard/laporan',
    '/dashboard/laporan/aset',
    '/dashboard/laporan/peminjaman',
    '/dashboard/laporan/pengembalian',
    '/dashboard/laporan/kerusakan',
    '/dashboard/laporan/pemeliharaan',
    '/dashboard/laporan/pengguna',
    '/dashboard/laporan/organisasi',
    '/dashboard/notifikasi',
    '/dashboard/log-aktivitas',
    '/dashboard/pengguna',
    '/dashboard/pengguna/organisasi',
    '/dashboard/pengguna/fakultas',
    '/dashboard/pengguna/prodi',
    '/dashboard/pengaturan',
    '/dashboard/pengaturan/profil',
    '/dashboard/pengaturan/pesan-kontak',
    '/dashboard/pengaturan/artikel',
    '/dashboard/pengaturan/manual-book',
    '/dashboard/pengaturan/faq',
    '/dashboard/pengaturan/testimoni',
    '/dashboard/pengaturan/subscriber',
    '/dashboard/setting',
];

const guestOnlyPaths = ['/login', '/register'];
const publicPaths = [
    '/',
    '/katalog',
    '/artikel',
    '/kontak',
    '/tentang',
    '/privacy',
    '/inclusive-design',
    '/responsive-design',
    '/login',
    '/register',
    '/forgot-password',
    '/forgot-password/verify',
    '/reset-password',
    '/verify-email',
];

type Props = {
    params: Promise<{ segments?: string[] }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function Page({ params, searchParams }: Props) {
    const [{ segments = [] }, query] = await Promise.all([
        params,
        searchParams,
    ]);
    const pathname = segments.length ? `/${segments.join('/')}` : '/';
    if (pathname === '/dashboard/peminjaman/pengajuan') {
        redirect('/dashboard/peminjaman');
    }
    if (pathname === '/dashboard/pemeliharaan/jadwal') {
        redirect('/dashboard/pemeliharaan');
    }
    if (pathname === '/splash-login') {
        const loginParams = new URLSearchParams();
        for (const [key, value] of Object.entries(query)) {
            if (typeof value === 'string') {
                loginParams.set(key, value);
            } else if (Array.isArray(value)) {
                value.forEach((entry) => loginParams.append(key, entry));
            }
        }
        const loginQuery = loginParams.toString();
        redirect(`/login${loginQuery ? `?${loginQuery}` : ''}`);
    }
    if (!publicPaths.includes(pathname) && !dashboardPaths.includes(pathname)) {
        if (!/^\/aset\/[^/]+$/.test(pathname)) notFound();
    }
    const user = await getSessionUser();

    if (
        pathname === '/dashboard/peminjaman' &&
        (user?.role === 'admin' || user?.role === 'pengelola')
    ) {
        redirect('/dashboard/peminjaman/persetujuan');
    }

    if (dashboardPaths.includes(pathname)) {
        if (!user) redirect('/login');
        if (!canAccessDashboardPath(user.role, pathname)) notFound();
        after(() => recordPageActivity(user, pathname));
    } else if (guestOnlyPaths.includes(pathname) && user) {
        redirect('/dashboard');
    }

    const resetEmail =
        pathname === '/reset-password'
            ? await getPasswordResetEmail()
            : null;
    if (pathname === '/reset-password' && !resetEmail) {
        redirect(
            '/forgot-password?status=' +
                encodeURIComponent(
                    'Sesi verifikasi berakhir. Silakan minta kode reset password baru.',
                ),
        );
    }

    const email =
        resetEmail ??
        (typeof query.email === 'string' ? query.email : '');
    const status = typeof query.status === 'string' ? query.status : '';

    return (
        <NextPage
            pathname={pathname}
            email={email}
            status={status}
            user={user}
        />
    );
}
