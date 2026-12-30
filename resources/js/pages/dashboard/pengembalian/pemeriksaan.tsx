import { useAutoRefresh } from '@/lib/use-auto-refresh';
import { useUserViewMode } from '@/components/UserPreferencesProvider';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import DashboardLayout from '@/components/layouts/DashboardLayout';
import Icon from '@/components/Icon';
import AssetManagementBanner from '@/components/dashboard/AssetManagementBanner';
import DashboardMetricGrid from '@/components/dashboard/DashboardMetricGrid';
import DataViewToggle from '@/components/dashboard/DataViewToggle';
import FilterModal from '@/components/dashboard/FilterModal';
import ResponsiveIconSelect from '@/components/dashboard/ResponsiveIconSelect';
import StatusBadge from '@/components/dashboard/StatusBadge';
import FallbackImage from '@/components/FallbackImage';
import Pagination from '@/components/Pagination';
import {
    managementErrorMessage,
    managementRequest,
} from '@/lib/management-client';
import {
    getAdaptiveAssetCardClass,
    getAdaptiveAssetGridClass,
} from '@/lib/asset-grid';

type AssetCondition = 'Baik' | 'Rusak Ringan' | 'Rusak Berat';

type MaintenanceSchedule = {
    startDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
    technician: string;
    notes: string;
};

type ReturnAsset = {
    id: string;
    code: string;
    name: string;
    type: 'Barang' | 'Ruangan';
    image: string;
    location: string;
    condition: string;
    availableQuantity: number;
    summary: string;
    quantity: number;
    unitIds?: string[];
    unitCodes?: string[];
    inspectionCondition?: AssetCondition;
    inspectionNotes?: string;
    maintenanceSchedule?: MaintenanceSchedule;
    maintenanceDecisionNote?: string;
    inspectedAt?: string;
    inspectedBy?: string;
    qrProcessedAt?: string;
    qrProcessedBy?: string;
    availableAt?: string;
};

type ReturnRequest = {
    id: string;
    code: string;
    borrowingId: string;
    borrowingCode: string;
    borrower: string;
    identity: string;
    assets: ReturnAsset[];
    photos: string[];
    returnDate: string;
    notes: string;
    submittedAt: string;
};

const pageSize = 8;
const conditions: AssetCondition[] = [
    'Baik',
    'Rusak Ringan',
    'Rusak Berat',
];
const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

