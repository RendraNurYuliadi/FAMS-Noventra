import type { Asset, PublicMaintenanceSummary } from '../data/landing';

export type CatalogResponseAsset = {
    id: string;
    code: string;
    name: string;
    category: string;
    quantity: number;
    condition: string;
    status: string;
    statusBreakdown?: Asset['statusBreakdown'];
    units?: Asset['units'];
    createdAt: string;
    acquisitionDate: string;
    price: number;
    fundingSource: string;
    locationName?: string;
    locationImages?: string[];
    type?: string;
    brand?: string;
    model?: string;
    specification?: string;
    unit?: string;
    responsiblePerson?: string;
    description: string;
    images: string[];
    borrowingProgress?: Asset['borrowingProgress'];
    publicMaintenance?: PublicMaintenanceSummary | null;
};

export type PublicCatalogResponse = {
    assets: CatalogResponseAsset[];
    summary: {
        totalBorrowings: number;
        pendingApprovals: number;
        pendingDamageReports: number;
    };
};

export function mapLandingAsset(
    asset: CatalogResponseAsset,
    index: number,
): Asset {
    return {
        id: index + 1,
        borrowingAssetId: asset.id,
        name: asset.name,
        category: asset.category,
        quantity: asset.quantity,
        location: asset.locationName || 'Lokasi belum diatur',
        status: asset.status,
        statusBreakdown: asset.statusBreakdown,
        units: asset.units,
        condition: asset.condition,
        createdAt: asset.createdAt,
        acquisitionDate: asset.acquisitionDate,
        price: asset.price,
        fundingSource: asset.fundingSource,
        description: asset.description || 'Belum ada keterangan.',
        image: asset.images[0] || '',
        code: asset.code,
        images: asset.images,
        locationImages: asset.locationImages ?? [],
        type: asset.type ?? '',
        brand: asset.brand ?? '',
        model: asset.model ?? '',
        specification: asset.specification ?? '',
        unit: asset.unit ?? '',
        responsiblePerson: asset.responsiblePerson ?? '',
        borrowingProgress: asset.borrowingProgress,
        publicMaintenance: asset.publicMaintenance,
    };
}
