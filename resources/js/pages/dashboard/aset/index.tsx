
import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useAutoRefresh } from '@/lib/use-auto-refresh';
import { usePage } from '../../../lib/next-compat';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import FallbackImage from '../../../components/FallbackImage';
import Icon from '../../../components/Icon';
import type { IconName } from '../../../components/Icon';
import AssetManagementBanner from '../../../components/dashboard/AssetManagementBanner';
import ClearManagementDataButton from '../../../components/dashboard/ClearManagementDataButton';
import DashboardMetricCard from '../../../components/dashboard/DashboardMetricCard';
import DashboardMetricVisibility from '../../../components/dashboard/DashboardMetricVisibility';
import AssetClassificationBadge from '../../../components/dashboard/AssetClassificationBadge';
import AssetQrCode from '../../../components/dashboard/AssetQrCode';
import MaintenanceDetails, {
    type MaintenanceComplaint,
} from '../../../components/dashboard/MaintenanceDetails';
import ConfirmDeleteDialog from '../../../components/dashboard/ConfirmDeleteDialog';
import CrudActionButton from '../../../components/dashboard/CrudActionButton';
import ResponsiveIconSelect from '../../../components/dashboard/ResponsiveIconSelect';
import FilterModal from '../../../components/dashboard/FilterModal';
import StatusBadge from '../../../components/dashboard/StatusBadge';
import StatusFilterSelect from '../../../components/dashboard/StatusFilterSelect';
import StatusSelect from '../../../components/dashboard/StatusSelect';
import AssetStatusHelp from '../../../components/dashboard/AssetStatusHelp';
import ImagePreviewModal from '../../../components/dashboard/ImagePreviewModal';
import type { ImagePreviewState } from '../../../components/dashboard/ImagePreviewModal';
import ModalImageGallery from '../../../components/ModalImageGallery';
import Pagination from '../../../components/Pagination';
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

type AssetCategory = 'Barang' | 'Ruangan';
type AssetCondition = 'Baik' | 'Rusak Ringan' | 'Rusak Berat';
type AssetStatus =
    | 'Tersedia'
    | 'Diproses Peminjam'
    | 'Dipinjam'
    | 'Diproses Pengembalian'
    | 'Maintenance'
    | 'Tidak Aktif';
type LegacyAssetStatus = AssetStatus | 'Diproses Maintenance';

type AssetPhoto = { url: string; name: string; file?: File };

type Asset = {
    id: string;
    code: string;
    name: string;
    category: AssetCategory;
    locationName: string;
    locationImages: string[];
    type: string;
    brand: string;
    model: string;
    specification: string;
    unit: string;
    responsiblePerson: string;
    quantity: number;
    totalQuantity?: number;
    availableQuantity?: number;
    availabilityStatus?: LegacyAssetStatus;
    statusBreakdown?: { status: string; quantity: number }[];
    condition: AssetCondition;
    status: LegacyAssetStatus;
    acquisitionDate: string;
    price: number;
    fundingSource: string;
    description: string;
    images: string[];
    units: { id: string; code: string; status: string; condition: string }[];
    createdAt: string;
    updatedAt: string;
};

function assetStatusItems(asset: Asset) {
    return asset.statusBreakdown?.length
        ? asset.statusBreakdown
        : [
              {
                  status: asset.availabilityStatus ?? asset.status,
                  quantity: asset.availableQuantity ?? asset.quantity,
              },
          ];
}

function hasMaintenanceStatus(asset: Asset) {
    return (
        asset.status === 'Maintenance' ||
        asset.status === 'Diproses Maintenance' ||
        assetStatusItems(asset).some(
            ({ status }) =>
                status === 'Maintenance' ||
                status === 'Diproses Maintenance',
        )
    );
}

type AssetForm = {
    code: string;
    name: string;
    category: AssetCategory;
    type: string;
    brand: string;
    model: string;
    specification: string;
    unit: string;
    responsiblePerson: string;
    locationName: string;
    quantity: string;
    condition: AssetCondition;
    status: AssetStatus;
    acquisitionDate: string;
    price: string;
    fundingSource: string;
    description: string;
    images: AssetPhoto[];
    locationImages: AssetPhoto[];
};

const PER_PAGE = CARD_GRID_PAGE_SIZE;

const emptyForm: AssetForm = {
    code: '',
    name: '',
    category: 'Barang',
    type: '',
    brand: '',
    model: '',
    specification: '',
    unit: '',
    responsiblePerson: '',
    locationName: '',
    quantity: '1',
    condition: 'Baik',
    status: 'Tersedia',
    acquisitionDate: '',
    price: '',
    fundingSource: 'APBN',
    description: '',
    images: [],
    locationImages: [],
};

const MAX_ASSET_PHOTOS = 10;

