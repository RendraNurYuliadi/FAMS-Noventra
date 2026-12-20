import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import SectionHeading from '../components/SectionHeading';
import Icon from '../components/Icon';
import FallbackImage from '../components/FallbackImage';
import ModalImageGallery from '../components/ModalImageGallery';
import AssetQrCode from '../components/dashboard/AssetQrCode';
import AssetClassificationBadge from '../components/dashboard/AssetClassificationBadge';
import AssetStatusHelp from '../components/dashboard/AssetStatusHelp';
import FilterModal from '../components/dashboard/FilterModal';
import AssetBorrowingDetails from '../components/dashboard/AssetBorrowingDetails';
import MaintenanceDetails, {
    type MaintenanceComplaint,
} from '../components/dashboard/MaintenanceDetails';
import StatusBadgeStack, {
    getStatusStackItems,
} from '../components/dashboard/StatusBadgeStack';
import StatusBadge from '../components/dashboard/StatusBadge';
import { router, usePage } from '../lib/next-compat';
import type { Asset, PublicMaintenanceSummary } from '../data/landing';
import {
    managementErrorMessage,
    managementRequest,
} from '../lib/management-client';
import { getStatusLabel } from '../lib/status-colors';
import {
    CARD_GRID_PAGE_SIZE,
    getAdaptiveAssetCardClass,
    getAdaptiveAssetGridClass,
} from '../lib/asset-grid';

const PAGE_SIZE = CARD_GRID_PAGE_SIZE;
const ASSET_STATUSES = [
    'Tersedia',
    'Diproses Peminjam',
    'Dipinjam',
    'Diproses Pengembalian',
    'Maintenance',
    'Tidak Aktif',
];

function formatDetailDate(value?: string) {
    if (!value) return '-';

    const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    });
}

function formatDetailCurrency(value?: number) {
    if (value === undefined || value === null) return '-';

    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value);
}

function getAvailableQuantity(asset: Asset) {
    return (
        asset.statusBreakdown?.find(({ status }) => status === 'Tersedia')
            ?.quantity ?? (asset.status === 'Tersedia' ? asset.quantity ?? 0 : 0)
    );
}

function AssetDetailRow({ label, value }: { label: string; value: ReactNode }) {
    return (
        <div className="flex items-start justify-between gap-4 text-xs">
            <span className="shrink-0 text-gray-400">{label}</span>
            <span className="max-w-[65%] text-right font-medium leading-5 text-gray-800">
                {value}
            </span>
        </div>
    );
}

function AssetDetailSection({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <details className="group rounded-xl border border-gray-200 bg-white">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-gray-800 transition hover:bg-gray-50 [&::-webkit-details-marker]:hidden">
                <span>
                    <span className="group-open:hidden">
                        Lihat {title.toLowerCase()}
                    </span>
                    <span className="hidden group-open:inline">
                        Sembunyikan {title.toLowerCase()}
                    </span>
                </span>
                <Icon
                    name="chevron-down"
                    size={17}
                    className="shrink-0 text-gray-500 transition-transform group-open:rotate-180"
                />
            </summary>
            <div className="space-y-3 border-t border-gray-100 px-4 py-4">
                {children}
            </div>
        </details>
    );
}

function PublicMaintenanceDetails({
    maintenance,
}: {
    maintenance: PublicMaintenanceSummary;
}) {
    return (
        <section className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                        Detail pemeliharaan
                    </p>
                    <h4 className="mt-1 text-sm font-bold text-neutral-900">
                        Laporan kerusakan dan jadwal maintenance
                    </h4>
                </div>
                <StatusBadge status={maintenance.status} />
            </div>
            <div className="grid gap-3 text-sm sm:grid-cols-2">
                <AssetDetailRow
                    label="Prioritas"
                    value={<StatusBadge status={maintenance.priority} />}
                />
                <AssetDetailRow
                    label="Kondisi saat dilaporkan"
                    value={
                        <StatusBadge status={maintenance.conditionAtReport} />
                    }
                />
                <AssetDetailRow label="Kategori aset" value={maintenance.category} />
                <AssetDetailRow label="Lokasi aset" value={maintenance.location} />
                <AssetDetailRow
                    label="Tanggal laporan"
                    value={formatDetailDate(maintenance.reportedAt)}
                />
                <AssetDetailRow
                    label="Jumlah unit maintenance"
                    value={
                        maintenance.quantity
                            ? `${maintenance.quantity} unit`
                            : 'Seluruh unit (data lama)'
                    }
                />
            </div>
            {maintenance.maintenanceSchedule && (
                <div className="rounded-xl border border-amber-200/80 bg-white p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-neutral-800">
                        Jadwal pemeliharaan
                    </p>
                    <p className="mt-2 text-sm text-neutral-700">
                        {formatDetailDate(
                            maintenance.maintenanceSchedule.startDate,
                        )}
                        {maintenance.maintenanceSchedule.endDate !==
                            maintenance.maintenanceSchedule.startDate &&
                            ` - ${formatDetailDate(maintenance.maintenanceSchedule.endDate)}`}
                    </p>
                    <p className="mt-1 text-xs text-neutral-500">
                        {maintenance.maintenanceSchedule.startTime} -{' '}
                        {maintenance.maintenanceSchedule.endTime}
                    </p>
                </div>
            )}
            <p className="text-xs leading-5 text-neutral-600">
                Identitas pelapor, foto, dan catatan personal disamarkan demi
                privasi.
            </p>
        </section>
    );
}

