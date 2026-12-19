import 'server-only';
import { ObjectId, type Db, type Filter } from 'mongodb';
import {
    ensureAssetDataModel,
    listAssetDisplays,
    type AssetDocument,
} from '@/lib/server/assets';
import {
    ensureBorrowingApprovalStatuses,
    type BorrowingAssetSnapshot,
    type BorrowingDocument,
} from '@/lib/server/borrowings';
import type { ComplaintDocument } from '../../../../app/api/complaints/route';
import type { ReturnDocument } from './returns';

type BorrowingDateRange = {
    start: string;
    startTime: string;
    end: string;
    endTime: string;
};

export type BorrowingAssetAvailability = Omit<
    BorrowingAssetSnapshot,
    'quantity'
> & {
    status: string;
    availabilityStatus: string;
    totalQuantity: number;
    reservedQuantity: number;
    borrowedQuantity: number;
    pendingBorrowingQuantity: number;
    returnPendingQuantity: number;
    maintenanceQuantity: number;
    statusBreakdown: { status: string; quantity: number }[];
    availableUnits: { id: string; code: string }[];
};

export function getAssetAvailabilityStatus(
    assetStatus: string,
    availability: Pick<
        BorrowingAssetAvailability,
        | 'availableQuantity'
        | 'totalQuantity'
        | 'reservedQuantity'
        | 'borrowedQuantity'
        | 'pendingBorrowingQuantity'
        | 'returnPendingQuantity'
        | 'maintenanceQuantity'
    >,
) {
    if (assetStatus === 'Tidak Aktif') return 'Tidak Aktif';
    if (availability.availableQuantity > 0) return 'Tersedia';
    if (availability.returnPendingQuantity > 0) {
        return 'Diproses Pengembalian';
    }
    if (availability.borrowedQuantity > 0) return 'Dipinjam';
    if (availability.pendingBorrowingQuantity > 0) {
        return 'Diproses Peminjam';
    }
    if (availability.maintenanceQuantity >= availability.totalQuantity) {
        return assetStatus === 'Maintenance'
            ? 'Maintenance'
            : 'Diproses Maintenance';
    }
    if (assetStatus === 'Diproses Pengembalian') {
        return 'Diproses Pengembalian';
    }
    if (assetStatus === 'Dipinjam' && availability.reservedQuantity > 0) {
        return 'Dipinjam';
    }
    return 'Diproses Peminjam';
}

