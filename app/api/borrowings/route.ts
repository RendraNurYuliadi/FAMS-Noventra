import { withActivity } from '@/lib/server/activity';
import { randomBytes } from 'node:crypto';
import { after, NextResponse } from 'next/server';
import { createSmtpTransport } from '@/lib/server/smtp';
import { ObjectId } from 'mongodb';
import { getSessionUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import { readImageUrls } from '@/lib/server/image-url';
import {
    displayBorrowing,
    ensureBorrowingApprovalStatuses,
    InvalidBorrowingUploadError,
    removeBorrowingUpload,
    storeBorrowingUpload,
    type BorrowingAssetSnapshot,
    type BorrowingDocument,
} from '@/lib/server/borrowings';
import {
    ensureAssetDataModel,
    type AssetDocument,
} from '@/lib/server/assets';
import {
    ensureReturnDataModel,
    getQrProcessedReturnAssetKeys,
} from '@/lib/server/returns';
import { getQrReadyBorrowings } from '@/lib/server/qr-ready-borrowings';
import { getBorrowingAssetAvailability } from '@/lib/server/borrowing-availability';
import { selectRandomAssetUnits } from '@/lib/server/asset-units';
import {
    displayManagedUser,
    type ManagedUserDocument,
} from '@/lib/server/user-management';
import { reportManagementError } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const documentFields = [
    'photo',
    'identityDocument',
    'applicationLetter',
    'proposalDocument',
    'organizationLetter',
    'otherDocument',
] as const;
const maxSupportingDocuments = 10;

type BorrowingAssetOption = Omit<BorrowingAssetSnapshot, 'quantity'>;
type SelectedBorrowingAsset = {
    id: string;
    quantity: number;
};
type ValidatedRequest =
    | { ok: false; error: string }
    | {
          ok: true;
          assets: SelectedBorrowingAsset[];
          borrower: string;
          identity: string;
          borrowerType: string;
          phone: string;
          email: string;
          category: string;
          organization: string;
          activityName: string | null;
          responsiblePerson: string;
          responsiblePhone: string;
          purpose: string;
          borrowDate: string;
          startTime: string;
          endDate: string;
          endTime: string;
          returnDate: string;
          participantCount: string | null;
          usageLocation: string | null;
      };

type BorrowerAccountProfile = {
    name: string;
    identity: string;
    borrowerType: string;
    phone: string;
    email: string;
    faculty: string;
    studyProgram: string;
    position: string;
    organizationName: string;
    borrowingContext: string;
    address: string;
};

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

function readText(form: FormData, key: string) {
    const value = form.get(key);
    return typeof value === 'string' ? value.trim() : '';
}

function isValidDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

function formatBorrowerType(value: string | null | undefined) {
    switch (value) {
        case 'mahasiswa':
            return 'Mahasiswa';
        case 'dosen':
            return 'Dosen';
        case 'staf':
            return 'Staff';
        case 'eksternal':
        case 'lainnya':
            return 'Pihak Eksternal';
        default:
            return 'Pihak Eksternal';
    }
}

function borrowerAccountProfile(
    user: ManagedUserDocument,
): BorrowerAccountProfile {
    return {
        name: user.name,
        identity: user.identity_number ?? '',
        borrowerType: formatBorrowerType(user.borrower_type),
        phone: user.phone ?? '',
        email: user.email,
        faculty: user.faculty ?? '',
        studyProgram: user.study_program ?? '',
        position: user.position ?? '',
        organizationName: user.organization_name ?? '',
        borrowingContext: user.borrowing_context ?? '',
        address: user.address ?? '',
    };
}

async function getBorrowableAssets(
    db: Awaited<ReturnType<typeof getDb>>,
    dateRange?: {
        start: string;
        startTime: string;
        end: string;
        endTime: string;
    },
): Promise<BorrowingAssetOption[]> {
    const availability = await getBorrowingAssetAvailability(db, dateRange);
    return availability
        .filter(
            (asset) =>
                asset.status !== 'Tidak Aktif' &&
                asset.availableQuantity >= 1,
        )
        .map(
            ({
                reservedQuantity,
                maintenanceQuantity,
                availableUnits,
                unitIds,
                unitCodes,
                ...asset
            }) => {
                void availableUnits;
                void unitIds;
                void unitCodes;
                return asset;
            },
        );
}

function parseSelectedAssets(form: FormData) {
    const value = form.get('assets');
    if (typeof value !== 'string') return null;

    try {
        const parsed: unknown = JSON.parse(value);
        if (!Array.isArray(parsed) || parsed.length === 0 || parsed.length > 20) {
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
                item.quantity < 1
            ) {
                return null;
            }
            return {
                id: item.id,
                quantity: item.quantity,
            };
        });

        if (selections.some((item) => item === null)) return null;
        const validSelections = selections.filter(
            (item): item is SelectedBorrowingAsset => item !== null,
        );
        if (
            new Set(validSelections.map((item) => item.id)).size !==
            validSelections.length
        ) {
            return null;
        }
        return validSelections;
    } catch {
        return null;
    }
}

