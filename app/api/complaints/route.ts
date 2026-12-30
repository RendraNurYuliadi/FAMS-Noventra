import { withActivity } from '@/lib/server/activity';
import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { ObjectId, type Collection } from 'mongodb';
import { getSessionUser } from '@/lib/server/auth';
import {
    ensureAssetDataModel,
    listAssetDisplays,
    type AssetCondition,
    type AssetDocument,
} from '@/lib/server/assets';
import { getBorrowingAssetAvailability } from '@/lib/server/borrowing-availability';
import { getDb } from '@/lib/server/db';
import {
    handleManagementImageError,
    removeManagementImage,
    reportManagementError,
    storeManagementImage,
} from '@/lib/server/management';
import {
    isManagementImageUrl,
    readImageUrls,
    safeExternalImageUrls,
} from '@/lib/server/image-url';
import { ensureReturnMaintenanceCases } from '@/lib/server/return-maintenance';
import type { ReturnDocument } from '@/lib/server/returns';
import {
    displayManagedUser,
    type ManagedUserDocument,
} from '@/lib/server/user-management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ComplaintStatus = 'Menunggu' | 'Diproses' | 'Selesai' | 'Ditolak';
type ComplaintPriority = 'Rendah' | 'Sedang' | 'Darurat';
type StoredComplaintPriority = ComplaintPriority | 'Tinggi';

type ComplaintHistoryEvent = {
    status: ComplaintStatus;
    action: string;
    note: string;
    actorId: ObjectId;
    actorName: string;
    createdAt: Date;
};

const maxComplaintPhotos = 10;

async function removeStoredPhotos(paths: string[]) {
    await Promise.all(
        paths.map(async (photo) => {
            try {
                await removeManagementImage(photo);
            } catch (error) {
                console.error(
                    'FAMS could not remove a failed complaint photo:',
                    error,
                );
            }
        }),
    );
    paths.length = 0;
}

export type MaintenanceScheduleDocument = {
    startDate: string;
    endDate: string;
    date?: string;
    startTime: string;
    endTime: string;
    technician: string;
    notes: string;
    scheduledBy: ObjectId;
    updatedAt: Date;
};

export type ComplaintAssetDocument = {
    id: string;
    code: string;
    name: string;
    category: string;
    location: string;
    conditionAtReport: AssetCondition;
    quantity: number;
    unitIds: string[];
    unitCodes: string[];
};

export type ComplaintDocument = {
    _id: ObjectId;
    code: string;
    userId: ObjectId;
    reporter: string;
    reporterId: string;
    reporterPhone?: string;
    reporterEmail?: string;
    reporterType?: string;
    reporterFaculty?: string;
    reporterStudyProgram?: string;
    reporterPosition?: string;
    reporterAddress?: string;
    assetId: string;
    assetCode: string;
    assetName: string;
    category: string;
    location: string;
    conditionAtReport: AssetCondition;
    priority: StoredComplaintPriority;
    status: ComplaintStatus;
    title: string;
    description: string;
    quantity?: number;
    unitIds?: string[];
    unitCodes?: string[];
    assets?: ComplaintAssetDocument[];
    photos?: string[];
    imageUrls?: string[];
    reportedAt: Date;
    updatedAt: Date;
    handler: string;
    followUp: string;
    sourceReturnAssetKey?: string;
    returnInspectionApproved?: boolean;
    maintenanceSchedule?: MaintenanceScheduleDocument;
    history: ComplaintHistoryEvent[];
};

function isComplaintPriority(value: string): value is ComplaintPriority {
    return (
        value === 'Rendah' ||
        value === 'Sedang' ||
        value === 'Darurat'
    );
}

