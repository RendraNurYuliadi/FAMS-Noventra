import {
    withActivity,
    type UserNotification,
} from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/server/db';
import {
    reportManagementError,
    requireBorrowingManager,
} from '@/lib/server/management';
import {
    type AssetCondition,
    type AssetDocument,
    type AssetStatus,
} from '@/lib/server/assets';
import { transitionAssetUnits } from '@/lib/server/asset-units';
import {
    markQrReturnProcessed,
    rollbackQrReturnProcessed,
} from '@/lib/server/qr-returns';
import { ensureReturnMaintenanceCases } from '@/lib/server/return-maintenance';
import {
    ensureReturnDataModel,
    type ReturnDocument,
} from '@/lib/server/returns';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };
const conditions: readonly AssetCondition[] = [
    'Baik',
    'Rusak Ringan',
    'Rusak Berat',
];

function isAssetCondition(value: unknown): value is AssetCondition {
    return (
        typeof value === 'string' &&
        conditions.some((condition) => condition === value)
    );
}

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

async function PATCHHandler(request: Request, { params }: RouteContext) {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const { id } = await params;
        if (!ObjectId.isValid(id) || !ObjectId.isValid(access.user.id)) {
            return errorResponse('Data pengembalian tidak valid.', 400);
        }

        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return errorResponse('Data pemeriksaan tidak valid.', 400);
        }
        const assetIdValue =
            typeof payload === 'object' &&
            payload !== null &&
            'assetId' in payload
                ? payload.assetId
                : undefined;
        const conditionValue =
            typeof payload === 'object' &&
            payload !== null &&
            'condition' in payload
                ? payload.condition
                : undefined;
        const unitIdValue =
            typeof payload === 'object' &&
            payload !== null &&
            'unitId' in payload
                ? payload.unitId
                : undefined;
        const notesValue =
            typeof payload === 'object' &&
            payload !== null &&
            'notes' in payload
                ? payload.notes
                : undefined;
        if (
            typeof payload !== 'object' ||
            payload === null ||
            typeof assetIdValue !== 'string' ||
            !ObjectId.isValid(assetIdValue) ||
            (unitIdValue !== undefined &&
                (typeof unitIdValue !== 'string' ||
                    unitIdValue.length > 100)) ||
            !isAssetCondition(conditionValue) ||
            (notesValue !== undefined &&
                (typeof notesValue !== 'string' ||
                    notesValue.trim().length > 2000))
        ) {
            return errorResponse('Lengkapi kondisi aset dengan benar.');
        }

        const assetIdString = assetIdValue;
        const unitId =
            typeof unitIdValue === 'string' ? unitIdValue : undefined;
        const inspectionCondition = conditionValue;
        const notes = typeof notesValue === 'string' ? notesValue.trim() : '';
        const db = await getDb();
        await ensureReturnDataModel(db);
        const returnId = new ObjectId(id);
        const returnCollection =
            db.collection<ReturnDocument>('returns');
        const returnRequest = await returnCollection.findOne({
            _id: returnId,
        });
        if (!returnRequest) {
            return errorResponse('Data pengembalian tidak ditemukan.', 404);
        }
        const returnAsset = returnRequest.assets.find(
            (asset) =>
                asset.id === assetIdString &&
                (!unitId || asset.unitIds?.includes(unitId)),
        );
        if (!returnAsset) {
            return errorResponse(
                'Aset tersebut tidak tercatat pada pengembalian ini.',
                404,
            );
        }
        if (returnAsset.unitIds?.length && !unitId) {
            return errorResponse(
                'Identitas QR unit wajib disertakan untuk pemeriksaan aset ini.',
                400,
            );
        }
        if (returnAsset.availableAt || returnAsset.qrProcessedAt) {
            return errorResponse(
                'Pemeriksaan tidak dapat diubah setelah aset diproses melalui QR.',
                409,
            );
        }

        const assetCollection = db.collection<AssetDocument>('assets');
        const asset = await assetCollection.findOne({
            _id: new ObjectId(assetIdString),
        });
        if (!asset) {
            return errorResponse('Data aset tidak ditemukan.', 404);
        }

        const now = new Date();
        const inspectorId = new ObjectId(access.user.id);
        const oldInspectedAt = returnAsset.inspectedAt;
        const oldInspectedBy = returnAsset.inspectedBy;
        const oldInspectionCondition = returnAsset.inspectionCondition;
        const oldInspectionNotes = returnAsset.inspectionNotes;
        const returnFilter = {
            _id: returnId,
            assets: {
                $elemMatch: {
                    id: assetIdString,
                    ...(unitId ? { unitIds: unitId } : {}),
                    ...(oldInspectedAt
                        ? { inspectedAt: oldInspectedAt }
                        : { inspectedAt: { $exists: false } }),
                    availableAt: { $exists: false },
                    qrProcessedAt: { $exists: false },
                },
            },
        };
        const restoreInspection = async () => {
            const result = await returnCollection.updateOne(
                {
                    _id: returnId,
                    assets: {
                        $elemMatch: {
                            id: assetIdString,
                            ...(unitId ? { unitIds: unitId } : {}),
                            inspectedAt: now,
                            qrProcessedAt: { $exists: false },
                            availableAt: { $exists: false },
                        },
                    },
                },
                {
                    $set: {
                        ...(oldInspectedAt
                            ? { 'assets.$.inspectedAt': oldInspectedAt }
                            : {}),
                        ...(oldInspectedBy
                            ? { 'assets.$.inspectedBy': oldInspectedBy }
                            : {}),
                        ...(oldInspectionCondition
                            ? {
                                  'assets.$.inspectionCondition':
                                      oldInspectionCondition,
                              }
                            : {}),
                        ...(oldInspectionNotes !== undefined
                            ? {
                                  'assets.$.inspectionNotes':
                                      oldInspectionNotes,
                              }
                            : {}),
                        updatedAt: new Date(),
                    },
                    $unset: {
                        ...(!oldInspectedAt
                            ? { 'assets.$.inspectedAt': '' }
                            : {}),
                        ...(!oldInspectedBy
                            ? { 'assets.$.inspectedBy': '' }
                            : {}),
                        ...(!oldInspectionCondition
                            ? { 'assets.$.inspectionCondition': '' }
                            : {}),
                        ...(oldInspectionNotes === undefined
                            ? { 'assets.$.inspectionNotes': '' }
                            : {}),
                    },
                },
            );
            if (result.modifiedCount !== 1) {
                throw new Error(
                    'Data pemeriksaan tidak dapat dipulihkan setelah proses pengembalian gagal.',
                );
            }
        };

        const returnUpdate = await returnCollection.updateOne(
            returnFilter,
            {
                $set: {
                    'assets.$.inspectionCondition': inspectionCondition,
                    'assets.$.inspectionNotes': notes,
                    'assets.$.inspectedAt': now,
                    'assets.$.inspectedBy': inspectorId,
                    updatedAt: now,
                },
            },
        );
        if (returnUpdate.matchedCount !== 1) {
            return errorResponse(
                'Data pemeriksaan berubah. Muat ulang lalu coba lagi.',
                409,
            );
        }

        let qrProcessed = false;
        const restoreQrProcessing = async () => {
            if (!qrProcessed) return;
            await rollbackQrReturnProcessed(
                db,
                returnId,
                assetIdString,
                now,
                inspectorId,
                true,
                unitId,
            );
        };
        try {
            const marked = await markQrReturnProcessed(
                db,
                returnId,
                assetIdString,
                inspectionCondition,
                now,
                inspectorId,
                unitId,
            );
            if (!marked) {
                return errorResponse(
                    'Data pengembalian berubah. Muat ulang lalu coba lagi.',
                    409,
                );
            }
            qrProcessed = true;
        } catch (error) {
            await restoreInspection();
            throw error;
        }

        const nextStatus: AssetStatus =
            inspectionCondition === 'Baik' ? 'Tersedia' : 'Maintenance';
        const previousUnit = unitId
            ? asset.units?.find((unit) => unit.id === unitId)
            : undefined;
        let statusChanged = false;
        let maintenanceCreationStarted = false;
        try {
            if (unitId) {
                const transitioned = await transitionAssetUnits(
                    db,
                    asset._id,
                    [unitId],
                    ['Diproses Pengembalian'],
                    nextStatus,
                    inspectionCondition,
                );
                if (!transitioned) {
                    throw new Error(
                        'Status unit berubah sebelum hasil pemeriksaan diterapkan. Muat ulang data.',
                    );
                }
            } else {
                const changed = await assetCollection.updateOne(
                    {
                        _id: asset._id,
                        status: 'Diproses Pengembalian',
                    },
                    {
                        $set: {
                            status: nextStatus,
                            condition: inspectionCondition,
                            updatedAt: now,
                        },
                    },
                );
                if (changed.modifiedCount !== 1) {
                    throw new Error(
                        'Status aset berubah sebelum hasil pemeriksaan diterapkan. Muat ulang data.',
                    );
                }
            }
            statusChanged = true;

            if (inspectionCondition !== 'Baik') {
                maintenanceCreationStarted = true;
                await ensureReturnMaintenanceCases(db, {
                    returnIds: [returnId],
                    actorId: inspectorId,
                    actorName: access.user.name,
                    notifyManagers: true,
                });
            }
        } catch (error) {
            if (maintenanceCreationStarted) throw error;

            const rollbackErrors: unknown[] = [];
            if (statusChanged) {
                try {
                    const rolledBack = unitId
                        ? await transitionAssetUnits(
                              db,
                              asset._id,
                              [unitId],
                              [nextStatus],
                              'Diproses Pengembalian',
                              previousUnit?.condition,
                          )
                        : (
                              await assetCollection.updateOne(
                                  {
                                      _id: asset._id,
                                      status: nextStatus,
                                      condition: inspectionCondition,
                                      updatedAt: now,
                                  },
                                  {
                                      $set: {
                                          status: asset.status,
                                          condition: asset.condition,
                                          updatedAt: new Date(),
                                      },
                                  },
                              )
                          ).modifiedCount === 1;
                    if (!rolledBack) {
                        throw new Error(
                            'Status aset tidak dapat dipulihkan setelah pemeriksaan gagal.',
                        );
                    }
                } catch (rollbackError) {
                    rollbackErrors.push(rollbackError);
                }
            }
            try {
                await restoreQrProcessing();
            } catch (rollbackError) {
                rollbackErrors.push(rollbackError);
            }
            try {
                await restoreInspection();
            } catch (rollbackError) {
                rollbackErrors.push(rollbackError);
            }
            if (rollbackErrors.length) {
                throw new Error(
                    'Penerapan hasil pemeriksaan gagal dan sebagian data tidak dapat dipulihkan.',
                    { cause: new AggregateError([error, ...rollbackErrors]) },
                );
            }
            throw error;
        }

        let testimonialNotificationWarning = '';
        try {
            const completedReturn = await returnCollection.findOne(
                { _id: returnId },
                { projection: { userId: 1, code: 1, assets: 1 } },
            );
            if (
                completedReturn &&
                completedReturn.assets.length > 0 &&
                completedReturn.assets.every(
                    (returnAsset) =>
                        returnAsset.qrProcessedAt || returnAsset.availableAt,
                )
            ) {
                const notifications =
                    db.collection<UserNotification>('notifications');
                const notificationPath =
                    `/events/testimonial/return/${returnId.toString()}`;
                const existingNotification = await notifications.findOne(
                    {
                        userId: completedReturn.userId,
                        path: notificationPath,
                    },
                    { projection: { _id: 1 } },
                );
                if (!existingNotification) {
                    await notifications.insertOne({
                        userId: completedReturn.userId,
                        title: 'Pengembalian selesai — bagikan testimoni',
                        description:
                            `Pengembalian ${completedReturn.code} sudah selesai diproses. Ceritakan pengalaman Anda dengan mengirim testimoni.`,
                        severity: 'success',
                        href: '/dashboard/pengembalian/testimoni',
                        actorName: 'Sistem FAMS',
                        method: '',
                        path: notificationPath,
                        status: 'unread',
                        createdAt: now,
                        readAt: null,
                    });
                }
            }
        } catch (notificationError) {
            console.error(
                'FAMS could not create the return testimonial notification:',
                notificationError,
            );
            testimonialNotificationWarning =
                'Pengembalian selesai, tetapi notifikasi permintaan testimoni gagal dibuat.';
        }

        return NextResponse.json({
            saved: true,
            status: nextStatus,
            message:
                nextStatus === 'Tersedia'
                    ? 'Pemeriksaan selesai. Aset kembali tersedia.'
                    : 'Pemeriksaan selesai. Aset langsung masuk Maintenance.',
            testimonialNotificationWarning,
        });
    } catch (error) {
        return reportManagementError('return asset inspection', error);
    }
}
export const PATCH = withActivity(PATCHHandler);