// =====================================================
// ASSET IMAGE
// =====================================================

function getAssetImage(asset: Asset): string | null {
    const data = asset as Asset & Record<string, unknown>;

    if (asset.images?.[0]) return asset.images[0];

    const imageKeys = [
        'image',
        'imageUrl',
        'image_url',
        'img',
        'photo',
        'photoUrl',
        'photo_url',
        'thumbnail',
        'thumbnailUrl',
        'gambar',
        'foto',
        'src',
    ];

    for (const key of imageKeys) {
        const value = data[key];

        if (typeof value === 'string' && value.trim()) {
            return value;
        }

        if (value && typeof value === 'object') {
            const imageObject = value as Record<string, unknown>;
            const nestedImage =
                imageObject.url ?? imageObject.src ?? imageObject.path;

            if (typeof nestedImage === 'string' && nestedImage.trim()) {
                return nestedImage;
            }
        }
    }

    return null;
}

// =====================================================
// ASSET CARD
// =====================================================

function AssetCard({
    asset,
    onSelect,
}: {
    asset: Asset;
    onSelect: (asset: Asset) => void;
}) {
    const assetImage = getAssetImage(asset);
    const availableQuantity = getAvailableQuantity(asset);

    return (
        <article
            className={`group relative overflow-hidden rounded-2xl border border-neutral-200/85 bg-white shadow-[0_2px_10px_var(--palette-slate-900-alpha-03)] transition duration-200 hover:-translate-y-1 hover:border-primary-500 hover:shadow-[0_14px_30px_var(--palette-primary-500-alpha-10)] ${getAdaptiveAssetCardClass(1)}`}
        >
            <button
                type="button"
                aria-label={`Lihat detail aset ${asset.name}`}
                onClick={() => onSelect(asset)}
                className="flex h-full w-full flex-col text-left focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none"
            >
                <div className="relative h-36 overflow-hidden bg-neutral-100 sm:h-56">
                    <FallbackImage
                        src={assetImage}
                        fallback="asset"
                        alt={asset.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    {(asset.images?.length ?? 0) > 1 && (
                        <div className="absolute right-3 bottom-3 rounded-lg bg-black/60 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur">
                            +{(asset.images?.length ?? 1) - 1} foto
                        </div>
                    )}
                </div>

                <div className="space-y-3 p-3 sm:space-y-4 sm:p-5">
                    <div>
                        <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-[9px] font-medium tracking-wide text-neutral-400 sm:text-[11px]">
                                {asset.code}
                            </p>
                            <AssetClassificationBadge value={asset.category} />
                        </div>
                        <h3 className="mt-1 line-clamp-1 text-sm font-bold text-neutral-900 sm:text-base">
                            {asset.name}
                        </h3>
                    </div>

                    <div className="grid grid-cols-2 gap-2 border-y border-neutral-100 py-2 sm:gap-3 sm:py-3">
                        <div>
                            <p className="text-[9px] text-neutral-400 sm:text-[11px]">
                                Tersedia sekarang
                            </p>
                            <p className="mt-1 text-xs font-semibold text-neutral-800 sm:text-sm">
                                {availableQuantity} {asset.unit || 'unit'}
                            </p>
                        </div>
                        <div className="min-w-0">
                            <p className="text-[9px] text-neutral-400 sm:text-[11px]">
                                Kondisi
                            </p>
                            <StatusBadge
                                status={asset.condition || 'Belum diketahui'}
                                className="mt-1"
                                iconOnlyOnMobile
                            />
                        </div>
                    </div>

                    <div className="flex items-end justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-[9px] text-neutral-400 sm:text-[11px]">
                                Lokasi
                            </p>
                            <p className="mt-1 truncate text-xs font-medium text-neutral-700">
                                {asset.location || 'Lokasi belum diatur'}
                            </p>
                            <p className="mt-1 truncate text-[10px] text-neutral-500">
                                {[asset.type, asset.brand, asset.model]
                                    .filter(Boolean)
                                    .join(' · ') || 'Detail belum diisi'}
                            </p>
                        </div>
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-50/80 text-primary-500 transition group-hover:bg-primary-500 group-hover:text-white">
                            <Icon name="arrow-right" size={14} />
                        </span>
                    </div>
                </div>
            </button>
            <div className="absolute top-3 right-3 z-10 flex max-w-[75%] flex-col items-end">
                <StatusBadgeStack
                    items={getStatusStackItems(
                        asset.statusBreakdown ?? [],
                        asset.status,
                    )}
                    iconOnlyOnMobile
                />
            </div>
        </article>
    );
}

// =====================================================
// ASSET DETAIL MODAL
// =====================================================

function AssetDetailModal({
    asset,
    onClose,
    isLive,
    canRequestBorrowing,
    isAuthenticated,
    canViewUnitQr,
}: {
    asset: Asset | null;
    onClose: () => void;
    isLive: boolean;
    canRequestBorrowing: boolean;
    isAuthenticated: boolean;
    canViewUnitQr: boolean;
}) {
    const [maintenanceComplaint, setMaintenanceComplaint] =
        useState<MaintenanceComplaint | null>(null);
    const [maintenanceLoading, setMaintenanceLoading] = useState(false);
    const [maintenanceError, setMaintenanceError] = useState('');
    const [maintenanceReloadKey, setMaintenanceReloadKey] = useState(0);

    useEffect(() => {
        if (!asset) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [asset, onClose]);

    useEffect(() => {
        if (
            !asset ||
            (asset.status !== 'Maintenance' &&
                asset.status !== 'Diproses Maintenance' &&
                !asset.publicMaintenance) ||
            !isLive ||
            !isAuthenticated ||
            !asset.borrowingAssetId
        ) {
            setMaintenanceComplaint(null);
            setMaintenanceError('');
            setMaintenanceLoading(false);
            return;
        }

        let active = true;
        setMaintenanceComplaint(null);
        setMaintenanceError('');
        setMaintenanceLoading(true);

        managementRequest<{ complaints: MaintenanceComplaint[] }>(
            '/api/complaints',
        )
            .then((response) => {
                if (!Array.isArray(response.complaints)) {
                    throw new Error('Data pemeliharaan aset tidak valid.');
                }
                if (active) {
                    setMaintenanceComplaint(
                        response.complaints.find(
                            (complaint) =>
                                complaint.assetId === asset.borrowingAssetId &&
                                complaint.status === 'Diproses',
                        ) ?? null,
                    );
                }
            })
            .catch((error: unknown) => {
                if (active) {
                    setMaintenanceError(managementErrorMessage(error));
                }
            })
            .finally(() => {
                if (active) setMaintenanceLoading(false);
            });

        return () => {
            active = false;
        };
    }, [
        asset,
        isLive,
        isAuthenticated,
        maintenanceReloadKey,
    ]);

    if (!asset) return null;

    const assetImages = Array.from(new Set(asset.images ?? []));
    const locationImages = asset.locationImages ?? [];
    const hasMaintenanceDetails =
        asset.status === 'Maintenance' ||
        asset.status === 'Diproses Maintenance' ||
        Boolean(asset.publicMaintenance);

    return createPortal(
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
            role="presentation"
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="asset-detail-title"
                className="mobile-standard-detail-dialog relative flex max-h-[94vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
                {/* Header */}
                <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-5 py-4 sm:px-7">
                    <div>
                        <div className="min-w-0 pr-2">
                            <span className="block text-[11px] font-medium tracking-wider text-neutral-400 uppercase">
                                Katalog Aset / Detail
                            </span>
                            <h2 id="asset-detail-title" className="mt-1 text-lg font-bold text-neutral-900">
                                Detail Aset
                            </h2>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup detail"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                    >
                        <Icon name="x" size={18} />
                    </button>
                </div>

                <div className="overflow-y-auto overscroll-contain">
                    {/* Details */}
                    <div className="grid grid-cols-1 lg:grid-cols-2">
                            <div className="space-y-3 bg-neutral-50 p-5 sm:p-7">
                                <ModalImageGallery
                                    key={`${asset.id}-assets`}
                                    images={assetImages}
                                    label="Dokumentasi aset"
                                    altText={asset.name}
                                />
                                {locationImages.length > 0 && (
                                    <ModalImageGallery
                                        key={`${asset.id}-location`}
                                        images={locationImages}
                                        label="Foto lokasi penyimpanan"
                                        altText={`Lokasi ${asset.location || 'aset'}`}
                                    />
                                )}
                            </div>

                            <div className="space-y-6 p-5 sm:p-7">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <AssetClassificationBadge
                                            value={asset.category}
                                        />
                                    </div>
                                    <h3 className="mt-3 text-xl font-bold leading-snug text-text-primary">
                                        {asset.name}
                                    </h3>
                                    <p className="mt-1 text-xs text-gray-400">
                                        {asset.code}
                                    </p>
                                </div>

                                <div className="rounded-xl border border-gray-200 bg-white p-4">
                                    <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                                        Deskripsi Aset
                                    </p>
                                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                                        {asset.description ||
                                            'Tidak ada deskripsi aset.'}
                                    </p>
                                </div>

                                <AssetDetailSection title="Status ketersediaan dan kondisi">
                                  <div className="grid grid-cols-2 gap-3">
                                    <div className="rounded-xl border border-gray-200 p-3">
                                        <p className="text-[11px] text-neutral-400">
                                            Tersedia sekarang
                                        </p>
                                        <p className="mt-1 text-lg font-bold text-neutral-900">
                                            {`${getAvailableQuantity(asset)} ${asset.unit || 'unit'}`}
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-neutral-200 p-3">
                                        <p className="text-[11px] text-neutral-400">
                                            Kondisi
                                        </p>
                                        <StatusBadge
                                            status={asset.condition || 'Belum diketahui'}
                                            className="mt-1"
                                        />
                                    </div>
                                  </div>
                                  <AssetDetailRow
                                      label="Status"
                                      value={
                                          <StatusBadge status={asset.status} />
                                      }
                                  />
                                </AssetDetailSection>

                                {(hasMaintenanceDetails ||
                                    Boolean(asset.borrowingProgress?.length)) && (
                                  <AssetDetailSection title="Informasi peminjaman dan pemeliharaan">
                                    {asset.borrowingProgress?.length ? (
                                        <AssetBorrowingDetails
                                            progress={asset.borrowingProgress}
                                            assetStatus={asset.status}
                                        />
                                    ) : null}

                                    {hasMaintenanceDetails && isAuthenticated && (
                                            <MaintenanceDetails
                                                complaint={
                                                    maintenanceComplaint ??
                                                    undefined
                                                }
                                                isLoading={maintenanceLoading}
                                                error={
                                                    maintenanceError ||
                                                    undefined
                                                }
                                                onRetry={() =>
                                                    setMaintenanceReloadKey(
                                                        (current) =>
                                                            current + 1,
                                                    )
                                                }
                                            />
                                        )}
                                    {hasMaintenanceDetails &&
                                        !isAuthenticated &&
                                        asset.publicMaintenance && (
                                            <PublicMaintenanceDetails
                                                maintenance={
                                                    asset.publicMaintenance
                                                }
                                            />
                                        )}
                                    {hasMaintenanceDetails &&
                                        !isAuthenticated &&
                                        !asset.publicMaintenance && (
                                            <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5">
                                                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                                                    Detail pemeliharaan
                                                </p>
                                                <p className="mt-2 text-sm leading-6 text-gray-600">
                                                    Status pemeliharaan tersedia
                                                    untuk umum. Identitas
                                                    pelapor, foto, dan catatan
                                                    personal disamarkan demi
                                                    privasi.
                                                </p>
                                            </section>
                                        )}
                                  </AssetDetailSection>
                                )}

                                <AssetDetailSection title="Informasi Aset">
                                    <AssetDetailRow
                                        label="Jenis / Tipe"
                                        value={asset.type || '-'}
                                    />
                                    <AssetDetailRow
                                        label="Lokasi"
                                        value={asset.location || '-'}
                                    />
                                    <AssetDetailRow
                                        label="Merek"
                                        value={asset.brand || '-'}
                                    />
                                    <AssetDetailRow
                                        label="Model"
                                        value={asset.model || '-'}
                                    />
                                    <AssetDetailRow
                                        label="Satuan"
                                        value={asset.unit || '-'}
                                    />
                                    <AssetDetailRow
                                        label="Penanggung jawab"
                                        value={asset.responsiblePerson || '-'}
                                    />
                                    <AssetDetailRow
                                        label="Spesifikasi"
                                        value={asset.specification || '-'}
                                    />
                                </AssetDetailSection>

                                <AssetDetailSection title="Informasi Pengadaan">
                                    <AssetDetailRow
                                        label="Tanggal Perolehan"
                                        value={formatDetailDate(
                                            asset.acquisitionDate,
                                        )}
                                    />
                                    <AssetDetailRow
                                        label="Nilai Perolehan"
                                        value={formatDetailCurrency(asset.price)}
                                    />
                                    <AssetDetailRow
                                        label="Sumber Dana"
                                        value={asset.fundingSource || '-'}
                                    />
                                </AssetDetailSection>

                                <AssetDetailSection title="Data aset lainnya">
                                    <AssetDetailRow
                                        label="Tanggal pencatatan"
                                        value={formatDetailDate(asset.createdAt)}
                                    />
                                    {canViewUnitQr && (
                                        <AssetQrCode
                                            code={asset.code}
                                            units={asset.units}
                                        />
                                    )}
                                </AssetDetailSection>
                            </div>

                        <div className="mx-5 mb-5 mt-5 flex items-start gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 lg:col-span-2 sm:mx-7">
                            <Icon
                                name="info"
                                size={17}
                                className="mt-0.5 shrink-0 text-neutral-500"
                            />
                            <p className="text-xs leading-5 text-gray-600">
                                {isLive
                                    ? 'Informasi ini diambil dari data katalog aset FAMS.'
                                    : 'Informasi ini merupakan data pratinjau katalog.'}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                {canRequestBorrowing &&
                    asset.status === 'Tersedia' &&
                    asset.borrowingAssetId && (
                        <div className="flex shrink-0 flex-col gap-3 border-t border-neutral-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                            <p className="hidden text-xs text-neutral-400 sm:block">
                                FAMS · Faculty Asset Management System
                            </p>
                            <a
                                href={`/dashboard/peminjaman?assetId=${encodeURIComponent(asset.borrowingAssetId)}`}
                                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-primary-600 bg-primary-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-primary-700 sm:ml-auto sm:w-auto"
                            >
                                <Icon name="clipboard-list" size={16} />
                                Ajukan Peminjaman
                            </a>
                        </div>
                    )}
            </div>
        </div>,
        document.body,
    );
}

// =====================================================
// CUSTOM PAGINATION
// =====================================================

function AssetPagination({
    page,
    totalPages,
    onChange,
}: {
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
}) {
    if (totalPages <= 1) return null;

    const getPages = () => {
        if (totalPages <= 5) {
            return Array.from({ length: totalPages }, (_, index) => index + 1);
        }

        if (page <= 3) {
            return [1, 2, 3, 4, '...', totalPages] as const;
        }

        if (page >= totalPages - 2) {
            return [
                1,
                '...',
                totalPages - 3,
                totalPages - 2,
                totalPages - 1,
                totalPages,
            ] as const;
        }

        return [1, '...', page - 1, page, page + 1, '...', totalPages] as const;
    };

    return (
        <nav
            aria-label="Navigasi halaman katalog aset"
            className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between"
        >
            <div className="flex items-center gap-2 text-xs text-gray-500">
                <span className="flex size-8 items-center justify-center rounded-lg bg-white text-orange-700">
                    <Icon name="layers" size={15} />
                </span>

                <span>
                    Halaman{' '}
                    <strong className="font-bold text-text-primary">{page}</strong>{' '}
                    dari{' '}
                    <strong className="font-bold text-text-primary">
                        {totalPages}
                    </strong>
                </span>
            </div>

            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => onChange(page - 1)}
                    aria-label="Halaman sebelumnya"
                    className="flex h-10 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-600 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <Icon name="chevron-left" size={16} />
                    <span className="hidden sm:inline">Prev</span>
                </button>

                {getPages().map((item, index) =>
                    item === '...' ? (
                        <span
                            key={`ellipsis-${index}`}
                            className="flex size-9 items-center justify-center text-sm font-semibold text-gray-400"
                        >
                            ...
                        </span>
                    ) : (
                        <button
                            key={item}
                            type="button"
                            onClick={() => onChange(item)}
                            aria-label={`Halaman ${item}`}
                            aria-current={page === item ? 'page' : undefined}
                            className={`flex size-10 items-center justify-center rounded-xl border text-xs font-bold transition ${
                                page === item
                                    ? 'border-primary-500 bg-primary-500 text-white shadow-xs shadow-primary-500/20'
                                    : 'border-gray-200 bg-white text-gray-600 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700'
                            }`}
                        >
                            <Icon name="circle" size={6} />
                            {item}
                        </button>
                    ),
                )}

                <button
                    type="button"
                    disabled={page === totalPages}
                    onClick={() => onChange(page + 1)}
                    aria-label="Halaman berikutnya"
                    className="flex h-10 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-600 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <span className="hidden sm:inline">Next</span>
                    <Icon name="chevron-right" size={16} />
                </button>
            </div>
        </nav>
    );
}

// =====================================================
// ASSET CATALOG SECTION
// =====================================================

export default function AssetCatalogSection({
    assets = [],
    isLive = false,
    isLoading = false,
    loadError = '',
    preview = false,
}: {
    assets?: Asset[];
    isLive?: boolean;
    isLoading?: boolean;
    loadError?: string;
    preview?: boolean;
}) {
    const { props } = usePage();
    const isAuthenticated = Boolean(props.auth.user);
    const role = props.auth.user?.role?.trim().toLowerCase();
    const isAdmin = role === 'admin';
    const canViewUnitQr = isAdmin || role === 'pengelola';
    const isBorrower = role === 'peminjam';
    const canRequestBorrowing = !isAuthenticated || isBorrower;
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('Semua Kategori');
    const [status, setStatus] = useState('Semua Status');
    const [page, setPage] = useState(1);
    const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
    const categories = Array.from(
        new Set(assets.map((asset) => asset.category).filter(Boolean)),
    ).sort();
    const filteredAssets = useMemo(() => {
        const query = search.trim().toLowerCase();

        return assets.filter((asset) => {
            const matchesSearch =
                asset.name.toLowerCase().includes(query) ||
                asset.code.toLowerCase().includes(query) ||
                asset.location.toLowerCase().includes(query);

            const matchesCategory =
                category === 'Semua Kategori' || asset.category === category;

            const matchesStatus =
                status === 'Semua Status' || asset.status === status;

            return matchesSearch && matchesCategory && matchesStatus;
        });
    }, [assets, search, category, status]);

    const totalPages = preview
        ? 1
        : Math.ceil(filteredAssets.length / PAGE_SIZE);

    const currentPage = Math.min(page, Math.max(totalPages, 1));

    const visibleAssets = preview
        ? filteredAssets.slice(0, PAGE_SIZE)
        : filteredAssets.slice(
              (currentPage - 1) * PAGE_SIZE,
              currentPage * PAGE_SIZE,
          );

    function changePage(nextPage: number) {
        const safePage = Math.max(1, Math.min(nextPage, totalPages));

        setPage(safePage);

        document.getElementById('asset-catalog-list')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
        });
    }

    function resetFilters() {
        setSearch('');
        setCategory('Semua Kategori');
        setStatus('Semua Status');
        setPage(1);
    }

    function startBorrowing() {
        const destination = '/dashboard/peminjaman?openForm=1';
        router.visit(
            isAuthenticated
                ? destination
                : `/login?${new URLSearchParams({
                      next_url: destination,
                  }).toString()}`,
        );
    }

    return (
        <section
            id="aset"
            className="landing-section relative isolate overflow-hidden bg-[var(--palette-surface-subtle)] px-space-lg py-space-section sm:py-space-section-lg lg:px-space-2xl"
        >
            {/* Background accents */}
            <div className="pointer-events-none absolute top-0 -right-40 -z-10 size-[480px] rounded-full bg-orange-200/40 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-40 -left-40 -z-10 size-[420px] rounded-full bg-[var(--palette-surface-primary)]/90 blur-3xl" />

            <div className="mx-auto max-w-7xl">
                {/* Header */}
                <div>
                    <div>
                        <SectionHeading
                            title={
                                preview
                                    ? 'Jelajahi aset FAMS.'
                                    : 'Temukan fasilitas yang kamu butuhkan.'
                            }
                            description={
                                preview
                                    ? 'Pratinjau aset yang tersedia. Buka katalog untuk mencari dan melihat detail lengkap.'
                                    : 'Jelajahi katalog aset FAMS untuk melihat informasi fasilitas, lokasi, dan status ketersediaannya.'
                            }
                            centered={false}
                            landingBadge
                            badgeLabel="Katalog Aset"
                        />
                    </div>
                </div>

                {/* Search and filter */}
                {!preview && (
                  <div className="mt-14 overflow-hidden rounded-2xl border border-orange-200/80 bg-white shadow-[0_12px_35px_var(--palette-black-alpha-18)]">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-5 sm:px-7">
                        <div className="flex items-center gap-3">
                            <div className="flex size-9 items-center justify-center rounded-lg bg-primary-500 text-white shadow-xs shadow-primary-500/20">
                                <Icon name="filter" size={17} />
                            </div>

                            <h3 className="text-sm font-bold text-text-primary">
                                Cari dan Filter Aset
                            </h3>
                        </div>
                    </div>

                    <div className="p-5 sm:p-7">
                        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-[1fr_210px_210px_auto]">
                            {/* Search */}
                            <label className="relative block">
                                <span className="sr-only">Cari aset</span>

                                <Icon
                                    name="search"
                                    size={17}
                                    className="absolute top-1/2 left-4 -translate-y-1/2 text-gray-400"
                                />

                                <input
                                    value={search}
                                    onChange={(event) => {
                                        setSearch(event.target.value);
                                        setPage(1);
                                    }}
                                    placeholder="Cari nama, kode, atau lokasi..."
                                    className="h-12 w-full rounded-xl border border-gray-200 bg-gray-50 pr-4 pl-11 text-sm text-gray-900 transition outline-none placeholder:text-gray-400 focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                                />
                            </label>

                            <div className="flex items-center gap-2">
                                <FilterModal
                                    title="Filter Katalog Aset"
                                    activeCount={
                                        (category !== 'Semua Kategori' ? 1 : 0) +
                                        (status !== 'Semua Status' ? 1 : 0)
                                    }
                                    onReset={resetFilters}
                                >
                                    <div className="space-y-4">
                                        <div>
                                            <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                                                Kategori Aset
                                            </label>
                                            <select
                                                value={category}
                                                onChange={(event) => {
                                                    setCategory(
                                                        event.target.value,
                                                    );
                                                    setPage(1);
                                                }}
                                                className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 text-sm text-gray-800 outline-none focus:border-orange-500 focus:bg-white"
                                            >
                                                <option>Semua Kategori</option>
                                                {categories.map((option) => (
                                                    <option key={option}>
                                                        {option}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <div className="mb-1.5 flex items-center justify-between">
                                                <label className="text-xs font-semibold text-neutral-700">
                                                    Status Ketersediaan
                                                </label>
                                                <AssetStatusHelp compact />
                                            </div>
                                            <select
                                                value={status}
                                                onChange={(event) => {
                                                    setStatus(
                                                        event.target.value,
                                                    );
                                                    setPage(1);
                                                }}
                                                className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 text-sm text-gray-800 outline-none focus:border-orange-500 focus:bg-white"
                                            >
                                                <option>Semua Status</option>
                                                {ASSET_STATUSES.map(
                                                    (option) => (
                                                        <option
                                                            key={option}
                                                            value={option}
                                                        >
                                                            {getStatusLabel(
                                                                option,
                                                            )}
                                                        </option>
                                                    ),
                                                )}
                                            </select>
                                        </div>
                                    </div>
                                </FilterModal>
                            </div>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-5">
                            <p className="text-xs text-gray-500">
                                Menampilkan{' '}
                                <strong className="text-text-primary">
                                    {visibleAssets.length}
                                </strong>{' '}
                                dari{' '}
                                <strong className="text-text-primary">
                                    {filteredAssets.length}
                                </strong>{' '}
                                aset
                            </p>

                            <p className="flex items-center gap-2 text-xs text-gray-500">
                                <Icon
                                    name="mouse-pointer-click"
                                    size={14}
                                    className="text-orange-600"
                                />
                                Klik kartu untuk melihat detail
                            </p>
                        </div>
                    </div>
                </div>
                )}

                {/* Catalog heading */}
                <div
                    id="asset-catalog-list"
                    className={`mb-7 flex scroll-mt-24 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between ${
                        preview ? 'mt-8' : 'mt-16'
                    }`}
                >
                    <div>
                        <h3 className="mt-2 text-2xl font-bold tracking-tight text-[var(--palette-text-primary)] sm:text-3xl">
                            {preview ? 'Pilihan aset' : 'Daftar Aset'}
                        </h3>

                        <p className="mt-2 text-sm text-gray-500">
                            Pilih salah satu kartu untuk melihat informasi aset.
                        </p>
                    </div>

                    {!preview && filteredAssets.length > 0 && (
                        <div className="flex items-center gap-3 self-start rounded-xl bg-white px-4 py-3 sm:self-auto">
                            <div className="flex size-9 items-center justify-center rounded-lg bg-orange-50 text-orange-700">
                                <Icon name="layers" size={17} />
                            </div>

                            <div>
                                <p className="text-xs font-bold text-text-primary">
                                    Halaman {currentPage} / {totalPages}
                                </p>

                                <p className="mt-0.5 text-[10px] text-gray-500">
                                    Navigasi katalog
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Asset cards */}
                {loadError ? (
                    <div
                        role="alert"
                        className="rounded-2xl border border-red-200 bg-white px-6 py-12 text-center"
                    >
                        <Icon
                            name="alert-circle"
                            size={28}
                            className="mx-auto text-red-600"
                        />
                        <h3 className="mt-4 text-lg font-bold text-text-primary">
                            Katalog aset gagal dimuat
                        </h3>
                        <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-gray-600">
                            {loadError}
                        </p>
                    </div>
                ) : isLoading ? (
                    <div
                        role="status"
                        className="rounded-2xl border border-gray-200 bg-white px-6 py-12 text-center text-sm text-gray-500"
                    >
                        Memuat data katalog aset FAMS...
                    </div>
                ) : visibleAssets.length > 0 ? (
                    <div
                        className={`grid gap-5 ${getAdaptiveAssetGridClass(visibleAssets.length)}`}
                    >
                        {visibleAssets.map((asset) => (
                            <AssetCard
                                key={asset.id}
                                asset={asset}
                                onSelect={setSelectedAsset}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="rounded-2xl border border-dashed border-orange-300 bg-white px-6 py-16 text-center">
                        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-orange-50 text-orange-700">
                            <Icon name="search-x" size={28} />
                        </div>

                        <h3 className="mt-5 text-lg font-bold text-text-primary">
                            {assets.length === 0
                                ? 'Belum ada aset di katalog'
                                : 'Aset tidak ditemukan'}
                        </h3>

                        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">
                            {assets.length === 0
                                ? 'Belum ada aset yang dapat ditampilkan.'
                                : 'Belum ada aset yang sesuai dengan kata kunci atau filter yang kamu pilih.'}
                        </p>

                        {assets.length > 0 && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="mt-6 inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-3 text-sm font-semibold text-neutral-700 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
                            >
                                <Icon name="refresh-cw" size={15} />
                                Hapus semua filter
                            </button>
                        )}
                    </div>
                )}

                {/* Pagination */}
                {preview ? (
                    <div className="mt-10 flex justify-center">
                        <a
                            href="/katalog"
                            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary-500 px-5 text-sm font-semibold text-white transition hover:bg-primary-600"
                        >
                            Buka katalog lengkap
                            <Icon name="arrow-right" size={16} />
                        </a>
                    </div>
                ) : (
                    <div className="mt-12">
                        <AssetPagination
                            page={currentPage}
                            totalPages={totalPages}
                            onChange={changePage}
                        />
                    </div>
                )}

                {/* Role-aware catalog call to action */}
                {!preview && (isAdmin || canRequestBorrowing) && (
                    <div className="relative mt-16 overflow-hidden rounded-2xl border border-orange-200/80 bg-gradient-to-r from-white via-[var(--palette-surface-warm)] to-[var(--palette-surface-warm-end)] px-6 py-6 shadow-xs sm:px-8">
                        <div className="pointer-events-none absolute -top-20 -right-10 size-52 rounded-full bg-orange-200/40 blur-3xl" />

                        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
                            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-500 text-white shadow-xs shadow-primary-500/25">
                                <Icon name="clipboard-list" size={20} />
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-bold text-neutral-900">
                                    {isAdmin
                                        ? 'Pantau kondisi aset fakultas'
                                        : 'Butuh aset untuk kegiatan?'}
                                </p>

                                <p className="mt-1 max-w-3xl text-xs leading-6 text-neutral-600">
                                    {isAdmin
                                        ? 'Tinjau status ketersediaan dan kondisi aset melalui dashboard admin.'
                                        : isAuthenticated
                                          ? 'Ajukan peminjaman aset melalui akun FAMS. Formulir pengajuan akan langsung dibuka.'
                                          : 'Masuk ke akun FAMS untuk mengisi formulir dan mengajukan peminjaman aset.'}
                                </p>
                            </div>

                            {isAdmin ? (
                                <button
                                    type="button"
                                    onClick={() => router.visit('/dashboard')}
                                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400"
                                >
                                    Pantau Kondisi Aset
                                    <Icon name="arrow-right" size={16} />
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={startBorrowing}
                                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400"
                                >
                                    Ajukan Peminjaman
                                    <Icon name="arrow-right" size={16} />
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Asset detail modal */}
            <AssetDetailModal
                asset={selectedAsset}
                onClose={() => setSelectedAsset(null)}
                isLive={isLive}
                canRequestBorrowing={canRequestBorrowing}
                isAuthenticated={isAuthenticated}
                canViewUnitQr={canViewUnitQr}
            />
        </section>
    );
}