function parseComplaintAssetSelections(value: FormDataEntryValue | null) {
    if (typeof value !== 'string') return null;
    try {
        const parsed: unknown = JSON.parse(value);
        if (!Array.isArray(parsed) || parsed.length < 1 || parsed.length > 20) {
            return null;
        }
        const selections = parsed.map((item) => {
            if (
                typeof item !== 'object' ||
                item === null ||
                !('id' in item) ||
                typeof item.id !== 'string' ||
                !ObjectId.isValid(item.id) ||
                !('quantity' in item) ||
                typeof item.quantity !== 'number' ||
                !Number.isSafeInteger(item.quantity) ||
                item.quantity < 1 ||
                !('unitIds' in item) ||
                !Array.isArray(item.unitIds) ||
                item.unitIds.some(
                    (unitId: unknown) => typeof unitId !== 'string',
                )
            ) {
                return null;
            }
            return {
                id: item.id,
                quantity: item.quantity,
                unitIds: item.unitIds,
            };
        });
        if (selections.some((selection) => selection === null)) {
            return null;
        }
        const valid = selections.filter(
            (
                selection,
            ): selection is {
                id: string;
                quantity: number;
                unitIds: string[];
            } => selection !== null,
        );
        const allUnitIds = valid.flatMap((selection) => selection.unitIds);
        return new Set(valid.map((selection) => selection.id)).size ===
            valid.length &&
            new Set(allUnitIds).size === allUnitIds.length &&
            valid.every(
                (selection) =>
                    selection.unitIds.length === selection.quantity,
            )
            ? valid
            : null;
    } catch {
        return null;
    }
}

let complaintPriorityMigration: Promise<void> | null = null;
let maintenanceCaseSync:
    | { expiresAt: number; promise: Promise<unknown> }
    | undefined;

async function syncReturnMaintenanceCases(db: Awaited<ReturnType<typeof getDb>>) {
    const now = Date.now();
    if (maintenanceCaseSync && maintenanceCaseSync.expiresAt > now) {
        await maintenanceCaseSync.promise;
        return;
    }

    let promise: Promise<unknown>;
    promise = ensureReturnMaintenanceCases(db, {
        notifyManagers: true,
    }).catch((error: unknown) => {
        if (maintenanceCaseSync?.promise === promise) {
            maintenanceCaseSync = undefined;
        }
        throw error;
    });
    maintenanceCaseSync = {
        expiresAt: now + 30_000,
        promise,
    };
    await promise;
}

async function ensureComplaintPriorities(
    complaints: Collection<ComplaintDocument>,
) {
    if (!complaintPriorityMigration) {
        complaintPriorityMigration = complaints
            .updateMany(
                { priority: 'Tinggi' },
                { $set: { priority: 'Darurat' } },
            )
            .then(() => undefined)
            .catch((error: unknown) => {
                complaintPriorityMigration = null;
                throw error;
            });
    }

    await complaintPriorityMigration;
}

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

function isManager(role: string) {
    return role === 'admin' || role === 'pengelola';
}

function toIso(value: Date | string) {
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toISOString();
}

