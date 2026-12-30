import { useAutoRefresh } from '@/lib/use-auto-refresh';
import { useUserViewMode } from '@/components/UserPreferencesProvider';
import {
    useEffect,
    useMemo,
    useState,
    type FormEvent,
    type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import DashboardLayout from '@/components/layouts/DashboardLayout';
import FallbackImage from '@/components/FallbackImage';
import Icon from '@/components/Icon';
import AssetManagementBanner from '@/components/dashboard/AssetManagementBanner';
import DashboardMetricCard from '@/components/dashboard/DashboardMetricCard';
import DashboardMetricVisibility from '@/components/dashboard/DashboardMetricVisibility';
import CrudActionButton from '@/components/dashboard/CrudActionButton';
import DataViewToggle from '@/components/dashboard/DataViewToggle';
import StatusBadge from '@/components/dashboard/StatusBadge';
import { getBorrowingAssetFacts } from '@/lib/borrowing-asset-facts';
import Pagination from '@/components/Pagination';
import {
    managementErrorMessage,
    managementRequest,
} from '@/lib/management-client';
import {
    getAdaptiveAssetCardClass,
    getAdaptiveAssetGridClass,
} from '@/lib/asset-grid';

type ApprovalDecision = 'Disetujui' | 'Tidak Disetujui';
type ApprovalStatus =
    | ApprovalDecision
    | 'Menunggu Persetujuan'
    | 'Dibatalkan'
    | 'Kedaluwarsa';
type ApprovalTabKey =
    | 'all'
    | 'pending'
    | 'approved'
    | 'rejected'
    | 'cancelled'
    | 'expired'
    | 'ready-scan'
    | 'borrowed'
    | 'history';
type BorrowingAsset = {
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
    unit?: string;
    unitIds?: string[];
    unitCodes?: string[];
    status?: string;
    availabilityStatus?: string;
    totalQuantity?: number;
    statusBreakdown?: { status: string; quantity: number }[];
    assetTypeName?: string;
    brand?: string;
    model?: string;
    specification?: string;
    responsiblePerson?: string;
    acquisitionDate?: string;
    price?: number;
    fundingSource?: string;
    locationName?: string;
    source?: {
        kind?: string;
        type?: string;
        brand?: string;
        model?: string;
        specification?: string;
        unit?: string;
        responsiblePerson?: string;
        status?: string;
    } | null;
};

type LoanRequest = {
    id: string;
    code: string;
    borrower: string;
    borrowerAvatar?: string;
    identity: string;
    borrowerType: string;
    phone: string;
    email: string;
    faculty: string;
    studyProgram: string;
    position: string;
    address: string;
    organization: string;
    borrowingCategory: string;
    assets: BorrowingAsset[];
    asset: string;
    assetType: 'Barang' | 'Ruangan' | 'Campuran';
    quantity: number;
    purpose: string;
    usageLocation: string;
    participantCount: string;
    borrowDate: string;
    startTime: string;
    endDate: string;
    endTime: string;
    returnDate: string;
    submittedAt: string;
    reviewedAt?: string;
    readyScanAction?: 'pickup' | 'return';
    pickedUpAt?: string;
    isReturned?: boolean;
    approvalStatus: ApprovalStatus;
    activityName: string;
    activityPosition: string;
    responsiblePerson: string;
    responsiblePhone: string;
    notes: string;
    documents: Record<string, string>;
};

const PER_PAGE = 5;
const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

const formatDate = (value: string) =>
    value
        ? new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
          })
        : '-';

function LoanStatusBadge({ status }: { status: LoanRequest['approvalStatus'] }) {
    return <StatusBadge status={status} />;
}

function Field({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div className="space-y-1.5">
            <p className="text-xs font-semibold text-neutral-500">{label}</p>
            <div className="text-sm font-medium text-neutral-900">
                {children || '-'}
            </div>
        </div>
    );
}

function assetDescription(request: LoanRequest) {
    return (
        request.assets
            ?.map(
                (asset) =>
                    `${asset.name} (${asset.quantity} ${asset.unit || 'unit'})`,
            )
            .join(', ') || request.asset
    );
}

