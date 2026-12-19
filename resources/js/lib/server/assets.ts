import 'server-only';
import { randomBytes, randomUUID } from 'node:crypto';
import { ObjectId, type Db } from 'mongodb';
import {
    getLocationDisplays,
    type LocationDisplay,
} from '@/lib/server/locations';
import {
    isManagementImageUrl,
    isExternalImageUrl,
    safeExternalImageUrls,
} from '@/lib/server/image-url';

export type AssetCategory = 'Barang' | 'Ruangan';
export type AssetCondition = 'Baik' | 'Rusak Ringan' | 'Rusak Berat';
export type AssetStatus =
    | 'Tersedia'
    | 'Diproses Peminjam'
    | 'Dipinjam'
    | 'Diproses Pengembalian'
    | 'Diproses Maintenance'
    | 'Maintenance'
    | 'Tidak Aktif';

export type AssetUnitDocument = {
    id: string;
    code: string;
    status: AssetStatus;
    condition: AssetCondition;
    createdAt: Date | string;
};

export type AssetInput = {
    code: string;
    category: AssetCategory;
    name: string;
    locationName: string;
    type: string;
    brand: string;
    model: string;
    specification: string;
    unit: string;
    responsiblePerson: string;
    quantity: number;
    condition: AssetCondition;
    status: AssetStatus;
    acquisitionDate: string;
    price: number;
    fundingSource: string;
    description: string;
    images: string[];
    locationImages: string[];
};

export type AssetLocationSnapshot = {
    name: string;
    images: string[];
};

export type AssetDocument = {
    _id: ObjectId;
    code: string;
    category: AssetCategory;
    itemId?: string;
    roomId?: string;
    locationId?: string;
    location?: LocationDisplay | AssetLocationSnapshot | null;
    name?: string;
    locationName?: string;
    locationImages?: string[] | null;
    type?: string;
    brand?: string;
    model?: string;
    specification?: string;
    unit?: string;
    responsiblePerson?: string;
    images?: string[] | null;
    demoSeedBatch?: string;
    demoSeedKey?: string;
    units?: AssetUnitDocument[];
    unitTrackingVersion?: number;
    quantity: number;
    condition: AssetCondition;
    status: AssetStatus;
    acquisitionDate: string;
    price: number;
    fundingSource: string;
    description: string;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};

export type AssetSourceDocument = {
    _id: ObjectId;
    code?: string;
    name: string;
    locationId: string;
    images: string[];
    imageUrls?: string[];
    category?: string;
    type?: string;
    brand?: string;
    model?: string;
    specification?: string;
    unit?: string;
    responsiblePerson?: string;
    description?: string;
    status?: string;
    floor?: string;
    roomNumber?: string;
    capacity?: number;
    area?: number;
    facilities?: string[];
    createdAt?: Date | string;
    updatedAt?: Date | string;
};

const categories: AssetCategory[] = ['Barang', 'Ruangan'];
const conditions: AssetCondition[] = ['Baik', 'Rusak Ringan', 'Rusak Berat'];
const statuses: AssetStatus[] = [
    'Tersedia',
    'Diproses Peminjam',
    'Dipinjam',
    'Diproses Pengembalian',
    'Diproses Maintenance',
    'Maintenance',
    'Tidak Aktif',
];
const maxAssetImages = 10;
let assetDataModelMigration: Promise<void> | null = null;

export function readAssetImageUrls(
    form: FormData,
    key: 'imageUrls' | 'locationImageUrls',
) {
    const value = form.get(key);
    if (value === null) return { urls: [] as string[], error: null };
    if (typeof value !== 'string') {
        return { urls: [] as string[], error: 'Daftar URL foto tidak valid.' };
    }

    let parsed: unknown;
    try {
        parsed = JSON.parse(value);
    } catch {
        return { urls: [] as string[], error: 'Daftar URL foto tidak valid.' };
    }
    if (!Array.isArray(parsed) || parsed.length > maxAssetImages) {
        return {
            urls: [] as string[],
            error: `Maksimal ${maxAssetImages} foto per galeri.`,
        };
    }

    const allowedCategories =
        key === 'imageUrls'
            ? (['assets', 'items', 'rooms'] as const)
            : (['assets', 'locations'] as const);
    const urls: string[] = [];
    for (const entry of parsed) {
        if (typeof entry !== 'string') {
            return { urls: [] as string[], error: 'URL foto tidak valid.' };
        }
        const url = entry.trim();
        if (
            !url ||
            (!isExternalImageUrl(url) &&
                !allowedCategories.some((category) =>
                    isManagementImageUrl(url, category),
                ))
        ) {
            return {
                urls: [] as string[],
                error: 'URL foto harus berupa HTTPS atau foto yang tersimpan di sistem.',
            };
        }
        urls.push(url);
    }
    return { urls, error: null };
}