function readUpload(form: FormData, field: string) {
    const value = form.get(field);
    if (value === null || (value instanceof File && value.size === 0)) {
        return null;
    }
    return value instanceof File ? value : null;
}

function validateRequest(
    form: FormData,
    profile: BorrowerAccountProfile,
): ValidatedRequest {
    const borrower = profile.name.trim();
    const identity = profile.identity.trim();
    const borrowerType = profile.borrowerType;
    const phone = profile.phone.trim();
    const email = profile.email.trim();
    const category = readText(form, 'borrowingCategory');
    const organization = profile.organizationName.trim();
    const activityName = readText(form, 'activityName') || null;
    const responsiblePerson = profile.name.trim();
    const responsiblePhone = profile.phone.trim();
    const purpose = readText(form, 'purpose');
    const borrowDate = readText(form, 'borrowDate');
    const startTime = readText(form, 'startTime');
    const endDate = readText(form, 'endDate');
    const endTime = readText(form, 'endTime');
    const submittedReturnDate = readText(form, 'returnDate');
    const returnDate = submittedReturnDate || endDate;
    const participantCount = readText(form, 'participantCount') || null;
    const usageLocation = readText(form, 'usageLocation') || null;
    const assets = parseSelectedAssets(form);

    if (!borrower || borrower.length > 255) {
        return { ok: false, error: 'Nama lengkap wajib diisi.' };
    }
    if (!identity || identity.length > 50) {
        return { ok: false, error: 'NIM/NIP/NIK wajib diisi (maksimal 50 karakter).' };
    }
    if (
        !['Mahasiswa', 'Dosen', 'Staff', 'Pihak Eksternal'].includes(
            borrowerType,
        )
    ) {
        return { ok: false, error: 'Tipe peminjam tidak valid.' };
    }
    if (
        ['Mahasiswa', 'Dosen'].includes(borrowerType) &&
        (!profile.faculty.trim() || !profile.studyProgram.trim())
    ) {
        return {
            ok: false,
            error: 'Lengkapi fakultas dan program studi melalui menu Profil Saya.',
        };
    }
    if (
        ['Dosen', 'Staff', 'Pihak Eksternal'].includes(borrowerType) &&
        !profile.position.trim()
    ) {
        return {
            ok: false,
            error: 'Lengkapi jabatan melalui menu Profil Saya.',
        };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
        return { ok: false, error: 'Email peminjam tidak valid.' };
    }
    if (!phone || phone.length > 30) {
        return { ok: false, error: 'Nomor HP peminjam wajib diisi.' };
    }
    if (!['Individu', 'Organisasi', 'Kepanitiaan'].includes(category)) {
        return { ok: false, error: 'Jenis peminjaman tidak valid.' };
    }
    if (category !== 'Individu' && !organization) {
        return { ok: false, error: 'Nama organisasi atau kepanitiaan wajib diisi.' };
    }
    if (activityName && activityName.length > 255) {
        return { ok: false, error: 'Nama kegiatan maksimal 255 karakter.' };
    }
    if (!responsiblePerson || !responsiblePhone) {
        return { ok: false, error: 'Lengkapi data penanggung jawab di profil akun.' };
    }
    if (!assets) {
        return { ok: false, error: 'Pilih minimal satu aset yang valid.' };
    }
    if (!purpose || purpose.length > 2000) {
        return { ok: false, error: 'Tujuan penggunaan wajib diisi (maksimal 2000 karakter).' };
    }
    if (
        !isValidDate(borrowDate) ||
        !isValidDate(endDate) ||
        !/^\d{2}:\d{2}$/.test(startTime) ||
        !/^\d{2}:\d{2}$/.test(endTime) ||
        endDate < borrowDate ||
        (endDate === borrowDate && endTime <= startTime)
    ) {
        return { ok: false, error: 'Jadwal peminjaman tidak valid.' };
    }
    if (!isValidDate(returnDate) || returnDate < endDate) {
        return { ok: false, error: 'Tanggal pengembalian tidak valid.' };
    }
    if (
        participantCount &&
        (!/^\d+$/.test(participantCount) ||
            Number(participantCount) < 1 ||
            Number(participantCount) > 100000)
    ) {
        return { ok: false, error: 'Jumlah peserta tidak valid.' };
    }
    if (readText(form, 'agreement') !== 'true') {
        return { ok: false, error: 'Persetujuan peminjaman wajib diberikan.' };
    }
    return {
        ok: true,
        assets,
        borrower,
        identity,
        borrowerType,
        phone,
        email,
        category,
        organization,
        responsiblePerson,
        responsiblePhone,
        purpose,
        borrowDate,
        startTime,
        endDate,
        endTime,
        returnDate,
        participantCount,
        usageLocation,
        activityName,
    };
}