function formatDate(value: string) {
    if (!value) return '-';
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function localDateOffset(days: number) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
        date.getDate(),
    ).padStart(2, '0')}`;
}

function defaultMaintenanceSchedule(): MaintenanceSchedule {
    const startDate = localDateOffset(1);
    return {
        startDate,
        endDate: startDate,
        startTime: '09:00',
        endTime: '10:00',
        technician: '',
        notes: '',
    };
}

function getInspectedCount(item: ReturnRequest) {
    return item.assets.filter((asset) => asset.inspectedAt).length;
}

function getInspectionLabel(item: ReturnRequest) {
    return `${getInspectedCount(item)}/${item.assets.length} diperiksa`;
}

function isInspectionComplete(item: ReturnRequest) {
    return (
        item.assets.length > 0 &&
        item.assets.every((asset) => Boolean(asset.inspectedAt))
    );
}

export default function PemeriksaanPengembalian() {
    const [returns, setReturns] = useState<ReturnRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    useAutoRefresh(() => setReloadKey((current) => current + 1));
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('Semua Data');
    const [page, setPage] = useState(1);
    const [viewMode, setViewMode] = useUserViewMode('/dashboard/pengembalian/pemeriksaan');
    const [selectedReturn, setSelectedReturn] =
        useState<ReturnRequest | null>(null);
    const [selectedAsset, setSelectedAsset] = useState<ReturnAsset | null>(
        null,
    );
    const [condition, setCondition] = useState<AssetCondition>('Baik');
    const [notes, setNotes] = useState('');
    const [maintenanceSchedule, setMaintenanceSchedule] =
        useState<MaintenanceSchedule>(defaultMaintenanceSchedule);
    const [maintenanceDecisionNote, setMaintenanceDecisionNote] = useState('');
    const [formError, setFormError] = useState('');
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState('');

    useEffect(() => {
        let active = true;
        if (reloadKey === 0) setLoading(true);
        setLoadError('');

        managementRequest<{ returns: ReturnRequest[] }>(
            '/api/returns/inspection',
        )
            .then((result) => {
                if (!active) return;
                if (!Array.isArray(result.returns)) {
                    throw new Error('Data pengembalian tidak valid.');
                }
                setReturns(result.returns);
            })
            .catch((error: unknown) => {
                if (active) setLoadError(managementErrorMessage(error));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [reloadKey]);

    const pendingAssets = returns.reduce(
        (total, item) =>
            total +
            item.assets.filter((asset) => !asset.inspectedAt).length,
        0,
    );
    const pendingAvailabilityAssets = returns.reduce(
        (total, item) =>
            total +
            item.assets.filter(
                (asset) => !asset.availableAt && !asset.qrProcessedAt,
            ).length,
        0,
    );
    const inspectedAssets = returns.reduce(
        (total, item) =>
            total +
            item.assets.filter((asset) => asset.inspectedAt).length,
        0,
    );
    const metrics = [
        {
            label: 'Pengembalian tercatat',
            value: returns.length,
            icon: 'clipboard-check' as const,
            description: 'Seluruh data pengembalian',
        },
        {
            label: 'Menunggu pemeriksaan',
            value: pendingAssets,
            icon: 'clock' as const,
            description: 'Aset belum diperiksa',
        },
        {
            label: 'Belum diproses QR',
            value: pendingAvailabilityAssets,
            icon: 'alert-circle' as const,
            description: 'Aset menunggu pemeriksaan atau scan pengelola',
        },
        {
            label: 'Aset diperiksa',
            value: inspectedAssets,
            icon: 'check-circle' as const,
            description: 'Kondisi telah dicatat',
        },
    ];
    const filteredReturns = useMemo(() => {
        const query = search.trim().toLowerCase();
        return returns.filter((item) => {
            const matchesFilter =
                filter === 'Semua Data' ||
                (filter === 'Menunggu Pemeriksaan' &&
                    item.assets.some((asset) => !asset.inspectedAt)) ||
                (filter === 'Selesai Diperiksa' &&
                    isInspectionComplete(item));
            const matchesSearch =
                !query ||
                [
                    item.code,
                    item.borrowingCode,
                    item.borrower,
                    item.identity,
                    item.assets.map((asset) => asset.name).join(' '),
                ]
                    .join(' ')
                    .toLowerCase()
                    .includes(query);
            return matchesFilter && matchesSearch;
        });
    }, [returns, search, filter]);
    const totalPages = Math.max(1, Math.ceil(filteredReturns.length / pageSize));
    const visibleReturns = filteredReturns.slice(
        (Math.min(page, totalPages) - 1) * pageSize,
        Math.min(page, totalPages) * pageSize,
    );

    function openInspection(item: ReturnRequest, asset: ReturnAsset) {
        setSelectedReturn(item);
        setSelectedAsset(asset);
        setCondition(asset.inspectionCondition ?? 'Baik');
        setNotes(asset.inspectionNotes ?? '');
        setMaintenanceSchedule(
            asset.maintenanceSchedule ?? defaultMaintenanceSchedule(),
        );
        setMaintenanceDecisionNote(asset.maintenanceDecisionNote ?? '');
        setFormError('');
    }

    async function submitInspection(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!selectedReturn || !selectedAsset) return;

        if (
            condition !== 'Baik' &&
            (!maintenanceSchedule.startDate ||
                !maintenanceSchedule.endDate ||
                maintenanceSchedule.startDate < localDateOffset(0) ||
                maintenanceSchedule.endDate < maintenanceSchedule.startDate ||
                !maintenanceSchedule.startTime ||
                !maintenanceSchedule.endTime ||
                maintenanceSchedule.technician.trim().length < 2 ||
                maintenanceSchedule.technician.trim().length > 120 ||
                maintenanceSchedule.notes.trim().length > 1000 ||
                maintenanceDecisionNote.trim().length < 5 ||
                maintenanceDecisionNote.trim().length > 2000 ||
                (maintenanceSchedule.endDate ===
                    maintenanceSchedule.startDate &&
                    maintenanceSchedule.endTime <=
                        maintenanceSchedule.startTime))
        ) {
            setFormError(
                'Lengkapi jadwal, nama teknisi, dan catatan keputusan dengan benar.',
            );
            return;
        }

        setSaving(true);
        setFormError('');
        try {
            const result = await managementRequest<{
                saved: boolean;
                status: string;
                message: string;
                testimonialNotificationWarning?: string;
            }>(
                `/api/returns/${encodeURIComponent(selectedReturn.id)}/inspection`,
                {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        assetId: selectedAsset.id,
                        unitId: selectedAsset.unitIds?.[0],
                        condition,
                        notes,
                        ...(condition === 'Baik'
                            ? {}
                            : {
                                  maintenanceSchedule,
                                  decisionNote:
                                      maintenanceDecisionNote.trim(),
                              }),
                    }),
                },
            );
            const inspectedAt = new Date().toISOString().slice(0, 10);
            const updatedAsset: ReturnAsset = {
                ...selectedAsset,
                inspectionCondition: condition,
                inspectionNotes: notes.trim(),
                ...(condition === 'Baik'
                    ? {}
                    : {
                          maintenanceSchedule,
                          maintenanceDecisionNote:
                              maintenanceDecisionNote.trim(),
                      }),
                inspectedAt,
                qrProcessedAt: inspectedAt,
                ...(condition === 'Baik'
                    ? { availableAt: inspectedAt }
                    : {}),
            };
            const updateReturn = (item: ReturnRequest): ReturnRequest =>
                item.id === selectedReturn.id
                    ? {
                          ...item,
                          assets: item.assets.map((asset) =>
                              asset.id === selectedAsset.id &&
                              asset.unitIds?.[0] ===
                                  selectedAsset.unitIds?.[0]
                                  ? updatedAsset
                                  : asset,
                          ),
                      }
                    : item;
            setReturns((previous) => previous.map(updateReturn));
            setSelectedReturn((previous) =>
                previous ? updateReturn(previous) : previous,
            );
            setSelectedAsset(null);
            setNotice(
                result.testimonialNotificationWarning
                    ? `${result.message} ${result.testimonialNotificationWarning}`
                    : result.message,
            );
            setReloadKey((value) => value + 1);
        } catch (error) {
            setFormError(managementErrorMessage(error));
        } finally {
            setSaving(false);
        }
    }

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Pemeriksaan Aset."
                    description="Catat kondisi fisik aset yang diterima. Kondisi Baik langsung menjadi Tersedia; kerusakan langsung masuk Maintenance tanpa persetujuan tambahan."
                    contextLabel="Pemeriksaan pengembalian"
                    icon="clipboard-check"
                    statusLabel="Data berasal dari pengembalian"
                    metrics={[]}
                />
                <DashboardMetricGrid
                    metrics={metrics}
                    alignActionsOnMobile
                    actions={
                        <div className="dashboard-mobile-filter-tools">
                            <ResponsiveIconSelect
                                icon="filter"
                                value={filter}
                                onChange={(value) => {
                                    setFilter(value);
                                    setPage(1);
                                }}
                                ariaLabel="Filter data pengembalian"
                                active={filter !== 'Semua Data'}
                                className={inputClass}
                                mobileOnly
                            >
                                <option>Semua Data</option>
                                <option>Menunggu Pemeriksaan</option>
                                <option>Selesai Diperiksa</option>
                            </ResponsiveIconSelect>
                        </div>
                    }
                />

                {notice && (
                    <div
                        role="status"
                        className="flex items-start justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                    >
                        <p>{notice}</p>
                        <button
                            type="button"
                            onClick={() => setNotice('')}
                            className="font-semibold"
                            aria-label="Tutup notifikasi"
                        >
                            Tutup
                        </button>
                    </div>
                )}

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-4 border-b border-neutral-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-neutral-900">
                                Data Pengembalian
                            </h2>
                            <p className="mt-1 text-sm text-neutral-500">
                                Setiap baris berasal dari pemindaian QR peminjaman;
                                periksa aset di dalamnya satu per satu.
                            </p>
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => {
                                    setSearch(event.target.value);
                                    setPage(1);
                                }}
                                placeholder="Cari kode, peminjam, aset..."
                                className={`${inputClass} h-10 w-full sm:w-72 sm:max-w-xs`}
                            />
                            <FilterModal
                                title="Filter Pemeriksaan Aset"
                                activeCount={filter !== 'Semua Data' ? 1 : 0}
                                onReset={() => {
                                    setFilter('Semua Data');
                                    setPage(1);
                                }}
                            >
                                <div>
                                    <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                                        Status Pemeriksaan
                                    </label>
                                    <select
                                        value={filter}
                                        onChange={(event) => {
                                            setFilter(event.target.value);
                                            setPage(1);
                                        }}
                                        className={inputClass}
                                    >
                                        <option>Semua Data</option>
                                        <option>Menunggu Pemeriksaan</option>
                                        <option>Selesai Diperiksa</option>
                                    </select>
                                </div>
                            </FilterModal>
                        </div>
                    </div>

                    {loadError && (
                        <div
                            role="alert"
                            className="mx-5 mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                        >
                            <p>{loadError}</p>
                            <button
                                type="button"
                                onClick={() => setReloadKey((value) => value + 1)}
                                className="mt-2 font-semibold underline"
                            >
                                Coba lagi
                            </button>
                        </div>
                    )}

                    <DataViewToggle
                        value={viewMode}
                        onChange={setViewMode}
                    />
                    {viewMode === 'table' ? (
                    <div className="overflow-x-auto">
                        <table className="dashboard-table-sticky-actions w-full min-w-[900px] text-left">
                            <thead className="bg-neutral-50">
                                <tr className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                                    <th className="px-5 py-4">
                                        Data Pengembalian
                                    </th>
                                    <th className="px-5 py-4">Peminjam</th>
                                    <th className="px-5 py-4">Aset</th>
                                    <th className="px-5 py-4">Tanggal</th>
                                    <th className="px-5 py-4">
                                        Progres Pemeriksaan
                                    </th>
                                    <th className="dashboard-table-action-cell dashboard-table-action-header px-5 py-4 text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100">
                                {loading ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-5 py-12 text-center text-sm text-neutral-500"
                                        >
                                            Memuat data pengembalian...
                                        </td>
                                    </tr>
                                ) : visibleReturns.length ? (
                                    visibleReturns.map((item) => (
                                        <tr key={item.id}>
                                            <td className="px-5 py-4">
                                                <p className="text-sm font-semibold text-neutral-900">
                                                    {item.code}
                                                </p>
                                                <p className="mt-1 text-xs text-neutral-500">
                                                    Peminjaman{' '}
                                                    {item.borrowingCode}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="text-sm font-medium text-neutral-800">
                                                    {item.borrower}
                                                </p>
                                                <p className="mt-1 text-xs text-neutral-500">
                                                    {item.identity}
                                                </p>
                                            </td>
                                            <td className="max-w-sm px-5 py-4 text-sm text-neutral-700">
                                                {item.assets
                                                    .map(
                                                        (asset) =>
                                                            `${asset.name} (${asset.quantity})`,
                                                    )
                                                    .join(', ')}
                                            </td>
                                            <td className="px-5 py-4 text-sm text-neutral-700">
                                                {formatDate(item.returnDate)}
                                            </td>
                                            <td className="px-5 py-4">
                                                <StatusBadge
                                                    status={
                                                        isInspectionComplete(item)
                                                            ? 'Selesai Diperiksa'
                                                            : 'Menunggu Pemeriksaan'
                                                    }
                                                    className="rounded-full py-1"
                                                >
                                                    {getInspectionLabel(item)} ·{' '}
                                                    {isInspectionComplete(item)
                                                        ? 'Selesai Diperiksa'
                                                        : 'Menunggu Pemeriksaan'}
                                                </StatusBadge>
                                            </td>
                                            <td className="dashboard-table-action-cell px-5 py-4 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSelectedReturn(item)
                                                    }
                                                    className="rounded-lg bg-primary-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    Periksa aset
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-5 py-12 text-center text-sm text-neutral-500"
                                        >
                                            {returns.length
                                                ? 'Tidak ada data yang cocok dengan filter.'
                                                : 'Belum ada data pengembalian untuk diperiksa.'}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    ) : (
                        <div className={`grid gap-5 p-5 ${getAdaptiveAssetGridClass(visibleReturns.length)}`}>
                            {loading ? (
                                <p className="col-span-full py-10 text-center text-sm text-neutral-500">
                                    Memuat data pengembalian...
                                </p>
                            ) : visibleReturns.length ? (
                                visibleReturns.map((item) => (
                                    <article
                                        key={item.id}
                                        className={`overflow-hidden rounded-2xl border border-neutral-200/85 bg-white shadow-[0_2px_10px_var(--palette-slate-900-alpha-03)] transition duration-200 hover:-translate-y-1 hover:border-primary-300 hover:shadow-[0_14px_30px_var(--palette-primary-500-alpha-10)] ${getAdaptiveAssetCardClass(visibleReturns.length)}`}
                                    >
                                        <div className="mobile-compact-card-content space-y-3 p-3 sm:space-y-4 sm:p-5">
                                            <div className="flex items-center justify-between gap-2">
                                                <StatusBadge
                                                    status={
                                                        isInspectionComplete(item)
                                                            ? 'Selesai Diperiksa'
                                                            : 'Menunggu Pemeriksaan'
                                                    }
                                                    iconOnlyOnMobile
                                                >
                                                    {getInspectionLabel(item)} ·{' '}
                                                    {isInspectionComplete(item)
                                                        ? 'Selesai'
                                                        : 'Menunggu'}
                                                </StatusBadge>
                                                {item.assets.length > 1 && (
                                                    <span className="inline-flex shrink-0 items-center rounded-lg border border-primary-200 bg-primary-50 px-2 py-1 text-[10px] font-semibold text-primary-700">
                                                        {item.assets.length} aset
                                                    </span>
                                                )}
                                            </div>
                                            <div>
                                                <p className="text-[9px] font-medium tracking-wide text-neutral-400 sm:text-[11px]">
                                                    Peminjaman {item.borrowingCode}
                                                </p>
                                                <h3 className="mt-1 line-clamp-1 text-sm font-bold text-neutral-900 sm:text-base">
                                                    {item.code}
                                                </h3>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2 border-y border-neutral-100 py-2 text-xs sm:gap-3 sm:py-3">
                                                <div>
                                                    <p className="text-[9px] text-neutral-400 sm:text-[11px]">Peminjam</p>
                                                    <p className="mt-1 truncate font-semibold text-neutral-900">
                                                        {item.borrower}
                                                    </p>
                                                    <p className="truncate text-[10px] text-neutral-500">
                                                        {item.identity}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-[9px] text-neutral-400 sm:text-[11px]">Tanggal</p>
                                                    <p className="mt-1 font-semibold text-neutral-900">
                                                        {formatDate(item.returnDate)}
                                                    </p>
                                                </div>
                                                <div className="col-span-2">
                                                    <p className="text-[9px] text-neutral-400 sm:text-[11px]">Aset</p>
                                                    <p className="mt-1 line-clamp-1 text-xs font-medium text-neutral-800">
                                                        {item.assets
                                                            .map((asset) => `${asset.name} (${asset.quantity})`)
                                                            .join(', ')}
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setSelectedReturn(item)}
                                                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-primary-600"
                                            >
                                                <Icon name="clipboard-check" size={14} />
                                                Periksa aset
                                            </button>
                                        </div>
                                    </article>
                                ))
                            ) : (
                                <p className="col-span-full py-10 text-center text-sm text-neutral-500">
                                    {returns.length
                                        ? 'Tidak ada data yang cocok dengan filter.'
                                        : 'Belum ada data pengembalian untuk diperiksa.'}
                                </p>
                            )}
                        </div>
                    )}

                    <div className="flex flex-col gap-3 border-t border-neutral-100 px-5 py-4 text-sm text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
                        <p>
                            Menampilkan{' '}
                            {filteredReturns.length
                                ? (Math.min(page, totalPages) - 1) * pageSize + 1
                                : 0}
                            –
                            {Math.min(page, totalPages) * pageSize} dari{' '}
                            {filteredReturns.length} data
                        </p>
                        <Pagination
                            page={Math.min(page, totalPages)}
                            totalPages={totalPages}
                            onChange={setPage}
                        />
                    </div>
                </section>
            </div>

            {selectedReturn &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setSelectedReturn(null);
                            }
                        }}
                    >
                        <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                            <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4 sm:px-7">
                                <div>
                                    <h2 className="text-lg font-bold text-neutral-900">
                                        Pemeriksaan Pengembalian
                                    </h2>
                                    <p className="mt-1 text-xs text-neutral-500">
                                        {selectedReturn.code} ·{' '}
                                        {selectedReturn.borrower}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedReturn(null)}
                                    aria-label="Tutup pemeriksaan pengembalian"
                                    className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 transition hover:bg-neutral-100"
                                >
                                    <Icon name="x" size={18} />
                                </button>
                            </div>
                            <div className="space-y-5 overflow-y-auto p-5 sm:p-7">
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-neutral-50 p-4">
                                    <p className="text-sm text-neutral-700">
                                        {selectedReturn.assets.length} aset
                                        dalam pengembalian ini. Pilih setiap
                                        aset untuk mencatat kondisinya.
                                    </p>
                                    <p className="text-xs text-neutral-500">
                                        Hasil pemeriksaan langsung diterapkan
                                        tanpa pemindaian QR kedua.
                                    </p>
                                </div>
                                <div className="space-y-3">
                                    {selectedReturn.assets.map((asset) => (
                                        <div
                                            key={`${asset.id}:${asset.unitIds?.[0] ?? ''}`}
                                            className="flex flex-col gap-3 rounded-xl border border-neutral-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                                        >
                                            <div>
                                                <p className="text-sm font-semibold text-neutral-900">
                                                    {asset.name}
                                                </p>
                                                <p className="mt-1 text-xs text-neutral-500">
                                                    {asset.code}
                                                    {asset.unitCodes?.[0]
                                                        ? ` · QR ${asset.unitCodes[0]}`
                                                        : ''}{' '}
                                                    · {asset.type} ·{' '}
                                                    {asset.location ||
                                                        'Lokasi tidak tersedia'}{' '}
                                                    · Jumlah {asset.quantity}
                                                </p>
                                                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-neutral-600">
                                                    Kondisi tercatat:
                                                    {asset.inspectionCondition ? (
                                                        <StatusBadge
                                                            status={asset.inspectionCondition}
                                                        />
                                                    ) : (
                                                        <span>Belum diperiksa</span>
                                                    )}
                                                    {asset.inspectedAt &&
                                                        formatDate(asset.inspectedAt)}
                                                </div>
                                                {asset.inspectionNotes && (
                                                    <p className="mt-1 text-xs text-neutral-500">
                                                        Catatan:{' '}
                                                        {asset.inspectionNotes}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-56">
                                                <StatusBadge
                                                    status={
                                                        asset.availableAt
                                                            ? 'Tersedia'
                                                            : asset.qrProcessedAt
                                                              ? 'Maintenance'
                                                            : 'Diproses Pengembalian'
                                                    }
                                                />
                                                <button
                                                    type="button"
                                                    disabled={Boolean(
                                                        asset.availableAt ||
                                                            asset.qrProcessedAt,
                                                    )}
                                                    onClick={() =>
                                                        openInspection(
                                                            selectedReturn,
                                                            asset,
                                                        )
                                                    }
                                                    className="rounded-lg bg-primary-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {asset.availableAt ||
                                                    asset.qrProcessedAt
                                                        ? 'Sudah diproses'
                                                        : asset.inspectedAt
                                                        ? 'Ubah pemeriksaan'
                                                        : 'Periksa aset'}
                                                </button>
                                                {!asset.availableAt &&
                                                    !asset.qrProcessedAt &&
                                                    asset.inspectedAt &&
                                                    asset.inspectionCondition !==
                                                        'Baik' && (
                                                        <p className="text-xs leading-5 text-amber-700">
                                                            Aset langsung masuk
                                                            Maintenance tanpa
                                                            persetujuan tambahan.
                                                        </p>
                                                    )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                {selectedReturn.photos.length > 0 && (
                                    <section>
                                        <h3 className="text-sm font-semibold text-neutral-900">
                                            Foto bukti dari peminjam
                                        </h3>
                                        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                            {selectedReturn.photos.map(
                                                (photo, index) => (
                                                    <a
                                                        key={photo}
                                                        href={photo}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="overflow-hidden rounded-xl border border-neutral-200"
                                                    >
                                                        <FallbackImage
                                                            src={photo}
                                                            fallback="content"
                                                            alt={`Foto bukti ${index + 1}`}
                                                            className="h-28 w-full object-cover"
                                                        />
                                                    </a>
                                                ),
                                            )}
                                        </div>
                                    </section>
                                )}
                                {selectedReturn.notes && (
                                    <section>
                                        <h3 className="text-sm font-semibold text-neutral-900">
                                            Catatan peminjam
                                        </h3>
                                        <p className="mt-2 whitespace-pre-wrap text-sm text-neutral-600">
                                            {selectedReturn.notes}
                                        </p>
                                    </section>
                                )}
                            </div>
                        </div>
                    </div>,
                    document.body,
                )}

            {selectedReturn &&
                selectedAsset &&
                createPortal(
                    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6">
                        <form
                            onSubmit={submitInspection}
                            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
                        >
                            <div className="border-b border-neutral-100 px-5 py-4 sm:px-6">
                                <h2 className="text-lg font-bold text-neutral-900">
                                    Periksa Kondisi Aset
                                </h2>
                                <p className="mt-1 text-xs text-neutral-500">
                                    {selectedAsset.code} · {selectedAsset.name}
                                </p>
                            </div>
                            <div className="space-y-4 p-5 sm:p-6">
                                <label className="block space-y-2">
                                    <span className="text-sm font-medium text-neutral-700">
                                        Kondisi setelah dikembalikan
                                    </span>
                                    <select
                                        required
                                        value={condition}
                                        onChange={(event) => {
                                            const selectedCondition =
                                                conditions.find(
                                                    (value) =>
                                                        value ===
                                                        event.target.value,
                                                );
                                            if (selectedCondition) {
                                                setCondition(selectedCondition);
                                            }
                                        }}
                                        className={inputClass}
                                    >
                                        {conditions.map((value) => (
                                            <option key={value} value={value}>
                                                {value}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="block space-y-2">
                                    <span className="text-sm font-medium text-neutral-700">
                                        Catatan pemeriksaan (opsional)
                                    </span>
                                    <textarea
                                        rows={3}
                                        maxLength={2000}
                                        value={notes}
                                        onChange={(event) =>
                                            setNotes(event.target.value)
                                        }
                                        className={inputClass}
                                    />
                                </label>
                                {condition !== 'Baik' ? (
                                    <section className="space-y-4 rounded-xl border border-orange-200 bg-orange-50/40 p-4">
                                        <div>
                                            <h3 className="text-sm font-semibold text-neutral-900">
                                                Jadwal pemeliharaan
                                            </h3>
                                            <p className="mt-1 text-xs leading-5 text-neutral-600">
                                                Setelah disimpan, aset langsung
                                                masuk status Maintenance tanpa
                                                menunggu persetujuan.
                                            </p>
                                        </div>
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <label className="space-y-2 text-sm font-medium text-neutral-700">
                                                Tanggal mulai pemeliharaan
                                                <input
                                                    required
                                                    type="date"
                                                    min={localDateOffset(0)}
                                                    value={
                                                        maintenanceSchedule.startDate
                                                    }
                                                    onChange={(event) =>
                                                        setMaintenanceSchedule(
                                                            (current) => ({
                                                                ...current,
                                                                startDate:
                                                                    event.target
                                                                        .value,
                                                                endDate:
                                                                    current.endDate <
                                                                    event.target
                                                                        .value
                                                                        ? event
                                                                              .target
                                                                              .value
                                                                        : current.endDate,
                                                            }),
                                                        )
                                                    }
                                                    className={inputClass}
                                                />
                                            </label>
                                            <label className="space-y-2 text-sm font-medium text-neutral-700">
                                                Tanggal akhir pemeliharaan
                                                <input
                                                    required
                                                    type="date"
                                                    min={
                                                        maintenanceSchedule.startDate ||
                                                        localDateOffset(0)
                                                    }
                                                    value={
                                                        maintenanceSchedule.endDate
                                                    }
                                                    onChange={(event) =>
                                                        setMaintenanceSchedule(
                                                            (current) => ({
                                                                ...current,
                                                                endDate:
                                                                    event.target
                                                                        .value,
                                                            }),
                                                        )
                                                    }
                                                    className={inputClass}
                                                />
                                            </label>
                                            <label className="space-y-2 text-sm font-medium text-neutral-700">
                                                Jam mulai
                                                <input
                                                    required
                                                    type="time"
                                                    value={
                                                        maintenanceSchedule.startTime
                                                    }
                                                    onChange={(event) =>
                                                        setMaintenanceSchedule(
                                                            (current) => ({
                                                                ...current,
                                                                startTime:
                                                                    event.target
                                                                        .value,
                                                            }),
                                                        )
                                                    }
                                                    className={inputClass}
                                                />
                                            </label>
                                            <label className="space-y-2 text-sm font-medium text-neutral-700">
                                                Jam selesai
                                                <input
                                                    required
                                                    type="time"
                                                    value={
                                                        maintenanceSchedule.endTime
                                                    }
                                                    onChange={(event) =>
                                                        setMaintenanceSchedule(
                                                            (current) => ({
                                                                ...current,
                                                                endTime:
                                                                    event.target
                                                                        .value,
                                                            }),
                                                        )
                                                    }
                                                    className={inputClass}
                                                />
                                            </label>
                                            <label className="space-y-2 text-sm font-medium text-neutral-700 sm:col-span-2">
                                                Teknisi
                                                <input
                                                    required
                                                    minLength={2}
                                                    maxLength={120}
                                                    value={
                                                        maintenanceSchedule.technician
                                                    }
                                                    onChange={(event) =>
                                                        setMaintenanceSchedule(
                                                            (current) => ({
                                                                ...current,
                                                                technician:
                                                                    event.target
                                                                        .value,
                                                            }),
                                                        )
                                                    }
                                                    placeholder="Nama teknisi"
                                                    className={inputClass}
                                                />
                                            </label>
                                            <label className="space-y-2 text-sm font-medium text-neutral-700 sm:col-span-2">
                                                Catatan jadwal
                                                <input
                                                    maxLength={1000}
                                                    value={
                                                        maintenanceSchedule.notes
                                                    }
                                                    onChange={(event) =>
                                                        setMaintenanceSchedule(
                                                            (current) => ({
                                                                ...current,
                                                                notes:
                                                                    event.target
                                                                        .value,
                                                            }),
                                                        )
                                                    }
                                                    placeholder="Catatan tambahan untuk teknisi (opsional)"
                                                    className={inputClass}
                                                />
                                            </label>
                                            <label className="space-y-2 text-sm font-medium text-neutral-700 sm:col-span-2">
                                                Catatan keputusan
                                                <textarea
                                                    required
                                                    minLength={5}
                                                    maxLength={2000}
                                                    rows={3}
                                                    value={
                                                        maintenanceDecisionNote
                                                    }
                                                    onChange={(event) =>
                                                        setMaintenanceDecisionNote(
                                                            event.target.value,
                                                        )
                                                    }
                                                    placeholder="Alasan aset langsung dijadwalkan untuk pemeliharaan"
                                                    className={inputClass}
                                                />
                                            </label>
                                        </div>
                                    </section>
                                ) : (
                                    <p className="text-xs leading-5 text-neutral-500">
                                        Setelah disimpan, kondisi aset akan
                                        langsung diperbarui.
                                    </p>
                                )}
                                {formError && (
                                    <p
                                        role="alert"
                                        className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                                    >
                                        {formError}
                                    </p>
                                )}
                            </div>
                            <div className="flex flex-col-reverse gap-2 border-t border-neutral-100 p-5 sm:flex-row sm:justify-end sm:px-6">
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => setSelectedAsset(null)}
                                    className="rounded-xl border border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="rounded-xl bg-neutral-950 px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-50"
                                >
                                    {saving
                                        ? 'Menyimpan...'
                                        : condition === 'Baik'
                                          ? 'Simpan Kondisi'
                                          : 'Simpan dan Mulai Maintenance'}
                                </button>
                            </div>
                        </form>
                    </div>,
                    document.body,
                )}
        </DashboardLayout>
    );
}
