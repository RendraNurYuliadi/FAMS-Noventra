import { withActivity } from '@/lib/server/activity';
import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/server/db';
import {
    ensureAssetDataModel,
    type AssetCondition,
    type AssetStatus,
    type AssetDocument,
} from '@/lib/server/assets';
import { transitionAssetUnits } from '@/lib/server/asset-units';
import {
    ensureBorrowingApprovalStatuses,
    type BorrowingDocument,
} from '@/lib/server/borrowings';
import { getBorrowingAssetAvailability } from '@/lib/server/borrowing-availability';
import {
    ensureReturnDataModel,
    type ReturnDocument,
} from '@/lib/server/returns';
import { BORROWING_QR_PREFIX } from '@/lib/borrowing-qr';
import {
    reportManagementError,
    requireBorrowingManager,
} from '@/lib/server/management';
import { getQrReadyBorrowings } from '@/lib/server/qr-ready-borrowings';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ScanTarget = {
    asset: AssetDocument;
    unitIds?: string[];
    inspectionCondition?: AssetCondition;
    nextStatus: AssetStatus;
};

class ScanConflictError extends Error {}

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

function returnCode() {
    return `PGB-${new Date().getFullYear()}-${randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;
}

async function GETHandler() {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const db = await getDb();
        const readyBorrowings = await getQrReadyBorrowings(db);
        return NextResponse.json({ readyBorrowings });
    } catch (error) {
        return reportManagementError('ready borrowing QR list', error);
    }
}

async function POSTHandler(request: Request) {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;
        if (!ObjectId.isValid(access.user.id)) {
            return errorResponse('Identitas pengelola tidak valid.', 401);
        }

        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return errorResponse('Data QR peminjaman tidak valid.', 400);
        }
        const qrPayload =
            typeof payload === 'object' &&
            payload !== null &&
            'payload' in payload &&
            typeof payload.payload === 'string'
                ? payload.payload.trim()
                : '';
        if (
            !qrPayload.startsWith(BORROWING_QR_PREFIX) ||
            qrPayload.length > 100
        ) {
            return errorResponse('QR peminjaman tidak valid.');
        }

        const borrowingId = qrPayload.slice(BORROWING_QR_PREFIX.length);
        if (!ObjectId.isValid(borrowingId)) {
            return errorResponse('QR peminjaman tidak valid.');
        }

        const db = await getDb();
        const borrowingCollection =
            db.collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(borrowingCollection);
        await Promise.all([
            ensureAssetDataModel(db),
            ensureReturnDataModel(db),
        ]);

        const borrowing = await borrowingCollection.findOne({
            _id: new ObjectId(borrowingId),
        });
        if (!borrowing) {
            return errorResponse('Data peminjaman tidak ditemukan.', 404);
        }
        if (borrowing.approvalStatus !== 'Disetujui') {
            return errorResponse(
                'QR hanya dapat dipindai setelah pengajuan peminjaman disetujui.',
                409,
            );
        }

        const assetIds = Array.from(
            new Set((borrowing.assets ?? []).map((asset) => asset.id)),
        );
        if (
            !assetIds.length ||
            assetIds.some((assetId) => !ObjectId.isValid(assetId))
        ) {
            return errorResponse(
                'Pengajuan ini tidak memiliki data aset yang valid.',
                409,
            );
        }

        const assetCollection = db.collection<AssetDocument>('assets');
        const assetDocuments = await assetCollection
            .find({
                _id: {
                    $in: assetIds.map((assetId) => new ObjectId(assetId)),
                },
            })
            .toArray();
        if (assetDocuments.length !== assetIds.length) {
            return errorResponse(
                'Satu atau beberapa aset pada pengajuan tidak ditemukan.',
                409,
            );
        }
        const assetsById = new Map(
            assetDocuments.map((asset) => [asset._id.toString(), asset]),
        );
        const borrowingAssets = assetIds.map((assetId) =>
            assetsById.get(assetId),
        );
        if (borrowingAssets.some((asset) => !asset)) {
            return errorResponse(
                'Data aset pada pengajuan tidak lengkap.',
                409,
            );
        }
        const assets = borrowingAssets.filter(
            (asset): asset is AssetDocument => asset !== undefined,
        );
        const snapshotsByAssetId = new Map(
            (borrowing.assets ?? []).map((asset) => [asset.id, asset]),
        );

        const now = new Date();
        let operation: 'pickup' | 'return';
        let targets: ScanTarget[];
        const returnRequests = await db
            .collection<ReturnDocument>('returns')
            .find({ borrowingId: borrowing._id })
            .toArray();
        const pendingReturns = returnRequests.flatMap((returnRequest) =>
            (returnRequest.assets ?? [])
                .filter(
                    (returnAsset) =>
                        !returnAsset.availableAt && !returnAsset.qrProcessedAt,
                )
                .map((returnAsset) => ({ returnRequest, returnAsset })),
        );

        if (pendingReturns.length) {
            return errorResponse(
                'Pengembalian ini sedang menunggu pemeriksaan pengelola.',
                409,
            );
        }

        if (borrowing.pickedUpAt) {
            const returnTargets: ScanTarget[] = [];
            for (const requested of borrowing.assets ?? []) {
                const asset = assetsById.get(requested.id);
                if (!asset) continue;

                if (requested.unitIds?.length) {
                    const unitIds = requested.unitIds.filter((unitId) =>
                        asset.units?.some(
                            (unit) =>
                                unit.id === unitId &&
                                unit.status === 'Dipinjam',
                        ),
                    );
                    if (unitIds.length) {
                        returnTargets.push({
                            asset,
                            unitIds,
                            nextStatus: 'Diproses Pengembalian',
                        });
                    }
                } else if (asset.status === 'Dipinjam') {
                    returnTargets.push({
                        asset,
                        nextStatus: 'Diproses Pengembalian',
                    });
                }
            }
            if (!returnTargets.length) {
                return errorResponse(
                    'Tidak ada aset yang sedang dipinjam dan dapat diterima kembali.',
                    409,
                );
            }
            operation = 'return';
            targets = returnTargets;
        } else {
            if (assets.some((asset) => asset.status === 'Tidak Aktif')) {
                return errorResponse(
                    'Aset tidak aktif dan tidak dapat diserahterimakan.',
                    409,
                );
            }
            const requestedAssets = borrowing.assets ?? [];
            const availability = await getBorrowingAssetAvailability(
                db,
                {
                    start: borrowing.borrowDate,
                    startTime: borrowing.startTime,
                    end: borrowing.returnDate || borrowing.endDate,
                    endTime: '23:59',
                },
                assets.map((asset) => asset._id),
                borrowing._id,
            );
            const availabilityById = new Map(
                availability.map((asset) => [asset.id, asset]),
            );
            const trackedUnitsByAssetId = new Map(
                assets.map((asset) => [
                    asset._id.toString(),
                    new Map(
                        (asset.units ?? []).map((unit) => [
                            unit.id,
                            unit.status,
                        ]),
                    ),
                ]),
            );
            if (
                requestedAssets.some((requested) =>
                    requested.unitIds?.length === requested.quantity
                        ? requested.unitIds.some(
                              (unitId) =>
                                  trackedUnitsByAssetId
                                      .get(requested.id)
                                      ?.get(unitId) !== 'Diproses Peminjam',
                          )
                        : (availabilityById.get(requested.id)
                              ?.availableQuantity ?? 0) < requested.quantity,
                )
            ) {
                return errorResponse(
                    'Ketersediaan aset berubah setelah persetujuan. Hubungi pengelola sebelum melanjutkan serah-terima.',
                    409,
                );
            }
            operation = 'pickup';
            targets = requestedAssets.map((requested) => ({
                asset: assetsById.get(requested.id)!,
                unitIds: requested.unitIds,
                nextStatus: 'Dipinjam',
            }));
        }

        const updatedAssets: ScanTarget[] = [];
        const updatedUnits: {
            assetId: ObjectId;
            unitId: string;
            fromStatus: AssetStatus;
            toStatus: AssetStatus;
            previousCondition: AssetCondition;
        }[] = [];
        const pickupActorId = new ObjectId(access.user.id);
        let pickupMarked = false;
        let insertedReturnId: ObjectId | null = null;
        try {
            if (operation === 'pickup') {
                const markedPickup = await borrowingCollection.updateOne(
                    {
                        _id: borrowing._id,
                        approvalStatus: 'Disetujui',
                        pickedUpAt: { $exists: false },
                    },
                    {
                        $set: {
                            pickedUpAt: now,
                            pickedUpBy: pickupActorId,
                            updatedAt: now,
                        },
                    },
                );
                if (markedPickup.modifiedCount !== 1) {
                    throw new ScanConflictError(
                        'Serah-terima peminjaman sudah diproses. Muat ulang data sebelum memindai kembali.',
                    );
                }
                pickupMarked = true;
            }

            for (const target of targets) {
                if (target.unitIds?.length) {
                    const targetUnits = target.unitIds.map((unitId) =>
                        target.asset.units?.find(
                            (item) => item.id === unitId,
                        ),
                    );
                    if (targetUnits.some((unit) => !unit)) {
                        throw new ScanConflictError(
                            'Identitas unit aset tidak ditemukan.',
                        );
                    }
                    const fromStatus =
                        operation === 'pickup' ? 'Diproses Peminjam' : 'Dipinjam';
                    const transitioned = await transitionAssetUnits(
                        db,
                        target.asset._id,
                        target.unitIds,
                        [fromStatus],
                        target.nextStatus,
                        target.inspectionCondition,
                    );
                    if (!transitioned) {
                        throw new ScanConflictError(
                            'Status unit aset berubah. Muat ulang data sebelum memindai kembali.',
                        );
                    }
                    for (const [index, unitId] of target.unitIds.entries()) {
                        const unit = targetUnits[index]!;
                        updatedUnits.push({
                            assetId: target.asset._id,
                            unitId,
                            fromStatus: target.nextStatus,
                            toStatus: fromStatus,
                            previousCondition: unit.condition,
                        });
                    }
                }
                const updateAssetStatus =
                    !target.unitIds?.length;
                if (updateAssetStatus) {
                    const result = await assetCollection.updateOne(
                        {
                            _id: target.asset._id,
                            status: target.asset.status,
                        },
                        {
                            $set: {
                                status: target.nextStatus,
                                updatedAt: now,
                            },
                        },
                    );
                    if (result.modifiedCount !== 1) {
                        throw new ScanConflictError(
                            'Status salah satu aset berubah. Muat ulang data sebelum memindai kembali.',
                        );
                    }
                    updatedAssets.push(target);
                }
            }

            if (operation === 'return') {
                const returnCollection =
                    db.collection<ReturnDocument>('returns');
                await returnCollection.createIndex(
                    { code: 1 },
                    { unique: true },
                );
                let code = returnCode();
                while (
                    await returnCollection.findOne(
                        { code },
                        { projection: { _id: 1 } },
                    )
                ) {
                    code = returnCode();
                }
                const returnRequest: ReturnDocument = {
                    _id: new ObjectId(),
                    code,
                    borrowingId: borrowing._id,
                    borrowingCode: borrowing.code,
                    userId: borrowing.userId,
                    borrower: borrowing.borrower,
                    identity: borrowing.identity,
                    assets: targets.flatMap((target) => {
                        const snapshot = snapshotsByAssetId.get(
                            target.asset._id.toString(),
                        );
                        if (!snapshot) {
                            throw new ScanConflictError(
                                'Data aset pada peminjaman tidak lengkap.',
                            );
                        }
                        if (!target.unitIds?.length) {
                            return [snapshot];
                        }
                        return target.unitIds.map((unitId) => {
                            const unit = target.asset.units?.find(
                                (item) => item.id === unitId,
                            );
                            return {
                                ...snapshot,
                                quantity: 1,
                                unitIds: [unitId],
                                unitCodes: [unit?.code ?? ''],
                            };
                        });
                    }),
                    photos: [],
                    returnDate: now.toISOString().slice(0, 10),
                    notes: 'Diterima melalui pemindaian QR peminjaman.',
                    submittedAt: now,
                    updatedAt: now,
                };
                await returnCollection.insertOne(returnRequest);
                insertedReturnId = returnRequest._id;
            }
        } catch (error) {
            const rollbackErrors: unknown[] = [];
            if (insertedReturnId) {
                try {
                    const rollback = await db
                        .collection<ReturnDocument>('returns')
                        .deleteOne({
                            _id: insertedReturnId,
                            borrowingId: borrowing._id,
                        });
                    if (rollback.deletedCount !== 1) {
                        throw new Error(
                            'Data pengembalian tidak dapat dipulihkan setelah pemindaian QR gagal.',
                        );
                    }
                } catch (rollbackError) {
                    rollbackErrors.push(rollbackError);
                }
            }
            for (const target of [...updatedAssets].reverse()) {
                try {
                    const rollback = await assetCollection.updateOne(
                        {
                            _id: target.asset._id,
                            status: target.nextStatus,
                            updatedAt: now,
                        },
                        {
                            $set: {
                                status: target.asset.status,
                                updatedAt: new Date(),
                            },
                        },
                    );
                    if (rollback.modifiedCount !== 1) {
                        throw new Error(
                            'Status aset tidak dapat dipulihkan setelah pemindaian QR gagal.',
                        );
                    }
                } catch (rollbackError) {
                    rollbackErrors.push(rollbackError);
                }
            }
            for (const unit of [...updatedUnits].reverse()) {
                try {
                    const rolledBack = await transitionAssetUnits(
                        db,
                        unit.assetId,
                        [unit.unitId],
                        [unit.fromStatus],
                        unit.toStatus,
                        unit.previousCondition,
                    );
                    if (!rolledBack) {
                        throw new Error(
                            'Status unit tidak dapat dipulihkan setelah pemindaian QR gagal.',
                        );
                    }
                } catch (rollbackError) {
                    rollbackErrors.push(rollbackError);
                }
            }
            if (pickupMarked) {
                try {
                    const rollback = await borrowingCollection.updateOne(
                        {
                            _id: borrowing._id,
                            pickedUpAt: now,
                            pickedUpBy: pickupActorId,
                        },
                        {
                            $unset: {
                                pickedUpAt: '',
                                pickedUpBy: '',
                            },
                            $set: { updatedAt: new Date() },
                        },
                    );
                    if (rollback.modifiedCount !== 1) {
                        throw new Error(
                            'Serah-terima tidak dapat dipulihkan setelah pemindaian QR gagal.',
                        );
                    }
                } catch (rollbackError) {
                    rollbackErrors.push(rollbackError);
                }
            }
            if (rollbackErrors.length) {
                throw new Error(
                    'Pemindaian QR gagal dan sebagian data tidak dapat dipulihkan.',
                    { cause: new AggregateError([error, ...rollbackErrors]) },
                );
            }
            if (error instanceof ScanConflictError) {
                return errorResponse(error.message, 409);
            }
            throw error;
        }

        return NextResponse.json({
            operation,
            message:
                operation === 'pickup'
                    ? 'Peminjaman berhasil diproses. Status aset berubah menjadi Dipinjam.'
                    : 'Aset diterima dan masuk Pemeriksaan Pengembalian. Catat kondisinya untuk menetapkan status Tersedia atau langsung masuk Maintenance.',
            borrowingCode: borrowing.code,
            assets: targets.map((target) => ({
                id: target.asset._id.toString(),
                code:
                    snapshotsByAssetId.get(target.asset._id.toString())?.code ??
                    target.asset.code,
                name:
                    snapshotsByAssetId.get(target.asset._id.toString())?.name ||
                    target.asset.name ||
                    target.asset.code,
                previousStatus:
                    operation === 'pickup'
                        ? 'Diproses Peminjam'
                        : 'Dipinjam',
                status: target.nextStatus,
                unitIds: target.unitIds ?? [],
                unitCodes:
                    target.unitIds?.map(
                        (unitId) =>
                            target.asset.units?.find(
                                (unit) => unit.id === unitId,
                            )?.code ?? '',
                    ) ??
                    snapshotsByAssetId.get(target.asset._id.toString())
                        ?.unitCodes ??
                    [],
                quantity:
                    target.unitIds?.length ??
                    snapshotsByAssetId.get(target.asset._id.toString())
                        ?.quantity ??
                    1,
            })),
        });
    } catch (error) {
        return reportManagementError('borrowing QR scan', error);
    }
}

export const GET = withActivity(GETHandler);
export const POST = withActivity(POSTHandler);