function makeAssetUnits(
    _code: string,
    quantity: number,
    condition: AssetCondition,
    status: AssetStatus,
    existing: AssetUnitDocument[] = [],
) {
    const units = existing.slice(0, quantity);
    while (units.length < quantity) {
        units.push({
            id: randomUUID(),
            code: `FAMS-UNIT-${randomBytes(6).toString('hex').toUpperCase()}`,
            status,
            condition,
            createdAt: new Date(),
        });
    }
    return units;
}

async function ensureLegacyAssetUnits(db: Db) {
    const assets = await db
        .collection<AssetDocument>('assets')
        .find({
            $or: [
                { units: { $exists: false } },
                { unitTrackingVersion: { $exists: false } },
            ],
        })
        .toArray();
    await Promise.all(
        assets.map((asset) => {
            const units = Array.isArray(asset.units)
                ? asset.units.map((unit) => ({
                      ...unit,
                      status: 'Tersedia' as const,
                  }))
                : makeAssetUnits(
                      asset.code,
                      asset.quantity,
                      asset.condition,
                      'Tersedia',
                  );
            return db.collection<AssetDocument>('assets').updateOne(
                {
                    _id: asset._id,
                    unitTrackingVersion: { $exists: false },
                },
                { $set: { units } },
            );
        }),
    );
}

async function migrateLegacyAssetDetails(db: Db) {
    const assets = await db
        .collection<AssetDocument>('assets')
        .find({
            $or: [
                { itemId: { $exists: true } },
                { roomId: { $exists: true } },
                { locationId: { $exists: true } },
            ],
        })
        .toArray();
    const availableCollections = new Set(
        (await db.listCollections({}, { nameOnly: true }).toArray()).map(
            ({ name }) => name,
        ),
    );

    for (const asset of assets) {
        const sourceId =
            asset.category === 'Barang'
                ? asset.itemId ?? ''
                : asset.roomId ?? '';
        const sourceCollection =
            asset.category === 'Barang' ? 'items' : 'rooms';
        const source = availableCollections.has(sourceCollection)
            ? await findAssetSource(db, {
                  category: asset.category,
                  sourceId,
              })
            : null;
        const locationId = source?.locationId ?? asset.locationId ?? '';
        const locationMap = await getLocationDisplays(
            db,
            ObjectId.isValid(locationId) ? [locationId] : [],
        );
        const location = locationMap.get(locationId) ?? null;
        const images = source ? sourceImages(source, asset.category) : [];
        await db.collection<AssetDocument>('assets').updateOne(
            {
                _id: asset._id,
                $or: [
                    { itemId: { $exists: true } },
                    { roomId: { $exists: true } },
                ],
            },
            {
                $set: {
                    name: asset.name ?? source?.name ?? 'Aset',
                    locationName:
                        asset.locationName ?? location?.name ?? '',
                    locationImages:
                        asset.locationImages ??
                        (location ? location.images : []),
                    type: source?.category ?? source?.type ?? asset.type ?? '',
                    brand: source?.brand ?? asset.brand ?? '',
                    model: source?.model ?? asset.model ?? '',
                    specification:
                        source?.specification ?? asset.specification ?? '',
                    unit: source?.unit ?? asset.unit ?? '',
                    responsiblePerson:
                        source?.responsiblePerson ??
                        asset.responsiblePerson ??
                        '',
                    images:
                        Array.isArray(asset.images) && asset.images.length
                            ? asset.images
                            : images,
                    description:
                        asset.description || source?.description || '',
                },
                $unset: { itemId: '', roomId: '', locationId: '' },
            },
        );
    }
}

