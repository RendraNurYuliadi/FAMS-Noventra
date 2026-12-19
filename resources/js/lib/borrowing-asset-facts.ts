export type BorrowingAssetFactsInput = {
    assetTypeName?: string;
    brand?: string;
    model?: string;
    specification?: string;
    unit?: string;
    totalQuantity?: number;
    availableQuantity: number;
    responsiblePerson?: string;
    status?: string;
    acquisitionDate?: string;
    price?: number;
    fundingSource?: string;
    locationName?: string;
    location: string;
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

export function getBorrowingAssetFacts(asset: BorrowingAssetFactsInput) {
    const source = asset.source;
    const formatValue = (value: string | number | undefined | null) =>
        typeof value === 'number'
            ? value.toLocaleString('id-ID')
            : value?.trim() ?? '';
    const formatPrice = (value: number | undefined) =>
        typeof value === 'number'
            ? new Intl.NumberFormat('id-ID', {
                  style: 'currency',
                  currency: 'IDR',
                  maximumFractionDigits: 0,
              }).format(value)
            : '';

    const facts: [string, string | number | undefined][] = [
        ['Jenis / tipe', asset.assetTypeName ?? source?.kind ?? source?.type],
        ['Merek', asset.brand ?? source?.brand],
        ['Model', asset.model ?? source?.model],
        ['Spesifikasi', asset.specification ?? source?.specification],
        ['Satuan', asset.unit ?? source?.unit],
        ['Total jumlah', asset.totalQuantity ?? asset.availableQuantity],
        [
            'Penanggung jawab aset',
            asset.responsiblePerson ?? source?.responsiblePerson,
        ],
        ['Status aset', asset.status ?? source?.status],
        ['Tanggal perolehan', asset.acquisitionDate],
        ['Harga perolehan', formatPrice(asset.price)],
        ['Sumber dana', asset.fundingSource],
        ['Lokasi', asset.locationName ?? asset.location],
    ];

    return facts
        .map(([label, value]) => ({
            label,
            value: formatValue(value),
        }))
        .filter((fact) => fact.value.length > 0);
}