export default function PersetujuanPeminjaman() {
    const [requests, setRequests] = useState<LoanRequest[]>([]);
    const [search, setSearch] = useState('');
    const [activeTab, setActiveTab] = useState<ApprovalTabKey>('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [viewMode, setViewMode] = useUserViewMode('/dashboard/peminjaman/persetujuan');
    const [selectedRequest, setSelectedRequest] =
        useState<LoanRequest | null>(null);
    const [actionType, setActionType] = useState<ApprovalDecision | null>(
        null,
    );
    const [dataLoading, setDataLoading] = useState(true);
    const [savingDecision, setSavingDecision] = useState(false);
    const [error, setError] = useState('');
    const [actionError, setActionError] = useState('');
    const [notice, setNotice] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    useAutoRefresh(() => setReloadKey((current) => current + 1));

    useEffect(() => {
        let active = true;
        managementRequest<{ borrowings: LoanRequest[] }>(
            '/api/borrowings/approval',
            { cacheDurationMs: 0 },
        )
            .then((response) => {
                if (!Array.isArray(response.borrowings)) {
                    throw new Error('Data persetujuan peminjaman tidak valid.');
                }
                if (active) {
                    setRequests(response.borrowings);
                    setError('');
                }
            })
            .catch((requestError: unknown) => {
                if (active) setError(managementErrorMessage(requestError));
            })
            .finally(() => {
                if (active) setDataLoading(false);
            });

        return () => {
            active = false;
        };
    }, [reloadKey]);

    const filteredRequests = useMemo(() => {
        const keyword = search.toLowerCase().trim();
        return requests.filter((request) => {
            const matchesTab =
                activeTab === 'all' ||
                (activeTab === 'pending' &&
                    request.approvalStatus === 'Menunggu Persetujuan') ||
                (activeTab === 'approved' &&
                    request.approvalStatus === 'Disetujui') ||
                (activeTab === 'rejected' &&
                    request.approvalStatus === 'Tidak Disetujui') ||
                (activeTab === 'cancelled' &&
                    request.approvalStatus === 'Dibatalkan') ||
                (activeTab === 'expired' &&
                    request.approvalStatus === 'Kedaluwarsa') ||
                (activeTab === 'ready-scan' &&
                    Boolean(request.readyScanAction)) ||
                (activeTab === 'borrowed' &&
                    request.approvalStatus === 'Disetujui' &&
                    Boolean(request.pickedUpAt) &&
                    !request.isReturned) ||
                (activeTab === 'history' &&
                    (request.approvalStatus === 'Tidak Disetujui' ||
                        request.approvalStatus === 'Dibatalkan' ||
                        request.approvalStatus === 'Kedaluwarsa' ||
                        request.isReturned === true));
            const matchesSearch =
                !keyword ||
                request.code.toLowerCase().includes(keyword) ||
                request.borrower.toLowerCase().includes(keyword) ||
                request.identity.toLowerCase().includes(keyword) ||
                assetDescription(request).toLowerCase().includes(keyword);
            return matchesTab && matchesSearch;
        });
    }, [activeTab, requests, search]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredRequests.length / PER_PAGE),
    );
    const safeCurrentPage = Math.min(currentPage, totalPages);
    const paginatedRequests = filteredRequests.slice(
        (safeCurrentPage - 1) * PER_PAGE,
        safeCurrentPage * PER_PAGE,
    );
    const pendingRequests = requests.filter(
        (request) => request.approvalStatus === 'Menunggu Persetujuan',
    );
    const pendingAssetQuantity = pendingRequests.reduce(
        (total, request) => total + request.quantity,
        0,
    );
    const approvedRequests = requests.filter(
        (request) => request.approvalStatus === 'Disetujui',
    );
    const rejectedRequests = requests.filter(
        (request) => request.approvalStatus === 'Tidak Disetujui',
    );
    const cancelledRequests = requests.filter(
        (request) => request.approvalStatus === 'Dibatalkan',
    );
    const expiredRequests = requests.filter(
        (request) => request.approvalStatus === 'Kedaluwarsa',
    );
    const readyToScanRequests = requests.filter(
        (request) => Boolean(request.readyScanAction),
    );
    const borrowedRequests = requests.filter(
        (request) =>
            request.approvalStatus === 'Disetujui' &&
            Boolean(request.pickedUpAt) &&
            !request.isReturned,
    );
    const historyRequests = requests.filter(
        (request) =>
            request.approvalStatus === 'Tidak Disetujui' ||
            request.approvalStatus === 'Dibatalkan' ||
            request.approvalStatus === 'Kedaluwarsa' ||
            request.isReturned === true,
    );
    const emptyTabMessages: Record<ApprovalTabKey, string> = {
        all: 'Belum ada data peminjaman.',
        pending: 'Belum ada pengajuan yang menunggu persetujuan.',
        approved: 'Belum ada pengajuan yang disetujui.',
        rejected: 'Belum ada pengajuan yang tidak disetujui.',
        cancelled: 'Belum ada pengajuan yang dibatalkan.',
        expired: 'Belum ada pengajuan yang kedaluwarsa.',
        'ready-scan': 'Belum ada proses yang siap di-scan.',
        borrowed: 'Belum ada aset yang sedang dipinjam.',
        history: 'Belum ada riwayat peminjaman.',
    };

    const selectApprovalTab = (tab: ApprovalTabKey) => {
        setActiveTab(tab);
        setCurrentPage(1);
    };

    const handleApprovalTabKeyDown = (
        event: ReactKeyboardEvent<HTMLButtonElement>,
    ) => {
        const tabs: ApprovalTabKey[] = [
            'all',
            'pending',
            'approved',
            'rejected',
            'cancelled',
            'expired',
            'ready-scan',
            'borrowed',
            'history',
        ];
        const currentIndex = tabs.indexOf(activeTab);
        let nextTab: ApprovalTabKey | null = null;

        if (event.key === 'Home') {
            nextTab = tabs[0];
        } else if (event.key === 'End') {
            nextTab = tabs[tabs.length - 1];
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            const direction = event.key === 'ArrowRight' ? 1 : -1;
            nextTab =
                tabs[(currentIndex + direction + tabs.length) % tabs.length];
        }

        if (!nextTab) return;
        event.preventDefault();
        selectApprovalTab(nextTab);
        document.getElementById(`approval-${nextTab}-tab`)?.focus();
    };

    function openAction(
        request: LoanRequest,
        action: ApprovalDecision,
    ) {
        setSelectedRequest(request);
        setActionType(action);
        setActionError('');
    }

    function closeDetail() {
        setSelectedRequest(null);
        setActionType(null);
        setActionError('');
    }

    async function submitAction(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!selectedRequest || !actionType) return;

        setSavingDecision(true);
        setActionError('');
        try {
            await managementRequest<{ borrowing: LoanRequest }>(
                `/api/borrowings/${encodeURIComponent(selectedRequest.id)}`,
                {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ approvalStatus: actionType }),
                },
            );
            setRequests((previous) =>
                previous.map((item) =>
                    item.id === selectedRequest.id
                        ? { ...item, approvalStatus: actionType }
                        : item,
                ),
            );
            setDataLoading(true);
            setReloadKey((key) => key + 1);
            setNotice(
                actionType === 'Disetujui'
                    ? 'Pengajuan berhasil disetujui.'
                    : 'Pengajuan berhasil ditolak.',
            );
            setSelectedRequest(null);
            setActionType(null);
        } catch (requestError: unknown) {
            setActionError(managementErrorMessage(requestError));
        } finally {
            setSavingDecision(false);
        }
    }

    const metrics = [
        {
            label: 'Menunggu Persetujuan',
            value: pendingRequests.length,
            icon: 'clock' as const,
        },
        {
            label: 'Jumlah Aset Menunggu',
            value: pendingAssetQuantity,
            icon: 'package' as const,
        },
        {
            label: 'Disetujui',
            value: requests.filter(
                (request) => request.approvalStatus === 'Disetujui',
            ).length,
            icon: 'check-circle' as const,
        },
        {
            label: 'Tidak Disetujui',
            value: requests.filter(
                (request) => request.approvalStatus === 'Tidak Disetujui',
            ).length,
            icon: 'x-circle' as const,
        },
    ];

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Persetujuan Peminjaman."
                    description="Tinjau pengajuan dari peminjam, lalu setujui atau tolak permohonan."
                    contextLabel="Administrasi peminjaman"
                    icon="clipboard-check"
                    statusLabel="Data seluruh pengguna terpantau"
                    metrics={metrics}
                />

                <DashboardMetricVisibility>
                    <div className="grid grid-cols-2 gap-3">
                        {metrics.map((metric, index) => (
                            <DashboardMetricCard
                                key={metric.label}
                                label={metric.label}
                                value={metric.value}
                                icon={metric.icon}
                                index={index}
                            />
                        ))}
                    </div>
                </DashboardMetricVisibility>

                {notice && (
                    <div
                        role="status"
                        className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
                    >
                        {notice}
                        <button
                            type="button"
                            onClick={() => setNotice('')}
                            aria-label="Tutup notifikasi"
                        >
                            <Icon name="x" size={16} />
                        </button>
                    </div>
                )}

                {error && (
                    <div
                        role="alert"
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-white p-4 text-sm text-neutral-700"
                    >
                        <span>Daftar pengajuan gagal dimuat: {error}</span>
                        <button
                            type="button"
                            onClick={() => {
                                setDataLoading(true);
                                setError('');
                                setReloadKey((key) => key + 1);
                            }}
                            className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-medium hover:bg-neutral-50"
                        >
                            Coba lagi
                        </button>
                    </div>
                )}

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                    <div className="flex flex-col gap-4 border-b border-neutral-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="font-bold text-neutral-900">
                                Data Peminjaman
                            </h2>
                            <p className="mt-1 text-xs text-neutral-500">
                                {requests.length} data peminjaman,{' '}
                                {pendingRequests.length} menunggu keputusan.
                            </p>
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <div className="relative w-full sm:w-72 sm:max-w-xs">
                                <span className="absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400">
                                    <Icon name="search" size={16} />
                                </span>
                                <input
                                    value={search}
                                    onChange={(event) => {
                                        setSearch(event.target.value);
                                        setCurrentPage(1);
                                    }}
                                    placeholder="Cari peminjam, kode, aset..."
                                    className={`${inputClass} h-10 w-full pl-9`}
                                />
                            </div>
                        </div>
                    </div>

                    <div
                        role="tablist"
                        aria-label="Status persetujuan peminjaman"
                        className="flex gap-1 overflow-x-auto border-b border-neutral-200 p-2"
                    >
                        {[
                            {
                                key: 'all' as const,
                                label: 'Semua Status',
                                count: requests.length,
                                icon: 'clipboard-list' as const,
                            },
                            {
                                key: 'pending' as const,
                                label: 'Menunggu Persetujuan',
                                count: pendingRequests.length,
                                icon: 'clock' as const,
                            },
                            {
                                key: 'approved' as const,
                                label: 'Disetujui',
                                count: approvedRequests.length,
                                icon: 'check-circle' as const,
                            },
                            {
                                key: 'rejected' as const,
                                label: 'Tidak Disetujui',
                                count: rejectedRequests.length,
                                icon: 'x-circle' as const,
                            },
                            {
                                key: 'cancelled' as const,
                                label: 'Dibatalkan',
                                count: cancelledRequests.length,
                                icon: 'x-circle' as const,
                            },
                            {
                                key: 'expired' as const,
                                label: 'Kedaluwarsa',
                                count: expiredRequests.length,
                                icon: 'alert-circle' as const,
                            },
                            {
                                key: 'ready-scan' as const,
                                label: 'Siap Di-scan',
                                count: readyToScanRequests.length,
                                icon: 'qr-code' as const,
                            },
                            {
                                key: 'borrowed' as const,
                                label: 'Dipinjam',
                                count: borrowedRequests.length,
                                icon: 'package' as const,
                            },
                            {
                                key: 'history' as const,
                                label: 'Riwayat',
                                count: historyRequests.length,
                                icon: 'history' as const,
                            },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                id={`approval-${tab.key}-tab`}
                                type="button"
                                role="tab"
                                aria-controls="approval-tab-panel"
                                aria-selected={activeTab === tab.key}
                                tabIndex={activeTab === tab.key ? 0 : -1}
                                onClick={() => selectApprovalTab(tab.key)}
                                onKeyDown={handleApprovalTabKeyDown}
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

                    <div
                        id="approval-tab-panel"
                        role="tabpanel"
                        tabIndex={0}
                        aria-labelledby={`approval-${activeTab}-tab`}
                    >
                    <DataViewToggle
                        value={viewMode}
                        onChange={setViewMode}
                    />
                    {viewMode === 'table' ? (
                    <div className="overflow-x-auto">
                        <table className="dashboard-table-sticky-actions w-full min-w-[1000px] text-left text-sm">
                            <thead className="bg-neutral-50 text-xs text-neutral-500">
                                <tr>
                                    <th className="px-5 py-4 font-semibold">
                                        Kode Pengajuan
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Peminjam
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Aset
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Tanggal Peminjaman
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Tanggal Pengembalian
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Status Persetujuan
                                    </th>
                                    <th className="dashboard-table-action-cell dashboard-table-action-header px-5 py-4 text-right font-semibold">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100">
                                {paginatedRequests.map((request) => (
                                    <tr
                                        key={request.id}
                                        className="transition hover:bg-neutral-50/70"
                                    >
                                        <td className="px-5 py-4">
                                            <p className="font-semibold text-neutral-900">
                                                {request.code}
                                            </p>
                                            <p className="mt-1 text-xs text-neutral-400">
                                                Diajukan{' '}
                                                {formatDate(request.submittedAt)}
                                            </p>
                                        </td>
                                        <td className="px-5 py-4">
                                            <p className="font-semibold text-neutral-900">
                                                {request.borrower}
                                            </p>
                                            <p className="mt-1 text-xs text-neutral-400">
                                                {request.identity}
                                            </p>
                                        </td>
                                        <td className="max-w-72 px-5 py-4">
                                            <p className="font-medium text-neutral-800">
                                                {assetDescription(request)}
                                            </p>
                                            <p className="mt-1 text-xs text-neutral-400">
                                                {request.quantity} aset
                                            </p>
                                        </td>
                                        <td className="px-5 py-4 text-xs text-neutral-600">
                                            {formatDate(request.borrowDate)}
                                        </td>
                                        <td className="px-5 py-4 text-xs text-neutral-600">
                                            {formatDate(request.returnDate)}
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="space-y-1.5">
                                                <LoanStatusBadge
                                                    status={request.approvalStatus}
                                                />
                                                {request.readyScanAction && (
                                                    <p className="text-[11px] font-medium text-neutral-500">
                                                        {request.readyScanAction ===
                                                        'pickup'
                                                            ? 'Siap scan penyerahan'
                                                            : 'Siap scan pengembalian'}
                                                    </p>
                                                )}
                                            </div>
                                        </td>
                                        <td className="dashboard-table-action-cell px-5 py-4">
                                            <div className="flex flex-wrap justify-end gap-2">
                                                <CrudActionButton
                                                    label="Detail"
                                                    icon="eye"
                                                    tone="info"
                                                    onClick={() =>
                                                        setSelectedRequest(
                                                            request,
                                                        )
                                                    }
                                                />
                                                <CrudActionButton
                                                    label="Setujui"
                                                    icon="check"
                                                    tone="success"
                                                    onClick={() =>
                                                        openAction(
                                                            request,
                                                            'Disetujui',
                                                        )
                                                    }
                                                    disabled={
                                                        request.approvalStatus !==
                                                            'Menunggu Persetujuan' ||
                                                        savingDecision
                                                    }
                                                />
                                                <CrudActionButton
                                                    label="Tolak"
                                                    icon="x"
                                                    tone="danger"
                                                    onClick={() =>
                                                        openAction(
                                                            request,
                                                            'Tidak Disetujui',
                                                        )
                                                    }
                                                    disabled={
                                                        request.approvalStatus !==
                                                            'Menunggu Persetujuan' ||
                                                        savingDecision
                                                    }
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {dataLoading && (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-5 py-14 text-center text-sm text-neutral-500"
                                        >
                                            Memuat pengajuan...
                                        </td>
                                    </tr>
                                )}
                                {!dataLoading &&
                                    !error &&
                                    paginatedRequests.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="px-5 py-14 text-center"
                                            >
                                                <Icon
                                                    name="clipboard-list"
                                                    size={30}
                                                    className="mx-auto mb-3 text-neutral-300"
                                                />
                                                <p className="font-semibold text-neutral-700">
                                                    {search.trim()
                                                        ? 'Pengajuan tidak ditemukan'
                                                        : emptyTabMessages[activeTab]}
                                                </p>
                                                <p className="mt-1 text-xs text-neutral-400">
                                                    {search.trim()
                                                        ? 'Coba ubah kata kunci pencarian.'
                                                        : 'Pengajuan dalam kategori ini akan muncul di sini.'}
                                                </p>
                                            </td>
                                        </tr>
                                    )}
                            </tbody>
                        </table>
                    </div>
                    ) : (
                        <div className={`grid gap-5 p-5 ${getAdaptiveAssetGridClass(paginatedRequests.length)}`}>
                            {dataLoading ? (
                                <p className="col-span-full py-10 text-center text-sm text-neutral-500">
                                    Memuat pengajuan...
                                </p>
                            ) : paginatedRequests.length ? (
                                paginatedRequests.map((request) => (
                                    <button
                                        type="button"
                                        key={request.id}
                                        onClick={() =>
                                            setSelectedRequest(request)
                                        }
                                        aria-label={`Buka detail peminjaman ${request.code}`}
                                        className={`mobile-compact-card group block overflow-hidden rounded-2xl border border-neutral-200/85 bg-white text-left shadow-[0_2px_10px_var(--palette-slate-900-alpha-03)] transition duration-200 hover:-translate-y-1 hover:border-primary-300 hover:shadow-[0_14px_30px_var(--palette-primary-500-alpha-10)] ${getAdaptiveAssetCardClass(paginatedRequests.length)}`}
                                    >
                                        <div className="mobile-compact-card-image relative h-36 overflow-hidden bg-neutral-100 sm:h-56">
                                            <FallbackImage
                                                src={
                                                    request.assets[0]?.image ??
                                                    ''
                                                }
                                                fallback="asset"
                                                alt={
                                                    request.assets[0]?.name ??
                                                    request.asset
                                                }
                                                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                            />
                                            <div className="absolute right-3 top-3">
                                                <LoanStatusBadge
                                                    status={request.approvalStatus}
                                                />
                                            </div>
                                            {request.assets.length > 1 && (
                                                <span className="absolute bottom-3 right-3 rounded-lg bg-black/60 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur">
                                                    {request.assets.length}{' '}
                                                    aset
                                                </span>
                                            )}
                                        </div>
                                        <div className="mobile-compact-card-content space-y-3 p-3 sm:space-y-4 sm:p-5">
                                            <div>
                                                <p className="text-[9px] font-medium tracking-wide text-neutral-400 sm:text-[11px]">
                                                    Diajukan {formatDate(request.submittedAt)}
                                                </p>
                                                <h3 className="mt-1 line-clamp-1 text-sm font-bold text-neutral-900 sm:text-base">
                                                    {request.code}
                                                </h3>
                                                {activeTab === 'ready-scan' &&
                                                    request.readyScanAction && (
                                                        <span
                                                            className={`mt-2 inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                                                                request.readyScanAction ===
                                                                'pickup'
                                                                    ? 'border-amber-200 bg-amber-50 text-amber-700'
                                                                    : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                            }`}
                                                        >
                                                            {request.readyScanAction ===
                                                            'pickup'
                                                                ? 'Siap scan penyerahan'
                                                                : 'Siap scan pengembalian'}
                                                        </span>
                                                    )}
                                            </div>
                                            <div className="grid grid-cols-2 gap-2 border-y border-neutral-100 py-2 text-xs sm:gap-3 sm:py-3">
                                                <Field label="Peminjam">
                                                    <span className="line-clamp-1">{request.borrower}</span>
                                                    <span className="block truncate text-[10px] font-normal text-neutral-500">
                                                        {request.identity}
                                                    </span>
                                                </Field>
                                                <Field label="Aset">
                                                    <span className="line-clamp-1">{assetDescription(request)}</span>
                                                    <span className="block text-[10px] font-normal text-neutral-500">
                                                        {request.quantity} aset
                                                    </span>
                                                </Field>
                                                <Field label="Pinjam">
                                                    {formatDate(request.borrowDate)}
                                                </Field>
                                                <Field label="Kembali">
                                                    {formatDate(request.returnDate)}
                                                </Field>
                                            </div>
                                            <div className="flex justify-end pt-1">
                                                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-50/80 text-primary-500 transition group-hover:bg-primary-500 group-hover:text-white">
                                                    <Icon name="arrow-right" size={14} />
                                                </span>
                                            </div>
                                        </div>
                                    </button>
                                ))
                            ) : (
                                <p className="col-span-full py-10 text-center text-sm text-neutral-500">
                                    {search.trim()
                                        ? 'Pengajuan tidak ditemukan.'
                                        : emptyTabMessages[activeTab]}
                                </p>
                            )}
                        </div>
                    )}

                    <div className="flex flex-col gap-3 border-t border-neutral-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-neutral-500">
                            Menampilkan{' '}
                            {filteredRequests.length
                                ? (safeCurrentPage - 1) * PER_PAGE + 1
                                : 0}{' '}
                            -{' '}
                            {Math.min(
                                safeCurrentPage * PER_PAGE,
                                filteredRequests.length,
                            )}{' '}
                            dari {filteredRequests.length} pengajuan
                        </p>
                        <Pagination
                            page={safeCurrentPage}
                            totalPages={totalPages}
                            onChange={setCurrentPage}
                        />
                    </div>
                    </div>
                </section>

            </div>

            {selectedRequest && !actionType && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) closeDetail();
                    }}
                >
                    <div className="mobile-standard-detail-dialog flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                        <div className="sticky top-0 z-10 flex shrink-0 items-center justify-between border-b border-neutral-100 bg-white px-5 py-4 sm:px-7">
                            <div>
                                <h2 className="text-lg font-bold text-neutral-950">
                                    Detail Peminjaman
                                </h2>
                                <p className="mt-1 text-xs text-neutral-500">
                                    {selectedRequest.code}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeDetail}
                                className="rounded-xl p-2 text-neutral-500 hover:bg-neutral-100"
                                aria-label="Tutup detail"
                            >
                                <Icon name="x" size={20} />
                            </button>
                        </div>
                        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-7">
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-neutral-50 p-4">
                                <div>
                                    <p className="text-xs text-neutral-400">
                                        Status Persetujuan
                                    </p>
                                    <div className="mt-2">
                                        <LoanStatusBadge
                                            status={selectedRequest.approvalStatus}
                                        />
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-neutral-400">
                                        Tanggal Pengajuan
                                    </p>
                                    <p className="mt-1 text-sm font-medium text-neutral-700">
                                        {formatDate(selectedRequest.submittedAt)}
                                    </p>
                                </div>
                            </div>

                            {selectedRequest.approvalStatus ===
                                'Kedaluwarsa' && (
                                <div className="flex items-start gap-2.5 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-700">
                                    <Icon
                                        name="alert-circle"
                                        size={18}
                                        className="mt-0.5 shrink-0 text-neutral-500"
                                    />
                                    <p className="leading-6">
                                        Pengajuan ini otomatis kedaluwarsa karena
                                        melewati tanggal mulai peminjaman sebelum
                                        disetujui. Status unit aset tidak diubah.
                                    </p>
                                </div>
                            )}

                            <div className="space-y-2">
                                <div className="flex items-center gap-3 rounded-xl border border-neutral-100 p-4">
                                    <FallbackImage
                                        src={selectedRequest.borrowerAvatar}
                                        fallback="profile"
                                        alt={`Foto ${selectedRequest.borrower}`}
                                        className="size-12 shrink-0 rounded-full object-cover"
                                    />
                                    <div className="min-w-0">
                                        <p className="text-xs text-neutral-400">
                                            Peminjam
                                        </p>
                                        <p className="mt-1 text-sm font-semibold text-neutral-900">
                                            {selectedRequest.borrower}
                                        </p>
                                        <p className="mt-1 text-xs text-neutral-500">
                                            NIM / NIP: {selectedRequest.identity || '-'}
                                        </p>
                                    </div>
                                </div>
                            <details className="group rounded-xl border border-neutral-200">
                                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                    <span>
                                        <span className="group-open:hidden">
                                            Lihat data peminjam
                                        </span>
                                        <span className="hidden group-open:inline">
                                            Sembunyikan data peminjam
                                        </span>
                                    </span>
                                    <Icon
                                        name="chevron-down"
                                        size={17}
                                        className="transition-transform group-open:rotate-180"
                                    />
                                </summary>
                                <section className="min-w-0 space-y-4 border-t border-neutral-100 p-4">
                                <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                                    <Field label="Jenis peminjam">
                                        {selectedRequest.borrowerType}
                                    </Field>
                                    <Field label="Organisasi">
                                        {selectedRequest.organization}
                                    </Field>
                                    <Field label="Nomor HP">
                                        {selectedRequest.phone}
                                    </Field>
                                    <Field label="Email">
                                        {selectedRequest.email}
                                    </Field>
                                    <Field label="Fakultas / Instansi">
                                        {selectedRequest.faculty}
                                    </Field>
                                    <Field label="Program Studi">
                                        {selectedRequest.studyProgram}
                                    </Field>
                                    <Field label="Jabatan">
                                        {selectedRequest.position}
                                    </Field>
                                    <Field label="Alamat">
                                        {selectedRequest.address}
                                    </Field>
                                </div>
                                </section>
                            </details>
                            </div>

                            <section className="min-w-0 space-y-4">
                                <h3 className="border-b border-neutral-100 pb-2 text-sm font-bold text-neutral-900">
                                    Aset yang diajukan
                                </h3>
                                <div className="space-y-2 rounded-xl border border-neutral-100 p-4">
                                    {selectedRequest.assets.length ? (
                                        selectedRequest.assets.map((asset) => (
                                            <div
                                                key={asset.id}
                                                className="flex items-start justify-between gap-3 text-sm"
                                            >
                                                <div className="min-w-0">
                                                    <p className="break-words font-medium text-neutral-800">
                                                        {asset.name}
                                                    </p>
                                                    {asset.unitCodes?.length ? (
                                                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                                            <span className="text-[11px] font-medium text-neutral-500">
                                                                ID unit (
                                                                {asset.unitCodes.length}
                                                                /{asset.quantity}):
                                                            </span>
                                                            {asset.unitCodes.map((unitCode) => (
                                                                <span
                                                                    key={unitCode}
                                                                    className="inline-flex max-w-full min-w-0 break-all rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-800"
                                                                >
                                                                    {unitCode}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    ) : null}
                                                </div>
                                                <span className="shrink-0 text-xs text-neutral-500">
                                                    {asset.type} · {asset.quantity}{' '}
                                                    {asset.unit || 'unit'}
                                                </span>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="flex items-center justify-between gap-3 text-sm">
                                            <span className="font-medium text-neutral-800">
                                                {selectedRequest.asset}
                                            </span>
                                            <span className="shrink-0 text-xs text-neutral-500">
                                                {selectedRequest.assetType} ·{' '}
                                                {selectedRequest.quantity} unit
                                            </span>
                                        </div>
                                    )}
                                </div>
                                <details className="group rounded-xl border border-neutral-200 bg-white">
                                    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-50 [&::-webkit-details-marker]:hidden">
                                        <span>
                                            <span className="group-open:hidden">
                                                Lihat rincian aset
                                            </span>
                                            <span className="hidden group-open:inline">
                                                Sembunyikan rincian aset
                                            </span>
                                        </span>
                                        <Icon
                                            name="chevron-down"
                                            size={16}
                                            className="shrink-0 text-neutral-500 transition-transform group-open:rotate-180"
                                        />
                                    </summary>
                                    <div className="space-y-4 border-t border-neutral-100 px-4 py-4">
                                        {selectedRequest.assets.length ? (
                                            selectedRequest.assets.map((asset) => (
                                        <div
                                            key={asset.id}
                                            className="flex min-w-0 flex-col gap-3 rounded-xl border border-neutral-100 p-3 sm:flex-row sm:items-start"
                                        >
                                            <FallbackImage
                                                src={asset.image}
                                                fallback="asset"
                                                alt={asset.name}
                                                className="h-28 w-full shrink-0 rounded-lg bg-neutral-100 object-cover sm:h-24 sm:w-28"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                                                    <p className="min-w-0 break-words text-sm font-semibold text-neutral-900">
                                                        {asset.name}
                                                    </p>
                                                    <span className="shrink-0 rounded-full bg-neutral-50 px-2.5 py-1 text-xs font-semibold text-neutral-700">
                                                        {asset.quantity} {asset.unit || 'unit'}
                                                    </span>
                                                </div>
                                                <p className="mt-1 break-all text-xs text-neutral-500">
                                                    {asset.code} · {asset.type}
                                                </p>
                                                <p className="mt-1 break-words text-xs text-neutral-600">
                                                    Lokasi:{' '}
                                                    {asset.location ||
                                                        'Lokasi tidak tersedia'}
                                                </p>
                                                <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2">
                                                    <StatusBadge
                                                        status={asset.condition}
                                                    />
                                                    <span className="text-xs text-neutral-500">
                                                        Tersedia saat pengajuan:{' '}
                                                        {asset.availableQuantity}
                                                    </span>
                                                </div>
                                                {asset.summary && (
                                                    <p className="mt-2 break-words text-xs leading-5 text-neutral-500">
                                                        {asset.summary}
                                                    </p>
                                                )}
                                                {asset.statusBreakdown &&
                                                    asset.statusBreakdown.length > 0 && (
                                                        <div className="mt-3 flex flex-wrap gap-1.5">
                                                            {asset.statusBreakdown.map(
                                                                (item) => (
                                                                    <span
                                                                        key={item.status}
                                                                        className="inline-flex items-center gap-1.5 rounded-full border border-neutral-100 bg-neutral-50 px-2.5 py-1 text-[10px] text-neutral-600"
                                                                    >
                                                                        <StatusBadge
                                                                            status={item.status}
                                                                            className="border-0 bg-transparent p-0 text-[10px]"
                                                                        />
                                                                        <span className="font-semibold">
                                                                            {item.quantity}
                                                                        </span>
                                                                    </span>
                                                                ),
                                                            )}
                                                        </div>
                                                    )}
                                                {getBorrowingAssetFacts(asset).length > 0 && (
                                                    <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-neutral-100 pt-3">
                                                        {getBorrowingAssetFacts(asset).map(
                                                            (fact) => (
                                                                <div
                                                                    key={fact.label}
                                                                    className="min-w-0"
                                                                >
                                                                    <dt className="text-[10px] text-neutral-400">
                                                                        {fact.label}
                                                                    </dt>
                                                                    <dd className="mt-0.5 break-words text-xs font-medium text-neutral-700">
                                                                        {fact.value}
                                                                    </dd>
                                                                </div>
                                                            ),
                                                        )}
                                                    </dl>
                                                )}
                                            </div>
                                        </div>
                                            ))
                                        ) : (
                                            <p className="text-sm text-neutral-700">
                                                {selectedRequest.asset}
                                            </p>
                                        )}
                                    </div>
                                </details>
                            </section>

                            <section className="space-y-4">
                                <h3 className="border-b border-neutral-100 pb-2 text-sm font-bold text-neutral-900">
                                    Periode peminjaman
                                </h3>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field label="Tanggal mulai">
                                        {formatDate(selectedRequest.borrowDate)}{' '}
                                        {selectedRequest.startTime}
                                    </Field>
                                    <Field label="Tanggal selesai">
                                        {formatDate(selectedRequest.endDate)}{' '}
                                        {selectedRequest.endTime}
                                    </Field>
                                </div>
                            </section>

                            <details className="group rounded-xl border border-neutral-200">
                                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                    <span>
                                        <span className="group-open:hidden">
                                            Lihat kegiatan dan detail jadwal
                                        </span>
                                        <span className="hidden group-open:inline">
                                            Sembunyikan kegiatan dan detail jadwal
                                        </span>
                                    </span>
                                    <Icon
                                        name="chevron-down"
                                        size={17}
                                        className="transition-transform group-open:rotate-180"
                                    />
                                </summary>
                                <section className="space-y-4 border-t border-neutral-100 p-4">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field label="Kategori peminjaman">
                                        {selectedRequest.borrowingCategory}
                                    </Field>
                                    <Field label="Lokasi penggunaan">
                                        {selectedRequest.usageLocation}
                                    </Field>
                                    <Field label="Nama kegiatan">
                                        {selectedRequest.activityName}
                                    </Field>
                                    <Field label="Jabatan dalam kegiatan">
                                        {selectedRequest.activityPosition}
                                    </Field>
                                    <Field label="Penanggung jawab">
                                        {selectedRequest.responsiblePerson}
                                    </Field>
                                    <Field label="Nomor penanggung jawab">
                                        {selectedRequest.responsiblePhone}
                                    </Field>
                                    <Field label="Jumlah peserta">
                                        {selectedRequest.participantCount}
                                    </Field>
                                </div>
                                <Field label="Tujuan peminjaman">
                                    <p className="leading-6 font-normal text-neutral-700">
                                        {selectedRequest.purpose}
                                    </p>
                                </Field>
                                <Field label="Catatan tambahan">
                                    <p className="leading-6 font-normal text-neutral-700">
                                        {selectedRequest.notes}
                                    </p>
                                </Field>
                                </section>
                            </details>

                            {Object.entries(selectedRequest.documents).some(
                                ([name]) => name !== 'photo',
                            ) && (
                                <details className="group rounded-xl border border-neutral-200">
                                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                    <span>
                                        <span className="group-open:hidden">
                                            Lihat dokumen pendukung
                                        </span>
                                        <span className="hidden group-open:inline">
                                            Sembunyikan dokumen pendukung
                                        </span>
                                    </span>
                                    <Icon
                                        name="chevron-down"
                                        size={17}
                                        className="transition-transform group-open:rotate-180"
                                    />
                                </summary>
                                <section className="border-t border-neutral-100 p-4">
                                    <div className="flex flex-wrap gap-2">
                                        {Object.entries(
                                            selectedRequest.documents,
                                        )
                                            .filter(([name]) => name !== 'photo')
                                            .map(([name, path]) => (
                                                <a
                                                    key={name}
                                                    href={path}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                                                >
                                                    {name}
                                                </a>
                                            ))}
                                    </div>
                                </section>
                                </details>
                            )}
                            {selectedRequest.reviewedAt && (
                                <details className="group rounded-xl border border-neutral-200">
                                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                        <span>
                                            <span className="group-open:hidden">
                                                Lihat riwayat pengajuan
                                            </span>
                                            <span className="hidden group-open:inline">
                                                Sembunyikan riwayat pengajuan
                                            </span>
                                        </span>
                                        <Icon
                                            name="chevron-down"
                                            size={17}
                                            className="transition-transform group-open:rotate-180"
                                        />
                                    </summary>
                                    <section className="border-t border-neutral-100 p-4">
                                        <Field label="Tanggal keputusan">
                                            {formatDate(selectedRequest.reviewedAt)}
                                        </Field>
                                    </section>
                                </details>
                            )}
                        </div>
                        {selectedRequest.approvalStatus ===
                            'Menunggu Persetujuan' && (
                            <div className="flex flex-col gap-2 border-t border-neutral-100 p-5 sm:flex-row sm:justify-end sm:px-7">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            openAction(
                                                selectedRequest,
                                                'Tidak Disetujui',
                                            )
                                        }
                                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                                    >
                                        <Icon name="x-circle" size={16} />
                                        Tolak
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            openAction(
                                                selectedRequest,
                                                'Disetujui',
                                            )
                                        }
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
                                    >
                                        <Icon name="check-circle" size={16} />
                                        Setujui Pengajuan
                                    </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {selectedRequest && actionType && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">
                    <form
                        onSubmit={submitAction}
                        className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="border-b border-neutral-100 px-5 py-4 sm:px-6">
                            <h2 className="text-lg font-bold text-neutral-950">
                                {actionType === 'Disetujui'
                                    ? 'Setujui Pengajuan?'
                                    : 'Tolak Pengajuan?'}
                            </h2>
                            <p className="mt-1 text-xs text-neutral-500">
                                {selectedRequest.code} ·{' '}
                                {selectedRequest.borrower}
                            </p>
                        </div>
                        <div className="space-y-3 p-5 sm:p-6">
                            <div className="rounded-xl bg-neutral-50 p-4">
                                <p className="text-xs text-neutral-500">
                                    Aset yang diajukan
                                </p>
                                <p className="mt-1 text-sm font-semibold text-neutral-900">
                                    {assetDescription(selectedRequest)}
                                </p>
                                <p className="mt-1 text-xs text-neutral-500">
                                    {formatDate(selectedRequest.borrowDate)}{' '}
                                    sampai{' '}
                                    {formatDate(selectedRequest.returnDate)}
                                </p>
                            </div>
                            <p className="text-sm leading-6 text-neutral-600">
                                {actionType === 'Disetujui'
                                    ? 'Status pengajuan akan diubah menjadi Disetujui dan peminjam dapat melihat keputusan ini.'
                                    : 'Status persetujuan akan diubah menjadi Tidak Disetujui.'}
                            </p>
                            {actionError && (
                                <p
                                    role="alert"
                                    className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                                >
                                    {actionError}
                                </p>
                            )}
                        </div>
                        <div className="flex flex-col-reverse gap-2 border-t border-neutral-100 p-5 sm:flex-row sm:justify-end sm:px-6">
                            <button
                                type="button"
                                disabled={savingDecision}
                                onClick={() => setActionType(null)}
                                className="rounded-xl border border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={savingDecision}
                                className="rounded-xl bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-50"
                            >
                                {savingDecision
                                    ? 'Memproses...'
                                    : actionType === 'Disetujui'
                                      ? 'Ya, Setujui'
                                      : 'Ya, Tolak'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </DashboardLayout>
    );
}
