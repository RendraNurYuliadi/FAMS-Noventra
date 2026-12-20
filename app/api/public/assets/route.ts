import { NextResponse } from 'next/server';
import { withActivity } from '@/lib/server/activity';
import { getSessionUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import {
    ensureAssetDataModel,
    listAssetDisplays,
    type AssetDocument,
} from '@/lib/server/assets';
import {
    ensureBorrowingApprovalStatuses,
    getBorrowedUnitCodes,
    type BorrowingDocument,
} from '@/lib/server/borrowings';
import { getBorrowingAssetAvailability } from '@/lib/server/borrowing-availability';
import { reportManagementError } from '@/lib/server/management';
import { getQrProcessedReturnAssetKeys } from '@/lib/server/returns';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type PublicMaintenanceDocument = {
    assetId: string;
    status: string;
    priority: string;
    conditionAtReport: string;
    category: string;
    location: string;
    reportedAt: Date | string;
    quantity?: number;
    assets?: { id: string; quantity?: number }[];
    maintenanceSchedule?: {
        startDate?: string;
        endDate?: string;
        date?: string;
        startTime: string;
        endTime: string;
    } | null;
};

async function GETHandler() {
    try {
        const user = await getSessionUser();
        const canViewUnitQr =
            user?.role === 'admin' || user?.role === 'pengelola';
        const db = await getDb();
        await ensureAssetDataModel(db);
        const assetDocuments = await db
            .collection<AssetDocument>('assets')
            .find({})
            .sort({ createdAt: -1 })
            .toArray();
        const assetDocumentsById = new Map(
            assetDocuments.map((asset) => [asset._id.toString(), asset]),
        );
        const borrowings = db.collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(borrowings);
        const [totalBorrowings, pendingApprovals, pendingDamageReports] =
            await Promise.all([
                borrowings.countDocuments(),
                borrowings.countDocuments({
                    approvalStatus: 'Menunggu Persetujuan',
                }),
                db
                    .collection<{ status: string }>('complaints')
                    .countDocuments({ status: 'Menunggu' }),
            ]);
        const assetsWithBorrowingProgress = assetDocuments.filter((asset) =>
            [
                'Diproses Peminjam',
                'Dipinjam',
                'Diproses Pengembalian',
            ].includes(asset.status),
        );
        const borrowingsByAssetId = new Map<string, BorrowingDocument[]>();

        if (assetsWithBorrowingProgress.length > 0) {
            const assetIds = assetsWithBorrowingProgress.map((asset) =>
                asset._id.toString(),
            );
            const activeBorrowings = await borrowings
                .find(
                    {
                        approvalStatus: {
                            $in: ['Menunggu Persetujuan', 'Disetujui'],
                        },
                        'assets.id': { $in: assetIds },
                    },
                    {
                        projection: {
                            code: 1,
                            approvalStatus: 1,
                            submittedAt: 1,
                            borrowDate: 1,
                            startTime: 1,
                            returnDate: 1,
                            endTime: 1,
                            assets: 1,
                        },
                    },
                )
                .sort({ createdAt: -1 })
                .toArray();
            const qrProcessedReturnAssetKeys =
                await getQrProcessedReturnAssetKeys(
                    db,
                    activeBorrowings.map((borrowing) => borrowing._id),
                );
            const assetsById = new Map(
                assetsWithBorrowingProgress.map((asset) => [
                    asset._id.toString(),
                    asset,
                ]),
            );

            for (const borrowing of activeBorrowings) {
                for (const borrowingAsset of borrowing.assets ?? []) {
                    const asset = assetsById.get(borrowingAsset.id);
                    if (!asset) continue;

                    if (
                        qrProcessedReturnAssetKeys.has(
                            `${borrowing._id.toString()}:${borrowingAsset.id}`,
                        )
                    ) {
                        continue;
                    }

                    const expectedApprovalStatus =
                        asset.status === 'Diproses Peminjam'
                            ? 'Menunggu Persetujuan'
                            : 'Disetujui';
                    if (borrowing.approvalStatus !== expectedApprovalStatus) {
                        continue;
                    }

                    const key = asset._id.toString();
                    const assetBorrowings =
                        borrowingsByAssetId.get(key) ?? [];
                    if (
                        !assetBorrowings.some((item) =>
                            item._id.equals(borrowing._id),
                        )
                    ) {
                        assetBorrowings.push(borrowing);
                        borrowingsByAssetId.set(key, assetBorrowings);
                    }
                }
            }
        }
        const displays = await listAssetDisplays(db, assetDocuments);
        const availability = await getBorrowingAssetAvailability(
            db,
            undefined,
            assetDocuments.map((asset) => asset._id),
        );
        const availabilityByAssetId = new Map(
            availability.map((item) => [item.id, item]),
        );
        const maintenanceReports = assetDocuments.length
            ? await db
                  .collection<PublicMaintenanceDocument>('complaints')
                  .find(
                      {
                          status: 'Diproses',
                          $or: [
                              {
                                  assetId: {
                                      $in: assetDocuments.map((asset) =>
                                          asset._id.toString(),
                                      ),
                                  },
                              },
                              {
                                  'assets.id': {
                                      $in: assetDocuments.map((asset) =>
                                          asset._id.toString(),
                                      ),
                                  },
                              },
                          ],
                      },
                      {
                          projection: {
                              assetId: 1,
                              status: 1,
                              priority: 1,
                              conditionAtReport: 1,
                              category: 1,
                              location: 1,
                              reportedAt: 1,
                              quantity: 1,
                              assets: 1,
                              maintenanceSchedule: 1,
                          },
                      },
                  )
                  .sort({ reportedAt: -1 })
                  .toArray()
            : [];
        const publicMaintenanceByAssetId = new Map<
            string,
            {
                status: string;
                priority: string;
                conditionAtReport: string;
                category: string;
                location: string;
                reportedAt: string;
                quantity?: number;
                maintenanceSchedule?: {
                    startDate: string;
                    endDate: string;
                    startTime: string;
                    endTime: string;
                } | null;
            }
        >();
        const publicAssetIds = new Set(
            assetDocuments.map((asset) => asset._id.toString()),
        );
        for (const complaint of maintenanceReports) {
            const relatedAssetIds = new Set([
                complaint.assetId,
                ...(complaint.assets ?? []).map((asset) => asset.id),
            ]);
            for (const assetId of relatedAssetIds) {
                if (
                    !publicAssetIds.has(assetId) ||
                    publicMaintenanceByAssetId.has(assetId)
                ) {
                    continue;
                }

                const schedule = complaint.maintenanceSchedule;
                const relatedAsset = complaint.assets?.find(
                    (asset) => asset.id === assetId,
                );
                publicMaintenanceByAssetId.set(assetId, {
                    status: complaint.status,
                    priority: complaint.priority,
                    conditionAtReport: complaint.conditionAtReport,
                    category: complaint.category,
                    location: complaint.location,
                    reportedAt:
                        complaint.reportedAt instanceof Date
                            ? complaint.reportedAt.toISOString()
                            : complaint.reportedAt,
                    ...(relatedAsset?.quantity !== undefined ||
                    complaint.quantity !== undefined
                        ? {
                              quantity:
                                  relatedAsset?.quantity ??
                                  complaint.quantity,
                          }
                        : {}),
                    maintenanceSchedule: schedule
                        ? {
                              startDate:
                                  schedule.startDate ?? schedule.date ?? '',
                              endDate:
                                  schedule.endDate ?? schedule.date ?? '',
                              startTime: schedule.startTime,
                              endTime: schedule.endTime,
                          }
                        : null,
                });
            }
        }

        return NextResponse.json({
            summary: {
                totalBorrowings,
                pendingApprovals,
                pendingDamageReports,
            },
            assets: displays.map((asset) => ({
                id: asset.id,
                code: asset.code,
                name: asset.name,
                category: asset.category,
                locationName: asset.locationName,
                locationImages: asset.locationImages,
                type: asset.type,
                brand: asset.brand,
                model: asset.model,
                specification: asset.specification,
                unit: asset.unit,
                responsiblePerson: asset.responsiblePerson,
                quantity: asset.quantity,
                ...(canViewUnitQr ? { units: asset.units } : {}),
                condition: asset.condition,
                status: asset.status,
                statusBreakdown:
                    availabilityByAssetId.get(asset.id)?.statusBreakdown ?? [],
                createdAt: asset.createdAt,
                acquisitionDate: asset.acquisitionDate,
                price: asset.price,
                fundingSource: asset.fundingSource,
                description: asset.description,
                images: asset.images,
                publicMaintenance:
                    publicMaintenanceByAssetId.get(asset.id) ?? null,
                borrowingProgress: (
                    borrowingsByAssetId.get(asset.id) ?? []
                ).map((borrowing) => {
                    const borrowedAsset = borrowing.assets?.find(
                        (item) => item.id === asset.id,
                    );
                    if (!borrowedAsset) {
                        throw new Error(
                            'Jumlah aset pada tiket peminjaman tidak tersedia.',
                        );
                    }

                    return {
                        code: '',
                        quantity: borrowedAsset.quantity,
                        ...(canViewUnitQr
                            ? {
                                  unitCodes: getBorrowedUnitCodes(
                                      borrowedAsset,
                                      assetDocumentsById.get(asset.id),
                                  ),
                              }
                            : {}),
                        approvalStatus:
                            borrowing.approvalStatus ??
                            'Menunggu Persetujuan',
                        borrower: 'Peminjam terdaftar',
                        borrowerPhoto: '',
                        borrowerType: '',
                        identity: '',
                        submittedAt: borrowing.submittedAt,
                        borrowDate: borrowing.borrowDate,
                        startTime: borrowing.startTime,
                        returnDate: borrowing.returnDate,
                        endTime: borrowing.endTime,
                    };
                }),
            })),
        });
    } catch (error) {
        return reportManagementError('public asset catalog', error);
    }
}

export const GET = withActivity(GETHandler);
