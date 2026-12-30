import { useEffect, useState } from 'react';
import FallbackImage from '../FallbackImage';
import Icon from '../Icon';
import Pagination from '../Pagination';
import {
    managementErrorMessage,
    managementRequest,
} from '../../lib/management-client';

type PresenceUser = {
    id: string;
    name: string;
    email: string;
    role: string;
    avatar?: string;
    lastSeenAt?: string;
};

type TopBorrower = {
    id: string;
    name: string;
    email: string;
    role: string;
    avatar?: string;
    borrowCount: number;
    totalQuantity: number;
    lastBorrowDate: string;
};

type PaginatedUsers = {
    users: PresenceUser[];
    total: number;
    page: number;
    totalPages: number;
    pageSize: number;
};

type AdminInsightsResponse = {
    totalUsers: number;
    online: PaginatedUsers;
    offline: PaginatedUsers;
    topBorrowers: TopBorrower[];
};

const roleLabels: Record<string, string> = {
    admin: 'Admin',
    pengelola: 'Pengelola',
    peminjam: 'Peminjam',
};

function formatLastSeen(value?: string) {
    if (!value) return 'Tidak aktif';
    const diffMs = Date.now() - new Date(value).getTime();
    if (!Number.isFinite(diffMs) || diffMs < 60_000) return 'Aktif baru saja';
    const mins = Math.floor(diffMs / 60_000);
    return `Aktif ${mins} mnt lalu`;
}

