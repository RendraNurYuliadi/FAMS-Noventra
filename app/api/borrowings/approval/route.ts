import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/server/db';
import {
    displayBorrowing,
    ensureBorrowingApprovalStatuses,
    type BorrowingDocument,
} from '@/lib/server/borrowings';
import { ensureAssetDataModel } from '@/lib/server/assets';
import {
    ensureReturnDataModel,
    getQrProcessedReturnAssetKeys,
} from '@/lib/server/returns';
import { getQrReadyBorrowings } from '@/lib/server/qr-ready-borrowings';
import {
    displayManagedUser,
    type ManagedUserDocument,
} from '@/lib/server/user-management';
import {
    reportManagementError,
    requireBorrowingManager,
} from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(_request: Request) {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const db = await getDb();
        await Promise.all([
            ensureAssetDataModel(db),
            ensureReturnDataModel(db),
        ]);
        const collection = db.collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(collection);
        const borrowings = await collection
            .find({})
            .sort({ createdAt: -1 })
            .toArray();
        const processedReturnAssetKeys = await getQrProcessedReturnAssetKeys(
            db,
            borrowings.map((borrowing) => borrowing._id),
        );
        const qrReadyBorrowings = await getQrReadyBorrowings(db);
        const qrReadyActionByBorrowingId = new Map(
            qrReadyBorrowings.map((borrowing) => [
                borrowing.id,
                borrowing.action,
            ]),
        );
        const borrowerIds = Array.from(
            new Set(borrowings.map((borrowing) => borrowing.userId.toString())),
        )
            .filter(ObjectId.isValid)
            .map((id) => new ObjectId(id));
        const borrowerProfiles = borrowerIds.length
            ? await db
                  .collection<ManagedUserDocument>('users')
                  .find(
                      { _id: { $in: borrowerIds } },
                      {
                          projection: {
                              _id: 1,
                              avatar: 1,
                              imageUrls: 1,
                              hasAvatar: 1,
                          },
                      },
                  )
                  .toArray()
            : [];
        const borrowerAvatarById = new Map(
            borrowerProfiles.map((profile) => [
                profile._id.toString(),
                displayManagedUser(profile).avatar,
            ]),
        );

        return NextResponse.json({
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
            })),
        });
    } catch (error) {
        return reportManagementError('borrowing approval listing', error);
    }
}
export const GET = withActivity(GETHandler);
