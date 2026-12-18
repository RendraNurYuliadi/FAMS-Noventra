import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import {
    displayAsset,
    ensureAssetDataModel,
    generateAssetUnits,
    parseAssetForm,
    readAssetImageUrls,
    type AssetDocument,
} from '@/lib/server/assets';
import {
    handleManagementImageError,
    isManagementImageUrl,
    removeOldManagementImage,
    reportManagementError,
    requireBorrowingManager,
    storeManagementImage,
} from '@/lib/server/management';
import { getDb } from '@/lib/server/db';
import {
    ensureBorrowingApprovalStatuses,
    type BorrowingDocument,
} from '@/lib/server/borrowings';
import { getBorrowingAssetAvailability } from '@/lib/server/borrowing-availability';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };
const MAX_ASSET_IMAGES = 10;

function readImageFiles(form: FormData, key: string): File[] | null {
    const values = form.getAll(key);
    return values.every((value): value is File => value instanceof File)
        ? values
        : null;
}

function isDuplicateKey(error: unknown) {
    return (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
    );
}

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

async function PATCHHandler(request: Request, { params }: RouteContext) {
    const storedImages: string[] = [];
    let imagesPersisted = false;
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return errorResponse('ID aset tidak valid.', 400);
        }
        const form = await request.formData();
        const parsed = parseAssetForm(form);
        if (!parsed.ok) return errorResponse(parsed.error);
        const files = readImageFiles(form, 'images');
        const locationFiles = readImageFiles(form, 'locationImages');
        if (!files || !locationFiles) {
            return errorResponse('File foto aset atau lokasi tidak valid.');
        }
        if (files.length > MAX_ASSET_IMAGES || locationFiles.length > MAX_ASSET_IMAGES) {
            return errorResponse(`Maksimal ${MAX_ASSET_IMAGES} foto aset dan lokasi.`);
        }
        const { urls: imageUrls, error: imageUrlError } =
            readAssetImageUrls(form, 'imageUrls');
        if (imageUrlError) return errorResponse(imageUrlError);
        const {
            urls: locationImageUrls,
            error: locationImageUrlError,
        } = readAssetImageUrls(form, 'locationImageUrls');
        if (locationImageUrlError) return errorResponse(locationImageUrlError);
        if (
            files.length + imageUrls.length > MAX_ASSET_IMAGES ||
            locationFiles.length + locationImageUrls.length > MAX_ASSET_IMAGES
        ) {
            return errorResponse(`Maksimal ${MAX_ASSET_IMAGES} foto per galeri.`);
        }
        const input = {
            ...parsed.value,
            images: imageUrls,
            locationImages: locationImageUrls,
        };

        const db = await getDb();
        await ensureAssetDataModel(db);
        const assets = db.collection<AssetDocument>('assets');
        const assetId = new ObjectId(id);
        const existing = await assets.findOne({ _id: assetId });
        if (!existing) return errorResponse('Aset tidak ditemukan.', 404);

        if (
            input.code &&
            await assets.findOne({
                _id: { $ne: assetId },
                code: input.code,
            })
        ) {
            return errorResponse('Kode aset sudah digunakan.', 409);
        }

        const quantity = input.quantity;
        const existingUnits = existing.units ?? generateAssetUnits(
            existing.code,
            existing.quantity,
            existing.condition,
            existing.status,
        );
        if (quantity < existingUnits.length) {
            const removedUnits = existingUnits.slice(quantity);
            if (removedUnits.some((unit) => unit.status !== 'Tersedia')) {
                return errorResponse(
                    'Jumlah unit tidak dapat dikurangi karena masih ada unit yang sedang dipinjam, diperiksa, atau dipelihara.',
                    409,
                );
            }
        }
        const units = generateAssetUnits(
            input.code || existing.code,
            quantity,
            input.condition,
            input.status,
            existingUnits,
        );
        for (const file of [...files, ...locationFiles]) {
            storedImages.push(await storeManagementImage(file, 'assets'));
        }
        const nextImages = [
            ...storedImages.slice(0, files.length),
            ...imageUrls,
        ];
        const nextLocationImages = [
            ...storedImages.slice(files.length),
            ...locationImageUrls,
        ];
        const code = input.code || existing.code;
        await assets.updateOne(
            { _id: assetId },
            {
                $set: {
                    code,
                    name: input.name,
                    category: input.category,
                    locationName: input.locationName,
                    type: input.type,
                    brand: input.brand,
                    model: input.model,
                    specification: input.specification,
                    unit: input.unit,
                    responsiblePerson: input.responsiblePerson,
                    images: nextImages,
                    locationImages: nextLocationImages,
                    quantity,
                    units,
                    unitTrackingVersion: 1,
                    condition: input.condition,
                    status: input.status,
                    acquisitionDate: input.acquisitionDate,
                    price: input.price,
                    fundingSource: input.fundingSource,
                    description: input.description,
                    updatedAt: new Date(),
                },
                $unset: { itemId: '', roomId: '', locationId: '' },
            },
        );
        imagesPersisted = true;
        const retainedImages = new Set([...nextImages, ...nextLocationImages]);
        const oldAssetImages = [
            ...(Array.isArray(existing.images) ? existing.images : []),
            ...(Array.isArray(existing.locationImages) ? existing.locationImages : []),
        ].filter(
            (image) =>
                isManagementImageUrl(image, 'assets') &&
                !retainedImages.has(image),
        );
        await Promise.all(oldAssetImages.map((image) => removeOldManagementImage(image)));
        const saved = await assets.findOne({ _id: assetId });
        return NextResponse.json({
            asset: saved ? displayAsset(saved) : null,
        });
    } catch (error) {
        if (!imagesPersisted) {
            await Promise.all(storedImages.map((image) => removeOldManagementImage(image)));
        }
        const imageError = handleManagementImageError(error);
        if (imageError) return imageError;
        if (isDuplicateKey(error)) {
            return errorResponse('Kode aset sudah digunakan.', 409);
        }
        return reportManagementError('asset update', error);
    }
}