function jakartaDateTime(value: Date | string | undefined) {
    if (!value) return '';
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';

    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(date);
    const part = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((item) => item.type === type)?.value ?? '';

    return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}:${part('second')}.${String(
        date.getUTCMilliseconds(),
    ).padStart(3, '0')}`;
}

function currentDateRange(now: Date): BorrowingDateRange {
    const formatted = jakartaDateTime(now);
    const date = formatted.slice(0, 10);
    const time = formatted.slice(11, 16);
    return {
        start: date,
        startTime: time,
        end: date,
        endTime: time,
    };
}

function jakartaDate(value: string, time: string) {
    return new Date(`${value}T${time}:59.999+07:00`);
}

export async function getBorrowingAssetAvailability(
    db: Db,
    dateRange?: BorrowingDateRange,
    assetIds?: ObjectId[],
    excludeBorrowingId?: ObjectId,
): Promise<BorrowingAssetAvailability[]> {
    const effectiveDateRange = dateRange ?? currentDateRange(new Date());
    await ensureAssetDataModel(db);
    const borrowingCollection =
        db.collection<BorrowingDocument>('borrowings');
    await ensureBorrowingApprovalStatuses(borrowingCollection);

    const rangeEndAt = jakartaDate(
        effectiveDateRange.end,
        effectiveDateRange.endTime,
    );
    const assetDocuments = await db
        .collection<AssetDocument>('assets')
        .find(assetIds ? { _id: { $in: assetIds } } : {})
        .toArray();
    const assetStatusById = new Map(
        assetDocuments.map((asset) => [
            asset._id.toString(),
            asset.status,
        ]),
    );
    const unitTrackingAssetIds = new Set(
        assetDocuments
            .filter((asset) => asset.unitTrackingVersion === 1)
            .map((asset) => asset._id.toString()),
    );
    const legacyCheckedOutAssetIds = assetDocuments
        .filter(
            (asset) =>
                asset.status === 'Dipinjam' ||
                asset.status === 'Diproses Pengembalian',
        )
        .map((asset) => asset._id.toString());
    const reservationConditions: Filter<BorrowingDocument>[] = [
        {
            $and: [
                { borrowDate: { $lte: effectiveDateRange.end } },
                {
                    $or: [
                        {
                            returnDate: {
                                $gte: effectiveDateRange.start,
                            },
                        },
                        {
                            endDate: {
                                $gte: effectiveDateRange.start,
                            },
                        },
                    ],
                },
            ],
        },
        { pickedUpAt: { $lte: rangeEndAt } },
    ];
    if (legacyCheckedOutAssetIds.length) {
        reservationConditions.push({
            approvalStatus: 'Disetujui',
            quantityTrackingVersion: { $exists: false },
            pickedUpAt: { $exists: false },
            assets: {
                $elemMatch: {
                    id: { $in: legacyCheckedOutAssetIds },
                },
            },
        });
    }
    const reservationQuery: Filter<BorrowingDocument> = {
        approvalStatus: 'Disetujui',
        ...(excludeBorrowingId
            ? { _id: { $ne: excludeBorrowingId } }
            : {}),
        $or: reservationConditions,
    };
    const reservations =
        await borrowingCollection.find(reservationQuery).toArray();

    const rangeStart =
        `${effectiveDateRange.start}T${effectiveDateRange.startTime}:00.000`;
    const rangeEnd =
        `${effectiveDateRange.end}T${effectiveDateRange.endTime}:59.999`;
    const overlappingReservations = reservations.filter((reservation) => {
        const reservationStart =
            `${reservation.borrowDate}T${reservation.startTime || '00:00'}:00.000`;
        const reservationEndDate =
            reservation.returnDate &&
            reservation.returnDate > reservation.endDate
                ? reservation.returnDate
                : reservation.endDate;
        const reservationEndTime =
            reservationEndDate === reservation.endDate
                ? reservation.endTime || '23:59'
                : '23:59';
        const reservationEnd =
            `${reservationEndDate}T${reservationEndTime}:59.999`;
        const overlapsSchedule =
            reservationStart <= rangeEnd && reservationEnd >= rangeStart;
        const wasPickedUp =
            reservation.pickedUpAt &&
            jakartaDateTime(reservation.pickedUpAt) <= rangeEnd;
        const isLegacyCheckedOut =
            reservation.approvalStatus === 'Disetujui' &&
            !reservation.quantityTrackingVersion &&
            !reservation.pickedUpAt &&
            (reservation.assets ?? []).some((asset) => {
                const status = assetStatusById.get(asset.id);
                return (
                    status === 'Dipinjam' ||
                    status === 'Diproses Pengembalian'
                );
            });
        return (
            overlapsSchedule ||
            Boolean(wasPickedUp) ||
            isLegacyCheckedOut
        );
    });

    const returnRequests = overlappingReservations.length
        ? await db
              .collection<ReturnDocument>('returns')
              .find(
                  {
                      borrowingId: {
                          $in: overlappingReservations.map(
                              (reservation) => reservation._id,
                          ),
                      },
                  },
                  { projection: { borrowingId: 1, assets: 1 } },
              )
              .toArray()
        : [];
    const releasedQuantityByReservationAsset = new Map<string, number>();
    const returnPendingQuantityByReservationAsset = new Map<string, number>();
    for (const returnRequest of returnRequests) {
        for (const returnedAsset of returnRequest.assets ?? []) {
            const key =
                `${returnRequest.borrowingId.toString()}:${returnedAsset.id}`;
            if (
                returnedAsset.id &&
                !returnedAsset.qrProcessedAt &&
                !returnedAsset.availableAt
            ) {
                returnPendingQuantityByReservationAsset.set(
                    key,
                    (returnPendingQuantityByReservationAsset.get(key) ?? 0) +
                        Math.max(0, returnedAsset.quantity),
                );
            }
            const releasedAt = jakartaDateTime(
                returnedAsset.availableAt ?? returnedAsset.qrProcessedAt,
            );
            if (
                !returnedAsset.id ||
                !releasedAt ||
                releasedAt > rangeStart
            ) {
                continue;
            }

            releasedQuantityByReservationAsset.set(
                key,
                (releasedQuantityByReservationAsset.get(key) ?? 0) +
                Math.max(0, returnedAsset.quantity),
            );
        }
    }

    const reservedQuantity = new Map<string, number>();
    const borrowedQuantity = new Map<string, number>();
    const pendingBorrowingQuantity = new Map<string, number>();
    const returnPendingQuantity = new Map<string, number>();
    for (const reservation of overlappingReservations) {
        const reservationStart =
            `${reservation.borrowDate}T${reservation.startTime || '00:00'}:00.000`;
        const reservationEndDate =
            reservation.returnDate &&
            reservation.returnDate > reservation.endDate
                ? reservation.returnDate
                : reservation.endDate;
        const reservationEndTime =
            reservationEndDate === reservation.endDate
                ? reservation.endTime || '23:59'
                : '23:59';
        const reservationEnd =
            `${reservationEndDate}T${reservationEndTime}:59.999`;
        const isScheduled =
            reservationStart <= rangeEnd && reservationEnd >= rangeStart;
        const isCheckedOut =
            reservation.pickedUpAt &&
            jakartaDateTime(reservation.pickedUpAt) <= rangeEnd;

        for (const asset of reservation.assets ?? []) {
            if (asset.unitIds?.length) continue;
            const status = assetStatusById.get(asset.id);
            const isLegacyCheckedOut =
                reservation.approvalStatus === 'Disetujui' &&
                !reservation.quantityTrackingVersion &&
                !reservation.pickedUpAt &&
                (status === 'Dipinjam' ||
                    status === 'Diproses Pengembalian');
            if (
                !isScheduled &&
                !isCheckedOut &&
                !isLegacyCheckedOut
            ) {
                continue;
            }

            const reservationAssetKey =
                `${reservation._id.toString()}:${asset.id}`;
            const reservedAfterReturns = Math.max(
                0,
                asset.quantity -
                    (releasedQuantityByReservationAsset.get(
                        reservationAssetKey,
                    ) ?? 0),
            );
            if (reservedAfterReturns === 0) continue;

            reservedQuantity.set(
                asset.id,
                (reservedQuantity.get(asset.id) ?? 0) +
                    reservedAfterReturns,
            );
            const pendingReturn = Math.min(
                reservedAfterReturns,
                returnPendingQuantityByReservationAsset.get(
                    reservationAssetKey,
                ) ?? 0,
            );
            if (pendingReturn > 0) {
                returnPendingQuantity.set(
                    asset.id,
                    (returnPendingQuantity.get(asset.id) ?? 0) +
                        pendingReturn,
                );
            }

            const remainingBorrowed =
                reservedAfterReturns - pendingReturn;
            const isLegacyReturnProcessing =
                isLegacyCheckedOut &&
                status === 'Diproses Pengembalian' &&
                pendingReturn === 0;
            if (remainingBorrowed <= 0) continue;
            if (isLegacyReturnProcessing) {
                returnPendingQuantity.set(
                    asset.id,
                    (returnPendingQuantity.get(asset.id) ?? 0) +
                        remainingBorrowed,
                );
            } else if (isCheckedOut || isLegacyCheckedOut) {
                borrowedQuantity.set(
                    asset.id,
                    (borrowedQuantity.get(asset.id) ?? 0) +
                        remainingBorrowed,
                );
            } else if (isScheduled) {
                pendingBorrowingQuantity.set(
                    asset.id,
                    (pendingBorrowingQuantity.get(asset.id) ?? 0) +
                        remainingBorrowed,
                );
            }
        }
    }

    const assetIdsAsStrings = assetDocuments.map((asset) =>
        asset._id.toString(),
    );
    const complaints = assetIdsAsStrings.length
        ? await db
              .collection<ComplaintDocument>('complaints')
              .find(
                  {
                      assetId: { $in: assetIdsAsStrings },
                      status: { $in: ['Menunggu', 'Diproses'] },
                  },
                  {
                      projection: {
                          assetId: 1,
                          sourceReturnAssetKey: 1,
                          status: 1,
                          quantity: 1,
                          unitIds: 1,
                          assets: 1,
                      },
                  },
              )
              .toArray()
        : [];
    const returnIds = Array.from(
        new Set(
            complaints.flatMap((complaint) => {
                const returnId =
                    complaint.sourceReturnAssetKey?.split(':')[0] ?? '';
                return ObjectId.isValid(returnId) ? [returnId] : [];
            }),
        ),
    ).map((id) => new ObjectId(id));
    const maintenanceReturns = returnIds.length
        ? await db
              .collection<ReturnDocument>('returns')
              .find(
                  { _id: { $in: returnIds } },
                  { projection: { assets: 1 } },
              )
              .toArray()
        : [];
    const returnedQuantityByAsset = new Map<string, number>();
    for (const returnRequest of maintenanceReturns) {
        for (const returnedAsset of returnRequest.assets ?? []) {
            const key =
                `${returnRequest._id.toString()}:${returnedAsset.id}`;
            returnedQuantityByAsset.set(
                key,
                Math.max(0, returnedAsset.quantity),
            );
        }
    }

    const maintenanceQuantity = new Map<string, number>();
    const maintenanceAllUnits = new Set<string>();
    const pendingMaintenanceAssetIds = new Set(
        complaints
            .filter((complaint) => complaint.status === 'Menunggu')
            .flatMap((complaint) =>
                complaint.assets?.length
                    ? complaint.assets.map((asset) => asset.id)
                    : [complaint.assetId],
            ),
    );
    for (const complaint of complaints) {
        if (complaint.status !== 'Diproses') continue;
        if (complaint.assets?.length) {
            for (const asset of complaint.assets) {
                if (asset.unitIds?.length) continue;
                if (
                    !Number.isInteger(asset.quantity) ||
                    asset.quantity < 1
                ) {
                    maintenanceAllUnits.add(asset.id);
                    continue;
                }
                maintenanceQuantity.set(
                    asset.id,
                    (maintenanceQuantity.get(asset.id) ?? 0) +
                        asset.quantity,
                );
            }
            continue;
        }
        if (complaint.unitIds?.length) continue;
        const sourceKey = complaint.sourceReturnAssetKey;
        const sourceQuantity = sourceKey
            ? returnedQuantityByAsset.get(sourceKey)
            : complaint.quantity;
        const affectedQuantity = sourceQuantity ?? complaint.quantity;
        if (
            typeof affectedQuantity !== 'number' ||
            !Number.isInteger(affectedQuantity) ||
            affectedQuantity < 1
        ) {
            maintenanceAllUnits.add(complaint.assetId);
            continue;
        }
        maintenanceQuantity.set(
            complaint.assetId,
            (maintenanceQuantity.get(complaint.assetId) ?? 0) +
                affectedQuantity,
        );
    }

    const displayedAssets = await listAssetDisplays(db, assetDocuments);

    return displayedAssets.map((asset) => {
        const totalQuantity = asset.quantity;
        const legacyReserved = reservedQuantity.get(asset.id) ?? 0;
        const legacyBorrowed = borrowedQuantity.get(asset.id) ?? 0;
        const legacyPendingBorrowing =
            pendingBorrowingQuantity.get(asset.id) ?? 0;
        const legacyReturnPending =
            returnPendingQuantity.get(asset.id) ?? 0;
        const classifiedReserved =
            legacyBorrowed +
            legacyPendingBorrowing +
            legacyReturnPending;
        const unclassifiedReserved = Math.max(
            0,
            legacyReserved - classifiedReserved,
        );
        if (unclassifiedReserved > 0) {
            if (asset.status === 'Diproses Pengembalian') {
                returnPendingQuantity.set(
                    asset.id,
                    legacyReturnPending + unclassifiedReserved,
                );
            } else if (asset.status === 'Dipinjam') {
                borrowedQuantity.set(
                    asset.id,
                    legacyBorrowed + unclassifiedReserved,
                );
            } else {
                pendingBorrowingQuantity.set(
                    asset.id,
                    legacyPendingBorrowing + unclassifiedReserved,
                );
            }
        }
        const trackedUnits = unitTrackingAssetIds.has(asset.id);
        const unitCounts = new Map<string, number>();
        for (const unit of asset.units) {
            unitCounts.set(
                unit.status,
                (unitCounts.get(unit.status) ?? 0) + 1,
            );
        }
        const hasMaintenanceComplaint = maintenanceQuantity.has(asset.id);
        const statusBlocksAllUnits =
            maintenanceAllUnits.has(asset.id) ||
            (!hasMaintenanceComplaint &&
                !pendingMaintenanceAssetIds.has(asset.id) &&
                (asset.status === 'Diproses Maintenance' ||
                    asset.status === 'Maintenance'));
        const legacyMaintenance = statusBlocksAllUnits
            ? Math.max(0, totalQuantity - legacyReserved)
            : maintenanceQuantity.get(asset.id) ?? 0;
        const trackedAvailableUnits = trackedUnits
            ? asset.units.filter((unit) => unit.status === 'Tersedia')
            : [];
        const availableUnitCandidates = trackedUnits
            ? trackedAvailableUnits
            : asset.units.filter((unit) => unit.status === 'Tersedia');
        const availableUnits = availableUnitCandidates.slice(
            Math.min(
                legacyReserved + legacyMaintenance,
                availableUnitCandidates.length,
            ),
        );
        const reserved = trackedUnits
            ? Math.min(
                  totalQuantity,
                  legacyReserved +
                      (unitCounts.get('Diproses Peminjam') ?? 0) +
                      (unitCounts.get('Dipinjam') ?? 0) +
                      (unitCounts.get('Diproses Pengembalian') ?? 0),
              )
            : legacyReserved;
        const borrowed = trackedUnits
            ? (unitCounts.get('Dipinjam') ?? 0) + legacyBorrowed
            : legacyBorrowed;
        const pendingBorrowing = trackedUnits
            ? (unitCounts.get('Diproses Peminjam') ?? 0) +
              legacyPendingBorrowing
            : legacyPendingBorrowing;
        const returnPending = trackedUnits
            ? (unitCounts.get('Diproses Pengembalian') ?? 0) +
              legacyReturnPending
            : legacyReturnPending;
        const trackedMaintenance =
            trackedUnits
                ? (unitCounts.get('Diproses Maintenance') ?? 0) +
                  (unitCounts.get('Maintenance') ?? 0) +
                  legacyMaintenance
                : 0;
        const maintenanceCapacity = Math.max(0, totalQuantity - reserved);
        const maintenance = Math.min(
            maintenanceCapacity,
            trackedUnits
                ? trackedMaintenance
                : legacyMaintenance,
        );
        const available = asset.status === 'Tidak Aktif'
            ? 0
            : trackedUnits
              ? availableUnits.length
              : Math.max(0, totalQuantity - reserved - maintenance);
        const statusBreakdown: { status: string; quantity: number }[] = [];
        if (asset.status === 'Tidak Aktif') {
            statusBreakdown.push({
                status: 'Tidak Aktif',
                quantity: totalQuantity,
            });
        } else {
            if (available > 0) {
                statusBreakdown.push({
                    status: 'Tersedia',
                    quantity: available,
                });
            }
            const pendingBorrowingCount = pendingBorrowing;
            if (pendingBorrowingCount > 0) {
                statusBreakdown.push({
                    status: 'Diproses Peminjam',
                    quantity: pendingBorrowingCount,
                });
            }
            const borrowedCount = borrowed;
            if (borrowedCount > 0) {
                statusBreakdown.push({
                    status: 'Dipinjam',
                    quantity: borrowedCount,
                });
            }
            const returnPendingCount = returnPending;
            if (returnPendingCount > 0) {
                statusBreakdown.push({
                    status: 'Diproses Pengembalian',
                    quantity: returnPendingCount,
                });
            }
            if (trackedUnits) {
                const pendingMaintenanceCount =
                    unitCounts.get('Diproses Maintenance') ?? 0;
                const inMaintenanceCount =
                    unitCounts.get('Maintenance') ?? 0;
                if (pendingMaintenanceCount > 0) {
                    statusBreakdown.push({
                        status: 'Diproses Maintenance',
                        quantity: pendingMaintenanceCount,
                    });
                }
                if (inMaintenanceCount > 0) {
                    statusBreakdown.push({
                        status: 'Maintenance',
                        quantity: inMaintenanceCount,
                    });
                }
                const legacyMaintenanceCount = Math.max(
                    0,
                    maintenance - pendingMaintenanceCount - inMaintenanceCount,
                );
                if (legacyMaintenanceCount > 0) {
                    statusBreakdown.push({
                        status:
                            asset.status === 'Diproses Maintenance'
                                ? 'Diproses Maintenance'
                                : 'Maintenance',
                        quantity: legacyMaintenanceCount,
                    });
                }
            } else if (maintenance > 0) {
                statusBreakdown.push({
                    status:
                        asset.status === 'Diproses Maintenance'
                            ? 'Diproses Maintenance'
                            : 'Maintenance',
                    quantity: maintenance,
                });
            }
        }
        return {
            id: asset.id,
            code: asset.code,
            name: asset.name,
            type: asset.category,
            image: asset.images[0] ?? '',
            location: asset.locationName ?? '',
            condition: asset.condition,
            availableQuantity: available,
            availabilityStatus: getAssetAvailabilityStatus(asset.status, {
                availableQuantity: available,
                totalQuantity,
                reservedQuantity: reserved,
                borrowedQuantity: borrowed,
                pendingBorrowingQuantity: pendingBorrowing,
                returnPendingQuantity: returnPending,
                maintenanceQuantity: maintenance,
            }),
            summary: asset.description,
            images: asset.images,
            locationName: asset.locationName,
            locationImages: asset.locationImages,
            assetTypeName: asset.type,
            brand: asset.brand,
            model: asset.model,
            specification: asset.specification,
            unit: asset.unit,
            responsiblePerson: asset.responsiblePerson,
            acquisitionDate: asset.acquisitionDate,
            price: asset.price,
            fundingSource: asset.fundingSource,
            status: asset.status,
            totalQuantity,
            reservedQuantity: reserved,
            borrowedQuantity: borrowed,
            pendingBorrowingQuantity: pendingBorrowing,
            returnPendingQuantity: returnPending,
            maintenanceQuantity: maintenance,
            statusBreakdown,
            availableUnits: availableUnits.map(({ id, code }) => ({
                id,
                code,
            })),
        };
    });
}
