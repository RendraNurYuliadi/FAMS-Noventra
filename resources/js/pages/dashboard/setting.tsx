'use client';

import { useAutoRefresh } from '@/lib/use-auto-refresh';

import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import DashboardPageBanner from '../../components/dashboard/DashboardPageBanner';
import DataViewToggle from '../../components/dashboard/DataViewToggle';
import Icon from '../../components/Icon';
import { useTheme } from '../../components/ThemeProvider';
import { useUserPreferences } from '../../components/UserPreferencesProvider';
import { getMenuViewsForRole } from '../../lib/user-preferences';
import { usePage } from '../../lib/next-compat';
import {
    managementErrorMessage,
    managementRequest,
} from '../../lib/management-client';

type ResetCounts = {
    borrowings: number;
    returns: number;
    complaints: number;
    notifications: number;
    activityLogs: number;
    assetsToRelease: number;
};

type DeletedCounts = {
    borrowings: number;
    returns: number;
    complaints: number;
    notifications: number;
    activityLogs: number;
    assetsReleased: number;
};

const emptyCounts: ResetCounts = {
    borrowings: 0,
    returns: 0,
    complaints: 0,
    notifications: 0,
    activityLogs: 0,
    assetsToRelease: 0,
};

const resetItems: { key: keyof ResetCounts; label: string }[] = [
    { key: 'borrowings', label: 'Peminjaman dan persetujuan' },
    { key: 'returns', label: 'Pengembalian, pemeriksaan, dan data QR' },
    { key: 'complaints', label: 'Laporan kerusakan dan riwayat pemeliharaan' },
    { key: 'notifications', label: 'Notifikasi seluruh role' },
    { key: 'activityLogs', label: 'Log aktivitas seluruh akun' },
    {
        key: 'assetsToRelease',
        label: 'Data aset dengan status operasional',
    },
];

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100 disabled:cursor-not-allowed disabled:bg-neutral-50 disabled:text-neutral-400';