async function DELETEHandler(_request: Request, { params }: RouteContext) {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return errorResponse('ID aset tidak valid.', 400);
        }

        const db = await getDb();
        await ensureAssetDataModel(db);
        const assets = db.collection<AssetDocument>('assets');
        const assetId = new ObjectId(id);
        const existing = await assets.findOne({ _id: assetId });
        if (!existing) {
            return errorResponse('Aset tidak ditemukan.', 404);
        }
        if (
            existing.status !== 'Tersedia' ||
            (existing.units ?? []).some((unit) => unit.status !== 'Tersedia')
        ) {
            return errorResponse(
                'Aset hanya dapat dihapus jika seluruh unit berstatus Tersedia.',
                409,
            );
        }
        const [availability] = await getBorrowingAssetAvailability(
            db,
            undefined,
            [assetId],
        );
        if (
            !availability ||
            availability.availableQuantity !== availability.totalQuantity
        ) {
            return errorResponse(
                'Aset tidak dapat dihapus karena masih memiliki unit yang tidak tersedia.',
                409,
            );
        }

        const borrowings =
            db.collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(borrowings);
        const pendingBorrowing = await borrowings.findOne(
            {
                approvalStatus: 'Menunggu Persetujuan',
                'assets.id': id,
            },
            { projection: { _id: 1 } },
        );
        if (pendingBorrowing) {
            return errorResponse(
                'Aset tidak dapat dihapus karena masih memiliki pengajuan peminjaman aktif.',
                409,
            );
        }

        const activeComplaint = await db
            .collection('complaints')
            .findOne(
                {
                    assetId: id,
                    status: { $in: ['Menunggu', 'Diproses'] },
                },
                { projection: { _id: 1 } },
            );
        if (activeComplaint) {
            return errorResponse(
                'Aset tidak dapat dihapus karena masih memiliki pengajuan kerusakan aktif.',
                409,
            );
        }

        const result = await assets.deleteOne({
            _id: assetId,
            status: 'Tersedia',
        });
        if (result.deletedCount === 0) {
            return errorResponse(
                'Status aset berubah. Muat ulang data sebelum mencoba menghapusnya.',
                409,
            );
        }
        await Promise.all(
            [
                ...(Array.isArray(existing.images) ? existing.images : []),
                ...(Array.isArray(existing.locationImages)
                    ? existing.locationImages
                    : []),
            ]
                .filter((image) => isManagementImageUrl(image, 'assets'))
                .map((image) => removeOldManagementImage(image)),
        );
        return NextResponse.json({ deleted: true });
    } catch (error) {
        return reportManagementError('asset deletion', error);
    }
}
export const PATCH = withActivity(PATCHHandler);
export const DELETE = withActivity(DELETEHandler);