async function removeLegacyAssetMasterCollections(db: Db) {
    const legacyCollections = new Set(
        ['items', 'rooms', 'locations'],
    );
    const existingCollections = await db
        .listCollections({}, { nameOnly: true })
        .toArray();
    for (const { name } of existingCollections) {
        if (legacyCollections.has(name)) {
            await db.collection(name).drop();
        }
    }
}

async function removeLegacyAssetIndexes(db: Db) {
    const indexes = await db
        .collection<AssetDocument>('assets')
        .listIndexes()
        .toArray();
    for (const index of indexes) {
        if (index.name === 'assets_item_id' || index.name === 'assets_room_id') {
            await db.collection<AssetDocument>('assets').dropIndex(index.name);
        }
    }
}

export async function ensureAssetDataModel(db: Db) {
    if (!assetDataModelMigration) {
        assetDataModelMigration = (async () => {
            await db.collection('assets').updateMany(
                { status: 'Diajukan Peminjam' },
                {
                    $set: {
                        status: 'Diproses Peminjam',
                        updatedAt: new Date(),
                    },
                },
            );
            await migrateLegacyAssetDetails(db);
            await ensureLegacyAssetUnits(db);
            await removeLegacyAssetIndexes(db);
            await removeLegacyAssetMasterCollections(db);
        })()
            .then(() => undefined)
            .catch((error: unknown) => {
                assetDataModelMigration = null;
                throw error;
            });
    }

    await assetDataModelMigration;
}

export function generateAssetCode() {
    return `FAMS-AST-${randomBytes(4).toString('hex').toUpperCase()}`;
}

export function generateAssetUnits(
    code: string,
    quantity: number,
    condition: AssetCondition,
    status: AssetStatus,
    existing: AssetUnitDocument[] = [],
) {
    return makeAssetUnits(
        code,
        quantity,
        condition,
        status,
        existing.map((unit) =>
            unit.status === 'Tersedia'
                ? { ...unit, status, condition }
                : unit,
        ),
    );
}

function readText(form: FormData, key: string) {
    const value = form.get(key);
    return typeof value === 'string' ? value.trim() : '';
}

function isOneOf<T extends string>(
    value: string,
    choices: T[],
): value is T {
    return choices.includes(value as T);
}

export function isAssetStatus(value: unknown): value is AssetStatus {
    return (
        typeof value === 'string' &&
        statuses.some((status) => status === value)
    );
}

export function parseAssetForm(form: FormData):
    | { ok: true; value: AssetInput }
    | { ok: false; error: string } {
    const categoryValue = readText(form, 'category');
    const conditionValue = readText(form, 'condition');
    const statusValue = readText(form, 'status');
    const name = readText(form, 'name');
    const locationName = readText(form, 'locationName');
    const type = readText(form, 'type');
    const brand = readText(form, 'brand');
    const model = readText(form, 'model');
    const specification = readText(form, 'specification');
    const unit = readText(form, 'unit');
    const responsiblePerson = readText(form, 'responsiblePerson');
    const quantity = Number(readText(form, 'quantity'));
    const price = Number(readText(form, 'price') || 0);
    const acquisitionDate = readText(form, 'acquisitionDate');
    const code = readText(form, 'code').toUpperCase();
    const fundingSource = readText(form, 'fundingSource');
    const description = readText(form, 'description');

    if (code.length > 40) {
        return { ok: false, error: 'Kode aset maksimal 40 karakter.' };
    }
    if (!isOneOf(categoryValue, categories)) {
        return { ok: false, error: 'Kategori aset tidak valid.' };
    }
    if (!name || name.length > 200) {
        return {
            ok: false,
            error: 'Nama aset wajib diisi dan maksimal 200 karakter.',
        };
    }
    if (!isOneOf(conditionValue, conditions)) {
        return { ok: false, error: 'Kondisi aset tidak valid.' };
    }
    if (!isAssetStatus(statusValue)) {
        return {
            ok: false,
            error: 'Status ketersediaan aset tidak valid.',
        };
    }
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
        return { ok: false, error: 'Jumlah aset harus bilangan bulat minimal 1.' };
    }
    if (!Number.isFinite(price) || price < 0) {
        return { ok: false, error: 'Harga perolehan tidak valid.' };
    }
    if (
        acquisitionDate &&
        !/^\d{4}-\d{2}-\d{2}$/.test(acquisitionDate)
    ) {
        return { ok: false, error: 'Tanggal perolehan tidak valid.' };
    }
    if (fundingSource.length > 100) {
        return { ok: false, error: 'Sumber dana maksimal 100 karakter.' };
    }
    if (description.length > 2000) {
        return { ok: false, error: 'Deskripsi maksimal 2000 karakter.' };
    }

    return {
        ok: true,
        value: {
            code,
            category: categoryValue,
            name,
            locationName: locationName.slice(0, 200),
            type: type.slice(0, 100),
            brand: brand.slice(0, 100),
            model: model.slice(0, 100),
            specification: specification.slice(0, 2000),
            unit: unit.slice(0, 40),
            responsiblePerson: responsiblePerson.slice(0, 150),
            quantity,
            condition: conditionValue,
            status: statusValue,
            acquisitionDate,
            price,
            fundingSource,
            description,
            images: [],
            locationImages: [],
        },
    };
}

