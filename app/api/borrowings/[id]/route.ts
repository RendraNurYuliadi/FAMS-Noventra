import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId, type Filter } from 'mongodb';
import { getSessionUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import {
    displayBorrowing,
    ensureBorrowingApprovalStatuses,
    isBorrowingRequestExpired,
    type BorrowingAssetSnapshot,
    type BorrowingDocument,
} from '@/lib/server/borrowings';
import { getBorrowingAssetAvailability } from '@/lib/server/borrowing-availability';
import {
    selectRandomAssetUnits,
    transitionAssetUnits,
} from '@/lib/server/asset-units';
import type { AssetDocument } from '@/lib/server/assets';
import {
    reportManagementError,
    requireBorrowingManager,
} from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = {
    params: Promise<{ id: string }>;
};

type AssetAvailabilityLockDocument = {
    _id: ObjectId;
    availabilityLock?: { token: string; expiresAt: Date };
};

class BorrowingUnitAllocationError extends Error {}

async function releaseAssetAvailabilityLocks(
    db: Awaited<ReturnType<typeof getDb>>,
    assetIds: ObjectId[],
    token: string,
) {
    if (!assetIds.length) return;
    const result = await db
        .collection<AssetAvailabilityLockDocument>('assets')
        .updateMany(
            {
                _id: { $in: assetIds },
                'availabilityLock.token': token,
            },
            { $unset: { availabilityLock: '' } },
        );
    if (result.modifiedCount !== assetIds.length) {
        throw new Error(
            'Kunci pemeriksaan ketersediaan aset tidak dapat dilepas.',
        );
    }
}

async function acquireAssetAvailabilityLocks(
    db: Awaited<ReturnType<typeof getDb>>,
    assetIds: ObjectId[],
) {
    const token = new ObjectId().toString();
    const assets =
        db.collection<AssetAvailabilityLockDocument>('assets');
    const acquiredIds: ObjectId[] = [];
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 120_000);

    for (const assetId of [...assetIds].sort((a, b) =>
        a.toString().localeCompare(b.toString()),
    )) {
        const result = await assets.updateOne(
            {
                _id: assetId,
                $or: [
                    { availabilityLock: { $exists: false } },
                    { 'availabilityLock.expiresAt': { $lte: now } },
                ],
            },
            { $set: { availabilityLock: { token, expiresAt } } },
        );
        if (result.modifiedCount !== 1) {
            await releaseAssetAvailabilityLocks(
                db,
                acquiredIds,
                token,
            );
            return null;
        }
        acquiredIds.push(assetId);
    }

    return { assetIds: acquiredIds, token };
}

async function DELETEHandler(_request: Request, { params }: RouteContext) {
    try {
        const user = await getSessionUser();
        if (!user) {
            return NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            );
        }

        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: 'Data peminjaman tidak valid.' },
                { status: 400 },
            );
        }

        const db = await getDb();
        const borrowings = db.collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(borrowings);
        const borrowing = await borrowings.findOne({
            _id: new ObjectId(id),
            userId: new ObjectId(user.id),
        });
        if (!borrowing) {
            return NextResponse.json(
                { message: 'Data peminjaman tidak ditemukan.' },
                { status: 404 },
            );
        }
        if (borrowing.approvalStatus !== 'Menunggu Persetujuan') {
            return NextResponse.json(
                {
                    message:
                        'Hanya pengajuan yang masih menunggu persetujuan yang dapat dibatalkan.',
                },
                { status: 409 },
            );
        }

        const result = await borrowings.updateOne(
            {
                _id: borrowing._id,
                userId: new ObjectId(user.id),
                approvalStatus: 'Menunggu Persetujuan',
            },
            {
                $set: {
                    approvalStatus: 'Dibatalkan',
                    updatedAt: new Date(),
                },
            },
        );
        if (result.modifiedCount !== 1) {
            return NextResponse.json(
                {
                    message:
                        'Status pengajuan berubah. Muat ulang data lalu coba lagi.',
                },
                { status: 409 },
            );
        }
        return NextResponse.json({
            borrowing: displayBorrowing({
                ...borrowing,
                approvalStatus: 'Dibatalkan',
                updatedAt: new Date(),
            }),
        });
    } catch (error) {
        return reportManagementError('borrowing cancellation', error);
    }
}