export default function AdminInsightsPanel() {
    const [onlinePage, setOnlinePage] = useState(1);
    const [offlinePage, setOfflinePage] = useState(1);
    const [data, setData] = useState<AdminInsightsResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        const load = () => {
            managementRequest<AdminInsightsResponse>(
                `/api/admin/dashboard-insights?onlinePage=${onlinePage}&offlinePage=${offlinePage}`,
                { cacheDurationMs: 0 },
            )
                .then((result) => {
                    if (active) {
                        setData(result);
                        setError('');
                    }
                })
                .catch((cause: unknown) => {
                    if (active) setError(managementErrorMessage(cause));
                })
                .finally(() => {
                    if (active) setLoading(false);
                });
        };

        load();
        const timer = window.setInterval(() => {
            if (document.visibilityState === 'visible') load();
        }, 30_000);

        return () => {
            active = false;
            window.clearInterval(timer);
        };
    }, [onlinePage, offlinePage]);

    const maxBorrowCount = Math.max(
        1,
        ...(data?.topBorrowers.map((item) => item.borrowCount) ?? [1]),
    );

    return (
        <div className="space-y-5">
            {error && (
                <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                    Gagal memuat analitik pengguna: {error}
                </div>
            )}

            {/* Status Pengguna Online & Offline */}
            <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                {/* Online Users */}
                <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                    <header className="flex items-center justify-between gap-3 border-b border-neutral-100 px-5 py-4">
                        <div className="flex items-center gap-2.5">
                            <span className="flex h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 ring-4 ring-emerald-100" />
                            <div>
                                <h3 className="text-sm font-bold text-neutral-900">
                                    Akun Sedang Online
                                </h3>
                                <p className="text-[11px] text-neutral-500">
                                    Sesi aktif & sedang membuka web
                                </p>
                            </div>
                        </div>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 tabular-nums">
                            {data?.online.total ?? 0} / {data?.totalUsers ?? 0}
                        </span>
                    </header>

                    <div className="divide-y divide-neutral-100">
                        {loading ? (
                            <p className="px-5 py-8 text-center text-xs text-neutral-400">
                                Memuat pengguna online...
                            </p>
                        ) : data && data.online.users.length > 0 ? (
                            data.online.users.map((user) => (
                                <div
                                    key={user.id}
                                    className="flex items-center justify-between gap-3 px-5 py-3"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="relative shrink-0">
                                            <FallbackImage
                                                src={user.avatar}
                                                fallback="profile"
                                                alt={user.name}
                                                className="h-9 w-9 rounded-full object-cover ring-1 ring-neutral-200"
                                            />
                                            <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-neutral-900">
                                                {user.name}
                                            </p>
                                            <p className="truncate text-[11px] text-neutral-500">
                                                {roleLabels[user.role] ??
                                                    user.role}{' '}
                                                · {user.email}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="shrink-0 text-[11px] font-medium text-emerald-600">
                                        {formatLastSeen(user.lastSeenAt)}
                                    </span>
                                </div>
                            ))
                        ) : (
                            <p className="px-5 py-8 text-center text-xs text-neutral-400">
                                Belum ada pengguna lain yang sedang online.
                            </p>
                        )}
                    </div>

                    {data && data.online.total > data.online.pageSize && (
                        <div className="flex items-center justify-between border-t border-neutral-100 px-5 py-3">
                            <span className="text-[11px] text-neutral-500">
                                Hal {data.online.page}/{data.online.totalPages}
                            </span>
                            <Pagination
                                page={data.online.page}
                                totalPages={data.online.totalPages}
                                onChange={setOnlinePage}
                            />
                        </div>
                    )}
                </div>

                {/* Offline Users */}
                <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                    <header className="flex items-center justify-between gap-3 border-b border-neutral-100 px-5 py-4">
                        <div className="flex items-center gap-2.5">
                            <span className="flex h-2.5 w-2.5 shrink-0 rounded-full bg-neutral-400 ring-4 ring-neutral-100" />
                            <div>
                                <h3 className="text-sm font-bold text-neutral-900">
                                    Akun Tidak Online
                                </h3>
                                <p className="text-[11px] text-neutral-500">
                                    Tidak memiliki sesi aktif saat ini
                                </p>
                            </div>
                        </div>
                        <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-bold text-neutral-700 tabular-nums">
                            {data?.offline.total ?? 0} / {data?.totalUsers ?? 0}
                        </span>
                    </header>

                    <div className="divide-y divide-neutral-100">
                        {loading ? (
                            <p className="px-5 py-8 text-center text-xs text-neutral-400">
                                Memuat pengguna tidak online...
                            </p>
                        ) : data && data.offline.users.length > 0 ? (
                            data.offline.users.map((user) => (
                                <div
                                    key={user.id}
                                    className="flex items-center justify-between gap-3 px-5 py-3"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="relative shrink-0">
                                            <FallbackImage
                                                src={user.avatar}
                                                fallback="profile"
                                                alt={user.name}
                                                className="h-9 w-9 rounded-full object-cover opacity-80 ring-1 ring-neutral-200"
                                            />
                                            <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-neutral-400" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-neutral-800">
                                                {user.name}
                                            </p>
                                            <p className="truncate text-[11px] text-neutral-500">
                                                {roleLabels[user.role] ??
                                                    user.role}{' '}
                                                · {user.email}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="shrink-0 text-[11px] text-neutral-400">
                                        Offline
                                    </span>
                                </div>
                            ))
                        ) : (
                            <p className="px-5 py-8 text-center text-xs text-neutral-400">
                                Semua pengguna sedang online.
                            </p>
                        )}
                    </div>

                    {data && data.offline.total > data.offline.pageSize && (
                        <div className="flex items-center justify-between border-t border-neutral-100 px-5 py-3">
                            <span className="text-[11px] text-neutral-500">
                                Hal {data.offline.page}/
                                {data.offline.totalPages}
                            </span>
                            <Pagination
                                page={data.offline.page}
                                totalPages={data.offline.totalPages}
                                onChange={setOfflinePage}
                            />
                        </div>
                    )}
                </div>
            </section>

            {/* Analitik Peminjam Terbanyak */}
            <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                <header className="flex items-center justify-between gap-3 border-b border-neutral-100 px-5 py-4">
                    <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                            <Icon name="trending-up" size={18} />
                        </span>
                        <div>
                            <h3 className="text-sm font-bold text-neutral-900">
                                Analitik Peminjam Terbanyak
                            </h3>
                            <p className="text-[11px] text-neutral-500">
                                Pengguna dengan frekuensi peminjaman aset
                                tertinggi
                            </p>
                        </div>
                    </div>
                </header>

                <div className="divide-y divide-neutral-100">
                    {loading ? (
                        <p className="px-5 py-8 text-center text-xs text-neutral-400">
                            Memuat data peminjam terbanyak...
                        </p>
                    ) : data && data.topBorrowers.length > 0 ? (
                        data.topBorrowers.map((borrower, index) => {
                            const widthPct = Math.max(
                                8,
                                Math.round(
                                    (borrower.borrowCount / maxBorrowCount) *
                                        100,
                                ),
                            );
                            return (
                                <div
                                    key={borrower.id}
                                    className="flex items-center gap-3 px-5 py-3.5 sm:gap-4"
                                >
                                    <span
                                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold tabular-nums ${
                                            index === 0
                                                ? 'bg-primary-500 text-white'
                                                : index === 1
                                                  ? 'bg-primary-100 text-primary-700'
                                                  : index === 2
                                                    ? 'bg-orange-50 text-orange-700'
                                                    : 'bg-neutral-100 text-neutral-600'
                                        }`}
                                    >
                                        {index + 1}
                                    </span>
                                    <FallbackImage
                                        src={borrower.avatar}
                                        fallback="profile"
                                        alt={borrower.name}
                                        className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-neutral-200"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <p className="truncate text-sm font-semibold text-neutral-900">
                                                {borrower.name}
                                            </p>
                                            <div className="flex items-center gap-2 text-xs tabular-nums">
                                                <span className="rounded-full bg-primary-50 px-2.5 py-0.5 font-bold text-primary-700">
                                                    {borrower.borrowCount}x
                                                    pinjam
                                                </span>
                                                <span className="text-neutral-500">
                                                    {borrower.totalQuantity}{' '}
                                                    unit
                                                </span>
                                            </div>
                                        </div>
                                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
                                            <div
                                                className="h-full rounded-full bg-primary-500 transition-all duration-500"
                                                style={{
                                                    width: `${widthPct}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <p className="px-5 py-8 text-center text-xs text-neutral-400">
                            Belum ada data peminjaman untuk dianalisis.
                        </p>
                    )}
                </div>
            </section>
        </div>
    );
}
