import { useAutoRefresh } from '@/lib/use-auto-refresh';
import {
    useEffect,
    useMemo,
    useState,
    type FormEvent,
    type ReactNode,
} from 'react';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import FallbackImage from '../../../components/FallbackImage';
import AssetManagementBanner from '../../../components/dashboard/AssetManagementBanner';
import AssetClassificationBadge from '../../../components/dashboard/AssetClassificationBadge';
import DashboardMetricGrid from '../../../components/dashboard/DashboardMetricGrid';
import MaintenanceDetails from '../../../components/dashboard/MaintenanceDetails';
import ImagePreviewModal from '../../../components/dashboard/ImagePreviewModal';
import type { ImagePreviewState } from '../../../components/dashboard/ImagePreviewModal';
import ModalImageGallery from '../../../components/ModalImageGallery';
import Pagination from '../../../components/Pagination';
import StatusBadge from '../../../components/dashboard/StatusBadge';
import SubmissionSuccessModal from '../../../components/dashboard/SubmissionSuccessModal';
import Icon, { type IconName } from '../../../components/Icon';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';
import { getStatusLabel } from '../../../lib/status-colors';
import {
    CARD_GRID_PAGE_SIZE,
    getAdaptiveAssetCardClass,
    getAdaptiveAssetGridClass,
} from '../../../lib/asset-grid';

type ComplaintStatus = 'Menunggu' | 'Diproses' | 'Selesai' | 'Ditolak';
type ComplaintPriority = 'Rendah' | 'Sedang' | 'Darurat';
type AssetCondition = 'Baik' | 'Rusak Ringan' | 'Rusak Berat';

type MaintenanceSchedule = {
    startDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
    technician: string;
    notes: string;
    updatedAt: string;
};

type ComplaintEvent = {
    status: ComplaintStatus;
    action: string;
    note: string;
    actor: string;
    date: string;
};

type Complaint = {
    id: string;
    code: string;
    reporter: string;
    reporterId?: string;
    reporterIdentity?: string;
    reporterPhone?: string;
    reporterEmail?: string;
    reporterType?: string;
    reporterFaculty?: string;
    reporterStudyProgram?: string;
    reporterPosition?: string;
    reporterAddress?: string;
    assets?: {
        id: string;
        code: string;
        name: string;
        category: string;
        location: string;
        conditionAtReport: AssetCondition;
        quantity: number;
        unitIds: string[];
        unitCodes: string[];
    }[];
    assetId: string;
    assetCode: string;
    assetName: string;
    category: string;
    location: string;
    conditionAtReport: AssetCondition;
    priority: ComplaintPriority;
    status: ComplaintStatus;
    title: string;
    description: string;
    quantity?: number;
    unitIds?: string[];
    unitCodes?: string[];
    photos: string[];
    reportedAt: string;
    updatedAt: string;
    handler: string;
    followUp: string;
    sourceReturnAssetKey?: string;
    maintenanceSchedule?: MaintenanceSchedule | null;
    history: ComplaintEvent[];
};

type CatalogAsset = {
    id: string;
    code: string;
    name: string;
    category: 'Barang' | 'Ruangan';
    locationName: string;
    locationImages: string[];
    type: string;
    brand: string;
    model: string;
    specification: string;
    unit: string;
    responsiblePerson: string;
    quantity: number;
    totalQuantity: number;
    availableQuantity: number;
    availabilityStatus: string;
    statusBreakdown: { status: string; quantity: number }[];
    condition: AssetCondition;
    status: string;
    acquisitionDate: string;
    price: number;
    fundingSource: string;
    description: string;
    createdAt: string;
    images: string[];
};

type AvailabilityBadge = { status: string; label: string };

function getComplaintStatusLabel(
    status: ComplaintStatus,
    pendingAssetCount = 1,
) {
    return status === 'Menunggu'
        ? `Menunggu Persetujuan (${pendingAssetCount})`
        : getStatusLabel(status);
}

function getAvailabilityBadges(asset: CatalogAsset): AvailabilityBadge[] {
    return asset.statusBreakdown.length > 1
        ? asset.statusBreakdown.map(({ status, quantity }) => ({
              status,
              label: `${getStatusLabel(status)} (${quantity})`,
          }))
        : [
              {
                  status: asset.availabilityStatus,
                  label: getStatusLabel(asset.availabilityStatus),
              },
          ];
}

function getComplaintBadges(
    complaint: Complaint,
    asset: CatalogAsset,
    pendingAssetCount = 1,
): AvailabilityBadge[] {
    return [
        {
            status: complaint.status,
            label: getComplaintStatusLabel(
                complaint.status,
                pendingAssetCount,
            ),
        },
        ...getAvailabilityBadges(asset),
    ];
}

function ComplaintSourceBadge({ complaint }: { complaint: Complaint }) {
    const isReturnDamageCase = Boolean(complaint.sourceReturnAssetKey);
    const quantityLabel =
        complaint.quantity !== undefined
            ? complaint.quantity
            : 'seluruh';
    const sourceLabel = isReturnDamageCase
        ? `Kerusakan pengembalian · ${complaint.conditionAtReport}`
        : 'Pengajuan manual';

    return (
        <span
            className={`inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold leading-4 ${
                isReturnDamageCase
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-blue-200 bg-blue-50 text-blue-800'
            }`}
        >
            <Icon
                name={isReturnDamageCase ? 'alert-circle' : 'file-text'}
                size={13}
            />
            <span>
                {sourceLabel} ({quantityLabel})
            </span>
        </span>
    );
}

type ComplaintResponse = {
    complaints: Complaint[];
    canManage: boolean;
};

type ReporterProfile = {
    name: string;
    avatar?: string;
    identityNumber: string;
    borrowerType: string;
    phone: string;
    email: string;
    faculty: string;
    studyProgram: string;
    position: string;
    address: string;
};

type SelectedMaintenanceAsset = {
    asset: CatalogAsset;
    quantity: number;
    unitIds: string[];
    unitCodes: string[];
};

type MaintenanceUnitOption = {
    id: string;
    code: string;
};

type ScheduleForm = {
    startDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
    technician: string;
    notes: string;
};

type TabKey = 'menunggu' | 'maintenance' | 'history';
type ReportAssetTypeFilter = 'Semua' | 'Barang' | 'Ruangan';

const PAGE_SIZE = CARD_GRID_PAGE_SIZE;
const reportAssetTypeFilters: {
    value: ReportAssetTypeFilter;
    description: string;
    icon: IconName;
}[] = [
    {
        value: 'Semua',
        description: 'Barang dan ruangan',
        icon: 'layers',
    },
    {
        value: 'Barang',
        description: 'Peralatan dan inventaris',
        icon: 'package',
    },
    {
        value: 'Ruangan',
        description: 'Ruangan dan fasilitas',
        icon: 'building-2',
    },
];
const reportSteps = [
    {
        title: 'Pilih Aset',
        description: 'Pilih satu atau beberapa aset dan tentukan jumlah unit.',
        icon: 'package' as IconName,
    },
    {
        title: 'Pilih ID Unit',
        description: 'Pilih ID unit fisik sesuai jumlah setiap aset.',
        icon: 'list-checks' as IconName,
    },
    {
        title: 'Tinjau Pengajuan',
        description: 'Periksa informasi pemohon, aset, dan laporan sebelum dikirim.',
        icon: 'clipboard-check' as IconName,
    },
];
const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

