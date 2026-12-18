import 'server-only';
import { ObjectId, type Db } from 'mongodb';
import {
    ensureAssetDataModel,
    type AssetDocument,
} from './assets';
import {
    ensureBorrowingApprovalStatuses,
    type BorrowingDocument,
} from './borrowings';
import {
    ensureReturnDataModel,
    type ReturnDocument,
} from './returns';

export type QrReadyBorrowing = {
    id: string;
    code: string;
    borrower: string;
    action: 'pickup' | 'return';
    assets: {
        id: string;
        code: string;
        name: string;
        type: 'Barang' | 'Ruangan';
        quantity: number;
        unitIds?: string[];
        unitCodes?: string[];
    }[];
    borrowDate: string;
    returnDate: string;
};

export async function getQrReadyBorrowings(
    db: Db,
): Promise<QrReadyBorrowing[]> {
    const borrowingCollection =
        db.collection<BorrowingDocument>('borrowings');
    await Promise.all([
        ensureAssetDataModel(db),
        ensureBorrowingApprovalStatuses(borrowingCollection),
        ensureReturnDataModel(db),
    ]);

    const borrowings = await borrowingCollection
        .find({ approvalStatus: 'Disetujui' })
        .sort({ createdAt: -1 })
        .toArray();
    const assetIds = Array.from(
        new Set(
            borrowings.flatMap((borrowing) =>
                (borrowing.assets ?? []).map((asset) => asset.id),
            ),
        ),
    ).filter(ObjectId.isValid);
    const assets = assetIds.length
        ? await db
              .collection<AssetDocument>('assets')
              .find({
                  _id: { $in: assetIds.map((id) => new ObjectId(id)) },
              })
              .toArray()
        : [];
    const assetsById = new Map(
        assets.map((asset) => [asset._id.toString(), asset]),
    );
    const borrowingIds = borrowings
        .filter((borrowing) =>
            (borrowing.assets ?? []).every((asset) =>
                ObjectId.isValid(asset.id),
            ),
        )
        .map((borrowing) => borrowing._id);
    const returns = borrowingIds.length
        ? await db
              .collection<ReturnDocument>('returns')
              .find({ borrowingId: { $in: borrowingIds } })
              .toArray()
        : [];
    const returnsByBorrowingId = new Map<string, ReturnDocument[]>();
    for (const returnRequest of returns) {
        const key = returnRequest.borrowingId.toString();
        const borrowingReturns = returnsByBorrowingId.get(key) ?? [];
        borrowingReturns.push(returnRequest);
        returnsByBorrowingId.set(key, borrowingReturns);
    }

    const readyBorrowings: QrReadyBorrowing[] = [];
    for (const borrowing of borrowings) {
        const borrowingAssets = borrowing.assets ?? [];
        const uniqueAssetIds = Array.from(
            new Set(borrowingAssets.map((asset) => asset.id)),
        );
        if (
            !uniqueAssetIds.length ||
            uniqueAssetIds.some(
                (id) => !ObjectId.isValid(id) || !assetsById.has(id),
            )
        ) {
            continue;
        }

        const currentAssets = uniqueAssetIds
            .map((id) => assetsById.get(id))
            .filter(
                (asset): asset is AssetDocument => asset !== undefined,
            );
        if (currentAssets.length !== uniqueAssetIds.length) continue;
        const returnRequests =
            returnsByBorrowingId.get(borrowing._id.toString()) ?? [];
        const pendingReturns = returnRequests.flatMap((returnRequest) =>
            (returnRequest.assets ?? [])
                .filter(
                    (returnAsset) =>
                        !returnAsset.availableAt && !returnAsset.qrProcessedAt,
                )
                .map((returnAsset) => ({ returnRequest, returnAsset })),
        );
        let action: QrReadyBorrowing['action'];
        let readyAssetRecords: {
            id: string;
            quantity: number;
            unitIds?: string[];
            unitCodes?: string[];
        }[];
        if (pendingReturns.length) {
            const uniquePendingReturnUnits = new Set(
                pendingReturns.map(({ returnAsset }) =>
                    `${returnAsset.id}:${returnAsset.unitIds?.[0] ?? ''}`,
                ),
            );
            const allReturnsInspected = pendingReturns.every(
                ({ returnAsset }) =>
                    Boolean(returnAsset.inspectedAt) &&
                    (returnAsset.inspectionCondition === 'Baik' ||
                        returnAsset.inspectionCondition === 'Rusak Ringan' ||
                        returnAsset.inspectionCondition === 'Rusak Berat'),
            );
            if (
                !allReturnsInspected ||
                uniquePendingReturnUnits.size !== pendingReturns.length
            ) {
                continue;
            }
            action = 'return';
            readyAssetRecords = pendingReturns.map(({ returnAsset }) => ({
                id: returnAsset.id,
                quantity: returnAsset.quantity,
                unitIds: returnAsset.unitIds,
                unitCodes: returnAsset.unitCodes,
            }));
        } else if (
            !borrowing.pickedUpAt &&
            currentAssets.every((asset) => asset.status !== 'Tidak Aktif')
        ) {
            action = 'pickup';
            readyAssetRecords = borrowingAssets;
        } else {
            continue;
        }

        const readyAssets = readyAssetRecords.flatMap((record) => {
            const snapshot = borrowingAssets.find(
                (asset) => asset.id === record.id,
            );
            const asset = assetsById.get(record.id);
            if (!asset) return [];
            return [
                {
                    id: record.id,
                    code: snapshot?.code || asset.code,
                    name: snapshot?.name || asset.name || asset.code,
                    type: snapshot?.type ?? asset.category,
                    quantity: record.quantity ?? snapshot?.quantity ?? 1,
                    unitIds: record.unitIds ?? snapshot?.unitIds,
                    unitCodes: record.unitCodes ?? snapshot?.unitCodes,
                },
            ];
        });
        if (readyAssets.length !== readyAssetRecords.length) continue;
        readyBorrowings.push({
            id: borrowing._id.toString(),
            code: borrowing.code,
            borrower: borrowing.borrower,
            action,
            assets: readyAssets,
            borrowDate: borrowing.borrowDate,
            returnDate: borrowing.returnDate,
        });
    }

    return readyBorrowings;
}