function displayComplaint(
    complaint: ComplaintDocument,
    includeReporterId = true,
    includePhotos = true,
) {
    const storedPhotos = (complaint.photos ?? []).filter(
        (photo) =>
            isManagementImageUrl(photo, 'complaints') ||
            isManagementImageUrl(photo, 'returns'),
    );
    return {
        id: complaint._id.toString(),
        code: complaint.code,
        reporter: complaint.reporter,
        ...(includeReporterId
            ? {
                  reporterId: complaint.reporterId,
                  reporterPhone: complaint.reporterPhone ?? '',
                  reporterEmail: complaint.reporterEmail ?? '',
                  reporterType: complaint.reporterType ?? '',
                  reporterFaculty: complaint.reporterFaculty ?? '',
                  reporterStudyProgram:
                      complaint.reporterStudyProgram ?? '',
                  reporterPosition: complaint.reporterPosition ?? '',
                  reporterAddress: complaint.reporterAddress ?? '',
              }
            : {}),
        assetId: complaint.assetId,
        assetCode: complaint.assetCode,
        assetName: complaint.assetName,
        category: complaint.category,
        location: complaint.location,
        conditionAtReport: complaint.conditionAtReport,
        priority:
            complaint.priority === 'Tinggi'
                ? 'Darurat'
                : complaint.priority,
        status: complaint.status,
        title: complaint.title,
        description: complaint.description,
        ...(complaint.quantity !== undefined
            ? { quantity: complaint.quantity }
            : {}),
        ...(complaint.unitIds?.length
            ? {
                  unitIds: complaint.unitIds,
                  unitCodes: complaint.unitCodes ?? [],
              }
            : {}),
        ...(complaint.assets?.length
            ? {
                  assets: complaint.assets.map((asset) => ({
                      id: asset.id,
                      code: asset.code,
                      name: asset.name,
                      category: asset.category,
                      location: asset.location,
                      conditionAtReport: asset.conditionAtReport,
                      quantity: asset.quantity,
                      unitIds: asset.unitIds,
                      unitCodes: asset.unitCodes,
                  })),
              }
            : {}),
        photos: includePhotos
            ? [...storedPhotos, ...safeExternalImageUrls(complaint.imageUrls)]
                  .slice(0, maxComplaintPhotos)
            : [],
        reportedAt: toIso(complaint.reportedAt),
        updatedAt: toIso(complaint.updatedAt),
        handler: complaint.handler,
        followUp: complaint.followUp,
        ...(complaint.sourceReturnAssetKey
            ? { sourceReturnAssetKey: complaint.sourceReturnAssetKey }
            : {}),
        maintenanceSchedule: complaint.maintenanceSchedule
            ? {
                  startDate:
                      complaint.maintenanceSchedule.startDate ??
                      complaint.maintenanceSchedule.date ??
                      '',
                  endDate:
                      complaint.maintenanceSchedule.endDate ??
                      complaint.maintenanceSchedule.date ??
                      '',
                  startTime: complaint.maintenanceSchedule.startTime,
                  endTime: complaint.maintenanceSchedule.endTime,
                  technician: complaint.maintenanceSchedule.technician,
                  notes: complaint.maintenanceSchedule.notes,
                  updatedAt: toIso(
                      complaint.maintenanceSchedule.updatedAt,
                  ),
              }
            : null,
        history: (complaint.history ?? []).map((event) => ({
            status: event.status,
            action: event.action,
            note: event.note,
            actor: event.actorName,
            date: toIso(event.createdAt),
        })),
    };
}

