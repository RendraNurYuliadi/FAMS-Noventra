import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import {
    displayAsset,
    ensureAssetDataModel,
    generateAssetCode,
    generateAssetUnits,
    listAssetDisplays,
    parseAssetForm,
    readAssetImageUrls,
    type AssetDocument,
} from '@/lib/server/assets';
import {
    handleManagementImageError,
    removeOldManagementImage,
    reportManagementError,
    requireBorrowingManager,
    storeManagementImage,
} from '@/lib/server/management';
import { getDb } from '@/lib/server/db';
import { getBorrowingAssetAvailability } from '@/lib/server/borrowing-availability';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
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

async function GETHandler(_request: Request) {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const db = await getDb();
        await ensureAssetDataModel(db);
        const assets = await db
            .collection<AssetDocument>('assets')
            .find({})
            .sort({ createdAt: -1 })
            .toArray();
        const availability = await getBorrowingAssetAvailability(
            db,
            undefined,
            assets.map((asset) => asset._id),
        );
        const availabilityById = new Map(
            availability.map((item) => [item.id, item]),
        );
        const displays = await listAssetDisplays(db, assets);
        return NextResponse.json({
            assets: displays.map((asset) => {
                const current = availabilityById.get(asset.id);
                return {
                    ...asset,
                    totalQuantity: current?.totalQuantity ?? asset.quantity,
                    availableQuantity: current?.availableQuantity ?? 0,
                    availabilityStatus:
                        current?.availabilityStatus ?? asset.status,
                    statusBreakdown: current?.statusBreakdown ?? [],
                };
            }),
        });
    } catch (error) {
        return reportManagementError('asset listing', error);
    }
}

async function POSTHandler(request: Request) {
    const storedImages: string[] = [];
    let imagesPersisted = false;
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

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
        const input = {
            ...parsed.value,
            images: imageUrls,
            locationImages: locationImageUrls,
        };
        if (
            files.length + imageUrls.length > MAX_ASSET_IMAGES ||
            locationFiles.length + locationImageUrls.length > MAX_ASSET_IMAGES
        ) {
            return errorResponse(`Maksimal ${MAX_ASSET_IMAGES} foto per galeri.`);
        }

        const db = await getDb();
        await ensureAssetDataModel(db);
        const assets = db.collection<AssetDocument>('assets');
        if (input.code && (await assets.findOne({ code: input.code }))) {
            return errorResponse('Kode aset sudah digunakan.', 409);
        }
        let code = input.code;
        while (!code || (await assets.findOne({ code }))) {
            code = generateAssetCode();
        }

        for (const file of [...files, ...locationFiles]) {
            storedImages.push(await storeManagementImage(file, 'assets'));
        }
        const assetImages = [
            ...storedImages.slice(0, files.length),
            ...imageUrls,
        ];
        const locationImages = [
            ...storedImages.slice(files.length),
            ...locationImageUrls,
        ];
        const now = new Date();
        const result = await assets.insertOne({
            _id: new ObjectId(),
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
            images: assetImages,
            locationImages,
            quantity: input.quantity,
            units: generateAssetUnits(
                code,
                input.quantity,
                input.condition,
                input.status,
            ),
            unitTrackingVersion: 1,
            condition: input.condition,
            status: input.status,
            acquisitionDate: input.acquisitionDate,
            price: input.price,
            fundingSource: input.fundingSource,
            description: input.description,
            createdAt: now,
            updatedAt: now,
        });
        imagesPersisted = true;
        const created = await assets.findOne({ _id: result.insertedId });
        return NextResponse.json(
            {
                asset: created
                    ? displayAsset(created)
                    : null,
            },
            { status: 201 },
        );
    } catch (error) {
        if (!imagesPersisted) {
            await Promise.all(storedImages.map((image) => removeOldManagementImage(image)));
        }
        const imageError = handleManagementImageError(error);
        if (imageError) return imageError;
        if (isDuplicateKey(error)) {
            return errorResponse('Kode aset sudah digunakan.', 409);
        }
        return reportManagementError('asset creation', error);
    }
}
export const GET = withActivity(GETHandler);
export const POST = withActivity(POSTHandler);
