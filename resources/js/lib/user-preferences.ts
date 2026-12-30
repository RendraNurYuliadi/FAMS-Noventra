import type { DataViewMode } from '../components/dashboard/DataViewToggle';
import type { UserRole } from '../types/dashboard';

export type MenuViewCategory = 'crud' | 'non-crud';

export type MenuViewDefinition = {
    key: string;
    label: string;
    description: string;
    category: MenuViewCategory;
    defaultView: DataViewMode;
    roles: UserRole[];
};

export const MENU_VIEW_DEFINITIONS: MenuViewDefinition[] = [
    // CRUD menus (default: table)
    {
        key: '/dashboard/aset',
        label: 'Data Aset',
        description: 'Daftar dan pengelolaan inventaris aset.',
        category: 'crud',
        defaultView: 'table',
        roles: ['admin', 'pengelola'],
    },
    {
        key: '/dashboard/pengguna',
        label: 'Data Pengguna',
        description: 'Daftar akun administrator, pengelola, dan peminjam.',
        category: 'crud',
        defaultView: 'table',
        roles: ['admin'],
    },
    {
        key: '/dashboard/pengguna/organisasi',
        label: 'Data Organisasi',
        description: 'Daftar dan pengelolaan organisasi.',
        category: 'crud',
        defaultView: 'table',
        roles: ['admin'],
    },
    {
        key: '/dashboard/pengguna/fakultas',
        label: 'Kelola Fakultas',
        description: 'Data master fakultas.',
        category: 'crud',
        defaultView: 'table',
        roles: ['admin'],
    },
    {
        key: '/dashboard/pengguna/prodi',
        label: 'Kelola Prodi',
        description: 'Data master program studi.',
        category: 'crud',
        defaultView: 'table',
        roles: ['admin'],
    },
    {
        key: '/dashboard/pengaturan/artikel',
        label: 'Kelola Artikel',
        description: 'Publikasi dan pengelolaan artikel halaman utama.',
        category: 'crud',
        defaultView: 'table',
        roles: ['admin'],
    },
    {
        key: '/dashboard/pengaturan/faq',
        label: 'Kelola FAQ',
        description: 'Pertanyaan umum halaman utama.',
        category: 'crud',
        defaultView: 'table',
        roles: ['admin'],
    },
    {
        key: '/dashboard/pengaturan/testimoni',
        label: 'Kelola Testimoni',
        description: 'Testimoni pengguna pada halaman utama.',
        category: 'crud',
        defaultView: 'table',
        roles: ['admin'],
    },
    {
        key: '/dashboard/pengaturan/pesan-kontak',
        label: 'Pesan Kontak',
        description: 'Daftar pesan masuk dari halaman kontak.',
        category: 'crud',
        defaultView: 'table',
        roles: ['admin'],
    },
    {
        key: '/dashboard/pengaturan/subscriber',
        label: 'Email Subscriber',
        description: 'Daftar pelanggan berita email.',
        category: 'crud',
        defaultView: 'table',
        roles: ['admin'],
    },

    // Non-CRUD menus (default: card)
    {
        key: '/dashboard/peminjaman',
        label: 'Ajukan Peminjaman',
        description: 'Riwayat dan daftar pengajuan peminjaman Anda.',
        category: 'non-crud',
        defaultView: 'card',
        roles: ['peminjam'],
    },
    {
        key: '/dashboard/peminjaman/persetujuan',
        label: 'Persetujuan Peminjaman',
        description: 'Antrean dan status persetujuan peminjaman.',
        category: 'non-crud',
        defaultView: 'card',
        roles: ['admin', 'pengelola'],
    },
    {
        key: '/dashboard/peminjaman/qr-scan',
        label: 'Proses QR Peminjaman',
        description: 'Daftar peminjaman siap pindai QR.',
        category: 'non-crud',
        defaultView: 'card',
        roles: ['admin', 'pengelola'],
    },
    {
        key: '/dashboard/pengembalian',
        label: 'Pengembalian',
        description: 'Daftar dan status pengembalian aset.',
        category: 'non-crud',
        defaultView: 'card',
        roles: ['peminjam'],
    },
    {
        key: '/dashboard/pengembalian/pemeriksaan',
        label: 'Pemeriksaan Aset',
        description: 'Pemeriksaan kondisi aset yang dikembalikan.',
        category: 'non-crud',
        defaultView: 'card',
        roles: ['admin', 'pengelola'],
    },
    {
        key: '/dashboard/laporan',
        label: 'Laporan',
        description: 'Ringkasan dan daftar laporan operasional.',
        category: 'non-crud',
        defaultView: 'card',
        roles: ['admin', 'pengelola'],
    },
    {
        key: '/dashboard/laporan/kerusakan',
        label: 'Laporan Kerusakan',
        description: 'Daftar laporan kerusakan aset.',
        category: 'non-crud',
        defaultView: 'card',
        roles: ['admin', 'pengelola'],
    },
    {
        key: '/dashboard/log-aktivitas',
        label: 'Log Aktivitas',
        description: 'Catatan aktivitas pengguna sistem.',
        category: 'non-crud',
        defaultView: 'card',
        roles: ['admin'],
    },
    {
        key: '/dashboard/notifikasi',
        label: 'Notifikasi',
        description: 'Daftar notifikasi akun Anda.',
        category: 'non-crud',
        defaultView: 'card',
        roles: ['admin', 'pengelola', 'peminjam'],
    },
];

export const MENU_VIEW_BY_KEY = new Map(
    MENU_VIEW_DEFINITIONS.map((item) => [item.key, item]),
);

export type UserDisplayPreferences = {
    theme?: 'light' | 'dark';
    menuViewModes?: Record<string, DataViewMode>;
};

export function getDefaultMenuViewMode(menuKey: string): DataViewMode {
    const cleanKey = menuKey.split('?')[0].replace(/\/$/, '') || '/dashboard';
    return MENU_VIEW_BY_KEY.get(cleanKey)?.defaultView ?? 'card';
}

export function getMenuViewsForRole(role: string): MenuViewDefinition[] {
    return MENU_VIEW_DEFINITIONS.filter((item) =>
        item.roles.includes(role as UserRole),
    );
}

export function sanitizeMenuViewModes(
    input: unknown,
): Record<string, DataViewMode> {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        return {};
    }
    const result: Record<string, DataViewMode> = {};
    for (const [key, value] of Object.entries(input)) {
        if (
            MENU_VIEW_BY_KEY.has(key) &&
            (value === 'table' || value === 'card')
        ) {
            result[key] = value;
        }
    }
    return result;
}