export async function findAssetSource(
    db: Db,
    input: { category: AssetCategory; sourceId: string },
) {
    if (!ObjectId.isValid(input.sourceId)) return null;
    const collectionName = input.category === 'Barang' ? 'items' : 'rooms';
    return db
        .collection<AssetSourceDocument>(collectionName)
        .findOne({ _id: new ObjectId(input.sourceId) });
}

function safeImages(images: unknown, category: AssetCategory) {
    const sourceFolder = category === 'Barang' ? 'items' : 'rooms';
    const uploadedImages = Array.isArray(images)
        ? images.filter((image): image is string =>
              isManagementImageUrl(image, sourceFolder),
          )
        : [];
    return uploadedImages;
}

function sourceImages(source: AssetSourceDocument, category: AssetCategory) {
    const uploadedImages = safeImages(source.images, category);
    return uploadedImages.length > 0
        ? uploadedImages
        : safeExternalImageUrls(source.imageUrls, 10);
}

function dateOnly(value: Date | string | undefined) {
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    if (typeof value === 'string') return value.slice(0, 10);
    return '';
}

export function displayAsset(asset: AssetDocument) {
    const images = safeAssetImages(asset.images);
    const locationImages = safeLocationImages(asset.locationImages);
    return {
        id: asset._id.toString(),
        code: asset.code,
        name: asset.name ?? 'Aset',
        category: asset.category,
        locationName: asset.locationName ?? '',
        locationImages,
        type: asset.type ?? '',
        brand: asset.brand ?? '',
        model: asset.model ?? '',
        specification: asset.specification ?? '',
        unit: asset.unit ?? '',
        responsiblePerson: asset.responsiblePerson ?? '',
        quantity: asset.quantity,
        condition: asset.condition,
        status: asset.status,
        acquisitionDate: asset.acquisitionDate ?? '',
        price: asset.price ?? 0,
        fundingSource: asset.fundingSource ?? '',
        description: asset.description ?? '',
        images,
        units: Array.isArray(asset.units) ? asset.units : [],
        createdAt: dateOnly(asset.createdAt),
        updatedAt: dateOnly(asset.updatedAt),
    };
}

export async function listAssetDisplays(db: Db, assets: AssetDocument[]) {
    void db;
    return assets.map(displayAsset);
}

function safeAssetImages(images: unknown) {
    if (!Array.isArray(images)) return [];
    return [
        ...images.filter(
            (image): image is string =>
            isManagementImageUrl(image, 'assets') ||
            isManagementImageUrl(image, 'items') ||
                isManagementImageUrl(image, 'rooms'),
        ),
        ...safeExternalImageUrls(images, 10),
    ].slice(0, 10);
}

function safeLocationImages(images: unknown) {
    if (!Array.isArray(images)) return [];
    return [
        ...images.filter(
            (image): image is string =>
            isManagementImageUrl(image, 'assets') ||
                isManagementImageUrl(image, 'locations'),
        ),
        ...safeExternalImageUrls(images, 10),
    ].slice(0, 10);
}