function localDateOffset(days: number) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
        date.getDate(),
    ).padStart(2, '0')}`;
}

function formatDate(value: string) {
    if (!value) return '-';
    const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function formatDateTime(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value || '-';
    return date.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatCurrency(value: number) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value);
}

function CatalogStyleCard({
    asset,
    action,
    onAction,
    onCardClick,
    cardLabel,
    topRightBadges,
    children,
    className,
    showArrow = true,
    quantity,
    onQuantityChange,
    onRemove,
}: {
    asset: CatalogAsset;
    action?: string;
    onAction?: () => void;
    onCardClick: () => void;
    cardLabel?: string;
    topRightBadges?: { status: string; label: string }[];
    children?: ReactNode;
    className?: string;
    showArrow?: boolean;
    quantity?: number;
    onQuantityChange?: (quantity: number) => void;
    onRemove?: () => void;
}) {
    return (
        <article
            className={`group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-primary-300 hover:shadow-lg ${className ?? ''}`}
        >
            <button
                type="button"
                onClick={onCardClick}
                aria-label={cardLabel ?? `Buka detail aset ${asset.name}`}
                className="flex min-h-0 flex-1 flex-col text-left"
            >
                <div className="mobile-compact-card-image relative h-36 overflow-hidden bg-neutral-100 sm:h-56">
                    <FallbackImage
                        src={asset.images[0]}
                        fallback="asset"
                        alt={asset.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute right-3 top-3 flex max-w-[75%] flex-col items-end gap-1">
                        {(topRightBadges?.length
                            ? topRightBadges
                            : [
                                  {
                                      status: asset.availabilityStatus,
                                      label: getStatusLabel(
                                          asset.availabilityStatus,
                                      ),
                                  },
                              ]
                        ).map(({ status, label: badgeLabel }) => (
                            <StatusBadge
                                key={`${status}-${badgeLabel}`}
                                status={status}
                                className="max-w-full px-2 py-1 text-[10px]"
                            >
                                {badgeLabel}
                            </StatusBadge>
                        ))}
                    </div>
                    {asset.images.length > 1 && (
                        <div className="absolute bottom-3 right-3 rounded-lg bg-black/60 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur">
                            +{asset.images.length - 1} foto
                        </div>
                    )}
                </div>
                <div className="mobile-compact-card-content space-y-3 p-3 sm:space-y-4 sm:p-5">
                    <div>
                        <p className="text-[9px] font-medium tracking-wide text-neutral-400 sm:text-[11px]">
                            {asset.code}
                        </p>
                        <h3 className="mt-1 line-clamp-1 text-sm font-bold text-neutral-900 sm:text-base">
                            {asset.name}
                        </h3>
                        <p className="mt-1 line-clamp-1 text-[10px] text-neutral-500 sm:text-xs">
                            {[asset.type, asset.brand, asset.model]
                                .filter(Boolean)
                                .join(' · ') || asset.name}
                        </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 border-y border-neutral-100 py-2 sm:gap-3 sm:py-3">
                        <div>
                            <p className="text-[9px] text-neutral-400 sm:text-[11px]">
                                Tersedia sekarang
                            </p>
                            <p className="mobile-card-value mt-1 text-xs font-semibold text-neutral-800 sm:text-sm">
                                {asset.availableQuantity} unit
                            </p>
                        </div>
                        <div>
                            <p className="text-[9px] text-neutral-400 sm:text-[11px]">Kondisi</p>
                            <StatusBadge
                                status={asset.condition}
                                className="mt-1"
                                iconOnlyOnMobile
                            />
                        </div>
                    </div>
                    <div className="flex items-end justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-[9px] text-neutral-400 sm:text-[11px]">Lokasi</p>
                            <p className="mt-1 truncate text-xs font-medium text-neutral-700">
                                {asset.locationName || 'Lokasi belum diisi'}
                            </p>
                        </div>
                        {showArrow && (
                            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-50/80 text-primary-500 transition group-hover:bg-primary-500 group-hover:text-white">
                                <Icon name="arrow-right" size={14} />
                            </span>
                        )}
                    </div>
                </div>
                {children}
            </button>
            {quantity !== undefined && onQuantityChange ? (
                <div className="borrowing-selected-asset-actions flex shrink-0 flex-col gap-1.5 px-3 pb-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:pb-5">
                    <div className="borrowing-quantity-controls grid min-w-0 grid-cols-[2rem_minmax(0,1fr)_2rem] items-center gap-1 sm:flex sm:items-center sm:gap-2">
                        <button
                            type="button"
                            aria-label={`Kurangi jumlah ${asset.name}`}
                            onClick={() =>
                                onQuantityChange(quantity - 1)
                            }
                            disabled={quantity <= 1}
                            className="borrowing-quantity-stepper flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 disabled:opacity-40"
                        >
                            <Icon name="minus" size={14} />
                        </button>
                        <span className="min-w-0 whitespace-nowrap text-center text-xs font-semibold text-neutral-800 sm:min-w-16">
                            {quantity} unit
                        </span>
                        <button
                            type="button"
                            aria-label={`Tambah jumlah ${asset.name}`}
                            onClick={() =>
                                onQuantityChange(quantity + 1)
                            }
                            disabled={quantity >= asset.availableQuantity}
                            className="borrowing-quantity-stepper flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 disabled:opacity-40"
                        >
                            <Icon name="plus" size={14} />
                        </button>
                    </div>
                    {onRemove && (
                        <button
                            type="button"
                            onClick={onRemove}
                            className="borrowing-selected-asset-remove self-end whitespace-nowrap text-xs font-semibold text-neutral-500 underline underline-offset-2 hover:text-neutral-900 sm:self-auto"
                        >
                            Batalkan
                        </button>
                    )}
                </div>
            ) : action && onAction ? (
                <div className="shrink-0 px-3 pb-3 sm:px-5 sm:pb-5">
                    <button
                        type="button"
                        onClick={onAction}
                        className="borrowing-add-asset-button flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary-500 text-xs font-semibold text-white transition hover:bg-primary-600"
                    >
                        <Icon name="plus" size={15} />
                        {action}
                    </button>
                </div>
            ) : null}
        </article>
    );
}

export default function PengaduanIndex() {
    const [assets, setAssets] = useState<CatalogAsset[]>([]);
    const [complaints, setComplaints] = useState<Complaint[]>([]);
    const [canManage, setCanManage] = useState(false);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    useAutoRefresh(() => setReloadKey((current) => current + 1));
    const [activeTab, setActiveTab] = useState<TabKey>('menunggu');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [reportFormOpen, setReportFormOpen] = useState(false);
    const [assetSearch, setAssetSearch] = useState('');
    const [reportAssetTypeFilter, setReportAssetTypeFilter] =
        useState<ReportAssetTypeFilter>('Semua');
    const [selectedReportAssets, setSelectedReportAssets] = useState<
        SelectedMaintenanceAsset[]
    >([]);
    const [reportStep, setReportStep] = useState(0);
    const [reportUnitOptions, setReportUnitOptions] = useState<
        Record<string, MaintenanceUnitOption[]>
    >({});
    const [reportUnitsLoading, setReportUnitsLoading] = useState(false);
    const [selectedAsset, setSelectedAsset] =
        useState<CatalogAsset | null>(null);
    const [reportTitle, setReportTitle] = useState('');
    const [reportDescription, setReportDescription] = useState('');
    const [reportPhotos, setReportPhotos] = useState<File[]>([]);
    const [reportPriority, setReportPriority] =
        useState<ComplaintPriority>('Sedang');
    const [reporterProfile, setReporterProfile] =
        useState<ReporterProfile | null>(null);
    const [reporterProfileLoading, setReporterProfileLoading] =
        useState(true);
    const [reporterProfileError, setReporterProfileError] = useState('');
    const [reporterProfileReloadKey, setReporterProfileReloadKey] =
        useState(0);
    const [selectedComplaint, setSelectedComplaint] =
        useState<Complaint | null>(null);
    const [reviewNote, setReviewNote] = useState('');
    const [rejectionCondition, setRejectionCondition] =
        useState<AssetCondition | ''>('');
    const [schedule, setSchedule] = useState<ScheduleForm>({
        startDate: localDateOffset(1),
        endDate: localDateOffset(1),
        startTime: '09:00',
        endTime: '10:00',
        technician: '',
        notes: '',
    });
    const [saving, setSaving] = useState(false);
    const [successModalCode, setSuccessModalCode] = useState<string | null>(null);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    useEffect(() => {
        let active = true;
        setReporterProfileLoading(true);
        setReporterProfileError('');
        managementRequest<{ user: ReporterProfile }>('/api/profile')
            .then(({ user }) => {
                if (active) setReporterProfile(user);
            })
            .catch((cause: unknown) => {
                if (active) {
                    setReporterProfileError(
                        managementErrorMessage(cause),
                    );
                }
            })
            .finally(() => {
                if (active) setReporterProfileLoading(false);
            });
        return () => {
            active = false;
        };
    }, [reporterProfileReloadKey]);

    useEffect(() => {
        const requestedTab = new URLSearchParams(window.location.search).get(
            'tab',
        );
        if (
            window.location.pathname === '/dashboard/pengaduan/riwayat' ||
            requestedTab === 'history'
        ) {
            setActiveTab('history');
        } else if (
            requestedTab === 'menunggu' ||
            requestedTab === 'maintenance'
        ) {
            setActiveTab(requestedTab);
        }
    }, []);

    useEffect(() => {
        let active = true;
        if (reloadKey === 0) setLoading(true);
        setLoadError('');

        Promise.all([
            managementRequest<ComplaintResponse>('/api/complaints', {
                cacheDurationMs: 0,
            }),
            managementRequest<{ assets: CatalogAsset[] }>(
                '/api/catalog/assets',
                { cacheDurationMs: 0 },
            ),
        ])
            .then(([complaintResult, assetResult]) => {
                if (!active) return;
                if (
                    !Array.isArray(complaintResult.complaints) ||
                    !Array.isArray(assetResult.assets)
                ) {
                    throw new Error('Data pengaduan atau katalog aset tidak valid.');
                }
                setComplaints(complaintResult.complaints);
                setCanManage(complaintResult.canManage);
                setAssets(assetResult.assets);
                setSelectedAsset((current) =>
                    current
                        ? assetResult.assets.find(
                              (asset) => asset.id === current.id,
                          ) ?? current
                        : null,
                );
                setSelectedReportAssets((current) =>
                    current.map((selection) => {
                        const latest = assetResult.assets.find(
                            (asset) => asset.id === selection.asset.id,
                        );
                        return latest
                            ? { ...selection, asset: latest }
                            : selection;
                    }),
                );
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
    }, [reloadKey]);

    const reportableAssets = useMemo(
        () =>
            assets
                .filter(
                    (asset) =>
                        asset.condition === 'Baik' &&
                        asset.availableQuantity > 0,
                )
                .map((asset) => ({
                    ...asset,
                    quantity: asset.availableQuantity,
                })),
        [assets],
    );
    const pendingComplaints = useMemo(
        () => complaints.filter((complaint) => complaint.status === 'Menunggu'),
        [complaints],
    );
    const maintenanceComplaints = useMemo(
        () =>
            complaints.filter(
                (complaint) => complaint.status === 'Diproses',
            ),
        [complaints],
    );
    const historyComplaints = useMemo(
        () =>
            complaints.filter(
                (complaint) =>
                    complaint.status === 'Selesai' ||
                    complaint.status === 'Ditolak',
            ),
        [complaints],
    );
    const keyword = search.trim().toLowerCase();
    const matchesAsset = (asset: CatalogAsset) =>
        [
            asset.code,
            asset.name,
            asset.category,
            asset.condition,
            asset.status,
            asset.locationName,
            asset.type,
            asset.brand,
            asset.model,
            asset.specification,
            asset.responsiblePerson,
        ]
            .join(' ')
            .toLowerCase()
            .includes(keyword);
    const matchesComplaint = (complaint: Complaint) =>
        [
            complaint.code,
            complaint.title,
            complaint.description,
            complaint.reporter,
            complaint.assetName,
            complaint.assetCode,
            complaint.location,
            ...(complaint.assets ?? []).flatMap((asset) => [
                asset.name,
                asset.code,
                asset.location,
                asset.category,
            ]),
        ]
            .join(' ')
            .toLowerCase()
            .includes(keyword);
    const filteredReportableAssets = reportableAssets.filter((asset) => {
        const matchesType =
            reportAssetTypeFilter === 'Semua' ||
            asset.category === reportAssetTypeFilter;
        const matchesSearch = [
            asset.code,
            asset.name,
            asset.category,
            asset.locationName,
            asset.type,
            asset.brand,
            asset.model,
        ]
            .join(' ')
            .toLowerCase()
            .includes(assetSearch.trim().toLowerCase());
        return matchesType && matchesSearch;
    });
    const filteredPending = pendingComplaints.filter(matchesComplaint);
    const filteredMaintenance = maintenanceComplaints.filter(
        matchesComplaint,
    );
    const filteredHistory = historyComplaints.filter(matchesComplaint);
    const filteredCount =
        activeTab === 'menunggu'
            ? filteredPending.length
            : activeTab === 'maintenance'
              ? filteredMaintenance.length
              : filteredHistory.length;
    const totalPages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    const visiblePending = filteredPending.slice(
        startIndex,
        startIndex + PAGE_SIZE,
    );
    const visibleMaintenance = filteredMaintenance.slice(
        startIndex,
        startIndex + PAGE_SIZE,
    );
    const visibleHistory = filteredHistory.slice(
        startIndex,
        startIndex + PAGE_SIZE,
    );

    const metrics = [
        {
            label: 'Total pengajuan',
            value: complaints.length,
            icon: 'clipboard-list' as const,
            description: 'Seluruh laporan kerusakan',
        },
        {
            label: 'Menunggu Persetujuan',
            value: pendingComplaints.length,
            icon: 'clock' as const,
            description: 'Menunggu persetujuan',
        },
        {
            label: 'Maintenance',
            value: maintenanceComplaints.length,
            icon: 'wrench' as const,
            description: 'Aset berstatus Maintenance',
        },
        {
            label: 'Aset dapat dilaporkan',
            value: reportableAssets.length,
            icon: 'alert-circle' as const,
            description: 'Kondisi baik dan status Tersedia',
        },
    ];

    function openReportForm(asset?: CatalogAsset) {
        setSelectedReportAssets(
            asset
                ? [
                      {
                          asset,
                          quantity: 1,
                          unitIds: [],
                          unitCodes: [],
                      },
                  ]
                : [],
        );
        setReportStep(0);
        setReportUnitOptions({});
        setReportFormOpen(true);
        setAssetSearch('');
        setReportAssetTypeFilter('Semua');
        setReportTitle('');
        setReportDescription('');
        setReportPhotos([]);
        setReportPriority('Sedang');
        setError('');
    }

    function changeReportAssetFilter(type: ReportAssetTypeFilter) {
        setReportAssetTypeFilter(type);
        setAssetSearch('');
        setError('');
    }

    function toggleReportAsset(asset: CatalogAsset) {
        setSelectedReportAssets((current) => {
            const alreadySelected = current.some(
                (selection) => selection.asset.id === asset.id,
            );
            return alreadySelected
                ? current.filter(
                      (selection) => selection.asset.id !== asset.id,
                  )
                : [
                      ...current,
                      {
                          asset,
                          quantity: 1,
                          unitIds: [],
                          unitCodes: [],
                      },
                  ];
        });
        setError('');
    }

    function changeReportQuantity(assetId: string, quantity: number) {
        setSelectedReportAssets((current) =>
            current.map((selection) => {
                if (selection.asset.id !== assetId) return selection;
                const nextQuantity = Math.max(
                    1,
                    Math.min(quantity, selection.asset.availableQuantity),
                );
                return {
                    ...selection,
                    quantity: nextQuantity,
                    unitIds: selection.unitIds.slice(0, nextQuantity),
                    unitCodes: selection.unitCodes.slice(0, nextQuantity),
                };
            }),
        );
        setError('');
    }

    async function loadReportUnitOptions() {
        setReportUnitsLoading(true);
        setError('');
        try {
            const result = await managementRequest<{
                assets: {
                    assetId: string;
                    availableQuantity: number;
                    units: MaintenanceUnitOption[];
                }[];
            }>('/api/complaints/available-units', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    assets: selectedReportAssets.map(
                        ({ asset, quantity }) => ({
                            id: asset.id,
                            quantity,
                        }),
                    ),
                }),
            });
            const options = Object.fromEntries(
                result.assets.map((item) => [item.assetId, item.units]),
            );
            setReportUnitOptions(options);
            setSelectedReportAssets((current) =>
                current.map((selection) => {
                    const availableIds = new Set(
                        (options[selection.asset.id] ?? []).map(
                            (unit) => unit.id,
                        ),
                    );
                    const unitIds = selection.unitIds
                        .filter((id) => availableIds.has(id))
                        .slice(0, selection.quantity);
                    return {
                        ...selection,
                        unitIds,
                        unitCodes: unitIds
                            .map((id) =>
                                (options[selection.asset.id] ?? []).find(
                                    (unit) => unit.id === id,
                                )?.code,
                            )
                            .filter(
                                (code): code is string =>
                                    typeof code === 'string',
                            ),
                    };
                }),
            );
            return true;
        } catch (cause) {
            setError(managementErrorMessage(cause));
            return false;
        } finally {
            setReportUnitsLoading(false);
        }
    }

    async function advanceReportStep() {
        if (reportStep === 0) {
            if (!selectedReportAssets.length) {
                setError('Pilih setidaknya satu aset.');
                return;
            }
            if (
                selectedReportAssets.some(
                    ({ quantity, asset }) =>
                        !Number.isSafeInteger(quantity) ||
                        quantity < 1 ||
                        quantity > asset.availableQuantity,
                )
            ) {
                setError('Periksa kembali kuantitas setiap aset.');
                return;
            }
            if (await loadReportUnitOptions()) setReportStep(1);
            return;
        }

        if (reportStep === 1) {
            const incompleteSelection = selectedReportAssets.find(
                (selection) =>
                    selection.unitIds.length !== selection.quantity,
            );
            if (incompleteSelection) {
                setError(
                    `Pilih ${incompleteSelection.quantity} ID unit untuk ${incompleteSelection.asset.name}.`,
                );
                return;
            }
            setReportStep(2);
            setError('');
        }
    }

    function toggleReportUnit(
        assetId: string,
        unit: MaintenanceUnitOption,
    ) {
        setSelectedReportAssets((current) =>
            current.map((selection) => {
                if (selection.asset.id !== assetId) return selection;
                const selected = selection.unitIds.includes(unit.id);
                if (
                    !selected &&
                    selection.unitIds.length >= selection.quantity
                ) {
                    return selection;
                }
                const unitIds = selected
                    ? selection.unitIds.filter((id) => id !== unit.id)
                    : [...selection.unitIds, unit.id];
                const unitCodes = selected
                    ? selection.unitCodes.filter(
                          (_, index) =>
                              selection.unitIds[index] !== unit.id,
                      )
                    : [...selection.unitCodes, unit.code];
                return { ...selection, unitIds, unitCodes };
            }),
        );
        setError('');
    }

    function closeReportForm() {
        setReportFormOpen(false);
        setSelectedReportAssets([]);
        setReportStep(0);
        setReportUnitOptions({});
        setAssetSearch('');
        setReportPhotos([]);
        setError('');
    }

    async function submitReport(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (reportStep < reportSteps.length - 1) {
            await advanceReportStep();
            return;
        }
        if (
            !selectedReportAssets.length ||
            selectedReportAssets.some(
                (selection) =>
                    selection.unitIds.length !== selection.quantity,
            )
        ) {
            setError(
                'Pilih aset dan ID unit sesuai jumlah sebelum mengirim pengajuan.',
            );
            return;
        }
        setSaving(true);
        setError('');
        setNotice('');
        try {
            if (
                reportPhotos.length > 10 ||
                reportPhotos.some(
                    (file) =>
                        !['image/jpeg', 'image/png', 'image/webp'].includes(
                            file.type,
                        ) ||
                        file.size < 1 ||
                        file.size > 5 * 1024 * 1024,
                )
            ) {
                setError(
                    'Lampirkan maksimal 10 foto JPG, PNG, atau WEBP dengan ukuran maksimal 5 MB per foto.',
                );
                return;
            }
            const form = new FormData();
            form.set(
                'assets',
                JSON.stringify(
                    selectedReportAssets.map(
                        ({ asset, quantity, unitIds }) => ({
                            id: asset.id,
                            quantity,
                            unitIds,
                        }),
                    ),
                ),
            );
            form.set('title', reportTitle);
            form.set('description', reportDescription);
            form.set('priority', reportPriority);
            reportPhotos.forEach((photo) => form.append('photos', photo));
            const result = await managementRequest<{ complaint: Complaint }>(
                '/api/complaints',
                {
                    method: 'POST',
                    body: form,
                },
            );
            setComplaints((previous) => [
                result.complaint,
                ...previous,
            ]);
            closeReportForm();
            setSuccessModalCode(result.complaint.code);
            setActiveTab('menunggu');
            setSearch('');
            setPage(1);
            setNotice(
                `Pengajuan ${result.complaint.code} berhasil dikirim dan menunggu persetujuan.`,
            );
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            setSaving(false);
        }
    }

    function openComplaint(complaint: Complaint) {
        setSelectedComplaint(complaint);
        setReviewNote('');
        setRejectionCondition('');
        setSchedule({
            startDate:
                complaint.maintenanceSchedule?.startDate ??
                localDateOffset(1),
            endDate:
                complaint.maintenanceSchedule?.endDate ??
                complaint.maintenanceSchedule?.startDate ??
                localDateOffset(1),
            startTime:
                complaint.maintenanceSchedule?.startTime ?? '09:00',
            endTime:
                complaint.maintenanceSchedule?.endTime ?? '10:00',
            technician:
                complaint.maintenanceSchedule?.technician ?? '',
            notes: complaint.maintenanceSchedule?.notes ?? '',
        });
        setError('');
    }

    async function decideComplaint(status: 'Diproses' | 'Ditolak') {
        if (!selectedComplaint) return;
        if (reviewNote.trim().length < 5) {
            setError('Catatan keputusan minimal 5 karakter.');
            return;
        }
        if (
            status === 'Ditolak' &&
            selectedComplaint.sourceReturnAssetKey &&
            rejectionCondition !== 'Baik'
        ) {
            setError(
                'Konfirmasikan kondisi aset menjadi Baik sebelum pengajuan QR ditolak.',
            );
            return;
        }
        if (
            status === 'Diproses' &&
            (!schedule.startDate ||
                !schedule.endDate ||
                schedule.startDate < localDateOffset(0) ||
                schedule.endDate < schedule.startDate ||
                !schedule.startTime ||
                !schedule.endTime ||
                schedule.technician.trim().length < 2 ||
                (schedule.endDate === schedule.startDate &&
                    schedule.endTime <= schedule.startTime))
        ) {
            setError(
                'Lengkapi tanggal mulai dan akhir, teknisi, serta rentang waktu pemeliharaan yang valid.',
            );
            return;
        }

        setSaving(true);
        setError('');
        try {
            const result = await managementRequest<{ complaint: Complaint }>(
                `/api/complaints/${encodeURIComponent(selectedComplaint.id)}`,
                {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        status,
                        followUp: reviewNote,
                        ...(status === 'Ditolak' &&
                        selectedComplaint.sourceReturnAssetKey
                            ? { condition: rejectionCondition }
                            : {}),
                        ...(status === 'Diproses'
                            ? { maintenanceSchedule: schedule }
                            : {}),
                    }),
                },
            );
            setComplaints((previous) =>
                previous.map((complaint) =>
                    complaint.id === result.complaint.id
                        ? result.complaint
                        : complaint,
                ),
            );
            if (status === 'Diproses') {
                setAssets((previous) =>
                    previous.map((asset) =>
                        (result.complaint.assets ?? []).some(
                            (complaintAsset) =>
                                complaintAsset.id === asset.id,
                        ) || asset.id === result.complaint.assetId
                            ? { ...asset, status: 'Maintenance' }
                            : asset,
                    ),
                );
                setNotice(
                    `${result.complaint.assets?.length ?? 1} aset disetujui untuk maintenance. Stok tersedia berkurang sesuai unit yang disetujui dan jadwal sudah tersimpan.`,
                );
            } else {
                setAssets((previous) =>
                    previous.map((asset) =>
                        (result.complaint.assets ?? []).some(
                            (complaintAsset) =>
                                complaintAsset.id === asset.id,
                        ) ||
                        asset.id === result.complaint.assetId
                            ? {
                                  ...asset,
                                  status: 'Tersedia',
                                  ...(selectedComplaint.sourceReturnAssetKey
                                      ? { condition: 'Baik' as const }
                                      : {}),
                              }
                            : asset,
                    ),
                );
                setNotice(
                    selectedComplaint.sourceReturnAssetKey
                        ? `Pengajuan ${result.complaint.code} ditolak. Kondisi aset ditetapkan Baik dan statusnya Tersedia.`
                        : `Pengajuan ${result.complaint.code} ditolak dengan catatan.`,
                );
            }
            setReloadKey((current) => current + 1);
            setSelectedComplaint(null);
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            setSaving(false);
        }
    }

    const tabs: {
        key: TabKey;
        label: string;
        count: number;
        icon: 'clock' | 'wrench' | 'history';
    }[] = [
        {
            key: 'menunggu',
            label: 'Menunggu Persetujuan',
            count: pendingComplaints.length,
            icon: 'clock',
        },
        {
            key: 'maintenance',
            label: 'Maintenance',
            count: maintenanceComplaints.length,
            icon: 'wrench',
        },
        {
            key: 'history',
            label: 'Riwayat',
            count: historyComplaints.length,
            icon: 'history',
        },
    ];

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Laporan Kerusakan."
                    description={
                        canManage
                            ? 'Tinjau laporan kerusakan, persetujuan, dan proses pemeliharaan aset.'
                            : 'Ajukan pemeliharaan aset dan pantau proses persetujuan hingga selesai.'
                    }
                    contextLabel="Alur pengajuan aset"
                    icon="wrench"
                    statusLabel="Pengajuan dan tindak lanjut"
                    metrics={[]}
                />
                <DashboardMetricGrid metrics={metrics} />

                {notice && (
                    <div
                        role="status"
                        className="flex items-start justify-between gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
                    >
                        <p>{notice}</p>
                        <button
                            type="button"
                            onClick={() => setNotice('')}
                            className="font-semibold"
                        >
                            Tutup
                        </button>
                    </div>
                )}
                {loadError && (
                    <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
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

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-4 border-b border-neutral-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-neutral-900">
                                Laporan Kerusakan
                            </h2>
                            <p className="mt-1 text-sm text-neutral-500">
                                Pantau persetujuan, pemeliharaan, dan riwayat laporan aset.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => openReportForm()}
                            disabled={loading || Boolean(loadError)}
                            className="inline-flex h-11 min-w-[12rem] shrink-0 items-center justify-center gap-2 self-end whitespace-nowrap rounded-xl bg-primary-500 px-4 text-sm font-semibold text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
                        >
                            <Icon name="plus" size={16} />
                            Ajukan Pemeliharaan
                        </button>
                    </div>
                    <div
                        role="tablist"
                        aria-label="Alur pengaduan kerusakan"
                        className="flex gap-1 overflow-x-auto border-b border-neutral-200 p-2"
                    >
                        {tabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                role="tab"
                                aria-selected={activeTab === tab.key}
                                onClick={() => {
                                    setActiveTab(tab.key);
                                    setSearch('');
                                    setPage(1);
                                }}
                                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                                    activeTab === tab.key
                                        ? 'bg-primary-500 text-white shadow-sm shadow-primary-500/20'
                                        : 'text-neutral-600 hover:bg-neutral-100'
                                }`}
                            >
                                <Icon name={tab.icon} size={16} />
                                {tab.label}
                                <span
                                    className={`rounded-full px-2 py-0.5 text-xs ${
                                        activeTab === tab.key
                                            ? 'bg-white/15 text-white'
                                            : 'bg-neutral-100 text-neutral-600'
                                    }`}
                                >
                                    {tab.count}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-col gap-3 border-b border-neutral-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-neutral-900">
                                {activeTab === 'menunggu'
                                    ? 'Pengajuan menunggu persetujuan'
                                    : activeTab === 'maintenance'
                                      ? 'Aset dalam pemeliharaan'
                                      : 'Riwayat pengajuan pemeliharaan'}
                            </h2>
                            <p className="mt-1 text-sm text-neutral-500">
                                {activeTab === 'menunggu'
                                    ? canManage
                                        ? 'Periksa detail dan jadwal sebelum menyetujui pengajuan.'
                                        : 'Pengajuan yang sudah dikirim dan menunggu tindak lanjut.'
                                    : activeTab === 'maintenance'
                                      ? 'Aset yang pengajuannya disetujui dan sedang diperbaiki.'
                                      : 'Pengajuan yang telah selesai atau ditolak.'}
                            </p>
                        </div>
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                            placeholder="Cari nama, kode aset, lokasi..."
                            aria-label="Cari aset dan pengajuan"
                            className={`${inputClass} h-10 w-full sm:w-72 sm:max-w-xs`}
                        />
                    </div>

                    {loading ? (
                        <p className="px-5 py-14 text-center text-sm text-neutral-500">
                            Memuat aset dan pengajuan...
                        </p>
                    ) : activeTab === 'menunggu' ? (
                        filteredPending.length ? (
                            <div
                                className={`grid gap-5 p-5 ${getAdaptiveAssetGridClass(visiblePending.length)}`}
                            >
                                {visiblePending.map((complaint) => {
                                    const asset = assets.find(
                                        (item) =>
                                            item.id === complaint.assetId,
                                    );
                                    const pendingAssetCount =
                                        pendingComplaints.filter(
                                            (item) =>
                                                item.assetId ===
                                                complaint.assetId,
                                        ).length;
                                    return (
                                        <ComplaintCard
                                            key={complaint.id}
                                            complaint={complaint}
                                            asset={asset}
                                            pendingAssetCount={pendingAssetCount}
                                            topRightBadges={
                                                asset
                                                    ? getComplaintBadges(
                                                          complaint,
                                                          asset,
                                                          pendingAssetCount,
                                                      )
                                                    : undefined
                                            }
                                            className={getAdaptiveAssetCardClass(
                                                visiblePending.length,
                                            )}
                                            onOpen={() =>
                                                openComplaint(complaint)
                                            }
                                        />
                                    );
                                })}
                            </div>
                        ) : (
                            <EmptyState
                                icon="clock"
                                title="Tidak ada pengajuan yang menunggu"
                                description="Pengajuan baru akan muncul di sini setelah dikirim."
                            />
                        )
                    ) : activeTab === 'maintenance' ? (
                        filteredMaintenance.length ? (
                            <div
                                className={`grid gap-5 p-5 ${getAdaptiveAssetGridClass(visibleMaintenance.length)}`}
                            >
                                {visibleMaintenance.map((complaint) => {
                                    const asset = assets.find(
                                        (item) =>
                                            item.id === complaint.assetId,
                                    );
                                    return (
                                        <ComplaintCard
                                            key={complaint.id}
                                            complaint={complaint}
                                            asset={asset}
                                            topRightBadges={
                                                asset
                                                    ? getAvailabilityBadges(asset)
                                                    : undefined
                                            }
                                            className={getAdaptiveAssetCardClass(
                                                visibleMaintenance.length,
                                            )}
                                            onOpen={() =>
                                                openComplaint(complaint)
                                            }
                                        />
                                    );
                                })}
                            </div>
                        ) : (
                            <EmptyState
                                icon="wrench"
                                title="Belum ada aset dalam Maintenance"
                                description="Aset akan muncul di sini setelah pengajuannya disetujui."
                            />
                        )
                    ) : filteredHistory.length ? (
                        <div
                            className={`grid gap-5 p-5 ${getAdaptiveAssetGridClass(visibleHistory.length)}`}
                        >
                            {visibleHistory.map((complaint) => {
                                const asset = assets.find(
                                    (item) =>
                                        item.id === complaint.assetId,
                                );
                                return (
                                    <ComplaintCard
                                        key={complaint.id}
                                        complaint={complaint}
                                        asset={asset}
                                        topRightBadges={
                                            asset
                                                ? getComplaintBadges(
                                                      complaint,
                                                      asset,
                                                  )
                                                : undefined
                                        }
                                        className={getAdaptiveAssetCardClass(
                                            visibleHistory.length,
                                        )}
                                        onOpen={() =>
                                            openComplaint(complaint)
                                        }
                                    />
                                );
                            })}
                        </div>
                    ) : (
                        <EmptyState
                            icon="clock"
                            title="Belum ada riwayat pengajuan"
                            description="Pengajuan yang telah selesai atau ditolak akan tampil di sini."
                        />
                    )}
                    {!loading && filteredCount > 0 && (
                        <div className="border-t border-neutral-100 px-5 pb-5 pt-4">
                            <p className="text-center text-xs text-neutral-500">
                                Menampilkan {startIndex + 1}–
                                {Math.min(
                                    startIndex + PAGE_SIZE,
                                    filteredCount,
                                )}{' '}
                                dari {filteredCount}
                            </p>
                            <Pagination
                                page={currentPage}
                                totalPages={totalPages}
                                onChange={setPage}
                            />
                        </div>
                    )}
                </section>
            </div>

            {reportFormOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-2 backdrop-blur-sm sm:p-3"
                    onMouseDown={(event) => {
                        if (
                            event.target === event.currentTarget &&
                            !saving
                        ) {
                            closeReportForm();
                        }
                    }}
                >
                    <form
                        onSubmit={submitReport}
                        className="mobile-roomy-dialog flex min-h-0 max-h-[96dvh] w-full max-w-[1800px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="create-complaint-title"
                    >
                        <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b border-neutral-100 px-5 py-3 sm:px-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] md:gap-x-5">
                            <div className="min-w-0">
                                <h2
                                    id="create-complaint-title"
                                    className="text-base font-semibold text-neutral-900 md:text-lg"
                                >
                                    Ajukan Pemeliharaan
                                </h2>
                                <p className="mt-0.5 text-xs text-neutral-500">
                                    {selectedReportAssets.length
                                        ? `${selectedReportAssets.length} aset · ${selectedReportAssets.reduce((total, selection) => total + selection.quantity, 0)} unit dipilih`
                                        : 'Pilih aset yang kondisinya perlu ditangani.'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeReportForm}
                                disabled={saving}
                                aria-label="Tutup form pengajuan"
                                className="col-start-2 row-start-1 flex size-9 shrink-0 items-center justify-center self-start rounded-lg border border-neutral-200 text-neutral-500 transition hover:bg-neutral-100 disabled:opacity-50 md:col-start-3 md:row-start-1"
                            >
                                <Icon name="x" size={18} />
                            </button>
                            <div className="col-span-2 min-w-0 md:col-span-1 md:col-start-2 md:row-start-1">
                                <div className="relative mt-1.5 grid grid-cols-3">
                                    {reportSteps.map((step, index) => (
                                    <button
                                        type="button"
                                        key={step.title}
                                        onClick={() => {
                                            if (index >= reportStep) return;
                                            setReportStep(index);
                                            setError('');
                                        }}
                                        disabled={index >= reportStep}
                                        title={step.title}
                                        aria-label={`${step.title}${index < reportStep ? ', selesai' : index === reportStep ? ', tahap aktif' : ', belum dimulai'}`}
                                        className="mobile-stepper-button group relative flex min-w-0 flex-col items-center gap-1 disabled:cursor-not-allowed"
                                    >
                                        {index > 0 && (
                                            <span
                                                aria-hidden="true"
                                                className={`absolute left-0 right-1/2 top-3.5 z-0 h-0.5 transition-colors md:top-4 ${
                                                    index <= reportStep
                                                        ? 'bg-primary-500'
                                                        : 'bg-neutral-200'
                                                }`}
                                            />
                                        )}
                                        {index < reportSteps.length - 1 && (
                                            <span
                                                aria-hidden="true"
                                                className={`absolute left-1/2 right-0 top-3.5 z-0 h-0.5 transition-colors md:top-4 ${
                                                    index < reportStep
                                                        ? 'bg-primary-500'
                                                        : 'bg-neutral-200'
                                                }`}
                                            />
                                        )}
                                        <span
                                            className={`relative z-10 flex size-7 items-center justify-center rounded-full text-xs transition md:size-8 ${
                                                reportStep === index
                                                    ? 'bg-primary-500 text-white'
                                                    : index < reportStep
                                                      ? 'bg-primary-100 text-primary-700 ring-2 ring-primary-200'
                                                      : 'bg-neutral-100 text-neutral-400'
                                            }`}
                                        >
                                            {index < reportStep ? (
                                                <Icon
                                                    name="check"
                                                    size={15}
                                                />
                                            ) : (
                                                <Icon
                                                    name={step.icon}
                                                    size={14}
                                                />
                                            )}
                                        </span>
                                        <span
                                            className={`hidden text-center text-[10px] leading-tight md:block ${
                                                reportStep === index
                                                    ? 'font-semibold text-neutral-900'
                                                    : 'text-neutral-400'
                                            }`}
                                        >
                                            {step.title}
                                        </span>
                                    </button>
                                ))}
                                </div>
                                <p className="mt-2 text-center text-[10px] text-neutral-600">
                                    Langkah {reportStep + 1}:{' '}
                                    {reportSteps[reportStep].description}
                                </p>
                            </div>
                        </div>
                        {error && (
                            <div
                                role="alert"
                                className="shrink-0 px-4 pt-3 sm:px-7"
                            >
                                <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                    {error}
                                </p>
                            </div>
                        )}
                        {reportStep > 0 ? (
                            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
                                {reportStep === 1 ? (
                                    <div className="space-y-4">
                                        <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
                                            Pilih ID unit sesuai kuantitas setiap
                                            aset. ID pilihan belum mengurangi stok
                                            dan akan divalidasi kembali saat
                                            disetujui.
                                        </div>
                                        {reportUnitsLoading && (
                                            <p className="text-sm text-neutral-500">
                                                Memuat ID unit yang tersedia...
                                            </p>
                                        )}
                                        {selectedReportAssets.map(
                                            (selection) => {
                                                const options =
                                                    reportUnitOptions[
                                                        selection.asset.id
                                                    ] ?? [];
                                                return (
                                                    <section
                                                        key={selection.asset.id}
                                                        className="rounded-xl border border-neutral-200 bg-white p-4"
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                                            <div>
                                                                <h3 className="text-sm font-semibold text-neutral-900">
                                                                    {selection.asset.name}
                                                                </h3>
                                                                <p className="mt-1 text-xs text-neutral-500">
                                                                    {selection.asset.code}
                                                                    {' · '}
                                                                    {selection.quantity}
                                                                    {' unit perlu dipilih'}
                                                                </p>
                                                            </div>
                                                            <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-semibold text-neutral-700">
                                                                {selection.unitIds.length}
                                                                {' / '}
                                                                {selection.quantity}
                                                                {' ID'}
                                                            </span>
                                                        </div>
                                                        {options.length ? (
                                                            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                                                {options.map(
                                                                    (unit) => {
                                                                        const checked =
                                                                            selection.unitIds.includes(
                                                                                unit.id,
                                                                            );
                                                                        const limitReached =
                                                                            selection.unitIds.length >=
                                                                                selection.quantity &&
                                                                            !checked;
                                                                        return (
                                                                            <button
                                                                                key={unit.id}
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    toggleReportUnit(
                                                                                        selection.asset.id,
                                                                                        unit,
                                                                                    )
                                                                                }
                                                                                disabled={
                                                                                    limitReached
                                                                                }
                                                                                aria-pressed={
                                                                                    checked
                                                                                }
                                                                                className={`flex min-h-11 items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-45 ${
                                                                                    checked
                                                                                        ? 'border-primary-500 bg-primary-50 text-primary-800'
                                                                                        : 'border-neutral-200 bg-white text-neutral-700 hover:border-primary-300'
                                                                                }`}
                                                                            >
                                                                                <span className="font-semibold">
                                                                                    {unit.code}
                                                                                </span>
                                                                                <Icon
                                                                                    name={
                                                                                        checked
                                                                                            ? 'check-circle'
                                                                                            : 'circle'
                                                                                    }
                                                                                    size={17}
                                                                                />
                                                                            </button>
                                                                        );
                                                                    },
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <p className="mt-3 text-sm text-amber-700">
                                                                Tidak ada ID unit
                                                                tersedia. Kembali ke
                                                                pemilihan aset dan
                                                                perbarui kuantitas.
                                                            </p>
                                                        )}
                                                    </section>
                                                );
                                            },
                                        )}
                                    </div>
                                ) : (
                                    <>
                                <section className="rounded-xl border border-neutral-200 bg-white p-4">
                                    <div className="mb-3">
                                        <h3 className="text-sm font-semibold text-neutral-900">
                                            Informasi Pemohon
                                        </h3>
                                        <p className="mt-1 text-xs text-neutral-500">
                                            Diambil otomatis dari profil akun, tanpa
                                            langkah formulir terpisah.
                                        </p>
                                    </div>
                                    {reporterProfileLoading ? (
                                        <p className="text-sm text-neutral-500">
                                            Memuat informasi profil...
                                        </p>
                                    ) : reporterProfileError ? (
                                        <div
                                            role="alert"
                                            className="flex flex-wrap items-center justify-between gap-2 text-sm text-red-700"
                                        >
                                            <span>
                                                Profil gagal dimuat:{' '}
                                                {reporterProfileError}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setReporterProfileReloadKey(
                                                        (key) => key + 1,
                                                    )
                                                }
                                                className="font-semibold underline underline-offset-2"
                                            >
                                                Coba lagi
                                            </button>
                                        </div>
                                    ) : reporterProfile ? (
                                        <div>
                                            <div className="mb-4 flex items-center gap-3 border-b border-neutral-100 pb-4">
                                                <FallbackImage
                                                    src={reporterProfile.avatar}
                                                    fallback="profile"
                                                    alt={`Foto ${reporterProfile.name}`}
                                                    className="size-12 shrink-0 rounded-full object-cover"
                                                />
                                                <p className="text-sm font-semibold text-neutral-800">
                                                    {reporterProfile.name}
                                                </p>
                                            </div>
                                            <div className="grid gap-3 sm:grid-cols-2">
                                                {[
                                                    [
                                                        'NIM / NIP / NIK',
                                                        reporterProfile.identityNumber,
                                                    ],
                                                    [
                                                        'Jenis Pemohon',
                                                        reporterProfile.borrowerType,
                                                    ],
                                                    [
                                                        'Nomor HP',
                                                        reporterProfile.phone,
                                                    ],
                                                    [
                                                        'Email',
                                                        reporterProfile.email,
                                                    ],
                                                    [
                                                        'Fakultas / Instansi',
                                                        reporterProfile.faculty,
                                                    ],
                                                    [
                                                        'Program Studi',
                                                        reporterProfile.studyProgram,
                                                    ],
                                                    [
                                                        'Jabatan',
                                                        reporterProfile.position,
                                                    ],
                                                    [
                                                        'Alamat',
                                                        reporterProfile.address,
                                                    ],
                                                ].map(([label, value]) => (
                                                    <div
                                                        key={label}
                                                        className="min-w-0"
                                                    >
                                                        <p className="text-xs text-neutral-500">
                                                            {label}
                                                        </p>
                                                        <p className="mt-1 break-words text-sm font-medium text-neutral-800">
                                                            {value || '-'}
                                                        </p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ) : null}
                                </section>

                                <section className="rounded-xl border border-neutral-200 p-4">
                                    <h3 className="text-sm font-semibold text-neutral-900">
                                        Aset dan ID unit yang diajukan
                                    </h3>
                                    <div className="mt-3 space-y-3">
                                        {selectedReportAssets.map(
                                            (selection) => (
                                                <div
                                                    key={selection.asset.id}
                                                    className="rounded-lg bg-neutral-50 p-3"
                                                >
                                                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                                                        <p className="text-sm font-semibold text-neutral-800">
                                                            {selection.asset.name}
                                                            {' · '}
                                                            {selection.asset.code}
                                                        </p>
                                                        <p className="text-xs text-neutral-600">
                                                            {selection.quantity}
                                                            {' unit'}
                                                        </p>
                                                    </div>
                                                    <p className="mt-1 break-words text-xs text-neutral-600">
                                                        ID unit:{' '}
                                                        {selection.unitCodes.join(
                                                            ', ',
                                                        )}
                                                    </p>
                                                </div>
                                            ),
                                        )}
                                    </div>
                                    <p className="mt-3 text-xs text-neutral-500">
                                        Seluruh unit baru masuk Maintenance
                                        setelah pengajuan ini disetujui.
                                    </p>
                                </section>
                            <label className="block space-y-2">
                                <span className="text-sm font-medium text-neutral-700">
                                    Judul kerusakan
                                </span>
                                <input
                                    required
                                    minLength={3}
                                    maxLength={150}
                                    value={reportTitle}
                                    onChange={(event) =>
                                        setReportTitle(event.target.value)
                                    }
                                    placeholder="Contoh: Layar proyektor tidak menyala"
                                    className={inputClass}
                                />
                            </label>
                            <div className="space-y-2">
                                <label className="block space-y-2">
                                    <span className="text-sm font-medium text-neutral-700">
                                        Foto kerusakan (opsional)
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        multiple
                                        onChange={(event) => {
                                            const files = Array.from(
                                                event.target.files ?? [],
                                            );
                                            event.target.value = '';
                                            const invalidFile = files.find(
                                                (file) =>
                                                    ![
                                                        'image/jpeg',
                                                        'image/png',
                                                        'image/webp',
                                                    ].includes(file.type) ||
                                                    file.size < 1 ||
                                                    file.size >
                                                        5 * 1024 * 1024,
                                            );
                                            if (invalidFile) {
                                                setError(
                                                    `${invalidFile.name}: pilih foto JPG, PNG, atau WEBP maksimal 5 MB.`,
                                                );
                                                return;
                                            }
                                            const existingFiles = new Set(
                                                reportPhotos.map(
                                                    (photo) =>
                                                        `${photo.name}:${photo.size}:${photo.lastModified}`,
                                                ),
                                            );
                                            const newFiles = files.filter(
                                                (file) =>
                                                    !existingFiles.has(
                                                        `${file.name}:${file.size}:${file.lastModified}`,
                                                    ),
                                            );
                                            if (
                                                reportPhotos.length +
                                                    newFiles.length >
                                                10
                                            ) {
                                                setError(
                                                    'Maksimal 10 foto dapat dilampirkan.',
                                                );
                                                return;
                                            }
                                            setReportPhotos([
                                                ...reportPhotos,
                                                ...newFiles,
                                            ]);
                                            setError('');
                                        }}
                                        className={inputClass}
                                    />
                                    <span className="block text-xs text-neutral-500">
                                        Pilih beberapa foto sekaligus atau
                                        tambahkan lagi nanti. Maksimal 10 foto
                                        JPG, PNG, atau WEBP, 5 MB per foto.
                                    </span>
                                </label>
                                {reportPhotos.length > 0 && (
                                    <ul className="space-y-1 text-xs text-neutral-600">
                                        {reportPhotos.map((photo) => (
                                            <li
                                                key={`${photo.name}-${photo.size}-${photo.lastModified}`}
                                                className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 px-2.5 py-1.5"
                                            >
                                                <span className="min-w-0 truncate">
                                                    {photo.name}
                                                </span>
                                                <button
                                                    type="button"
                                                    aria-label={`Hapus foto ${photo.name}`}
                                                    onClick={() => {
                                                        setReportPhotos(
                                                            reportPhotos.filter(
                                                                (selected) =>
                                                                    selected !==
                                                                    photo,
                                                            ),
                                                        );
                                                        setError('');
                                                    }}
                                                    className="flex size-6 shrink-0 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                                                >
                                                    <Icon name="x" size={14} />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                            <label className="block space-y-2">
                                <span className="text-sm font-medium text-neutral-700">
                                    Prioritas
                                </span>
                                <select
                                    value={reportPriority}
                                    onChange={(event) =>
                                        setReportPriority(
                                            event.target.value as ComplaintPriority,
                                        )
                                    }
                                    className={inputClass}
                                >
                                    <option>Rendah</option>
                                    <option>Sedang</option>
                                    <option>Darurat</option>
                                </select>
                            </label>
                            <label className="block space-y-2">
                                <span className="text-sm font-medium text-neutral-700">
                                    Deskripsi kerusakan
                                </span>
                                <textarea
                                    required
                                    minLength={5}
                                    maxLength={2000}
                                    rows={4}
                                    value={reportDescription}
                                    onChange={(event) =>
                                        setReportDescription(
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Jelaskan kerusakan dan kapan mulai terjadi"
                                    className={inputClass}
                                />
                            </label>
                                    </>
                                )}
                        </div>
                        ) : (
                            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
                                <div>
                                    <h3 className="text-sm font-semibold text-neutral-900">
                                        Pilih Aset
                                    </h3>
                                    <p className="mt-1 text-xs text-neutral-500">
                                        Pilih barang dan ruangan sekaligus.
                                        Atur jumlah setiap aset secara terpisah.
                                    </p>
                                </div>
                                <div className="borrowing-asset-type-grid grid grid-cols-3 gap-3">
                                    {reportAssetTypeFilters.map(
                                        ({ value, description, icon }) => (
                                            <button
                                                type="button"
                                                key={value}
                                                aria-label={value}
                                                title={value}
                                                aria-pressed={
                                                    reportAssetTypeFilter ===
                                                    value
                                                }
                                                onClick={() =>
                                                    changeReportAssetFilter(
                                                        value,
                                                    )
                                                }
                                                className={`borrowing-asset-type-option flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                                                    reportAssetTypeFilter ===
                                                    value
                                                        ? 'border-gray-900 bg-gray-50 ring-1 ring-gray-900'
                                                        : 'border-gray-200 hover:bg-gray-50'
                                                }`}
                                            >
                                                <div className="borrowing-asset-type-icon flex h-10 w-10 items-center justify-center rounded-xl bg-white text-gray-600 shadow-sm">
                                                    <Icon
                                                        name={icon}
                                                        size={20}
                                                    />
                                                </div>
                                                <div className="borrowing-asset-type-copy">
                                                    <p className="text-sm font-semibold text-gray-800">
                                                        {value}
                                                    </p>
                                                    <p className="mt-1 text-xs text-gray-400">
                                                        {description}
                                                    </p>
                                                </div>
                                            </button>
                                        ),
                                    )}
                                </div>
                                <div className="mb-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(240px,360px)] md:items-end">
                                    <div>
                                        <h3 className="text-sm font-semibold text-neutral-900">
                                            Katalog{' '}
                                            {reportAssetTypeFilter === 'Semua'
                                                ? 'Aset'
                                                : reportAssetTypeFilter}
                                        </h3>
                                        <p className="mt-1 text-xs text-neutral-500">
                                            Cari nama, kode, lokasi, atau
                                            detail aset yang akan dipelihara.
                                        </p>
                                    </div>
                                    <label className="relative block">
                                        <span className="sr-only">
                                            Cari{' '}
                                            {reportAssetTypeFilter === 'Semua'
                                                ? 'aset'
                                                : reportAssetTypeFilter.toLowerCase()}
                                        </span>
                                        <Icon
                                            name="search"
                                            size={16}
                                            className="absolute top-1/2 left-3.5 -translate-y-1/2 text-gray-400"
                                        />
                                        <input
                                            type="search"
                                            value={assetSearch}
                                            onChange={(event) =>
                                                setAssetSearch(
                                                    event.target.value,
                                                )
                                            }
                                            placeholder={`Cari ${
                                                reportAssetTypeFilter ===
                                                'Semua'
                                                    ? 'aset'
                                                    : reportAssetTypeFilter.toLowerCase()
                                            }...`}
                                            className="h-10 w-full rounded-xl border border-gray-200 bg-white pr-3 pl-10 text-xs text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:ring-2 focus:ring-gray-200"
                                        />
                                    </label>
                                </div>
                                {filteredReportableAssets.length ? (
                                    <div
                                        className={`mobile-two-column-card-grid grid gap-4 ${getAdaptiveAssetGridClass(filteredReportableAssets.length)}`}
                                    >
                                        {filteredReportableAssets.map(
                                            (asset) => {
                                                const selection =
                                                    selectedReportAssets.find(
                                                        ({ asset: selected }) =>
                                                            selected.id ===
                                                            asset.id,
                                                    );
                                                return (
                                                    <CatalogStyleCard
                                                        key={asset.id}
                                                        asset={asset}
                                                        topRightBadges={getAvailabilityBadges(
                                                            asset,
                                                        )}
                                                        action="Pilih aset"
                                                        quantity={
                                                            selection?.quantity
                                                        }
                                                        onQuantityChange={(
                                                            quantity,
                                                        ) =>
                                                            changeReportQuantity(
                                                                asset.id,
                                                                quantity,
                                                            )
                                                        }
                                                        onRemove={() =>
                                                            toggleReportAsset(
                                                                asset,
                                                            )
                                                        }
                                                        className={`mobile-icon-only-badges ${getAdaptiveAssetCardClass(filteredReportableAssets.length)} ${
                                                            selection
                                                                ? 'border-primary-500 ring-1 ring-primary-500 shadow-md'
                                                                : ''
                                                        }`}
                                                        showArrow={false}
                                                        onAction={() =>
                                                            toggleReportAsset(
                                                                asset,
                                                            )
                                                        }
                                                        onCardClick={() =>
                                                            setSelectedAsset(
                                                                asset,
                                                            )
                                                        }
                                                    />
                                                );
                                            },
                                        )}
                                    </div>
                                ) : (
                                    <EmptyState
                                        icon="check-circle"
                                        title={
                                            reportableAssets.length
                                                ? 'Aset tidak ditemukan'
                                                : 'Tidak ada aset yang dapat diajukan'
                                        }
                                        description={
                                            reportableAssets.length
                                                ? 'Coba ubah kata kunci pencarian.'
                                                : 'Aset yang bisa diajukan harus berkondisi baik dan memiliki unit tersedia.'
                                        }
                                    />
                                )}
                            </div>
                        )}
                        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-neutral-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                            <button
                                type="button"
                                onClick={closeReportForm}
                                disabled={saving}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-700 disabled:opacity-50"
                            >
                                <Icon name="x-circle" size={16} />
                                Batal
                            </button>
                            <div className="flex flex-col-reverse gap-2 sm:flex-row">
                                {reportStep > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setReportStep((step) =>
                                                Math.max(0, step - 1),
                                            );
                                            setError('');
                                        }}
                                        disabled={saving}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-700 disabled:opacity-50"
                                    >
                                        <Icon name="arrow-left" size={16} />
                                        Kembali
                                    </button>
                                )}
                                {reportStep < reportSteps.length - 1 ? (
                                    <button
                                        type="button"
                                        onClick={() => void advanceReportStep()}
                                        disabled={
                                            reportUnitsLoading ||
                                            (reportStep === 0 &&
                                                !selectedReportAssets.length) ||
                                            (reportStep === 1 &&
                                                selectedReportAssets.some(
                                                    (selection) =>
                                                        selection.unitIds
                                                            .length !==
                                                        selection.quantity,
                                                ))
                                        }
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {reportUnitsLoading
                                            ? 'Memuat ID unit...'
                                            : 'Lanjut'}
                                        <Icon name="arrow-right" size={16} />
                                    </button>
                                ) : (
                                    <button
                                        type="submit"
                                        disabled={
                                            saving ||
                                            reporterProfileLoading ||
                                            !reporterProfile
                                        }
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <Icon name="send" size={16} />
                                        {saving
                                            ? 'Mengirim...'
                                            : 'Kirim Pengajuan'}
                                    </button>
                                )}
                            </div>
                        </div>
                    </form>
                </div>
            )}

            {selectedAsset && (
                <CatalogAssetDetailModal
                    asset={selectedAsset}
                    maintenanceComplaint={complaints.find(
                        (complaint) =>
                            (complaint.assetId === selectedAsset.id ||
                                complaint.assets?.some(
                                    (asset) => asset.id === selectedAsset.id,
                                )) &&
                            complaint.status === 'Diproses',
                    )}
                    onClose={() => setSelectedAsset(null)}
                    onReport={
                        reportableAssets.some(
                            (asset) => asset.id === selectedAsset.id,
                        )
                            ? () => {
                                  openReportForm(selectedAsset);
                                  setSelectedAsset(null);
                              }
                            : undefined
                    }
                />
            )}

            {selectedComplaint && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setSelectedComplaint(null);
                            setError('');
                        }
                    }}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="complaint-detail-title"
                        className="mobile-standard-detail-dialog flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="sticky top-0 z-10 flex shrink-0 items-start justify-between border-b border-neutral-100 bg-white px-5 py-4">
                            <div>
                                <h2
                                    id="complaint-detail-title"
                                    className="text-lg font-bold text-neutral-900"
                                >
                                    Detail Pengajuan
                                </h2>
                                <p className="mt-1 text-xs text-neutral-500">
                                    {selectedComplaint.code} ·{' '}
                                    {selectedComplaint.reporter}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedComplaint(null);
                                    setError('');
                                }}
                                aria-label="Tutup detail pengajuan"
                                className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-500 transition hover:bg-neutral-100"
                            >
                                <Icon name="x" size={18} />
                            </button>
                        </div>
                        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
                            <details className="group rounded-xl border border-neutral-200">
                                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                    <span>Lihat status dan kondisi pengajuan</span>
                                    <Icon
                                        name="chevron-down"
                                        size={17}
                                        className="transition-transform group-open:rotate-180"
                                    />
                                </summary>
                                <div className="flex flex-wrap gap-2 border-t border-neutral-100 p-4">
                                    <ComplaintSourceBadge
                                        complaint={selectedComplaint}
                                    />
                                    <StatusBadge
                                        status={selectedComplaint.status}
                                    >
                                        {getComplaintStatusLabel(
                                            selectedComplaint.status,
                                            selectedComplaint.status ===
                                                'Menunggu'
                                                ? pendingComplaints.filter(
                                                      (complaint) =>
                                                          complaint.assetId ===
                                                          selectedComplaint.assetId,
                                                  ).length
                                                : 1,
                                        )}
                                    </StatusBadge>
                                    <StatusBadge
                                        status={
                                            selectedComplaint.conditionAtReport
                                        }
                                    />
                                    <StatusBadge
                                        status={selectedComplaint.priority}
                                    />
                                </div>
                            </details>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <Detail label="Aset">
                                    {selectedComplaint.assetName}
                                </Detail>
                                <Detail label="Kode aset">
                                    {selectedComplaint.assetCode}
                                </Detail>
                                <Detail label="Jumlah unit">
                                    {selectedComplaint.quantity
                                        ? `${selectedComplaint.quantity} unit`
                                        : 'Seluruh unit (data lama)'}
                                </Detail>
                                {selectedComplaint.unitCodes?.length ? (
                                    <Detail label="QR unit">
                                        {selectedComplaint.unitCodes.join(
                                            ', ',
                                        )}
                                    </Detail>
                                ) : null}
                            </div>
                            {selectedComplaint.assets?.length ? (
                                <section className="rounded-xl border border-neutral-200 p-4">
                                    <h3 className="text-sm font-semibold text-neutral-900">
                                        Daftar Aset dan ID Unit
                                    </h3>
                                    <div className="mt-3 space-y-3">
                                        {selectedComplaint.assets.map(
                                            (asset) => (
                                                <div
                                                    key={asset.id}
                                                    className="rounded-lg bg-neutral-50 p-3"
                                                >
                                                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                                                        <p className="text-sm font-semibold text-neutral-800">
                                                            {asset.name}
                                                            {' · '}
                                                            {asset.code}
                                                        </p>
                                                        <p className="text-xs text-neutral-600">
                                                            {asset.quantity}
                                                            {' unit'}
                                                        </p>
                                                    </div>
                                                    <p className="mt-1 break-words text-xs text-neutral-600">
                                                        ID unit:{' '}
                                                        {asset.unitCodes.join(
                                                            ', ',
                                                        ) || '-'}
                                                    </p>
                                                </div>
                                            ),
                                        )}
                                    </div>
                                </section>
                            ) : null}
                            <section className="rounded-xl border border-neutral-200 p-4">
                                <h3 className="text-sm font-semibold text-neutral-900">
                                    Informasi Pemohon
                                </h3>
                                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                    <Detail label="Nama">
                                        {selectedComplaint.reporter || '-'}
                                    </Detail>
                                    <Detail label="NIM / NIP / NIK">
                                        {selectedComplaint.reporterIdentity ||
                                            selectedComplaint.reporterId ||
                                            '-'}
                                    </Detail>
                                    <Detail label="Jenis Pemohon">
                                        {selectedComplaint.reporterType || '-'}
                                    </Detail>
                                    <Detail label="Nomor HP">
                                        {selectedComplaint.reporterPhone || '-'}
                                    </Detail>
                                    <Detail label="Email">
                                        {selectedComplaint.reporterEmail || '-'}
                                    </Detail>
                                    <Detail label="Fakultas / Instansi">
                                        {selectedComplaint.reporterFaculty ||
                                            '-'}
                                    </Detail>
                                    <Detail label="Program Studi">
                                        {selectedComplaint.reporterStudyProgram ||
                                            '-'}
                                    </Detail>
                                    <Detail label="Jabatan">
                                        {selectedComplaint.reporterPosition ||
                                            '-'}
                                    </Detail>
                                    <Detail label="Alamat">
                                        {selectedComplaint.reporterAddress || '-'}
                                    </Detail>
                                </div>
                            </section>
                            <details className="group rounded-xl border border-neutral-200">
                                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                    <span>Lihat lokasi dan rincian pengajuan</span>
                                    <Icon
                                        name="chevron-down"
                                        size={17}
                                        className="transition-transform group-open:rotate-180"
                                    />
                                </summary>
                                <div className="space-y-4 border-t border-neutral-100 p-4">
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <Detail label="Lokasi">
                                            {selectedComplaint.location || '-'}
                                        </Detail>
                                        <Detail label="Tanggal pengajuan">
                                            {formatDateTime(
                                                selectedComplaint.reportedAt,
                                            )}
                                        </Detail>
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-neutral-900">
                                            {selectedComplaint.title}
                                        </h3>
                                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-600">
                                            {selectedComplaint.description}
                                        </p>
                                    </div>
                                    {selectedComplaint.photos.length > 0 && (
                                        <ModalImageGallery
                                            images={selectedComplaint.photos}
                                            label="Foto bukti kerusakan"
                                            altText={`Foto kerusakan ${selectedComplaint.assetName}`}
                                        />
                                    )}
                                </div>
                            </details>

                            {selectedComplaint.maintenanceSchedule && (
                                <details className="group rounded-xl border border-neutral-200">
                                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                        <span>Lihat jadwal pemeliharaan</span>
                                        <Icon
                                            name="chevron-down"
                                            size={17}
                                            className="transition-transform group-open:rotate-180"
                                        />
                                    </summary>
                                    <div className="border-t border-neutral-100 bg-neutral-50 p-4">
                                    <h3 className="text-sm font-semibold text-neutral-900">
                                        Jadwal pemeliharaan
                                    </h3>
                                    <p className="mt-2 text-sm text-neutral-700">
                                        {formatDate(
                                            selectedComplaint
                                                .maintenanceSchedule.startDate,
                                        )}{' '}
                                        {
                                            selectedComplaint
                                                .maintenanceSchedule.startTime
                                        }
                                        {' – '}
                                        {formatDate(
                                            selectedComplaint
                                                .maintenanceSchedule.endDate,
                                        )}{' '}
                                        {
                                            selectedComplaint
                                                .maintenanceSchedule.endTime
                                        }
                                    </p>
                                    <p className="mt-1 text-sm text-neutral-600">
                                        Teknisi:{' '}
                                        {
                                            selectedComplaint
                                                .maintenanceSchedule.technician
                                        }
                                    </p>
                                    {selectedComplaint.maintenanceSchedule
                                        .notes && (
                                        <p className="mt-1 text-sm text-neutral-500">
                                            {
                                                selectedComplaint
                                                    .maintenanceSchedule.notes
                                            }
                                        </p>
                                    )}
                                    </div>
                                </details>
                            )}

                            {canManage &&
                                selectedComplaint.status === 'Menunggu' && (
                                    <details className="group rounded-xl border border-neutral-200">
                                        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                            <span>
                                                Tinjau pengajuan dan atur jadwal
                                                pemeliharaan
                                            </span>
                                            <Icon
                                                name="chevron-down"
                                                size={17}
                                                className="transition-transform group-open:rotate-180"
                                            />
                                        </summary>
                                    <div className="space-y-4 border-t border-neutral-100 p-4">
                                        <div>
                                            <h3 className="font-semibold text-neutral-900">
                                                Persetujuan dan jadwal
                                            </h3>
                                            <p className="mt-1 text-xs leading-5 text-neutral-500">
                                                {selectedComplaint.sourceReturnAssetKey
                                                    ? 'Hasil pemeriksaan QR masih menunggu persetujuan. Unit yang dilaporkan baru mengurangi stok setelah disetujui; jika ditolak, konfirmasikan kondisi Baik agar aset dapat kembali Tersedia.'
                                                    : 'Pengajuan ini belum mengurangi stok. Jika disetujui, jumlah unit yang dilaporkan akan dikeluarkan dari stok tersedia.'}
                                            </p>
                                        </div>
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <label className="space-y-2 text-sm font-medium text-neutral-700">
                                                Tanggal mulai pemeliharaan
                                                <input
                                                    required
                                                    type="date"
                                                    min={localDateOffset(0)}
                                                    value={schedule.startDate}
                                                    onChange={(event) =>
                                                        setSchedule(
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
                                                        schedule.startDate ||
                                                        localDateOffset(0)
                                                    }
                                                    value={schedule.endDate}
                                                    onChange={(event) =>
                                                        setSchedule(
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
                                                    value={schedule.startTime}
                                                    onChange={(event) =>
                                                        setSchedule(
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
                                                    value={schedule.endTime}
                                                    onChange={(event) =>
                                                        setSchedule(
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
                                            <label className="space-y-2 text-sm font-medium text-neutral-700">
                                                Teknisi
                                                <input
                                                    required
                                                    minLength={2}
                                                    maxLength={120}
                                                    value={schedule.technician}
                                                    onChange={(event) =>
                                                        setSchedule(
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
                                        </div>
                                        {selectedComplaint.sourceReturnAssetKey && (
                                            <label className="block space-y-2 text-sm font-medium text-neutral-700">
                                                Kondisi aset jika ditolak
                                                <select
                                                    value={rejectionCondition}
                                                    onChange={(event) => {
                                                        const value =
                                                            event.target.value;
                                                        setRejectionCondition(
                                                            value === 'Baik' ||
                                                                value ===
                                                                    'Rusak Ringan' ||
                                                                value ===
                                                                    'Rusak Berat'
                                                                ? value
                                                                : '',
                                                        );
                                                    }}
                                                    className={inputClass}
                                                >
                                                    <option value="">
                                                        Pilih kondisi aset
                                                    </option>
                                                    <option value="Baik">
                                                        Baik (wajib)
                                                    </option>
                                                </select>
                                            </label>
                                        )}
                                        <label className="block space-y-2 text-sm font-medium text-neutral-700">
                                            Catatan jadwal
                                            <input
                                                maxLength={1000}
                                                value={schedule.notes}
                                                onChange={(event) =>
                                                    setSchedule((current) => ({
                                                        ...current,
                                                        notes: event.target
                                                            .value,
                                                    }))
                                                }
                                                placeholder="Catatan tambahan untuk teknisi (opsional)"
                                                className={inputClass}
                                            />
                                        </label>
                                        <label className="block space-y-2 text-sm font-medium text-neutral-700">
                                            Catatan keputusan
                                            <textarea
                                                required
                                                minLength={5}
                                                maxLength={2000}
                                                rows={3}
                                                value={reviewNote}
                                                onChange={(event) =>
                                                    setReviewNote(
                                                        event.target.value,
                                                    )
                                                }
                                                placeholder="Alasan persetujuan atau penolakan"
                                                className={inputClass}
                                            />
                                        </label>
                                        {error && (
                                            <p
                                                role="alert"
                                                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                                            >
                                                {error}
                                            </p>
                                        )}
                                        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void decideComplaint(
                                                        'Ditolak',
                                                    )
                                                }
                                                disabled={
                                                    saving ||
                                                    reviewNote.trim().length <
                                                        5 ||
                                                    (Boolean(
                                                        selectedComplaint.sourceReturnAssetKey,
                                                    ) &&
                                                        rejectionCondition !==
                                                            'Baik')
                                                }
                                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-700 disabled:opacity-50"
                                            >
                                                <Icon name="x-circle" size={16} />
                                                Tolak Pengajuan
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void decideComplaint(
                                                        'Diproses',
                                                    )
                                                }
                                                disabled={
                                                    saving ||
                                                    reviewNote.trim().length <
                                                        5 ||
                                                    !schedule.startDate ||
                                                    !schedule.endDate ||
                                                    schedule.startDate <
                                                        localDateOffset(0) ||
                                                    schedule.endDate <
                                                        schedule.startDate ||
                                                    !schedule.startTime ||
                                                    !schedule.endTime ||
                                                    (schedule.endDate ===
                                                        schedule.startDate &&
                                                        schedule.endTime <=
                                                            schedule.startTime) ||
                                                    schedule.technician.trim()
                                                            .length < 2
                                                }
                                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-600 disabled:opacity-50"
                                            >
                                                <Icon name="check-circle" size={16} />
                                                {saving
                                                    ? 'Menyimpan...'
                                                    : 'Setujui & mulai Maintenance'}
                                            </button>
                                        </div>
                                    </div>
                                    </details>
                                )}

                            {canManage &&
                                selectedComplaint.status === 'Diproses' && (
                                    <a
                                        href="/dashboard/pemeliharaan"
                                        className="inline-flex items-center gap-2 rounded-xl bg-primary-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-600"
                                    >
                                        <Icon name="wrench" size={16} />
                                        Buka Data Pemeliharaan
                                    </a>
                                )}

                            <details className="group rounded-xl border border-neutral-200">
                                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                    <span>Lihat riwayat aktivitas</span>
                                    <Icon
                                        name="chevron-down"
                                        size={17}
                                        className="transition-transform group-open:rotate-180"
                                    />
                                </summary>
                                <div className="border-t border-neutral-100 p-4">
                                <h3 className="text-sm font-semibold text-neutral-900">
                                    Riwayat aktivitas
                                </h3>
                                <ol className="mt-3 space-y-3 border-l border-neutral-200 pl-4">
                                    {selectedComplaint.history.map(
                                        (event, index) => (
                                            <li
                                                key={`${event.date}-${index}`}
                                                className="relative"
                                            >
                                                <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-neutral-500 ring-1 ring-neutral-300" />
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <StatusBadge
                                                        status={event.status}
                                                    >
                                                        {event.action}
                                                    </StatusBadge>
                                                    <span className="text-xs text-neutral-500">
                                                        {formatDateTime(
                                                            event.date,
                                                        )}
                                                    </span>
                                                </div>
                                                <p className="mt-1 text-xs text-neutral-500">
                                                    Oleh {event.actor}
                                                </p>
                                                <p className="mt-1 whitespace-pre-wrap text-sm text-neutral-700">
                                                    {event.note}
                                                </p>
                                            </li>
                                        ),
                                    )}
                                </ol>
                                </div>
                            </details>
                        </div>
                    </section>
                </div>
            )}
            <SubmissionSuccessModal
                open={Boolean(successModalCode)}
                onClose={() => setSuccessModalCode(null)}
                title="Pengajuan Pemeliharaan Terkirim"
                subtitle="Laporan kerusakan / pengajuan pemeliharaan aset Anda telah berhasil dikirim dan akan ditinjau oleh pengelola."
                referenceCode={successModalCode ?? undefined}
                steps={[
                    'Harap tunggu proses verifikasi dan persetujuan dari pengelola.',
                    'Pengelola akan menjadwalkan pemeriksaan atau penanganan aset sesuai kondisi yang dilaporkan.',
                    'Anda dapat memantau progres penanganan secara langsung melalui halaman ini atau Dasbor.',
                ]}
            />
        </DashboardLayout>
    );
}

function ComplaintCard({
    complaint,
    asset,
    topRightBadges,
    pendingAssetCount = 1,
    onOpen,
    className,
}: {
    complaint: Complaint;
    asset?: CatalogAsset;
    topRightBadges?: AvailabilityBadge[];
    pendingAssetCount?: number;
    onOpen: () => void;
    className?: string;
}) {
    if (!asset) {
        return (
            <button
                type="button"
                onClick={onOpen}
                aria-label={`Buka pengajuan ${complaint.code}`}
                className={`h-full max-h-[36rem] w-full overflow-hidden rounded-2xl border border-neutral-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-neutral-400 hover:shadow-lg ${className ?? ''}`}
            >
                <StatusBadge status={complaint.status}>
                    {getComplaintStatusLabel(
                        complaint.status,
                        pendingAssetCount,
                    )}
                </StatusBadge>
                <p className="mt-3 font-semibold text-neutral-900">
                    {complaint.assetName} · {complaint.assetCode}
                </p>
            </button>
        );
    }

    return (
        <CatalogStyleCard
            asset={asset}
            topRightBadges={topRightBadges}
            className={className}
            onCardClick={onOpen}
            cardLabel={`Buka pengajuan ${complaint.code}`}
        />
    );
}

function CatalogAssetDetailModal({
    asset,
    maintenanceComplaint,
    onClose,
    onReport,
}: {
    asset: CatalogAsset;
    maintenanceComplaint?: Complaint;
    onClose: () => void;
    onReport?: () => void;
}) {
    const [activeImage, setActiveImage] =
        useState<ImagePreviewState | null>(null);

    return (
        <>
            <div
                className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
                onClick={onClose}
            >
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="asset-detail-title"
                    onClick={(event) => event.stopPropagation()}
                    className="mobile-standard-detail-dialog relative flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                >
                    <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-5 py-4 sm:px-7">
                        <div>
                            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                                Katalog Aset / Detail
                            </p>
                            <h2
                                id="asset-detail-title"
                                className="mt-1 text-lg font-bold text-neutral-900"
                            >
                                Detail Aset
                            </h2>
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

                    <div className="overflow-y-auto">
                        <div className="grid grid-cols-1 lg:grid-cols-2">
                            <div className="space-y-3 bg-neutral-50 p-5 sm:p-7">
                                <ModalImageGallery
                                    images={asset.images}
                                    label="Dokumentasi Aset"
                                    altText={asset.name}
                                    onImageClick={(index) =>
                                        setActiveImage({
                                            images: asset.images,
                                            index,
                                            entityName: asset.name,
                                        })
                                    }
                                />
                            </div>

                            <div className="space-y-6 p-5 sm:p-7">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-lg bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold text-neutral-700">
                                            {asset.category}
                                        </span>
                                    </div>
                                    <h3 className="mt-3 text-xl font-bold leading-snug text-neutral-900">
                                        {asset.name}
                                    </h3>
                                    <p className="mt-1 text-xs text-neutral-400">
                                        {asset.code}
                                    </p>
                                </div>

                                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                                    <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">
                                        Deskripsi Aset
                                    </p>
                                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-600">
                                        {asset.description ||
                                            'Tidak ada deskripsi aset.'}
                                    </p>
                                </div>

                                <AssetDetailDisclosure title="Status ketersediaan dan kondisi">
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="rounded-xl border border-neutral-200 p-3">
                                        <p className="text-[11px] text-neutral-400">
                                            Jumlah
                                        </p>
                                        <p className="mt-1 text-lg font-bold text-neutral-900">
                                            {asset.quantity} unit
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-neutral-200 p-3">
                                        <p className="text-[11px] text-neutral-400">
                                            Kondisi
                                        </p>
                                        <StatusBadge
                                            status={asset.condition}
                                            className="mt-1"
                                        />
                                    </div>
                                </div>
                                </AssetDetailDisclosure>

                                {asset.status === 'Maintenance' && (
                                    <AssetDetailDisclosure title="Detail pemeliharaan">
                                        <MaintenanceDetails
                                            complaint={maintenanceComplaint}
                                        />
                                    </AssetDetailDisclosure>
                                )}

                                <AssetDetailDisclosure title="Informasi umum aset">
                                <section>
                                    <h4 className="mb-3 border-b border-neutral-200 pb-2 text-xs font-bold uppercase tracking-wider text-neutral-800">
                                        Informasi Umum
                                    </h4>
                                    <div className="space-y-3">
                                        <AssetDetailRow label="Kode Aset" value={asset.code} />
                                        <AssetDetailRow label="Nama Aset" value={asset.name} />
                                        <AssetDetailRow label="Kategori" value={asset.category} />
                                        <AssetDetailRow
                                            label="Jenis / Tipe"
                                            value={asset.type || '-'}
                                        />
                                        <AssetDetailRow
                                            label="Status"
                                            value={<StatusBadge status={asset.status} />}
                                        />
                                        <AssetDetailRow
                                            label="Kondisi"
                                            value={
                                                <StatusBadge
                                                    status={asset.condition}
                                                />
                                            }
                                        />
                                        <AssetDetailRow
                                            label="Jumlah Unit"
                                            value={`${asset.quantity} unit`}
                                        />
                                        <AssetDetailRow
                                            label="Tanggal pencatatan"
                                            value={formatDate(asset.createdAt)}
                                        />
                                    </div>
                                </section>
                                </AssetDetailDisclosure>

                                <AssetDetailDisclosure title="Informasi Aset">
                                    <section>
                                        <div className="space-y-3">
                                            <AssetDetailRow
                                                label="Lokasi"
                                                value={asset.locationName || '-'}
                                            />
                                            <AssetDetailRow label="Merek" value={asset.brand || '-'} />
                                            <AssetDetailRow label="Model" value={asset.model || '-'} />
                                            <AssetDetailRow label="Satuan" value={asset.unit || '-'} />
                                            <AssetDetailRow label="Penanggung jawab" value={asset.responsiblePerson || '-'} />
                                            <AssetDetailRow label="Spesifikasi" value={asset.specification || '-'} />
                                        </div>
                                    </section>
                                </AssetDetailDisclosure>

                                <AssetDetailDisclosure title="Data lokasi">
                                <section>
                                    <h4 className="mb-3 border-b border-neutral-200 pb-2 text-xs font-bold uppercase tracking-wider text-neutral-800">
                                        Lokasi Aset
                                    </h4>
                                    <div className="space-y-3">
                                        {asset.locationImages.length > 0 && (
                                            <ModalImageGallery
                                                images={asset.locationImages}
                                                label="Foto lokasi penyimpanan"
                                                altText={`Lokasi ${asset.locationName}`}
                                                onImageClick={(index) =>
                                                    setActiveImage({
                                                        images: asset.locationImages,
                                                        index,
                                                        entityName: asset.locationName,
                                                    })
                                                }
                                            />
                                        )}
                                        <AssetDetailRow label="Lokasi penyimpanan" value={asset.locationName || '-'} />
                                    </div>
                                </section>
                                </AssetDetailDisclosure>

                                <AssetDetailDisclosure title="Informasi pengadaan">
                                <section>
                                    <h4 className="mb-3 border-b border-neutral-200 pb-2 text-xs font-bold uppercase tracking-wider text-neutral-800">
                                        Informasi Pengadaan
                                    </h4>
                                    <div className="space-y-3">
                                        <AssetDetailRow
                                            label="Tanggal perolehan"
                                            value={formatDate(asset.acquisitionDate)}
                                        />
                                        <AssetDetailRow
                                            label="Nilai perolehan"
                                            value={formatCurrency(asset.price)}
                                        />
                                        <AssetDetailRow
                                            label="Sumber dana"
                                            value={asset.fundingSource || '-'}
                                        />
                                    </div>
                                </section>
                                </AssetDetailDisclosure>
                            </div>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-3 border-t border-neutral-200 bg-white px-5 py-3 sm:px-7">
                        <p className="hidden text-xs text-neutral-400 sm:block">
                            FAMS · Faculty Asset Management System
                        </p>
                        <div className="ml-auto flex gap-2">
                            {onReport && (
                                <button
                                    type="button"
                                    onClick={onReport}
                                    className="inline-flex items-center gap-2 rounded-xl bg-primary-500 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-primary-600"
                                >
                                    <Icon name="wrench" size={15} />
                                    Buat Pengajuan
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
            <ImagePreviewModal
                preview={activeImage}
                heading="Preview Foto Katalog"
                onClose={() => setActiveImage(null)}
                onIndexChange={(index) =>
                    setActiveImage((current) =>
                        current ? { ...current, index } : current,
                    )
                }
            />
        </>
    );
}

function AssetDetailRow({
    label,
    value,
}: {
    label: string;
    value: ReactNode;
}) {
    return (
        <div className="flex items-start justify-between gap-4 text-xs">
            <span className="shrink-0 text-neutral-400">{label}</span>
            <span className="max-w-[65%] text-right font-medium leading-5 text-neutral-800">
                {value}
            </span>
        </div>
    );
}

function AssetDetailDisclosure({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <details className="group rounded-xl border border-neutral-200 bg-white">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-50 [&::-webkit-details-marker]:hidden">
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
                    className="shrink-0 text-neutral-500 transition-transform group-open:rotate-180"
                />
            </summary>
            <div className="space-y-3 border-t border-neutral-100 p-4">
                {children}
            </div>
        </details>
    );
}

function Detail({ label, children }: { label: string; children: string }) {
    return (
        <div className="rounded-xl bg-neutral-50 p-3">
            <p className="text-xs text-neutral-500">{label}</p>
            <p className="mt-1 text-sm font-semibold text-neutral-800">
                {children}
            </p>
        </div>
    );
}

function EmptyState({
    icon,
    title,
    description,
}: {
    icon: 'check-circle' | 'clock' | 'wrench' | 'layers';
    title: string;
    description: string;
}) {
    return (
        <div className="px-5 py-14 text-center">
            <Icon name={icon} size={28} className="mx-auto text-neutral-400" />
            <p className="mt-3 text-sm font-semibold text-neutral-800">
                {title}
            </p>
            <p className="mt-1 text-sm text-neutral-500">{description}</p>
        </div>
    );
}