async function PATCHHandler(request: Request, { params }: RouteContext) {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: 'Data peminjaman tidak valid.' },
                { status: 400 },
            );
        }

        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return NextResponse.json(
                { message: 'Keputusan persetujuan tidak valid.' },
                { status: 400 },
            );
        }
        if (
            typeof payload !== 'object' ||
            payload === null ||
            !('approvalStatus' in payload) ||
            (payload.approvalStatus !== 'Disetujui' &&
                payload.approvalStatus !== 'Tidak Disetujui')
        ) {
            return NextResponse.json(
                { message: 'Status persetujuan tidak valid.' },
                { status: 422 },
            );
        }

        const db = await getDb();
        const borrowings = db.collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(borrowings);
        const approvalStatus = payload.approvalStatus;
        const pendingFilter: Filter<BorrowingDocument> = {
            _id: new ObjectId(id),
            approvalStatus: 'Menunggu Persetujuan',
        };
        const borrowing = await borrowings.findOne(pendingFilter);
        if (!borrowing) {
            return NextResponse.json(
                {
                    message: 'Pengajuan tidak ditemukan atau sudah diproses.',
                },
                { status: 409 },
            );
        }

        const reviewedAt = new Date();
        if (isBorrowingRequestExpired(borrowing)) {
            await borrowings.updateOne(pendingFilter, {
                $set: {
                    approvalStatus: 'Kedaluwarsa',
                    updatedAt: reviewedAt,
                },
            });
            return NextResponse.json(
                {
                    message:
                        'Pengajuan ini sudah kedaluwarsa karena melewati tanggal mulai peminjaman. Pengajuan otomatis ditandai Kedaluwarsa dan status aset tidak diubah.',
                },
                { status: 409 },
            );
        }
        let availabilityLocks:
            | { assetIds: ObjectId[]; token: string }
            | null = null;
        const transitionedUnitGroups: {
            assetId: ObjectId;
            unitIds: string[];
        }[] = [];
        const rollbackUnitAssignments = async () => {
            const rollbackErrors: unknown[] = [];
            for (const group of [...transitionedUnitGroups].reverse()) {
                try {
                    const rolledBack = await transitionAssetUnits(
                        db,
                        group.assetId,
                        group.unitIds,
                        ['Diproses Peminjam'],
                        'Tersedia',
                    );
                    if (!rolledBack) {
                        throw new Error(
                            'Unit aset tidak dapat dikembalikan ke Tersedia.',
                        );
                    }
                } catch (error) {
                    rollbackErrors.push(error);
                }
            }
            transitionedUnitGroups.length = 0;
            if (rollbackErrors.length) {
                throw new Error(
                    'Persetujuan gagal dan sebagian unit tidak dapat dipulihkan.',
                    { cause: new AggregateError(rollbackErrors) },
                );
            }
        };
        let updatedAssets: BorrowingAssetSnapshot[] =
            borrowing.assets ?? [];
        try {
            if (approvalStatus === 'Disetujui') {
                const requestedAssets = borrowing.assets ?? [];
                if (
                    !requestedAssets.length ||
                    requestedAssets.some(
                        (asset) => !ObjectId.isValid(asset.id),
                    )
                ) {
                    return NextResponse.json(
                        { message: 'Data aset pada pengajuan tidak valid.' },
                        { status: 409 },
                    );
                }

                const assetIds = Array.from(
                    new Set(requestedAssets.map((asset) => asset.id)),
                ).map((assetId) => new ObjectId(assetId));
                availabilityLocks =
                    await acquireAssetAvailabilityLocks(db, assetIds);
                if (!availabilityLocks) {
                    return NextResponse.json(
                        {
                            message:
                                'Ketersediaan aset sedang diperiksa oleh pengelola lain. Coba proses pengajuan kembali.',
                        },
                        { status: 409 },
                    );
                }

                const availability = await getBorrowingAssetAvailability(
                    db,
                    {
                        start: borrowing.borrowDate,
                        startTime: borrowing.startTime,
                        end: borrowing.returnDate || borrowing.endDate,
                        endTime: '23:59',
                    },
                    assetIds,
                    borrowing._id,
                );
                const availabilityById = new Map(
                    availability.map((asset) => [asset.id, asset]),
                );
                const unitTrackingAssets = requestedAssets.filter(
                    (asset) => asset.unitIds?.length === asset.quantity,
                );
                const trackedAssetDocuments = unitTrackingAssets.length
                    ? await db
                          .collection<AssetDocument>('assets')
                          .find({
                              _id: {
                                  $in: unitTrackingAssets.map(
                                      (asset) => new ObjectId(asset.id),
                                  ),
                              },
                          })
                          .toArray()
                    : [];
                const trackedUnitsByAssetId = new Map(
                    trackedAssetDocuments.map((asset) => [
                        asset._id.toString(),
                        new Map(
                            (asset.units ?? []).map((unit) => [
                                unit.id,
                                unit.status,
                            ]),
                        ),
                    ]),
                );
                const nextAssets: BorrowingAssetSnapshot[] = [];
                for (const requested of requestedAssets) {
                    const current = availabilityById.get(requested.id);
                    if (requested.unitIds?.length === requested.quantity) {
                        const units = trackedUnitsByAssetId.get(requested.id);
                        const currentlyAvailableUnitIds = new Set(
                            current?.availableUnits.map((unit) => unit.id) ??
                                [],
                        );
                        if (
                            !units ||
                            !current ||
                            current.status === 'Tidak Aktif' ||
                            requested.unitIds.some(
                                (unitId) =>
                                    units.get(unitId) !== 'Tersedia' ||
                                    !currentlyAvailableUnitIds.has(unitId),
                            )
                        ) {
                            throw new BorrowingUnitAllocationError(
                                `ID unit aset ${requested.code} sudah tidak tersedia untuk jadwal ini. Pengajuan tidak dapat disetujui.`,
                            );
                        }
                        nextAssets.push(requested);
                        continue;
                    }

                    if (
                        !current ||
                        current.status === 'Tidak Aktif' ||
                        current.availableQuantity < requested.quantity
                    ) {
                        throw new BorrowingUnitAllocationError(
                            current
                                ? `Stok ${current.name} tidak mencukupi untuk jadwal ini. Tersedia ${current.availableQuantity} dari ${current.totalQuantity} unit.`
                                : 'Salah satu aset pada pengajuan tidak ditemukan.',
                        );
                    }
                    const selectedUnits = selectRandomAssetUnits(
                        current.availableUnits,
                        requested.quantity,
                    );
                    if (selectedUnits.length !== requested.quantity) {
                        throw new BorrowingUnitAllocationError(
                            `Unit untuk ${current.name} tidak cukup tersedia. Coba proses pengajuan kembali.`,
                        );
                    }
                    nextAssets.push({
                        ...requested,
                        unitIds: selectedUnits.map((unit) => unit.id),
                        unitCodes: selectedUnits.map((unit) => unit.code),
                    });
                }

                for (let index = 0; index < nextAssets.length; index += 1) {
                    const assigned = nextAssets[index];
                    const unitIds = assigned.unitIds ?? [];
                    const transitioned = await transitionAssetUnits(
                        db,
                        new ObjectId(assigned.id),
                        unitIds,
                        ['Tersedia'],
                        'Diproses Peminjam',
                    );
                    if (!transitioned) {
                        throw new BorrowingUnitAllocationError(
                            `Unit aset ${assigned.code} berubah saat persetujuan. Coba proses kembali.`,
                        );
                    }
                    transitionedUnitGroups.push({
                        assetId: new ObjectId(assigned.id),
                        unitIds,
                    });
                }
                updatedAssets = nextAssets;
            }

            const result = await borrowings.updateOne(
                pendingFilter,
                {
                    $set: {
                        approvalStatus,
                        reviewedBy: new ObjectId(access.user.id),
                        reviewedAt,
                        updatedAt: reviewedAt,
                        ...(approvalStatus === 'Disetujui'
                            ? { assets: updatedAssets }
                            : {}),
                    },
                },
            );
            if (result.modifiedCount !== 1) {
                throw new BorrowingUnitAllocationError(
                    'Pengajuan sudah diproses pengguna lain. Muat ulang data.',
                );
            }

            return NextResponse.json({
                borrowing: displayBorrowing({
                    ...borrowing,
                    assets: updatedAssets,
                    approvalStatus,
                    reviewedBy: new ObjectId(access.user.id),
                    reviewedAt,
                    updatedAt: reviewedAt,
                }),
            });
        } catch (error) {
            try {
                await rollbackUnitAssignments();
            } catch (rollbackError) {
                throw new Error(
                    'Persetujuan peminjaman gagal dan status unit tidak dapat dipulihkan.',
                    { cause: new AggregateError([error, rollbackError]) },
                );
            }
            if (error instanceof BorrowingUnitAllocationError) {
                return NextResponse.json(
                    { message: error.message },
                    { status: 409 },
                );
            }
            throw error;
        } finally {
            if (availabilityLocks) {
                await releaseAssetAvailabilityLocks(
                    db,
                    availabilityLocks.assetIds,
                    availabilityLocks.token,
                );
            }
        }
    } catch (error) {
        return reportManagementError('borrowing approval decision', error);
    }
}
export const DELETE = withActivity(DELETEHandler);
export const PATCH = withActivity(PATCHHandler);