export default function AssetDataSettings() {
    const { props } = usePage<{
        auth: { user: { role: string } | null };
    }>();
    const role = props.auth.user?.role ?? 'peminjam';
    const isAdmin = role === 'admin';
    const { theme } = useTheme();
    const {
        getMenuViewMode,
        setMenuViewMode,
        resetMenuViewModes,
        setAccountTheme,
        saving: savingPrefs,
    } = useUserPreferences();
    const [prefSavedNotice, setPrefSavedNotice] = useState('');
    const roleMenus = getMenuViewsForRole(role);
    const crudMenus = roleMenus.filter((menu) => menu.category === 'crud');
    const nonCrudMenus = roleMenus.filter(
        (menu) => menu.category === 'non-crud',
    );
    const [counts, setCounts] = useState<ResetCounts | null>(null);
    const [confirmation, setConfirmation] = useState('');
    const [loading, setLoading] = useState(true);
    const [resetting, setResetting] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState<DeletedCounts | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    useAutoRefresh(() => setReloadKey((current) => current + 1));

    useEffect(() => {
        let active = true;
        if (!isAdmin) {
            setLoading(false);
            return () => {
                active = false;
            };
        }

        if (reloadKey === 0) setLoading(true);
        managementRequest<{ counts: ResetCounts }>(
            '/api/admin/asset-data-reset',
            { cacheDurationMs: 0 },
        )
            .then((result) => {
                if (!result.counts) {
                    throw new Error('Pratinjau reset data tidak valid.');
                }
                if (active) {
                    setCounts(result.counts);
                    setLoadError('');
                }
            })
            .catch((cause: unknown) => {
                if (active) setLoadError(managementErrorMessage(cause));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [isAdmin, reloadKey]);

    async function resetAssetData() {
        if (confirmation !== 'HAPUS' || !counts || resetting) return;

        setResetting(true);
        setError('');
        setSuccess(null);
        try {
            const result = await managementRequest<{
                deletedCounts: DeletedCounts;
            }>('/api/admin/asset-data-reset', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ confirmation }),
            });
            setSuccess(result.deletedCounts);
            setCounts(emptyCounts);
            setConfirmation('');
            setReloadKey((current) => current + 1);
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            setResetting(false);
        }
    }

    const flashPrefSaved = (message: string) => {
        setPrefSavedNotice(message);
        window.setTimeout(() => {
            setPrefSavedNotice((current) =>
                current === message ? '' : current,
            );
        }, 2500);
    };

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <DashboardPageBanner
                    title="Setting."
                    description={
                        isAdmin
                            ? 'Atur preferensi tampilan akun Anda serta pemeliharaan data operasional aset.'
                            : 'Atur preferensi tema dan tampilan data per menu khusus untuk akun Anda.'
                    }
                    icon="settings"
                />

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 p-5 sm:p-6">
                        <div className="flex items-start gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                                <Icon name="layers" size={20} />
                            </span>
                            <div>
                                <h2 className="text-lg font-bold text-neutral-900">
                                    Preferensi Tampilan Akun
                                </h2>
                                <p className="mt-1 text-sm text-neutral-500">
                                    Pengaturan ini disimpan khusus pada akun Anda
                                    dan tidak memengaruhi pengguna lain.
                                </p>
                            </div>
                        </div>
                        {prefSavedNotice && (
                            <span
                                role="status"
                                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"
                            >
                                <Icon name="check-circle" size={14} />
                                {prefSavedNotice}
                            </span>
                        )}
                    </header>

                    <div className="divide-y divide-neutral-100">
                        {/* Mode Tampilan (Tema Terang / Gelap) */}
                        <div className="flex items-center justify-between gap-4 p-5 sm:p-6">
                            <div className="flex min-w-0 items-center gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-600">
                                    <Icon
                                        name={theme === 'dark' ? 'moon' : 'sun'}
                                        size={18}
                                    />
                                </span>
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-neutral-900">
                                        Tampilan
                                    </p>
                                    <p className="mt-0.5 text-xs text-neutral-500">
                                        {theme === 'dark'
                                            ? 'Mode gelap'
                                            : 'Mode terang'}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={theme === 'dark'}
                                aria-label={
                                    theme === 'dark'
                                        ? 'Aktifkan mode terang'
                                        : 'Aktifkan mode gelap'
                                }
                                onClick={() => {
                                    const next =
                                        theme === 'dark' ? 'light' : 'dark';
                                    void setAccountTheme(next);
                                    flashPrefSaved(
                                        next === 'dark'
                                            ? 'Mode gelap disimpan'
                                            : 'Mode terang disimpan',
                                    );
                                }}
                                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 ${
                                    theme === 'dark'
                                        ? 'bg-primary-500'
                                        : 'bg-neutral-300'
                                }`}
                            >
                                <span
                                    className={`inline-block h-4 w-4 rounded-full bg-[white] shadow transition-transform ${
                                        theme === 'dark'
                                            ? 'translate-x-6'
                                            : 'translate-x-1'
                                    }`}
                                />
                            </button>
                        </div>

                        {/* Tampilan Data Default per Menu */}
                        <div className="space-y-5 p-5 sm:p-6">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h3 className="text-sm font-bold text-neutral-900">
                                        Tampilan Tabel & Kartu per Menu
                                    </h3>
                                    <p className="mt-1 text-xs text-neutral-500">
                                        Default: menu <strong>CRUD</strong>{' '}
                                        menggunakan <strong>Tabel</strong>, dan
                                        menu <strong>Non-CRUD</strong>{' '}
                                        menggunakan <strong>Kartu</strong>.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    disabled={savingPrefs}
                                    onClick={() => {
                                        void resetMenuViewModes();
                                        flashPrefSaved(
                                            'Tampilan direset ke default',
                                        );
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
                                >
                                    <Icon name="rotate-ccw" size={14} />
                                    Reset ke Default
                                </button>
                            </div>

                            {crudMenus.length > 0 && (
                                <div className="space-y-2.5">
                                    <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                                        Menu CRUD (Default: Tampilan Tabel)
                                    </p>
                                    <div className="divide-y divide-neutral-100 rounded-xl border border-neutral-200">
                                        {crudMenus.map((menu) => (
                                            <div
                                                key={menu.key}
                                                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                                            >
                                                <div className="min-w-0">
                                                    <p className="text-sm font-semibold text-neutral-900">
                                                        {menu.label}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-neutral-500">
                                                        {menu.description}
                                                    </p>
                                                </div>
                                                <DataViewToggle
                                                    value={getMenuViewMode(
                                                        menu.key,
                                                    )}
                                                    onChange={(mode) => {
                                                        void setMenuViewMode(
                                                            menu.key,
                                                            mode,
                                                        );
                                                        flashPrefSaved(
                                                            `${menu.label}: ${mode === 'table' ? 'Tabel' : 'Kartu'}`,
                                                        );
                                                    }}
                                                    className="shrink-0 justify-start sm:justify-end"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {nonCrudMenus.length > 0 && (
                                <div className="space-y-2.5">
                                    <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                                        Menu Non-CRUD (Default: Tampilan Kartu)
                                    </p>
                                    <div className="divide-y divide-neutral-100 rounded-xl border border-neutral-200">
                                        {nonCrudMenus.map((menu) => (
                                            <div
                                                key={menu.key}
                                                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                                            >
                                                <div className="min-w-0">
                                                    <p className="text-sm font-semibold text-neutral-900">
                                                        {menu.label}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-neutral-500">
                                                        {menu.description}
                                                    </p>
                                                </div>
                                                <DataViewToggle
                                                    value={getMenuViewMode(
                                                        menu.key,
                                                    )}
                                                    onChange={(mode) => {
                                                        void setMenuViewMode(
                                                            menu.key,
                                                            mode,
                                                        );
                                                        flashPrefSaved(
                                                            `${menu.label}: ${mode === 'table' ? 'Tabel' : 'Kartu'}`,
                                                        );
                                                    }}
                                                    className="shrink-0 justify-start sm:justify-end"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {isAdmin && (
                <section className="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm">
                    <header className="flex items-start gap-3 border-b border-amber-100 bg-amber-50 p-5 sm:p-6">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                            <Icon name="alert-circle" size={20} />
                        </span>
                        <div>
                            <h2 className="text-lg font-bold text-neutral-900">
                                Reset seluruh data operasional aset
                            </h2>
                            <p className="mt-1 text-sm leading-6 text-neutral-600">
                                Tindakan ini menghapus data operasional dari
                                semua akun dan tidak dapat dibatalkan.
                            </p>
                        </div>
                    </header>

                    <div className="space-y-5 p-5 sm:p-6">
                        <div className="rounded-xl border border-neutral-200">
                            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-neutral-200 bg-neutral-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-neutral-500">
                                <span>Data yang terdampak</span>
                                <span>Jumlah</span>
                            </div>
                            {resetItems.map((item) => (
                                <div
                                    key={item.key}
                                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-neutral-100 px-4 py-3 text-sm last:border-b-0"
                                >
                                    <span className="text-neutral-700">
                                        {item.label}
                                    </span>
                                    <span className="font-semibold tabular-nums text-neutral-900">
                                        {loading
                                            ? '…'
                                            : (counts?.[item.key] ?? 0).toLocaleString(
                                                  'id-ID',
                                              )}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="space-y-2 text-sm leading-6 text-neutral-600">
                            <p>
                                Peminjaman dan persetujuan, pengembalian,
                                pemeriksaan dan data QR, laporan kerusakan,
                                riwayat pemeliharaan, notifikasi, serta log
                                aktivitas yang ada akan dihapus. Reset berhasil
                                tidak membuat log atau notifikasi baru.
                            </p>
                            <p>
                                Data pengguna, aset, organisasi, fakultas,
                                program studi, pesan kontak, artikel, FAQ,
                                testimoni, dan subscriber email tetap
                                dipertahankan. Sesi login akun juga tidak
                                dihapus.
                            </p>
                            <p>
                                Status aset dan unit yang sedang diproses,
                                dipinjam, atau dalam pemeliharaan dikembalikan
                                ke Tersedia. Jumlah inventaris, kondisi aset,
                                dan status Tidak Aktif tidak diubah.
                            </p>
                        </div>

                        {loadError && (
                            <p
                                role="alert"
                                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                            >
                                {loadError}
                            </p>
                        )}
                        {error && (
                            <p
                                role="alert"
                                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                            >
                                {error}
                            </p>
                        )}
                        {success && (
                            <div
                                role="status"
                                className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
                            >
                                <p className="font-semibold">
                                    Reset data operasional berhasil.
                                </p>
                                <p className="mt-1 leading-6">
                                    Data terhapus: {success.borrowings}{' '}
                                    peminjaman, {success.returns} pengembalian,{' '}
                                    {success.complaints} pengaduan,{' '}
                                    {success.notifications} notifikasi, dan{' '}
                                    {success.activityLogs} log aktivitas.
                                    Status operasional pada{' '}
                                    {success.assetsReleased} data aset
                                    dipulihkan.
                                </p>
                            </div>
                        )}

                        <div className="grid gap-3 border-t border-neutral-100 pt-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                            <label className="space-y-2 text-sm font-semibold text-neutral-700">
                                Ketik HAPUS untuk mengaktifkan reset
                                <input
                                    value={confirmation}
                                    onChange={(event) => {
                                        setConfirmation(event.target.value);
                                        setError('');
                                    }}
                                    placeholder="HAPUS"
                                    autoComplete="off"
                                    disabled={loading || resetting || !counts}
                                    className={inputClass}
                                />
                            </label>
                            <button
                                type="button"
                                onClick={() => void resetAssetData()}
                                disabled={
                                    loading ||
                                    resetting ||
                                    !counts ||
                                    confirmation !== 'HAPUS'
                                }
                                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Icon name="trash-2" size={17} />
                                {resetting
                                    ? 'Mereset data...'
                                    : 'Reset data operasional'}
                            </button>
                        </div>
                    </div>
                </section>
                )}
            </div>
        </DashboardLayout>
    );
}
