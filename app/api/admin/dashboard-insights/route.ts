import { ObjectId } from 'mongodb';
import { NextResponse, type NextRequest } from 'next/server';
import {
    getSessionUser,
    ONLINE_WINDOW_MS,
    type AuthSessionDocument,
} from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import { reportManagementError } from '@/lib/server/management';
import {
    displayManagedUser,
    type ManagedUserDocument,
} from '@/lib/server/user-management';
import type { BorrowingDocument } from '@/lib/server/borrowings';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 10;

function parsePage(raw: string | null) {
    const num = Number.parseInt(raw ?? '1', 10);
    return Number.isFinite(num) && num >= 1 ? num : 1;
}

export async function GET(request: NextRequest) {
    try {
        const user = await getSessionUser();
        if (!user) {
            return NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            );
        }
        if (user.role !== 'admin') {
            return NextResponse.json(
                { message: 'Akses analitik ini hanya untuk administrator.' },
                { status: 403 },
            );
        }

        const onlinePageParam = parsePage(
            request.nextUrl.searchParams.get('onlinePage'),
        );
        const offlinePageParam = parsePage(
            request.nextUrl.searchParams.get('offlinePage'),
        );

        const db = await getDb();
        const now = new Date();
        const onlineThreshold = new Date(now.getTime() - ONLINE_WINDOW_MS);

        const [activeSessions, allUsers, topBorrowerAgg] = await Promise.all([
            db
                .collection<AuthSessionDocument>('auth_sessions')
                .find(
                    {
                        expiresAt: { $gt: now },
                        lastSeenAt: { $gte: onlineThreshold },
                    },
                    { projection: { userId: 1, lastSeenAt: 1, createdAt: 1 } },
                )
                .toArray(),
            db
                .collection<ManagedUserDocument>('users')
                .find(
                    {},
                    {
                        projection: {
                            _id: 1,
                            name: 1,
                            email: 1,
                            role: 1,
                            avatar: 1,
                            imageUrls: 1,
                            hasAvatar: 1,
                        },
                    },
                )
                .sort({ name: 1 })
                .toArray(),
            db
                .collection<BorrowingDocument>('borrowings')
                .aggregate<{
                    _id: ObjectId;
                    borrowCount: number;
                    totalQuantity: number;
                    lastBorrowDate: string;
                }>([
                    {
                        $match: {
                            approvalStatus: {
                                $nin: [
                                    'Dibatalkan',
                                    'Kedaluwarsa',
                                    'Tidak Disetujui',
                                ],
                            },
                        },
                    },
                    {
                        $group: {
                            _id: '$userId',
                            borrowCount: { $sum: 1 },
                            totalQuantity: { $sum: '$quantity' },
                            lastBorrowDate: { $max: '$borrowDate' },
                        },
                    },
                    {
                        $sort: {
                            borrowCount: -1,
                            totalQuantity: -1,
                        },
                    },
                    { $limit: 10 },
                ])
                .toArray(),
        ]);

        const lastSeenByUserId = new Map<string, Date>();
        for (const session of activeSessions) {
            const key = session.userId.toString();
            const seenAt = session.lastSeenAt ?? session.createdAt;
            const prev = lastSeenByUserId.get(key);
            if (!prev || seenAt > prev) {
                lastSeenByUserId.set(key, seenAt);
            }
        }

        const userSummaryById = new Map(
            allUsers.map((doc) => {
                const display = displayManagedUser(doc);
                return [
                    doc._id.toString(),
                    {
                        id: doc._id.toString(),
                        name: doc.name,
                        email: doc.email,
                        role: doc.role,
                        avatar: display.avatar,
                    },
                ];
            }),
        );

        const onlineAll = allUsers
            .filter((doc) => lastSeenByUserId.has(doc._id.toString()))
            .map((doc) => {
                const summary = userSummaryById.get(doc._id.toString())!;
                return {
                    ...summary,
                    lastSeenAt:
                        lastSeenByUserId.get(doc._id.toString())?.toISOString() ??
                        now.toISOString(),
                };
            })
            .sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt));

        const offlineAll = allUsers
            .filter((doc) => !lastSeenByUserId.has(doc._id.toString()))
            .map((doc) => userSummaryById.get(doc._id.toString())!);

        const onlineTotalPages = Math.max(
            1,
            Math.ceil(onlineAll.length / PAGE_SIZE),
        );
        const safeOnlinePage = Math.min(onlinePageParam, onlineTotalPages);
        const offlineTotalPages = Math.max(
            1,
            Math.ceil(offlineAll.length / PAGE_SIZE),
        );
        const safeOfflinePage = Math.min(offlinePageParam, offlineTotalPages);

        const topBorrowers = topBorrowerAgg.flatMap((row) => {
            const summary = userSummaryById.get(row._id.toString());
            if (!summary) return [];
            return [
                {
                    ...summary,
                    borrowCount: row.borrowCount,
                    totalQuantity: row.totalQuantity,
                    lastBorrowDate: row.lastBorrowDate ?? '',
                },
            ];
        });

        return NextResponse.json({
            totalUsers: allUsers.length,
            online: {
                users: onlineAll.slice(
                    (safeOnlinePage - 1) * PAGE_SIZE,
                    safeOnlinePage * PAGE_SIZE,
                ),
                total: onlineAll.length,
                page: safeOnlinePage,
                totalPages: onlineTotalPages,
                pageSize: PAGE_SIZE,
            },
            offline: {
                users: offlineAll.slice(
                    (safeOfflinePage - 1) * PAGE_SIZE,
                    safeOfflinePage * PAGE_SIZE,
                ),
                total: offlineAll.length,
                page: safeOfflinePage,
                totalPages: offlineTotalPages,
                pageSize: PAGE_SIZE,
            },
            topBorrowers,
        });
    } catch (error) {
        return reportManagementError('admin dashboard insights', error);
    }
}
