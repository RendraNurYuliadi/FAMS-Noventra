import 'server-only';
import { randomInt } from 'node:crypto';
import { ObjectId, type Db } from 'mongodb';
import type {
    AssetCondition,
    AssetDocument,
    AssetStatus,
} from './assets';

export function selectRandomAssetUnits<T extends { id: string }>(
    units: T[],
    quantity: number,
) {
    const shuffled = [...units];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const swapIndex = randomInt(index + 1);
        [shuffled[index], shuffled[swapIndex]] = [
            shuffled[swapIndex],
            shuffled[index],
        ];
    }
    return shuffled.slice(0, quantity);
}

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