function codeForToday() {
    return `PJM-${new Date().getFullYear()}-${randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;
}

async function GETHandler(request: Request) {
    try {
        const user = await getSessionUser();
        if (!user) {
            return errorResponse(
                'Sesi tidak valid. Silakan masuk kembali.',
                401,
            );
        }

        const showAll = new URL(request.url).searchParams.get('scope') === 'all';
        if (showAll && user.role === 'peminjam') {
            return errorResponse(
                'Akses seluruh data peminjaman hanya tersedia untuk pengelola.',
                403,
            );
        }

        const db = await getDb();
        await ensureAssetDataModel(db);
        const borrowingCollection =
            db.collection<BorrowingDocument>('borrowings');
        await Promise.all([
            ensureBorrowingApprovalStatuses(borrowingCollection),
            ensureReturnDataModel(db),
        ]);
        const userId = new ObjectId(user.id);
        const [profile, borrowings, borrowableAssets] = await Promise.all([
            db
                .collection<ManagedUserDocument>('users')
                .findOne(
                    { _id: userId },
                    {
                        projection: {
                            name: 1,
                            email: 1,
                            phone: 1,
                            borrower_type: 1,
                            identity_number: 1,
                            faculty: 1,
                            study_program: 1,
                            position: 1,
                            organization_name: 1,
                            borrowing_context: 1,
                            address: 1,
                            avatar: 1,
                            imageUrls: 1,
                        },
                    },
                ),
            borrowingCollection
                .find(showAll ? {} : { userId })
                .sort({ createdAt: -1 })
                .toArray(),
            getBorrowableAssets(db),
        ]);
        const qrReadyBorrowings = await getQrReadyBorrowings(
            db,
            showAll ? undefined : userId,
        );
        const qrReadyActionByBorrowingId = new Map(
            qrReadyBorrowings.map((borrowing) => [
                borrowing.id,
                borrowing.action,
            ]),
        );

        if (!profile) {
            return errorResponse('Data akun tidak ditemukan.', 404);
        }

        const borrowerAvatarById = new Map([
            [userId.toString(), displayManagedUser(profile).avatar],
        ]);
        const otherBorrowerIds = Array.from(
            new Set(
                borrowings
                    .map((borrowing) => borrowing.userId.toString())
                    .filter((borrowerId) => borrowerId !== userId.toString()),
            ),
        )
            .filter(ObjectId.isValid)
            .map((borrowerId) => new ObjectId(borrowerId));
        if (otherBorrowerIds.length) {
            const borrowerProfiles = await db
                .collection<ManagedUserDocument>('users')
                .find(
                    { _id: { $in: otherBorrowerIds } },
                    {
                        projection: {
                            _id: 1,
                            avatar: 1,
                            imageUrls: 1,
                            hasAvatar: 1,
                        },
                    },
                )
                .toArray();
            for (const borrowerProfile of borrowerProfiles) {
                borrowerAvatarById.set(
                    borrowerProfile._id.toString(),
                    displayManagedUser(borrowerProfile).avatar,
                );
            }
        }

        const processedReturnAssetKeys = await getQrProcessedReturnAssetKeys(
            db,
            borrowings.map((borrowing) => borrowing._id),
        );
        return NextResponse.json({
            profile: {
                name: profile.name,
                identity: profile.identity_number ?? '',
                borrowerType: formatBorrowerType(profile.borrower_type),
                avatar: displayManagedUser(profile).avatar,
                phone: profile.phone ?? '',
                email: profile.email,
                faculty: profile.faculty ?? '',
                studyProgram: profile.study_program ?? '',
                position: profile.position ?? '',
                address: profile.address ?? '',
                organizationName: profile.organization_name ?? '',
                borrowingContext: profile.borrowing_context ?? '',
            },
            borrowings: borrowings.map((borrowing) => ({
                ...displayBorrowing(borrowing),
                borrowerAvatar:
                    borrowerAvatarById.get(borrowing.userId.toString()) ?? '',
                readyScanAction: qrReadyActionByBorrowingId.get(
                    borrowing._id.toString(),
                ),
                isReturned:
                    borrowing.status === 'Selesai' ||
                    (borrowing.assets.length > 0 &&
                        borrowing.assets.every((asset) =>
                        asset.unitIds?.length
                            ? asset.unitIds.every((unitId) =>
                                  processedReturnAssetKeys.has(
                                      `${borrowing._id.toString()}:${asset.id}:${unitId}`,
                                  ),
                              )
                            : processedReturnAssetKeys.has(
                                  `${borrowing._id.toString()}:${asset.id}`,
                              ),
                        )),
                isCurrentUser: borrowing.userId.equals(userId),
            })),
            borrowableAssets,
        });
    } catch (error) {
        return reportManagementError('borrowing listing', error);
    }
}

async function POSTHandler(request: Request) {
    const storedUploads: string[] = [];
    try {
        const user = await getSessionUser();
        if (!user) {
            return errorResponse(
                'Sesi tidak valid. Silakan masuk kembali.',
                401,
            );
        }
        if (user.role.trim().toLowerCase() !== 'peminjam') {
            return errorResponse(
                'Pengajuan peminjaman hanya dapat dibuat oleh peminjam.',
                403,
            );
        }

        const form = await request.formData();
        const imageUrls: Record<string, string[]> = {};
        for (const field of documentFields) {
            const result = readImageUrls(form, 1, `${field}Url`);
            if (result.error) return errorResponse(result.error);
            if (result.urls.length) imageUrls[field] = result.urls;
        }
        const supportingUrlsResult = readImageUrls(
            form,
            maxSupportingDocuments,
            'supportingDocumentsUrl',
        );
        if (supportingUrlsResult.error) {
            return errorResponse(supportingUrlsResult.error);
        }
        const supportingFileValues = form.getAll('supportingDocuments');
        if (supportingFileValues.length > maxSupportingDocuments) {
            return errorResponse(
                `Maksimal ${maxSupportingDocuments} file dokumen pendukung.`,
            );
        }
        if (
            supportingFileValues.some(
                (value) => !(value instanceof File) || value.size === 0,
            )
        ) {
            return errorResponse('File dokumen pendukung tidak valid.');
        }
        const supportingFiles = supportingFileValues.filter(
            (value): value is File => value instanceof File && value.size > 0,
        );
        const db = await getDb();
        const profile = await db
            .collection<ManagedUserDocument>('users')
            .findOne(
                { _id: new ObjectId(user.id) },
                {
                    projection: {
                        name: 1,
                        email: 1,
                        phone: 1,
                        borrower_type: 1,
                        identity_number: 1,
                        faculty: 1,
                        study_program: 1,
                        position: 1,
                        organization_name: 1,
                        borrowing_context: 1,
                        address: 1,
                        avatar: 1,
                        imageUrls: 1,
                    },
                },
            );
        if (!profile) {
            return errorResponse('Data akun tidak ditemukan.', 404);
        }

        const account = borrowerAccountProfile(profile);
        const validated = validateRequest(form, account);
        if (!validated.ok) return errorResponse(validated.error);

        const selectedAvailability = await getBorrowingAssetAvailability(db, {
            start: validated.borrowDate,
            startTime: validated.startTime,
            end: validated.returnDate,
            endTime: '23:59',
        }, validated.assets.map((asset) => new ObjectId(asset.id)));
        const availabilityById = new Map(
            selectedAvailability.map((asset) => [asset.id, asset]),
        );
        const selectedAssets: BorrowingAssetSnapshot[] = [];

        for (const selection of validated.assets) {
            const availableAsset = availabilityById.get(selection.id);
            if (!availableAsset) {
                const currentAsset = await db
                    .collection<AssetDocument>('assets')
                    .findOne(
                        { _id: new ObjectId(selection.id) },
                        { projection: { code: 1, status: 1 } },
                    );
                if (!currentAsset) {
                    return errorResponse(
                        'Aset yang dipilih tidak lagi ditemukan. Muat ulang daftar aset.',
                        409,
                    );
                }
                if (currentAsset.status === 'Tidak Aktif') {
                    return errorResponse(
                        `Status aset ${currentAsset.code} sekarang ${currentAsset.status}. Muat ulang daftar aset dan pilih aset yang tersedia.`,
                        409,
                    );
                }
                return errorResponse(
                    `Stok aset ${currentAsset.code} tidak tersedia untuk jadwal ini. Kurangi jumlah, pilih aset lain, atau ubah jadwal peminjaman.`,
                    409,
                );
            }
            if (availableAsset.status === 'Tidak Aktif') {
                return errorResponse(
                    `Status aset ${availableAsset.code} sekarang ${availableAsset.status}. Muat ulang daftar aset dan pilih aset yang tersedia.`,
                    409,
                );
            }
            if (selection.quantity > availableAsset.availableQuantity) {
                return errorResponse(
                    `Jumlah ${availableAsset.name} melebihi stok yang tersedia (${availableAsset.availableQuantity}).`,
                    409,
                );
            }
            const selectedUnits = selectRandomAssetUnits(
                availableAsset.availableUnits,
                selection.quantity,
            );
            if (selectedUnits.length !== selection.quantity) {
                return errorResponse(
                    `ID unit untuk aset ${availableAsset.code} tidak cukup tersedia. Muat ulang daftar aset.`,
                    409,
                );
            }
            const {
                availableUnits,
                reservedQuantity,
                borrowedQuantity,
                pendingBorrowingQuantity,
                returnPendingQuantity,
                maintenanceQuantity,
                ...assetSnapshot
            } = availableAsset;
            void availableUnits;
            void reservedQuantity;
            void borrowedQuantity;
            void pendingBorrowingQuantity;
            void returnPendingQuantity;
            void maintenanceQuantity;
            selectedAssets.push({
                ...assetSnapshot,
                quantity: selection.quantity,
                unitIds: selectedUnits.map((unit) => unit.id),
                unitCodes: selectedUnits.map((unit) => unit.code),
            });
        }

        const documents: Record<string, string> = {};
        for (const field of documentFields) {
            const file = readUpload(form, field);
            if (!file) continue;
            const path = await storeBorrowingUpload(file, field === 'photo');
            documents[field] = path;
            storedUploads.push(path);
        }
        for (const [index, file] of supportingFiles.entries()) {
            const path = await storeBorrowingUpload(file);
            documents[`Dokumen pendukung ${index + 1}`] = path;
            storedUploads.push(path);
        }
        supportingUrlsResult.urls.forEach((url, index) => {
            documents[`Tautan bukti ${index + 1}`] = url;
        });

        const assetTypes = Array.from(
            new Set(selectedAssets.map((asset) => asset.type)),
        );
        const assetType =
            assetTypes.length > 1
                ? 'Campuran'
                : assetTypes[0] ?? 'Barang';
        const quantity = selectedAssets.reduce(
            (total, asset) => total + asset.quantity,
            0,
        );
        const borrowings =
            db.collection<BorrowingDocument>('borrowings');
        await borrowings.createIndex({ code: 1 }, { unique: true });

        let code = codeForToday();
        while (await borrowings.findOne({ code }, { projection: { _id: 1 } })) {
            code = codeForToday();
        }

        const now = new Date();
        const document: BorrowingDocument = {
            _id: new ObjectId(),
            userId: new ObjectId(user.id),
            code,
            borrower: validated.borrower,
            identity: validated.identity,
            borrowerType: validated.borrowerType,
            faculty: account.faculty,
            studyProgram: account.studyProgram,
            position: account.position,
            phone: validated.phone,
            email: validated.email,
            address: account.address,
            organization:
                validated.category === 'Individu'
                    ? 'Individu'
                    : validated.organization,
            borrowingCategory: validated.category,
            activityName: validated.activityName,
            activityPosition: readText(form, 'activityPosition') || null,
            responsiblePerson: validated.responsiblePerson,
            responsiblePhone: validated.responsiblePhone,
            assets: selectedAssets,
            asset: selectedAssets
                .map(
                    (asset) =>
                        `${asset.name} (${asset.quantity} ${asset.unit || 'unit'})`,
                )
                .join(', '),
            assetType,
            quantity,
            purpose: validated.purpose,
            usageLocation: validated.usageLocation,
            participantCount: validated.participantCount,
            borrowDate: validated.borrowDate,
            startTime: validated.startTime,
            endDate: validated.endDate,
            endTime: validated.endTime,
            returnDate: validated.returnDate,
            approvalStatus: 'Menunggu Persetujuan',
            quantityTrackingVersion: 1,
            submittedAt: now.toISOString().slice(0, 10),
            notes: readText(form, 'notes') || null,
            documents,
            imageUrls,
            createdAt: now,
            updatedAt: now,
        };

        await borrowings.insertOne(document);
        storedUploads.length = 0;

        after(async () => {
            try {
                const transporter = createSmtpTransport();
                if (!transporter || !process.env.SMTP_FROM) return;

                const managers = await db
                    .collection<ManagedUserDocument>('users')
                    .find(
                        { role: { $in: ['admin', 'pengelola'] } },
                        { projection: { email: 1, name: 1 } },
                    )
                    .toArray();
                const recipients = Array.from(
                    new Set(
                        managers
                            .map((manager) => manager.email?.trim())
                            .filter((email): email is string => Boolean(email)),
                    ),
                );
                if (!recipients.length) return;

                const baseUrl =
                    process.env.APP_URL ||
                    process.env.NEXT_PUBLIC_APP_URL ||
                    'http://localhost:3000';
                const approvalUrl = `${baseUrl.replace(/\/$/, '')}/dashboard/peminjaman/persetujuan`;
                const escapeHtml = (value: string) =>
                    value
                        .replace(/&/g, '&amp;')
                        .replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;')
                        .replace(/"/g, '&quot;');

                const assetListHtml = document.assets
                    .map(
                        (item) =>
                            `<li>${escapeHtml(item.name)} (${item.quantity} ${escapeHtml(item.unit || 'unit')})</li>`,
                    )
                    .join('');

                await transporter.sendMail({
                    from: process.env.SMTP_FROM,
                    bcc: recipients,
                    subject: `[FAMS] Pengajuan Peminjaman Baru: ${document.code}`,
                    text: [
                        `Pengajuan peminjaman baru telah masuk ke FAMS.`,
                        `Kode: ${document.code}`,
                        `Peminjam: ${document.borrower} (${document.borrowerType})`,
                        `Email: ${document.email}`,
                        `Aset: ${document.asset}`,
                        `Jadwal: ${document.borrowDate} ${document.startTime} - ${document.endDate} ${document.endTime}`,
                        `Tujuan: ${document.purpose}`,
                        ``,
                        `Tinjau dan proses di: ${approvalUrl}`,
                    ].join('\n'),
                    html: `
                        <!doctype html>
                        <html lang="id">
                            <head>
                                <meta charset="utf-8">
                                <meta name="viewport" content="width=device-width, initial-scale=1">
                                <title>Pengajuan Peminjaman Baru</title>
                            </head>
                            <body style="margin:0;padding:28px 16px;background:#f8f9fb;font-family:Arial,sans-serif;color:#111827;">
                                <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                                    <tr>
                                        <td align="center">
                                            <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px;background:#fff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;">
                                                <tr>
                                                    <td style="padding:24px 28px 12px;border-bottom:1px solid #f3f4f6;">
                                                        <p style="margin:0;color:#f97316;font-size:12px;font-weight:700;letter-spacing:2px;">FAMS</p>
                                                        <h1 style="margin:10px 0 4px;font-size:20px;color:#111827;">Pengajuan Peminjaman Baru</h1>
                                                        <p style="margin:0;color:#6b7280;font-size:13px;">Kode pengajuan: <strong>${escapeHtml(document.code)}</strong></p>
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td style="padding:20px 28px;font-size:14px;line-height:1.6;color:#374151;">
                                                        <p style="margin:0 0 8px;"><strong>Peminjam:</strong> ${escapeHtml(document.borrower)} (${escapeHtml(document.borrowerType)})</p>
                                                        <p style="margin:0 0 8px;"><strong>Kontak:</strong> ${escapeHtml(document.email)} · ${escapeHtml(document.phone)}</p>
                                                        <p style="margin:0 0 8px;"><strong>Jadwal:</strong> ${escapeHtml(document.borrowDate)} ${escapeHtml(document.startTime)} – ${escapeHtml(document.endDate)} ${escapeHtml(document.endTime)}</p>
                                                        <p style="margin:0 0 8px;"><strong>Tujuan:</strong> ${escapeHtml(document.purpose)}</p>
                                                        <p style="margin:12px 0 6px;"><strong>Daftar Aset (${document.quantity} total):</strong></p>
                                                        <ul style="margin:0 0 18px;padding-left:20px;">${assetListHtml}</ul>
                                                        <a href="${approvalUrl}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#f97316;color:#ffffff;font-weight:700;font-size:13px;text-decoration:none;">Buka Persetujuan Peminjaman</a>
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td style="padding:14px 28px;background:#f9fafb;color:#6b7280;font-size:12px;border-top:1px solid #f3f4f6;">
                                                        Email otomatis dari sistem FAMS untuk mempercepat tindak lanjut pengelola dan admin.
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                </table>
                            </body>
                        </html>
                    `,
                });
            } catch (emailError) {
                console.error(
                    'FAMS could not send new borrowing email to managers:',
                    emailError,
                );
            }
        });

        return NextResponse.json(
            {
                borrowing: {
                    ...displayBorrowing(document),
                    isCurrentUser: true,
                },
            },
            { status: 201 },
        );
    } catch (error) {
        await Promise.all(
            storedUploads.map(async (path) => {
                try {
                    await removeBorrowingUpload(path);
                } catch (cleanupError) {
                    console.error(
                        'FAMS could not remove a failed borrowing upload:',
                        cleanupError,
                    );
                }
            }),
        );
        if (error instanceof InvalidBorrowingUploadError) {
            return errorResponse(error.message);
        }
        return reportManagementError('borrowing submission', error);
    }
}
export const GET = withActivity(GETHandler);
export const POST = withActivity(POSTHandler);
