import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import { MongoServerError } from 'mongodb';
import { getDb } from './db';

type LimitRecord = {
    _id: string;
    count?: number;
    windowStartedAt?: number;
    lastRequestAt?: number;
    allowed?: boolean;
};

type RateLimitLockRecord = LimitRecord & {
    lockToken?: string;
    lockedUntil?: number;
    updatedAt?: Date;
};

export async function consumeRateLimit(
    scope: string,
    key: string,
    limit: number,
    windowMs: number,
    minimumIntervalMs = 0,
) {
    const db = await getDb();
    const keyHash = createHash('sha256').update(key).digest('hex');
    const now = Date.now();
    const windowExpired = {
        $gte: [
            { $subtract: [now, { $ifNull: ['$windowStartedAt', 0] }] },
            windowMs,
        ],
    };
    const intervalElapsed = {
        $gte: [
            { $subtract: [now, { $ifNull: ['$lastRequestAt', 0] }] },
            minimumIntervalMs,
        ],
    };
    const collection = db.collection<LimitRecord>('auth_rate_limits');
    const filter = { _id: `${scope}:${keyHash}` };
    const update = [
        {
            $set: {
                allowed: {
                    $and: [
                        intervalElapsed,
                        {
                            $or: [
                                windowExpired,
                                {
                                    $lt: [
                                        { $ifNull: ['$count', 0] },
                                        limit,
                                    ],
                                },
                            ],
                        },
                    ],
                },
            },
        },
        {
            $set: {
                windowStartedAt: {
                    $cond: [
                        { $and: ['$allowed', windowExpired] },
                        now,
                        { $ifNull: ['$windowStartedAt', now] },
                    ],
                },
                count: {
                    $cond: [
                        '$allowed',
                        {
                            $cond: [
                                windowExpired,
                                1,
                                {
                                    $add: [
                                        { $ifNull: ['$count', 0] },
                                        1,
                                    ],
                                },
                            ],
                        },
                        { $ifNull: ['$count', 0] },
                    ],
                },
                lastRequestAt: {
                    $cond: [
                        '$allowed',
                        now,
                        { $ifNull: ['$lastRequestAt', null] },
                    ],
                },
                updatedAt: new Date(now),
            },
        },
    ];
    let result;
    try {
        result = await collection.findOneAndUpdate(filter, update, {
            upsert: true,
            returnDocument: 'after',
        });
    } catch (error) {
        if (!(error instanceof MongoServerError) || error.code !== 11000) {
            throw error;
        }
        result = await collection.findOneAndUpdate(filter, update, {
            returnDocument: 'after',
        });
    }
    const record = (
        result && 'value' in result ? result.value : result
    ) as LimitRecord | null;
    return record?.allowed ?? false;
}

export async function acquireRateLimitLock(
    scope: string,
    key: string,
    leaseMs: number,
) {
    const db = await getDb();
    const keyHash = createHash('sha256').update(key).digest('hex');
    const recordId = `${scope}:${keyHash}`;
    const lockToken = randomUUID();
    const now = Date.now();

    const collection = db.collection<RateLimitLockRecord>('auth_rate_limits');
    let result: Awaited<ReturnType<typeof collection.findOneAndUpdate>>;
    try {
        result = await collection.findOneAndUpdate(
            {
                _id: recordId,
                $or: [
                    { lockedUntil: { $lte: now } },
                    { lockedUntil: { $exists: false } },
                ],
            },
            {
                $set: {
                    lockToken,
                    lockedUntil: now + leaseMs,
                    updatedAt: new Date(now),
                },
            },
            { upsert: true, returnDocument: 'after' },
        );
    } catch (error) {
        if (error instanceof MongoServerError && error.code === 11000) {
            return null;
        }
        throw error;
    }

    const record = (
        result && 'value' in result ? result.value : result
    ) as (LimitRecord & { lockToken?: string }) | null;
    if (record?.lockToken !== lockToken) return null;

    return async () => {
        await collection.updateOne(
            { _id: recordId, lockToken },
            {
                $unset: { lockToken: '', lockedUntil: '' },
                $set: { updatedAt: new Date() },
            },
        );
    };
}
