import 'server-only';
import { ObjectId, type Db } from 'mongodb';
import type {
    AssetCondition,
    AssetDocument,
    AssetStatus,
} from './assets';

export async function transitionAssetUnits(
    db: Db,
    assetId: ObjectId,
    unitIds: string[],
    fromStatuses: AssetStatus[],
    toStatus: AssetStatus,
    condition?: AssetCondition,
) {
    if (!unitIds.length || new Set(unitIds).size !== unitIds.length) {
        return false;
    }

    const result = await db.collection<AssetDocument>('assets').updateOne(
        {
            _id: assetId,
            units: {
                $all: unitIds.map((id) => ({
                    $elemMatch: {
                        id,
                        status: { $in: fromStatuses },
                    },
                })),
            },
        },
        {
            $set: {
                'units.$[unit].status': toStatus,
                ...(condition ? { 'units.$[unit].condition': condition } : {}),
                unitTrackingVersion: 1,
                updatedAt: new Date(),
            },
        },
        {
            arrayFilters: [
                {
                    'unit.id': { $in: unitIds },
                    'unit.status': { $in: fromStatuses },
                },
            ],
        },
    );

    return result.modifiedCount === 1;
}