function complaintCode() {
    return `ADU-${new Date().getFullYear()}-${randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;
}

async function GETHandler(request: Request) {
    try {
        const user = await getSessionUser();
        if (!user || !ObjectId.isValid(user.id)) {
            return errorResponse(
                'Sesi tidak valid. Silakan masuk kembali.',
                401,
            );
        }

        const db = await getDb();
        await ensureAssetDataModel(db);
        const manager = isManager(user.role);
        if (manager) {
            await syncReturnMaintenanceCases(db);
        }
        const mineOnly =
            new URL(request.url).searchParams.get('scope') === 'mine';
        const userId = new ObjectId(user.id);
        const complaintCollection =
            db.collection<ComplaintDocument>('complaints');
        await ensureComplaintPriorities(complaintCollection);
        const [complaints, assetDocuments] = await Promise.all([
            complaintCollection
                .find(mineOnly ? { userId } : {})
                .sort({ reportedAt: -1 })
                .toArray(),
            db.collection<AssetDocument>('assets').find({}).toArray(),
        ]);
        const sourceReturnIds = Array.from(
            new Set(
                complaints.flatMap((complaint) => {
                    const returnId =
                        complaint.sourceReturnAssetKey?.split(':')[0] ?? '';
                    return ObjectId.isValid(returnId) ? [returnId] : [];
                }),
            ),
        ).map((id) => new ObjectId(id));
        const sourceReturnRequests = sourceReturnIds.length
            ? await db
                  .collection<ReturnDocument>('returns')
                  .find(
                      { _id: { $in: sourceReturnIds } },
                      {
                          projection: {
                              assets: 1,
                              photos: 1,
                              imageUrls: 1,
                          },
                      },
                  )
                  .toArray()
            : [];
        const sourceReturnEvidence = new Map<
            string,
            {
                quantity: number;
                photos: string[];
                imageUrls: string[];
            }
        >();
        for (const returnRequest of sourceReturnRequests) {
            for (const returnedAsset of returnRequest.assets ?? []) {
                sourceReturnEvidence.set(
                    `${returnRequest._id.toString()}:${returnedAsset.id}`,
                    {
                        quantity: returnedAsset.quantity,
                        photos: returnRequest.photos ?? [],
                        imageUrls: returnRequest.imageUrls ?? [],
                    },
                );
                returnedAsset.unitIds?.forEach((unitId) => {
                    sourceReturnEvidence.set(
                        `${returnRequest._id.toString()}:${returnedAsset.id}:${unitId}`,
                        {
                            quantity: 1,
                            photos: returnRequest.photos ?? [],
                            imageUrls: returnRequest.imageUrls ?? [],
                        },
                    );
                });
            }
        }
        const reporterIds = Array.from(
            new Set(complaints.map((complaint) => complaint.userId.toString())),
        )
            .filter(ObjectId.isValid)
            .map((id) => new ObjectId(id));
        const reporterProfiles = reporterIds.length
            ? await db
                  .collection<ManagedUserDocument>('users')
                  .find(
                      { _id: { $in: reporterIds } },
                      {
                          projection: {
                              _id: 1,
                              name: 1,
                              email: 1,
                              phone: 1,
                              role: 1,
                              borrower_type: 1,
                              identity_number: 1,
                              faculty: 1,
                              study_program: 1,
                              position: 1,
                              address: 1,
                              avatar: 1,
                              imageUrls: 1,
                              hasAvatar: 1,
                          },
                      },
                  )
                  .toArray()
            : [];
        const reportersById = new Map(
            reporterProfiles.map((profile) => [
                profile._id.toString(),
                displayManagedUser(profile),
            ]),
        );
        const assetDisplays = await listAssetDisplays(db, assetDocuments);
        const assetDisplaysById = new Map(
            assetDisplays.map((asset) => [asset.id, asset]),
        );
        const availability = await getBorrowingAssetAvailability(
            db,
            undefined,
            assetDocuments.map((asset) => asset._id),
        );
        const availabilityById = new Map(
            availability.map((asset) => [asset.id, asset]),
        );

        return NextResponse.json({
            canManage: manager,
            complaints: complaints.map((complaint) => {
                const canViewReporterIdentity =
                    manager || complaint.userId.equals(userId);
                const returnEvidence = complaint.sourceReturnAssetKey
                    ? sourceReturnEvidence.get(
                          complaint.sourceReturnAssetKey,
                      )
                    : undefined;
                const complaintWithEvidence = returnEvidence
                    ? {
                          ...complaint,
                          quantity:
                              complaint.quantity ??
                              returnEvidence.quantity,
                          photos:
                              complaint.photos?.length
                                  ? complaint.photos
                                  : returnEvidence.photos,
                          imageUrls:
                              complaint.imageUrls?.length
                                  ? complaint.imageUrls
                                  : returnEvidence.imageUrls,
                      }
                    : complaint;
                const reporter = reportersById.get(
                    complaint.userId.toString(),
                );
                const asset = assetDisplaysById.get(complaint.assetId);
                return {
                    ...displayComplaint(
                        complaintWithEvidence,
                        canViewReporterIdentity,
                        canViewReporterIdentity,
                    ),
                    reporterImage: reporter?.avatar ?? '',
                    assetImage: asset?.images[0] ?? '',
                    reporterIdentity: canViewReporterIdentity
                        ? reporter?.identityNumber ?? ''
                        : '',
                    reporterPhone: canViewReporterIdentity
                        ? complaint.reporterPhone ?? reporter?.phone ?? ''
                        : '',
                    reporterEmail: canViewReporterIdentity
                        ? complaint.reporterEmail ?? reporter?.email ?? ''
                        : '',
                    reporterType: canViewReporterIdentity
                        ? complaint.reporterType ??
                          reporter?.borrowerType ??
                          ''
                        : '',
                    reporterFaculty: canViewReporterIdentity
                        ? complaint.reporterFaculty ??
                          reporter?.faculty ??
                          ''
                        : '',
                    reporterStudyProgram: canViewReporterIdentity
                        ? complaint.reporterStudyProgram ??
                          reporter?.studyProgram ??
                          ''
                        : '',
                    reporterPosition: canViewReporterIdentity
                        ? complaint.reporterPosition ??
                          reporter?.position ??
                          ''
                        : '',
                    reporterAddress: canViewReporterIdentity
                        ? complaint.reporterAddress ??
                          reporter?.address ??
                          ''
                        : '',
                };
            }),
            reportableAssets: assetDisplays
                .filter((asset) => {
                    const current = availabilityById.get(asset.id);
                    return (
                        asset.condition === 'Baik' &&
                        current?.status !== 'Tidak Aktif' &&
                        (current?.availableQuantity ?? 0) > 0
                    );
                })
                .map((asset) => {
                    const current = availabilityById.get(asset.id);
                    return {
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
                        condition: asset.condition,
                        quantity: current?.totalQuantity ?? asset.quantity,
                        availableQuantity: current?.availableQuantity ?? 0,
                        availabilityStatus:
                            current?.availabilityStatus ?? asset.status,
                        statusBreakdown: current?.statusBreakdown ?? [],
                    };
                }),
        });
    } catch (error) {
        return reportManagementError('complaint listing', error);
    }
}

async function POSTHandler(request: Request) {
    const storedPhotos: string[] = [];
    try {
        const user = await getSessionUser();
        if (!user || !ObjectId.isValid(user.id)) {
            return errorResponse(
                'Sesi tidak valid. Silakan masuk kembali.',
                401,
            );
        }

        let form: FormData;
        try {
            form = await request.formData();
        } catch {
            return errorResponse('Data laporan kerusakan tidak valid.', 400);
        }
        const assetId = form.get('assetId');
        const title = form.get('title');
        const description = form.get('description');
        const priority = form.get('priority');
        const quantityValue = form.get('quantity');
        const photoValues = form.getAll('photos');
        const photoFiles = photoValues.filter(
            (value): value is File => value instanceof File,
        );

        const selectedAssets = parseComplaintAssetSelections(
            form.get('assets'),
        );
        if (form.has('assets')) {
            if (
                !selectedAssets ||
                typeof title !== 'string' ||
                title.trim().length < 3 ||
                title.trim().length > 150 ||
                typeof description !== 'string' ||
                description.trim().length < 5 ||
                description.trim().length > 2000 ||
                typeof priority !== 'string' ||
                !isComplaintPriority(priority) ||
                photoFiles.length !== photoValues.length ||
                photoFiles.length > maxComplaintPhotos ||
                photoFiles.some(
                    (file) =>
                        file.size < 1 || file.size > 5 * 1024 * 1024,
                )
            ) {
                return errorResponse(
                    'Pilih aset dan ID unit yang valid, lengkapi laporan, serta lampirkan maksimal 10 foto JPG, PNG, atau WEBP berukuran maksimal 5 MB per foto.',
                );
            }

            const db = await getDb();
            await ensureAssetDataModel(db);
            const [assetDocuments, reporter] = await Promise.all([
                db
                    .collection<AssetDocument>('assets')
                    .find({
                        _id: {
                            $in: selectedAssets.map(
                                (selection) =>
                                    new ObjectId(selection.id),
                            ),
                        },
                    })
                    .toArray(),
                db.collection<ManagedUserDocument>('users').findOne(
                    { _id: new ObjectId(user.id) },
                    {
                        projection: {
                            name: 1,
                            identity_number: 1,
                            borrower_type: 1,
                            phone: 1,
                            email: 1,
                            faculty: 1,
                            study_program: 1,
                            position: 1,
                            address: 1,
                        },
                    },
                ),
            ]);
            if (!reporter) {
                return errorResponse(
                    'Data akun pelapor tidak ditemukan.',
                    404,
                );
            }

            const [availability] = await Promise.all([
                getBorrowingAssetAvailability(
                    db,
                    undefined,
                    selectedAssets.map(
                        (selection) => new ObjectId(selection.id),
                    ),
                ),
            ]);
            const assetsById = new Map(
                assetDocuments.map((asset) => [
                    asset._id.toString(),
                    asset,
                ]),
            );
            const availabilityById = new Map(
                availability.map((asset) => [asset.id, asset]),
            );
            for (const selection of selectedAssets) {
                const asset = assetsById.get(selection.id);
                const availableAsset = availabilityById.get(selection.id);
                if (!asset || !availableAsset) {
                    return errorResponse(
                        'Salah satu aset yang dipilih tidak ditemukan.',
                        404,
                    );
                }
                if (
                    asset.condition !== 'Baik' ||
                    asset.status === 'Tidak Aktif' ||
                    availableAsset.availableQuantity < selection.quantity
                ) {
                    return errorResponse(
                        `Aset ${asset.code} tidak lagi tersedia untuk jumlah unit yang dipilih.`,
                        409,
                    );
                }
                const availableUnitIds = new Set(
                    availableAsset.availableUnits.map((unit) => unit.id),
                );
                if (
                    selection.unitIds.some(
                        (unitId) => !availableUnitIds.has(unitId),
                    )
                ) {
                    return errorResponse(
                        `ID unit ${asset.code} berubah atau tidak lagi tersedia. Perbarui pilihan unit.`,
                        409,
                    );
                }
            }
            const [assetDisplays] = await Promise.all([
                listAssetDisplays(db, assetDocuments),
            ]);
            const displayById = new Map(
                assetDisplays.map((asset) => [asset.id, asset]),
            );
            const complaintAssets: ComplaintAssetDocument[] =
                selectedAssets.map((selection) => {
                    const asset = assetsById.get(selection.id);
                    const display = displayById.get(selection.id);
                    const availabilityAsset =
                        availabilityById.get(selection.id);
                    if (!asset || !display || !availabilityAsset) {
                        throw new Error(
                            `Data aset ${selection.id} berubah saat pengajuan dibuat.`,
                        );
                    }
                    const unitCodesById = new Map(
                        availabilityAsset.availableUnits.map((unit) => [
                            unit.id,
                            unit.code,
                        ]),
                    );
                    return {
                        id: selection.id,
                        code: asset.code,
                        name: display.name,
                        category: asset.category,
                        location: display.locationName,
                        conditionAtReport: asset.condition,
                        quantity: selection.quantity,
                        unitIds: selection.unitIds,
                        unitCodes: selection.unitIds.map(
                            (unitId) => unitCodesById.get(unitId) ?? '',
                        ),
                    };
                });
            const firstAsset = complaintAssets[0];
            const firstAssetDocument = assetsById.get(firstAsset.id);
            const totalQuantity = complaintAssets.reduce(
                (total, asset) => total + asset.quantity,
                0,
            );
            if (!firstAssetDocument) {
                throw new Error('Aset pertama pada pengajuan tidak ditemukan.');
            }

            const collection =
                db.collection<ComplaintDocument>('complaints');
            const now = new Date();
            await collection.createIndex({ code: 1 }, { unique: true });
            let code = complaintCode();
            while (
                await collection.findOne(
                    { code },
                    { projection: { _id: 1 } },
                )
            ) {
                code = complaintCode();
            }
            const complaint: ComplaintDocument = {
                _id: new ObjectId(),
                code,
                userId: new ObjectId(user.id),
                reporter: reporter.name || user.name,
                reporterId: reporter.identity_number || user.id,
                reporterPhone: reporter.phone ?? '',
                reporterEmail: reporter.email ?? '',
                reporterType: displayManagedUser(reporter).borrowerType,
                reporterFaculty: reporter.faculty ?? '',
                reporterStudyProgram: reporter.study_program ?? '',
                reporterPosition: reporter.position ?? '',
                reporterAddress: reporter.address ?? '',
                assetId: firstAsset.id,
                assetCode: firstAsset.code,
                assetName: firstAsset.name,
                category: firstAsset.category,
                location: firstAsset.location,
                conditionAtReport: firstAssetDocument.condition,
                priority,
                status: 'Menunggu',
                title: title.trim(),
                description: description.trim(),
                quantity: totalQuantity,
                assets: complaintAssets,
                reportedAt: now,
                updatedAt: now,
                handler: '',
                followUp: '',
                history: [
                    {
                        status: 'Menunggu',
                        action: 'Laporan dibuat',
                        note: `Pengajuan mencakup ${complaintAssets.length} aset dan ${totalQuantity} unit; menunggu persetujuan. ID unit baru dikunci setelah disetujui.`,
                        actorId: new ObjectId(user.id),
                        actorName: reporter.name || user.name,
                        createdAt: now,
                    },
                ],
            };
            const { urls: imageUrls, error: imageUrlError } = readImageUrls(
                form,
                maxComplaintPhotos,
            );
            if (imageUrlError) {
                return NextResponse.json(
                    { message: imageUrlError },
                    { status: 422 },
                );
            }
            if (photoFiles.length + imageUrls.length > maxComplaintPhotos) {
                return NextResponse.json(
                    {
                        message: `Total file dan URL foto maksimal ${maxComplaintPhotos}.`,
                    },
                    { status: 422 },
                );
            }
            complaint.photos = [];
            complaint.imageUrls = imageUrls;
            for (const file of photoFiles) {
                const photo = await storeManagementImage(
                    file,
                    'complaints',
                );
                complaint.photos.push(photo);
                storedPhotos.push(photo);
            }
            await collection.insertOne(complaint);
            storedPhotos.length = 0;

            return NextResponse.json(
                {
                    complaint: {
                        ...displayComplaint(complaint),
                        assetImage: firstAssetDocument.images?.[0] ?? '',
                    },
                },
                { status: 201 },
            );
        }

        if (
            typeof assetId !== 'string' ||
            !ObjectId.isValid(assetId) ||
            typeof title !== 'string' ||
            title.trim().length < 3 ||
            title.trim().length > 150 ||
            typeof description !== 'string' ||
            description.trim().length < 5 ||
            description.trim().length > 2000 ||
            typeof priority !== 'string' ||
            !isComplaintPriority(priority) ||
            typeof quantityValue !== 'string' ||
            !/^\d+$/.test(quantityValue) ||
            photoFiles.length !== photoValues.length ||
            photoFiles.length > maxComplaintPhotos ||
            photoFiles.some(
                (file) =>
                    file.size < 1 || file.size > 5 * 1024 * 1024,
            )
        ) {
            return errorResponse(
                'Pilih aset, jumlah unit, lengkapi laporan, dan lampirkan maksimal 10 foto JPG, PNG, atau WEBP berukuran maksimal 5 MB per foto.',
            );
        }
        const affectedQuantity = Number(quantityValue);

        const db = await getDb();
        await ensureAssetDataModel(db);
        const [asset, reporter] = await Promise.all([
            db.collection<AssetDocument>('assets').findOne({
                _id: new ObjectId(assetId),
            }),
            db.collection<ManagedUserDocument>('users').findOne(
                { _id: new ObjectId(user.id) },
                {
                    projection: {
                        name: 1,
                        identity_number: 1,
                        borrower_type: 1,
                        phone: 1,
                        email: 1,
                        faculty: 1,
                        study_program: 1,
                        position: 1,
                        address: 1,
                    },
                },
            ),
        ]);
        if (!asset) {
            return errorResponse('Aset yang dipilih tidak ditemukan.', 404);
        }
        if (!reporter) {
            return errorResponse('Data akun pelapor tidak ditemukan.', 404);
        }
        if (asset.condition !== 'Baik' || asset.status === 'Tidak Aktif') {
            return errorResponse(
                'Pengajuan pemeliharaan hanya dapat dibuat untuk aset berkondisi Baik dan masih aktif.',
                409,
            );
        }
        const totalQuantity = asset.quantity;
        if (
            !Number.isInteger(affectedQuantity) ||
            affectedQuantity < 1 ||
            affectedQuantity > totalQuantity
        ) {
            return errorResponse(
                `Jumlah unit harus di antara 1 dan ${totalQuantity}.`,
            );
        }

        const collection =
            db.collection<ComplaintDocument>('complaints');
        const [availability] = await getBorrowingAssetAvailability(
            db,
            undefined,
            [asset._id],
        );
        const remainingQuantity = availability?.availableQuantity ?? 0;
        if (affectedQuantity > remainingQuantity) {
            return errorResponse(
                `Jumlah unit melebihi stok yang masih dapat diajukan. Tersedia untuk pengajuan: ${remainingQuantity} unit.`,
                409,
            );
        }

        const [displayAsset] = await listAssetDisplays(db, [asset]);
        const now = new Date();
        await collection.createIndex({ code: 1 }, { unique: true });
        let code = complaintCode();
        while (
            await collection.findOne({ code }, { projection: { _id: 1 } })
        ) {
            code = complaintCode();
        }
        const complaint: ComplaintDocument = {
            _id: new ObjectId(),
            code,
            userId: new ObjectId(user.id),
            reporter: reporter.name || user.name,
            reporterId: reporter.identity_number || user.id,
            reporterPhone: reporter.phone ?? '',
            reporterEmail: reporter.email ?? '',
            reporterType: displayManagedUser(reporter).borrowerType,
            reporterFaculty: reporter.faculty ?? '',
            reporterStudyProgram: reporter.study_program ?? '',
            reporterPosition: reporter.position ?? '',
            reporterAddress: reporter.address ?? '',
            assetId: asset._id.toString(),
            assetCode: asset.code,
            assetName: displayAsset.name,
            category: asset.category,
            location: displayAsset.locationName,
            conditionAtReport: asset.condition,
            priority,
            status: 'Menunggu',
            title: title.trim(),
            description: description.trim(),
            quantity: affectedQuantity,
            reportedAt: now,
            updatedAt: now,
            handler: '',
            followUp: '',
            history: [
                {
                    status: 'Menunggu',
                    action: 'Laporan dibuat',
                    note: `Laporan ${affectedQuantity} unit diterima dan menunggu persetujuan. Stok baru berkurang setelah disetujui.`,
                    actorId: new ObjectId(user.id),
                    actorName: reporter.name || user.name,
                    createdAt: now,
                },
            ],
        };
        complaint.photos = [];
        for (const file of photoFiles) {
            const photo = await storeManagementImage(file, 'complaints');
            complaint.photos.push(photo);
            storedPhotos.push(photo);
        }
        await collection.insertOne(complaint);
        storedPhotos.length = 0;

        return NextResponse.json(
            {
                complaint: {
                    ...displayComplaint(complaint),
                    assetImage: displayAsset.images[0] ?? '',
                },
            },
            { status: 201 },
        );
    } catch (error) {
        await removeStoredPhotos(storedPhotos);
        const imageError = handleManagementImageError(error);
        if (imageError) return imageError;
        return reportManagementError('complaint submission', error);
    }
}
export const GET = withActivity(GETHandler);
export const POST = withActivity(POSTHandler);