function PhotoGalleryField({
    id,
    label,
    photos,
    onFiles,
    onRemove,
}: {
    id: string;
    label: string;
    photos: AssetPhoto[];
    onFiles: (files: FileList | null) => void;
    onRemove: (index: number) => void;
}) {
    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-sm font-semibold text-neutral-900">{label}</p>
                    <p className="mt-1 text-xs text-neutral-500">
                        Dokumentasi foto; maksimal {MAX_ASSET_PHOTOS} gambar.
                    </p>
                </div>
                <label
                    htmlFor={id}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:border-neutral-950 ${
                        photos.length >= MAX_ASSET_PHOTOS
                            ? 'pointer-events-none opacity-50'
                            : ''
                    }`}
                >
                    <Icon name="plus" size={14} />
                    Tambah Foto ({photos.length}/{MAX_ASSET_PHOTOS})
                </label>
                <input
                    id={id}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="sr-only"
                    disabled={photos.length >= MAX_ASSET_PHOTOS}
                    onChange={(event) => {
                        onFiles(event.currentTarget.files);
                        event.currentTarget.value = '';
                    }}
                />
            </div>
            {photos.length > 0 && (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                    {photos.map((photo, index) => (
                        <div
                            key={`${photo.name}-${index}`}
                            className="group relative aspect-square overflow-hidden rounded-xl border border-neutral-200 bg-white"
                        >
                            <FallbackImage
                                src={photo.url}
                                fallback="asset"
                                alt={`${label} ${index + 1}`}
                                className="h-full w-full object-cover"
                            />
                            <button
                                type="button"
                                onClick={() => onRemove(index)}
                                aria-label={`Hapus ${label.toLowerCase()} ${index + 1}`}
                                className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-white/95 text-red-600 shadow"
                            >
                                <Icon name="trash-2" size={13} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

const formatCurrency = (value: number) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value);

const formatDate = (value: string) => {
    if (!value) return '-';

    return new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
};

function Field({
    label,
    children,
    required = false,
}: {
    label: string;
    children: React.ReactNode;
    required?: boolean;
}) {
    return (
        <label className="block min-w-0 space-y-2">
            <span className="text-xs font-semibold text-neutral-700">
                {label}
                {required && <span className="ml-1 text-neutral-950">*</span>}
            </span>
            {children}
        </label>
    );
}

function uniqueOptions(values: string[]) {
    return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)))
        .sort((left, right) => left.localeCompare(right));
}

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400';

export default function DataAset() {
    const { auth } = usePage<{
        auth: { user: { role: string } | null };
    }>().props;
    const isAdmin = auth.user?.role?.trim().toLowerCase() === 'admin';
    const isBorrower =
        auth.user?.role?.trim().toLowerCase() === 'peminjam';
    const [assets, setAssets] = useState<Asset[]>([]);
    const [locations, setLocations] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [saving, setSaving] = useState(false);
    const [seedingDemo, setSeedingDemo] = useState(false);
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('Semua');
    const [statusFilter, setStatusFilter] = useState('Semua');
    const [locationFilter, setLocationFilter] = useState('Semua');
    const [currentPage, setCurrentPage] = useState(1);
    const [viewMode, setViewMode] = useState<'table' | 'card'>('card');
    const [modalOpen, setModalOpen] = useState(false);
    const [detailAsset, setDetailAsset] = useState<Asset | null>(null);
    const [maintenanceComplaint, setMaintenanceComplaint] =
        useState<MaintenanceComplaint | null>(null);
    const [maintenanceLoading, setMaintenanceLoading] = useState(false);
    const [maintenanceError, setMaintenanceError] = useState('');
    const [maintenanceReloadKey, setMaintenanceReloadKey] = useState(0);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<AssetForm>(emptyForm);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [imagePreview, setImagePreview] =
        useState<ImagePreviewState | null>(null);
    useAutoRefresh(() => setReloadKey((current) => current + 1));
    const detailAssetId = detailAsset?.id;
    const detailAssetHasMaintenance =
        detailAsset !== null && hasMaintenanceStatus(detailAsset);
    const unitOptions = useMemo(
        () =>
            uniqueOptions([
                'Unit',
                'Buah',
                'Set',
                'Pasang',
                'Paket',
                'Lusin',
                'Meter',
                'Roll',
                'Lainnya',
                form.unit,
            ]),
        [form.unit],
    );

    function applyAssets(assetRecords: Asset[]) {
        setAssets(assetRecords);
        setLocations(
            Array.from(
                new Set(
                    assetRecords
                        .map((asset) => asset.locationName.trim())
                        .filter(Boolean),
                ),
            ).sort((left, right) => left.localeCompare(right)),
        );
    }

    async function loadAssets() {
        const result = await managementRequest<{ assets: Asset[] }>(
            '/api/admin/assets',
            { cacheDurationMs: 0 },
        );
        applyAssets(result.assets);
    }

    useEffect(() => {
        let active = true;
        async function loadInitialAssets() {
            if (reloadKey === 0) setLoading(true);
            let result = await managementRequest<{ assets: Asset[] }>(
                '/api/admin/assets',
                { cacheDurationMs: 0 },
            );
            if (
                result.assets.length === 0 &&
                isAdmin &&
                reloadKey === 0 &&
                process.env.NODE_ENV === 'development'
            ) {
                await managementRequest('/api/admin/assets/seed-demo', {
                    method: 'POST',
                });
                result = await managementRequest<{ assets: Asset[] }>(
                    '/api/admin/assets',
                    { cacheDurationMs: 0 },
                );
            }
            if (active) {
                applyAssets(result.assets);
                setDetailAsset((current) =>
                    current
                        ? result.assets.find(
                              (asset) => asset.id === current.id,
                          ) ?? current
                        : null,
                );
                setLoadError('');
            }
        }

        void loadInitialAssets()
            .catch((error: unknown) => {
                if (active) setLoadError(managementErrorMessage(error));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [isAdmin, reloadKey]);

    useEffect(() => {
        if (!detailAssetId || !detailAssetHasMaintenance) {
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
            { cacheDurationMs: 0 },
        )
            .then((response) => {
                if (!Array.isArray(response.complaints)) {
                    throw new Error('Data laporan pemeliharaan tidak valid.');
                }

                if (active) {
                    setMaintenanceComplaint(
                        response.complaints.find(
                            (complaint) =>
                                complaint.assetId === detailAssetId &&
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
    }, [detailAssetId, detailAssetHasMaintenance, maintenanceReloadKey]);

    useEffect(() => {
        if (!imagePreview) return;

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setImagePreview(null);
            }
        }

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [imagePreview]);

    const filteredAssets = useMemo(() => {
        return assets.filter((asset) => {
            const keyword = search.toLowerCase().trim();

            const matchesSearch = [
                asset.name,
                asset.code,
                asset.category,
                asset.locationName,
                asset.type,
                asset.brand,
                asset.model,
                asset.specification,
                asset.unit,
                asset.responsiblePerson,
                asset.quantity.toString(),
                (asset.availableQuantity ?? asset.quantity).toString(),
                asset.condition,
                asset.availabilityStatus ?? asset.status,
                ...(asset.statusBreakdown?.map(({ status }) => status) ?? []),
                asset.acquisitionDate,
                asset.price.toString(),
                asset.fundingSource,
                asset.description,
            ].some((value) => value.toLowerCase().includes(keyword));

            const matchesCategory =
                categoryFilter === 'Semua' ||
                asset.category === categoryFilter;

            const matchesStatus =
                statusFilter === 'Semua' ||
                (asset.availabilityStatus ?? asset.status) === statusFilter ||
                asset.statusBreakdown?.some(
                    (item) => item.status === statusFilter,
                ) === true;
            const matchesLocation =
                locationFilter === 'Semua' ||
                asset.locationName === locationFilter;

            return matchesSearch && matchesCategory && matchesStatus && matchesLocation;
        });
    }, [assets, search, categoryFilter, statusFilter, locationFilter]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredAssets.length / PER_PAGE),
    );

    const safeCurrentPage = Math.min(currentPage, totalPages);

    const paginatedAssets = filteredAssets.slice(
        (safeCurrentPage - 1) * PER_PAGE,
        safeCurrentPage * PER_PAGE,
    );

    const stats: {
        label: string;
        value: number;
        icon: IconName;
        iconStyle: string;
    }[] = [
        {
            label: 'Total Aset',
            value: assets.length,
            icon: 'package',
            iconStyle: 'bg-neutral-100 text-neutral-800',
        },
        {
            label: 'Barang',
            value: assets.filter((asset) => asset.category === 'Barang').length,
            icon: 'box',
            iconStyle: 'bg-neutral-200 text-neutral-800',
        },
        {
            label: 'Ruangan',
            value: assets.filter((asset) => asset.category === 'Ruangan').length,
            icon: 'building',
            iconStyle: 'bg-neutral-100 text-neutral-700',
        },
        {
            label: 'Perlu Perhatian',
            value: assets.filter(
                (asset) =>
                    asset.condition !== 'Baik' ||
                    assetStatusItems(asset).some(
                        ({ status }) =>
                            status === 'Diproses Maintenance' ||
                            status === 'Maintenance',
                    ),
            ).length,
            icon: 'alert-circle',
            iconStyle: 'bg-neutral-200 text-neutral-700',
        },
    ];

    function openCreateModal() {
        setEditingId(null);
        setForm({
            ...emptyForm,
            code: '',
        });
        setModalOpen(true);
    }

    function openEditModal(asset: Asset) {
        setEditingId(asset.id);

        setForm({
            code: asset.code,
            name: asset.name,
            category: asset.category,
            type: asset.type,
            brand: asset.brand,
            model: asset.model,
            specification: asset.specification,
            unit: asset.unit,
            responsiblePerson: asset.responsiblePerson,
            locationName: asset.locationName,
            quantity: asset.quantity.toString(),
            condition: asset.condition,
            status:
                asset.status === 'Diproses Maintenance'
                    ? 'Maintenance'
                    : asset.status,
            acquisitionDate: asset.acquisitionDate,
            price: asset.price.toString(),
            fundingSource: asset.fundingSource,
            description: asset.description,
            images: asset.images.map((url, index) => ({
                url,
                name: `Foto aset ${index + 1}`,
            })),
            locationImages: asset.locationImages.map((url, index) => ({
                url,
                name: `Foto lokasi ${index + 1}`,
            })),
        });

        setModalOpen(true);
    }

    function duplicateAsset(asset: Asset) {
        setEditingId(null);
        setDetailAsset(null);
        setForm({
            code: '',
            name: asset.name,
            category: asset.category,
            type: asset.type,
            brand: asset.brand,
            model: asset.model,
            specification: asset.specification,
            unit: asset.unit,
            responsiblePerson: asset.responsiblePerson,
            locationName: '',
            quantity: asset.quantity.toString(),
            condition: asset.condition,
            status:
                asset.status === 'Diproses Maintenance'
                    ? 'Maintenance'
                    : asset.status,
            acquisitionDate: asset.acquisitionDate,
            price: asset.price.toString(),
            fundingSource: asset.fundingSource,
            description: asset.description,
            images: [],
            locationImages: [],
        });
        setModalOpen(true);
    }

    function updateForm<K extends keyof AssetForm>(
        key: K,
        value: AssetForm[K],
    ) {
        setForm((previous) => ({
            ...previous,
            [key]: value,
        }));
    }

    function handleCategoryChange(category: AssetCategory) {
        setForm((previous) => ({
            ...previous,
            category,
        }));
    }

    function appendPhotos(
        key: 'images' | 'locationImages',
        files: FileList | null,
    ) {
        if (!files?.length) return;
        const selected = Array.from(files);
        const valid = selected.filter((file) =>
            ['image/jpeg', 'image/png', 'image/webp'].includes(file.type),
        );
        if (valid.length < selected.length) {
            alert('Pilih file gambar berformat JPG, PNG, atau WEBP.');
        }
        const remaining = MAX_ASSET_PHOTOS - form[key].length;
        const accepted = valid.slice(0, remaining);
        if (accepted.length < valid.length) {
            alert(`Maksimal ${MAX_ASSET_PHOTOS} foto untuk setiap galeri.`);
        }
        if (accepted.some((file) => file.size > 5 * 1024 * 1024)) {
            alert('Setiap foto harus berukuran maksimal 5 MB.');
            return;
        }
        setForm((previous) => ({
            ...previous,
            [key]: [
                ...previous[key],
                ...accepted.map((file) => ({
                    file,
                    name: file.name,
                    url: URL.createObjectURL(file),
                })),
            ],
        }));
    }

    function removePhoto(key: 'images' | 'locationImages', index: number) {
        setForm((previous) => {
            const photo = previous[key][index];
            if (photo?.file) URL.revokeObjectURL(photo.url);
            return {
                ...previous,
                [key]: previous[key].filter((_, photoIndex) => photoIndex !== index),
            };
        });
    }

    async function saveAsset(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving) return;

        if (!form.name.trim()) {
            alert('Nama aset wajib diisi.');
            return;
        }
        const quantity = Number(form.quantity);
        const price = Number(form.price || 0);
        if (!Number.isSafeInteger(quantity) || quantity < 1) {
            alert('Jumlah unit harus bilangan bulat minimal 1.');
            return;
        }
        if (!Number.isFinite(price) || price < 0) {
            alert('Harga perolehan harus berupa angka nol atau lebih.');
            return;
        }

        const payload = new FormData();
        payload.set('code', form.code.trim());
        payload.set('category', form.category);
        payload.set('name', form.name.trim());
        payload.set('locationName', form.locationName.trim());
        payload.set('type', form.type.trim());
        payload.set('brand', form.brand.trim());
        payload.set('model', form.model.trim());
        payload.set('specification', form.specification.trim());
        payload.set('unit', form.unit.trim());
        payload.set('responsiblePerson', form.responsiblePerson.trim());
        payload.set('quantity', form.quantity);
        payload.set('condition', form.condition);
        payload.set('status', form.status);
        payload.set('acquisitionDate', form.acquisitionDate);
        payload.set('price', form.price || '0');
        payload.set('fundingSource', form.fundingSource.trim());
        payload.set('description', form.description.trim());
        payload.set(
            'imageUrls',
            JSON.stringify(form.images.filter((photo) => !photo.file).map((photo) => photo.url)),
        );
        payload.set(
            'locationImageUrls',
            JSON.stringify(form.locationImages.filter((photo) => !photo.file).map((photo) => photo.url)),
        );
        form.images.forEach((photo) => {
            if (photo.file) payload.append('images', photo.file);
        });
        form.locationImages.forEach((photo) => {
            if (photo.file) payload.append('locationImages', photo.file);
        });

        setSaving(true);
        try {
            await managementRequest<{ asset: Asset }>(
                editingId
                    ? `/api/admin/assets/${editingId}`
                    : '/api/admin/assets',
                {
                    method: editingId ? 'PATCH' : 'POST',
                    body: payload,
                },
            );
            await loadAssets();
            setCurrentPage(1);
            closeModal();
        } catch (error: unknown) {
            alert(managementErrorMessage(error));
        } finally {
            setSaving(false);
        }
    }

    async function confirmDelete() {
        if (deleteId === null) return;
        setSaving(true);
        try {
            await managementRequest<{ deleted: boolean }>(
                `/api/admin/assets/${deleteId}`,
                { method: 'DELETE' },
            );
            await loadAssets();
            setDeleteId(null);
            setDetailAsset(null);
        } catch (error: unknown) {
            alert(managementErrorMessage(error));
        } finally {
            setSaving(false);
        }
    }

    async function seedDemoAssets() {
        if (seedingDemo) return;
        setSeedingDemo(true);
        try {
            const result = await managementRequest<{
                created: number;
                total: number;
                alreadySeeded: boolean;
            }>('/api/admin/assets/seed-demo', { method: 'POST' });
            await loadAssets();
            setCurrentPage(1);
            alert(
                result.alreadySeeded
                    ? `${result.total} data dummy sudah tersedia.`
                    : `${result.created} data dummy ditambahkan. Total target: ${result.total}.`,
            );
        } catch (error: unknown) {
            alert(managementErrorMessage(error));
        } finally {
            setSeedingDemo(false);
        }
    }

    function closeModal() {
        for (const photo of [...form.images, ...form.locationImages]) {
            if (photo.file) URL.revokeObjectURL(photo.url);
        }
        setModalOpen(false);
        setEditingId(null);
        setForm(emptyForm);
    }

    function getLocationName(name: string) {
        return name || '-';
    }

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Kelola Data Aset."
                    description="Pantau inventaris barang dan ruangan, status penggunaan, serta kondisi aset fakultas."
                    contextLabel="Inventaris aset"
                    icon="package"
                    statusLabel="Status ketersediaan terpantau"
                    metrics={stats}
                />
                {loadError && (
                    <p
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                    >
                        {loadError}
                    </p>
                )}

                {/* STATISTICS */}
                <DashboardMetricVisibility
                    alignActionsOnMobile
                    mobileToolbarRows
                    actions={
                        <>
                            {isAdmin && (
                                <ClearManagementDataButton
                                    endpoint="/api/admin/assets/clear"
                                    dataLabel="aset"
                                    warning="Data aset juga tampil di Katalog Aset. Pembersihan di sini akan mengosongkan keduanya."
                                    onCleared={() => setAssets([])}
                                    compactOnMobile
                                />
                            )}
                            {isAdmin && process.env.NODE_ENV === 'development' && (
                                <button
                                    type="button"
                                    onClick={seedDemoAssets}
                                    disabled={loading || seedingDemo}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <Icon name="plus" size={16} />
                                    {seedingDemo
                                        ? 'Membuat 17 data...'
                                        : 'Seed 17 Data Dummy'}
                                </button>
                            )}
                            <button
                                type="button"
                                aria-label="Tambah Aset"
                                title="Tambah Aset"
                                onClick={openCreateModal}
                                disabled={loading}
                                className="asset-master-create-button inline-flex items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-600"
                            >
                                <Icon name="plus" size={17} />
                                <span className="asset-master-create-label">
                                    Tambah Aset
                                </span>
                            </button>
                        </>
                    }
                    mobileSecondaryActions={
                        <div className="dashboard-mobile-filter-tools">
                            <ResponsiveIconSelect
                                icon="layers"
                                value={categoryFilter}
                                onChange={(value) => {
                                    setCategoryFilter(value);
                                    setCurrentPage(1);
                                }}
                                ariaLabel="Filter kategori aset"
                                active={categoryFilter !== 'Semua'}
                                className={inputClass}
                                mobileOnly
                            >
                                <option value="Semua">Semua Kategori</option>
                                <option value="Barang">Barang</option>
                                <option value="Ruangan">Ruangan</option>
                            </ResponsiveIconSelect>
                            <div className="flex items-center gap-2">
                                <StatusFilterSelect
                                    value={statusFilter}
                                    onChange={(value) => {
                                        setStatusFilter(value);
                                        setCurrentPage(1);
                                    }}
                                    className={inputClass}
                                    allValue="Semua"
                                    mobileOnly
                                >
                                    <option value="Semua">
                                        Semua Status Ketersediaan
                                    </option>
                                    <option value="Tersedia">Tersedia</option>
                                    <option value="Diproses Peminjam">
                                        {getStatusLabel('Diproses Peminjam')}
                                    </option>
                                    <option value="Dipinjam">Dipinjam</option>
                                    <option value="Diproses Pengembalian">
                                        {getStatusLabel('Diproses Pengembalian')}
                                    </option>
                                    <option value="Maintenance">
                                        {getStatusLabel('Maintenance')}
                                    </option>
                                    <option value="Tidak Aktif">Tidak Aktif</option>
                                </StatusFilterSelect>
                                <AssetStatusHelp compact />
                            </div>
                            <ResponsiveIconSelect
                                icon="map-pin"
                                value={locationFilter}
                                onChange={(value) => {
                                    setLocationFilter(value);
                                    setCurrentPage(1);
                                }}
                                ariaLabel="Filter lokasi aset"
                                active={locationFilter !== 'Semua'}
                                className={inputClass}
                                mobileOnly
                            >
                                <option value="Semua">Semua Lokasi</option>
                                {locations.map((location) => (
                                    <option key={location} value={location}>
                                        {location}
                                    </option>
                                ))}
                            </ResponsiveIconSelect>
                        </div>
                    }
                >
                    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                        {stats.map((stat, index) => (
                            <DashboardMetricCard
                                key={stat.label}
                                label={stat.label}
                                value={stat.value}
                                icon={stat.icon}
                                index={index}
                            />
                        ))}
                    </div>
                </DashboardMetricVisibility>

                {/* MAIN TABLE */}
                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                    <div className="flex flex-col gap-4 border-b border-neutral-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="font-bold text-neutral-900">
                                Daftar Inventaris
                            </h2>
                            <p className="mt-1 text-xs text-neutral-500">
                                Informasi seluruh aset terdaftar.
                            </p>
                        </div>

                        <div className="asset-master-filter-bar flex flex-col gap-2 sm:flex-row sm:items-center">
                            <div className="asset-master-filter-search relative w-full sm:w-72 sm:max-w-xs">
                                <span className="absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400">
                                    <Icon name="search" size={16} />
                                </span>

                                <input
                                    value={search}
                                    onChange={(event) => {
                                        setSearch(event.target.value);
                                        setCurrentPage(1);
                                    }}
                                    placeholder="Cari kode, nama, atau lokasi aset..."
                                    className={`${inputClass} h-10 w-full pl-9`}
                                />
                            </div>

                            <div className="flex items-center gap-2">
                                <FilterModal
                                    title="Filter Data Aset"
                                    activeCount={
                                        (categoryFilter !== 'Semua' ? 1 : 0) +
                                        (statusFilter !== 'Semua' ? 1 : 0) +
                                        (locationFilter !== 'Semua' ? 1 : 0)
                                    }
                                    onReset={() => {
                                        setCategoryFilter('Semua');
                                        setStatusFilter('Semua');
                                        setLocationFilter('Semua');
                                        setCurrentPage(1);
                                    }}
                                >
                                    <div className="space-y-4">
                                        <div>
                                            <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                                                Kategori Aset
                                            </label>
                                            <select
                                                value={categoryFilter}
                                                onChange={(event) => {
                                                    setCategoryFilter(
                                                        event.target.value,
                                                    );
                                                    setCurrentPage(1);
                                                }}
                                                aria-label="Filter kategori aset"
                                                className={inputClass}
                                            >
                                                <option value="Semua">
                                                    Semua Kategori
                                                </option>
                                                <option value="Barang">
                                                    Barang
                                                </option>
                                                <option value="Ruangan">
                                                    Ruangan
                                                </option>
                                            </select>
                                        </div>
                                        <div>
                                            <div className="mb-1.5 flex items-center justify-between">
                                                <label className="text-xs font-semibold text-neutral-700">
                                                    Status Ketersediaan
                                                </label>
                                                <AssetStatusHelp compact />
                                            </div>
                                            <StatusFilterSelect
                                                value={statusFilter}
                                                onChange={(value) => {
                                                    setStatusFilter(value);
                                                    setCurrentPage(1);
                                                }}
                                                className={inputClass}
                                                allValue="Semua"
                                            >
                                                <option value="Semua">
                                                    Semua Status Ketersediaan
                                                </option>
                                                <option value="Tersedia">
                                                    Tersedia
                                                </option>
                                                <option value="Diproses Peminjam">
                                                    {getStatusLabel(
                                                        'Diproses Peminjam',
                                                    )}
                                                </option>
                                                <option value="Dipinjam">
                                                    Dipinjam
                                                </option>
                                                <option value="Diproses Pengembalian">
                                                    {getStatusLabel(
                                                        'Diproses Pengembalian',
                                                    )}
                                                </option>
                                                <option value="Maintenance">
                                                    {getStatusLabel(
                                                        'Maintenance',
                                                    )}
                                                </option>
                                                <option value="Tidak Aktif">
                                                    Tidak Aktif
                                                </option>
                                            </StatusFilterSelect>
                                        </div>
                                        <div>
                                            <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                                                Lokasi Aset
                                            </label>
                                            <select
                                                value={locationFilter}
                                                onChange={(event) => {
                                                    setLocationFilter(
                                                        event.target.value,
                                                    );
                                                    setCurrentPage(1);
                                                }}
                                                aria-label="Filter lokasi aset"
                                                className={inputClass}
                                            >
                                                <option value="Semua">
                                                    Semua Lokasi
                                                </option>
                                                {locations.map((location) => (
                                                    <option
                                                        key={location}
                                                        value={location}
                                                    >
                                                        {location}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </FilterModal>
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end gap-1 border-b border-neutral-100 px-4 py-3">
                        {(['table', 'card'] as const).map((mode) => (
                            <button
                                key={mode}
                                type="button"
                                onClick={() => setViewMode(mode)}
                                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                    viewMode === mode
                                        ? 'bg-neutral-950 text-white'
                                        : 'text-neutral-500 hover:bg-neutral-100'
                                }`}
                            >
                                <Icon
                                    name={mode === 'table' ? 'list-checks' : 'layers'}
                                    size={14}
                                />
                                {mode === 'table'
                                    ? 'Tampilan Tabel'
                                    : 'Tampilan Kartu'}
                            </button>
                        ))}
                    </div>

                    {viewMode === 'card' ? (
                        <div
                            className={`grid gap-5 p-5 ${getAdaptiveAssetGridClass(paginatedAssets.length)}`}
                        >
                            {paginatedAssets.map((asset) => (
                                <button
                                    key={asset.id}
                                    type="button"
                                    onClick={() => setDetailAsset(asset)}
                                    className={`mobile-compact-card group overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left transition duration-200 hover:-translate-y-1 hover:border-neutral-400 hover:shadow-lg ${getAdaptiveAssetCardClass(paginatedAssets.length)}`}
                                >
                                    <div className="mobile-compact-card-image relative h-56 overflow-hidden bg-neutral-100">
                                        <FallbackImage
                                            src={asset.images[0]}
                                            fallback="asset"
                                            alt={asset.name}
                                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                        />
                                        <div className="absolute right-3 top-3 flex max-w-[75%] flex-col items-end gap-1">
                                            {assetStatusItems(asset).map(
                                                ({ status, quantity }) => (
                                                    <StatusBadge
                                                        key={status}
                                                        status={status}
                                                        iconOnlyOnMobile
                                                        className="max-w-full"
                                                    >
                                                        {`${getStatusLabel(status)} (${quantity})`}
                                                    </StatusBadge>
                                                ),
                                            )}
                                        </div>
                                        {asset.images.length > 1 && (
                                            <div className="absolute bottom-3 right-3 rounded-lg bg-black/60 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur">
                                                +{asset.images.length - 1} foto
                                            </div>
                                        )}
                                    </div>
                                    <div className="mobile-compact-card-content space-y-3 p-5">
                                        <div>
                                            <p className="text-[11px] font-medium tracking-wide text-neutral-400">
                                                {asset.code}
                                            </p>
                                            <h3 className="mt-1 line-clamp-1 text-base font-bold text-neutral-900">
                                                {asset.name}
                                            </h3>
                                        </div>
                                        <div className="grid grid-cols-2 gap-3 border-y border-neutral-100 py-3">
                                            <div>
                                                <p className="text-[11px] text-neutral-400">
                                                    Jumlah
                                                </p>
                                                <p className="mt-1 text-sm font-semibold text-neutral-800">
                                                    {asset.availableQuantity ??
                                                        asset.quantity}{' '}
                                                    tersedia
                                                </p>
                                                <p className="text-[11px] text-neutral-500">
                                                    dari {asset.quantity} total
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-[11px] text-neutral-400">
                                                    Kondisi
                                                </p>
                                                <StatusBadge
                                                    status={asset.condition}
                                                    className="mt-1"
                                                />
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="text-[11px] text-neutral-400">
                                                    Lokasi
                                                </p>
                                                <p className="mt-1 truncate text-xs font-medium text-neutral-700">
                                                    {getLocationName(asset.locationName)}
                                                </p>
                                            </div>
                                        </div>
                                        <p className="truncate text-xs text-neutral-500">
                                            {[asset.type, asset.brand, asset.model]
                                                .filter(Boolean)
                                                .join(' · ') || 'Detail belum diisi'}
                                        </p>
                                        <p className="truncate text-xs text-neutral-500">
                                            {asset.responsiblePerson
                                                ? `Penanggung jawab: ${asset.responsiblePerson}`
                                                : 'Penanggung jawab belum diisi'}
                                        </p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    ) : (
                    <div className="overflow-x-auto">
                        <table className="dashboard-table-sticky-actions w-full min-w-[2600px] text-left text-sm">
                            <thead className="bg-neutral-50 text-xs text-neutral-500">
                                <tr>
                                    <th className="px-5 py-4 font-semibold">
                                        Aset
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Kategori
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Lokasi
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Detail Aset
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Jumlah
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Kondisi
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Status Ketersediaan
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Tanggal Perolehan
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Harga
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Sumber Dana
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Deskripsi Aset
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Dibuat
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Diperbarui
                                    </th>
                                    <th className="dashboard-table-action-cell dashboard-table-action-header px-5 py-4 text-right font-semibold">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-neutral-100">
                                {paginatedAssets.map((asset) => (
                                    <tr
                                        key={asset.id}
                                        className="transition hover:bg-neutral-50/70"
                                    >
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (asset.images[0]) {
                                                            setImagePreview({
                                                                images: asset.images,
                                                                index: 0,
                                                                entityName: asset.name,
                                                            });
                                                        }
                                                    }}
                                                    className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100"
                                                    title="Lihat gambar aset"
                                                >
                                                    <FallbackImage
                                                        src={asset.images[0]}
                                                        fallback="asset"
                                                        alt={asset.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                </button>

                                                <div>
                                                    <p className="font-semibold text-neutral-900">
                                                        {asset.name}
                                                    </p>

                                                    <p className="mt-1 text-[10px] text-neutral-400">
                                                        ID: {asset.id}
                                                    </p>
                                                    <p className="mt-1 text-xs text-neutral-400">
                                                        {asset.code}
                                                    </p>

                                                    {asset.images.length > 0 && (
                                                        <p className="mt-1 text-[10px] text-neutral-400">
                                                            {asset.images.length} gambar
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </td>

                                        <td className="px-5 py-4">
                                            <AssetClassificationBadge
                                                value={asset.category}
                                            />
                                        </td>

                                        <td className="max-w-[300px] whitespace-pre-wrap break-words px-5 py-4 text-xs leading-5 text-neutral-600">
                                            <div className="space-y-1">
                                                <p className="font-semibold text-neutral-800">
                                                    {asset.locationName || '-'}
                                                </p>
                                                <button
                                                    type="button"
                                                    disabled={!asset.locationImages.length}
                                                    onClick={() => {
                                                        if (asset.locationImages.length) {
                                                            setImagePreview({
                                                                images: asset.locationImages,
                                                                index: 0,
                                                                entityName: asset.locationName,
                                                            });
                                                        }
                                                    }}
                                                    className="inline-flex items-center gap-1 rounded-lg bg-neutral-100 px-2 py-1 text-[11px] font-medium text-neutral-600 disabled:cursor-default"
                                                >
                                                    <Icon name="image" size={12} />
                                                    {asset.locationImages.length} foto lokasi
                                                </button>
                                            </div>
                                        </td>

                                        <td className="max-w-[480px] whitespace-pre-wrap break-words px-5 py-4 text-xs leading-5 text-neutral-600">
                                            <div className="space-y-1">
                                                <p>Jenis / Tipe: {asset.type || '-'}</p>
                                                <p>Merek: {asset.brand || '-'} · Model: {asset.model || '-'}</p>
                                                <p>Satuan: {asset.unit || '-'}</p>
                                                <p>Penanggung jawab: {asset.responsiblePerson || '-'}</p>
                                                <p>Spesifikasi: {asset.specification || '-'}</p>
                                            </div>
                                        </td>

                                        <td className="px-5 py-4 text-neutral-700">
                                            <p className="font-semibold">
                                                {asset.availableQuantity ??
                                                    asset.quantity}{' '}
                                                tersedia
                                            </p>
                                            <p className="text-xs text-neutral-500">
                                                {asset.quantity} total
                                            </p>
                                        </td>

                                        <td className="px-5 py-4">
                                            <StatusBadge status={asset.condition} />
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className="flex flex-col items-start gap-1">
                                                {assetStatusItems(asset).map(
                                                    ({ status, quantity }) => (
                                                        <StatusBadge
                                                            key={status}
                                                            status={status}
                                                            className="text-[10px]"
                                                        >
                                                            {`${getStatusLabel(status)} (${quantity})`}
                                                        </StatusBadge>
                                                    ),
                                                )}
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-xs text-neutral-600">
                                            {formatDate(asset.acquisitionDate)}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-xs text-neutral-600">
                                            {formatCurrency(asset.price)}
                                        </td>

                                        <td className="whitespace-pre-wrap px-5 py-4 text-xs text-neutral-600">
                                            {asset.fundingSource || '-'}
                                        </td>

                                        <td className="max-w-[300px] whitespace-pre-wrap break-words px-5 py-4 text-xs leading-5 text-neutral-600">
                                            {asset.description || '-'}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-xs text-neutral-600">
                                            {asset.createdAt || '-'}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-xs text-neutral-600">
                                            {asset.updatedAt || '-'}
                                        </td>

                                        <td className="dashboard-table-action-cell px-5 py-4">
                                            <div className="flex flex-wrap justify-end gap-1.5">
                                                <CrudActionButton
                                                    label="Duplikat"
                                                    icon="copy"
                                                    tone="duplicate"
                                                    onClick={() =>
                                                        duplicateAsset(asset)
                                                    }
                                                />
                                                <CrudActionButton
                                                    label="Detail"
                                                    icon="eye"
                                                    tone="info"
                                                    onClick={() =>
                                                        setDetailAsset(asset)
                                                    }
                                                />
                                                <CrudActionButton
                                                    label="Edit"
                                                    icon="pencil"
                                                    tone="warning"
                                                    onClick={() =>
                                                        openEditModal(asset)
                                                    }
                                                />
                                                <CrudActionButton
                                                    label="Hapus"
                                                    icon="trash-2"
                                                    tone="danger"
                                                    disabled={
                                                        asset.status !==
                                                            'Tersedia' ||
                                                        (asset.availableQuantity ??
                                                            asset.quantity) !==
                                                            asset.quantity
                                                    }
                                                    disabledReason="Aset hanya dapat dihapus jika semua unit tersedia."
                                                    onClick={() =>
                                                        setDeleteId(asset.id)
                                                    }
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                ))}

                                {paginatedAssets.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={14}
                                            className="px-5 py-14 text-center"
                                        >
                                            <Icon
                                                name="package"
                                                size={30}
                                                className="mx-auto mb-3 text-neutral-300"
                                            />

                                            <p className="font-semibold text-neutral-700">
                                                {loading
                                                    ? 'Memuat data aset...'
                                                    : 'Aset tidak ditemukan'}
                                            </p>

                                            {!loading && (
                                                <p className="mt-1 text-xs text-neutral-400">
                                                    Ubah kata kunci atau filter pencarian.
                                                </p>
                                            )}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    )}

                    {/* PAGINATION */}
                    <div className="flex flex-col gap-3 border-t border-neutral-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-neutral-500">
                            Menampilkan{' '}
                            {filteredAssets.length > 0
                                ? (safeCurrentPage - 1) * PER_PAGE + 1
                                : 0}{' '}
                            -{' '}
                            {Math.min(
                                safeCurrentPage * PER_PAGE,
                                filteredAssets.length,
                            )}{' '}
                            dari {filteredAssets.length} aset
                        </p>

                        <Pagination
                            page={safeCurrentPage}
                            totalPages={totalPages}
                            onChange={setCurrentPage}
                        />
                    </div>
                </section>

                <p className="text-xs text-neutral-400">
                    Unggah beberapa foto aset dan foto lokasi penyimpanannya.
                </p>
            </div>

            {/* CREATE / EDIT MODAL */}
            {modalOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeModal();
                        }
                    }}
                >
                    <form
                        onSubmit={saveAsset}
                        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4 sm:px-7">
                            <div>
                                <h2 className="text-lg font-bold text-neutral-950">
                                    {editingId !== null
                                        ? 'Edit Data Aset'
                                        : 'Tambah Aset Baru'}
                                </h2>

                                <p className="mt-1 text-xs text-neutral-500">
                                    Lengkapi informasi aset fakultas.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeModal}
                                aria-label="Tutup formulir aset"
                                className="rounded-xl p-2 text-neutral-500 hover:bg-neutral-100"
                            >
                                <Icon name="x" size={20} />
                            </button>
                        </div>

                        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-7">
                            {/* CATEGORY */}
                            <section className="space-y-3">
                                <div>
                                    <h3 className="text-sm font-bold text-neutral-900">
                                        Kategori Aset
                                    </h3>

                                    <p className="mt-1 text-xs text-neutral-500">
                                        Tentukan jenis aset yang akan didaftarkan.
                                    </p>
                                </div>

                                <div className="asset-create-category-grid grid grid-cols-2 gap-3">
                                    {(['Barang', 'Ruangan'] as AssetCategory[]).map(
                                        (category) => (
                                            <button
                                                key={category}
                                                type="button"
                                                aria-pressed={
                                                    form.category === category
                                                }
                                                onClick={() =>
                                                    handleCategoryChange(category)
                                                }
                                                className={`asset-create-category-option flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                                                    form.category === category
                                                        ? 'border-neutral-950 bg-neutral-50 ring-1 ring-neutral-950'
                                                        : 'border-neutral-200 hover:border-neutral-400'
                                                }`}
                                            >
                                                <span className="asset-create-category-icon flex h-10 w-10 items-center justify-center rounded-xl bg-white text-neutral-600 shadow-sm">
                                                    <Icon
                                                        name={
                                                            category === 'Barang'
                                                                ? 'package'
                                                                : 'building-2'
                                                        }
                                                        size={20}
                                                    />
                                                </span>

                                                <span className="asset-create-category-copy">
                                                    <span className="block text-sm font-semibold text-neutral-900">
                                                        {category}
                                                    </span>

                                                    <span className="mt-1 block text-[11px] text-neutral-500">
                                                        {category === 'Barang'
                                                            ? 'Aset berupa benda'
                                                            : 'Aset berupa ruangan'}
                                                    </span>
                                                </span>
                                            </button>
                                        ),
                                    )}
                                </div>
                            </section>

                            {/* ASSET DETAILS */}
                            <section className="space-y-4">
                                <h3 className="border-b border-neutral-100 pb-3 text-sm font-bold text-neutral-900">
                                    Informasi Aset
                                </h3>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field label="Nama Aset" required>
                                        <input
                                            required
                                            value={form.name}
                                            onChange={(event) =>
                                                updateForm('name', event.target.value)
                                            }
                                            className={inputClass}
                                            placeholder="Masukkan nama aset"
                                        />
                                    </Field>
                                    <Field label="Lokasi">
                                        <input
                                            value={form.locationName}
                                            onChange={(event) =>
                                                updateForm('locationName', event.target.value)
                                            }
                                            className={inputClass}
                                            placeholder="Masukkan lokasi penyimpanan aset"
                                        />
                                    </Field>
                                    <Field label="Jenis / Tipe">
                                        <input value={form.type} onChange={(event) => updateForm('type', event.target.value)} className={inputClass} />
                                    </Field>
                                    <Field label="Merek">
                                        <input value={form.brand} onChange={(event) => updateForm('brand', event.target.value)} className={inputClass} />
                                    </Field>
                                    <Field label="Model">
                                        <input value={form.model} onChange={(event) => updateForm('model', event.target.value)} className={inputClass} />
                                    </Field>
                                    <Field label="Satuan">
                                        <select
                                            value={form.unit}
                                            onChange={(event) =>
                                                updateForm('unit', event.target.value)
                                            }
                                            className={inputClass}
                                        >
                                            <option value="">Pilih satuan</option>
                                            {unitOptions.map((option) => (
                                                <option key={option} value={option}>
                                                    {option}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>
                                    <Field label="Penanggung Jawab">
                                        <input value={form.responsiblePerson} onChange={(event) => updateForm('responsiblePerson', event.target.value)} className={inputClass} />
                                    </Field>
                                    <Field label="Spesifikasi">
                                        <textarea value={form.specification} onChange={(event) => updateForm('specification', event.target.value)} className={inputClass} rows={3} />
                                    </Field>
                                </div>
                            </section>

                            {/* ASSET INFORMATION */}
                            <section className="space-y-4">
                                <h3 className="border-b border-neutral-100 pb-3 text-sm font-bold text-neutral-900">
                                    Informasi Aset
                                </h3>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field label="Kode Aset">
                                        <input value={form.code} className={inputClass} placeholder="Dibuat otomatis saat disimpan" readOnly />
                                    </Field>
                                    <div className="space-y-5 sm:col-span-2">
                                        <PhotoGalleryField
                                            id="asset-photo-files"
                                            label="Foto Aset"
                                            photos={form.images}
                                            onFiles={(files) =>
                                                appendPhotos('images', files)
                                            }
                                            onRemove={(index) =>
                                                removePhoto('images', index)
                                            }
                                        />
                                        <PhotoGalleryField
                                            id="asset-location-photo-files"
                                            label="Foto Lokasi Penyimpanan"
                                            photos={form.locationImages}
                                            onFiles={(files) =>
                                                appendPhotos('locationImages', files)
                                            }
                                            onRemove={(index) =>
                                                removePhoto('locationImages', index)
                                            }
                                        />
                                    </div>

                                    <Field label="Jumlah Unit">
                                        <input
                                            type="number"
                                            min="1"
                                            required
                                            value={form.quantity}
                                            onChange={(event) =>
                                                updateForm(
                                                    'quantity',
                                                    event.target.value,
                                                )
                                            }
                                            className={inputClass}
                                        />
                                    </Field>

                                    <Field label="Tanggal Perolehan">
                                        <input
                                            type="date"
                                            value={form.acquisitionDate}
                                            onChange={(event) =>
                                                updateForm(
                                                    'acquisitionDate',
                                                    event.target.value,
                                                )
                                            }
                                            className={inputClass}
                                        />
                                    </Field>

                                    <Field label="Kondisi Aset">
                                        <select
                                            value={form.condition}
                                            onChange={(event) =>
                                                updateForm(
                                                    'condition',
                                                    event.target.value as AssetCondition,
                                                )
                                            }
                                            className={inputClass}
                                        >
                                            <option>Baik</option>
                                            <option>Rusak Ringan</option>
                                            <option>Rusak Berat</option>
                                        </select>
                                    </Field>

                                    <Field label="Status Ketersediaan">
                                        <StatusSelect
                                            value={form.status}
                                            onChange={(value) => updateForm('status', value as AssetStatus)}
                                            className={inputClass}
                                        >
                                            <option value="Tersedia">Tersedia</option>
                                            <option value="Diproses Peminjam">
                                                {getStatusLabel('Diproses Peminjam')}
                                            </option>
                                            <option value="Dipinjam">Dipinjam</option>
                                            <option value="Diproses Pengembalian">
                                                {getStatusLabel('Diproses Pengembalian')}
                                            </option>
                                            <option value="Maintenance">
                                                {getStatusLabel('Maintenance')}
                                            </option>
                                            <option value="Tidak Aktif">Tidak Aktif</option>
                                        </StatusSelect>
                                    </Field>

                                    <Field label="Harga Perolehan (Rp)">
                                        <input
                                            type="number"
                                            min="0"
                                            value={form.price}
                                            onChange={(event) =>
                                                updateForm(
                                                    'price',
                                                    event.target.value,
                                                )
                                            }
                                            className={inputClass}
                                            placeholder="Contoh: 5000000"
                                        />
                                    </Field>

                                    <Field label="Sumber Dana">
                                        <select
                                            value={form.fundingSource}
                                            onChange={(event) =>
                                                updateForm(
                                                    'fundingSource',
                                                    event.target.value,
                                                )
                                            }
                                            className={inputClass}
                                        >
                                            <option>APBN</option>
                                            <option>APBD</option>
                                            <option>Hibah</option>
                                            <option>Mandiri</option>
                                            <option>Lainnya</option>
                                        </select>
                                    </Field>
                                </div>

                                <Field label="Deskripsi / Keterangan">
                                    <textarea
                                        rows={3}
                                        value={form.description}
                                        onChange={(event) =>
                                            updateForm(
                                                'description',
                                                event.target.value,
                                            )
                                        }
                                        className={inputClass}
                                        placeholder="Tambahkan informasi aset..."
                                    />
                                </Field>
                            </section>

                        </div>

                        <div className="flex flex-col-reverse gap-2 border-t border-neutral-100 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
                            <button
                                type="button"
                                onClick={closeModal}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 px-5 py-3 text-sm font-semibold text-neutral-600 hover:bg-neutral-50"
                            >
                                <Icon name="x" size={16} />
                                Batal
                            </button>

                            <button
                                type="submit"
                                disabled={saving}
                                className={`inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white ${
                                    editingId !== null
                                        ? 'bg-neutral-950 hover:bg-neutral-800'
                                        : 'bg-primary-500 hover:bg-primary-600'
                                } disabled:cursor-not-allowed disabled:opacity-60`}
                            >
                                <Icon
                                    name={saving ? 'refresh-cw' : 'save'}
                                    size={16}
                                    className={saving ? 'animate-spin' : ''}
                                />
                                {saving
                                    ? 'Menyimpan...'
                                    : editingId !== null
                                      ? 'Simpan Perubahan'
                                      : 'Simpan Aset'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* DETAIL MODAL */}
            {detailAsset && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setDetailAsset(null);
                        }
                    }}
                >
                    <div className="mobile-standard-detail-dialog flex max-h-[92vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                        <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-5">
                            <div>
                                <h2 className="font-bold text-neutral-950">
                                    Detail Aset
                                </h2>

                                <p className="mt-1 text-xs text-neutral-500">
                                    {detailAsset.code}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setDetailAsset(null)}
                                aria-label="Tutup detail aset"
                                className="rounded-xl p-2 hover:bg-neutral-100"
                            >
                                <Icon name="x" size={19} />
                            </button>
                        </div>

                        <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-6 lg:grid-cols-2">
                            <div className="space-y-4">
                                <ModalImageGallery
                                    key={`${detailAsset.id}-asset`}
                                    images={detailAsset.images}
                                    label="Foto aset"
                                    altText={detailAsset.name}
                                />
                            </div>

                            <div className="space-y-5">
                            <div>
                                <p className="text-xs text-neutral-500">
                                    Nama Aset
                                </p>

                                <h3 className="mt-1 text-xl font-bold text-neutral-950">
                                    {detailAsset.name}
                                </h3>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-[11px] text-neutral-500">
                                        Kategori
                                    </p>
                                    <AssetClassificationBadge
                                        value={detailAsset.category}
                                        className="mt-1"
                                    />
                                </div>
                                <div className="rounded-xl bg-neutral-50 p-3">
                                    <p className="text-[11px] text-neutral-500">
                                        Jumlah
                                    </p>
                                    <p className="mt-1 text-sm font-semibold text-neutral-800">
                                        {detailAsset.availableQuantity ??
                                            detailAsset.quantity}{' '}
                                        tersedia
                                    </p>
                                    <p className="text-[11px] text-neutral-500">
                                        dari {detailAsset.quantity} total
                                    </p>
                                </div>
                                <div className="rounded-xl bg-neutral-50 p-3">
                                    <p className="text-[11px] text-neutral-500">
                                        Kondisi
                                    </p>
                                    <StatusBadge
                                        status={detailAsset.condition}
                                        className="mt-1"
                                    />
                                </div>
                            </div>

                            <div>
                                <p className="text-xs text-neutral-500">
                                    Deskripsi
                                </p>

                                <p className="mt-1 text-sm leading-6 text-neutral-700">
                                    {detailAsset.description ||
                                        'Tidak ada deskripsi.'}
                                </p>
                            </div>

                            <section className="rounded-xl border border-neutral-200 bg-white p-4">
                                <h4 className="text-sm font-semibold text-neutral-900">
                                    Informasi Aset
                                </h4>
                                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                                    {[
                                        ['Lokasi', detailAsset.locationName],
                                        ['Jenis / Tipe', detailAsset.type],
                                        ['Merek', detailAsset.brand],
                                        ['Model', detailAsset.model],
                                        ['Satuan', detailAsset.unit],
                                        ['Penanggung Jawab', detailAsset.responsiblePerson],
                                        ['Spesifikasi', detailAsset.specification],
                                    ].map(([label, value]) => (
                                        <div key={label}>
                                            <dt className="text-[11px] text-neutral-500">{label}</dt>
                                            <dd className="mt-1 break-words text-sm font-medium text-neutral-800">
                                                {value || '-'}
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                            </section>

                            <details className="group rounded-xl border border-neutral-200 bg-white">
                                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-50 [&::-webkit-details-marker]:hidden">
                                    <span>
                                        <span className="group-open:hidden">
                                            Lihat data lokasi
                                        </span>
                                        <span className="hidden group-open:inline">
                                            Sembunyikan data lokasi
                                        </span>
                                    </span>
                                    <Icon
                                        name="chevron-down"
                                        size={17}
                                        className="shrink-0 text-neutral-500 transition-transform group-open:rotate-180"
                                    />
                                </summary>
                                <div className="space-y-4 border-t border-neutral-100 p-4">
                                    {detailAsset.locationImages.length ? (
                                        <ModalImageGallery
                                            key={`${detailAsset.id}-location`}
                                            images={detailAsset.locationImages}
                                            label="Foto lokasi"
                                            altText={detailAsset.locationName}
                                        />
                                    ) : null}
                                    <p className="text-sm font-medium text-neutral-800">
                                        {detailAsset.locationName || 'Lokasi belum diisi.'}
                                    </p>
                                </div>
                            </details>

                            <details className="group rounded-xl border border-neutral-200 bg-white">
                                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-50 [&::-webkit-details-marker]:hidden">
                                    <span>
                                        <span className="group-open:hidden">
                                            Lihat informasi pengadaan dan kode QR
                                        </span>
                                        <span className="hidden group-open:inline">
                                            Sembunyikan informasi pengadaan dan kode QR
                                        </span>
                                    </span>
                                    <Icon
                                        name="chevron-down"
                                        size={17}
                                        className="shrink-0 text-neutral-500 transition-transform group-open:rotate-180"
                                    />
                                </summary>
                                <div className="space-y-4 border-t border-neutral-100 p-4">
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        {[
                                            [
                                                'Status ketersediaan',
                                                detailAsset.availabilityStatus ??
                                                    detailAsset.status,
                                            ],
                                            ['Perolehan', formatDate(detailAsset.acquisitionDate)],
                                            ['Harga', formatCurrency(detailAsset.price)],
                                            ['Sumber dana', detailAsset.fundingSource],
                                        ].map(([label, value]) => (
                                            <div key={label}>
                                                <p className="text-[11px] text-neutral-500">
                                                    {label}
                                                </p>
                                                <p className="mt-1 break-words text-sm font-medium text-neutral-800">
                                                    {label === 'Status ketersediaan' ? (
                                                        <StatusBadge status={value} />
                                                    ) : (
                                                        value || '-'
                                                    )}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {assetStatusItems(detailAsset).map(
                                            ({ status, quantity }) => (
                                                <StatusBadge
                                                    key={status}
                                                    status={status}
                                                    className="text-[10px]"
                                                >
                                                    {`${getStatusLabel(status)} (${quantity})`}
                                                </StatusBadge>
                                            ),
                                        )}
                                    </div>
                                    <AssetQrCode
                                        code={detailAsset.code}
                                        units={detailAsset.units}
                                    />
                                </div>
                            </details>

                            {hasMaintenanceStatus(detailAsset) && (
                                <details className="group rounded-xl border border-neutral-200 bg-white">
                                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-50 [&::-webkit-details-marker]:hidden">
                                        <span>
                                            <span className="group-open:hidden">
                                                Lihat detail pemeliharaan
                                            </span>
                                            <span className="hidden group-open:inline">
                                                Sembunyikan detail pemeliharaan
                                            </span>
                                        </span>
                                        <Icon
                                            name="chevron-down"
                                            size={17}
                                            className="shrink-0 text-neutral-500 transition-transform group-open:rotate-180"
                                        />
                                    </summary>
                                    <div className="border-t border-neutral-100 p-4">
                                        <MaintenanceDetails
                                            complaint={
                                                maintenanceComplaint ??
                                                undefined
                                            }
                                            isLoading={maintenanceLoading}
                                            error={
                                                maintenanceError || undefined
                                            }
                                            onRetry={() =>
                                                setMaintenanceReloadKey(
                                                    (current) => current + 1,
                                                )
                                            }
                                        />
                                    </div>
                                </details>
                            )}

                            </div>
                        </div>

                        <div className="flex shrink-0 flex-col gap-2 border-t border-neutral-100 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                            {isBorrower &&
                                detailAsset.status !== 'Tidak Aktif' &&
                                (detailAsset.availableQuantity ?? 0) > 0 && (
                                    <a
                                        href={`/dashboard/peminjaman?assetId=${encodeURIComponent(detailAsset.id)}`}
                                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-primary-600 bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700"
                                    >
                                        <Icon name="clipboard-list" size={16} />
                                        Ajukan Peminjaman
                                    </a>
                                )}
                            <button
                                type="button"
                                onClick={() => {
                                    const asset = detailAsset;
                                    setDetailAsset(null);
                                    openEditModal(asset);
                                }}
                                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100"
                            >
                                <Icon name="pencil" size={15} />
                                Edit Aset
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <ImagePreviewModal
                preview={imagePreview}
                heading="Preview Foto Aset"
                onClose={() => setImagePreview(null)}
                onIndexChange={(index) =>
                    setImagePreview((current) =>
                        current ? { ...current, index } : current,
                    )
                }
            />

            {/* DELETE CONFIRMATION */}
            <ConfirmDeleteDialog
                open={deleteId !== null}
                title="Hapus aset?"
                description="Data aset akan dihapus dari daftar. Tindakan ini tidak dapat dibatalkan."
                onCancel={() => setDeleteId(null)}
                onConfirm={() => void confirmDelete()}
                loading={saving}
            />
        </DashboardLayout>
    );
}
