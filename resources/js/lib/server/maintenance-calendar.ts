import 'server-only';
import type { Db, ObjectId } from 'mongodb';
import type { MaintenanceCalendarEntry } from '@/types/calendar';

type ScheduledComplaint = {
    _id: ObjectId;
    assetName?: string;
    assets?: { name?: string }[];
    status: string;
    maintenanceSchedule?: {
        startDate?: string;
        endDate?: string;
        date?: string;
        startTime?: string;
        endTime?: string;
    } | null;
};

function dateOnly(value: unknown) {
    if (typeof value !== 'string') return '';
    const date = value.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return '';
    const parsed = new Date(`${date}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === date
        ? date
        : '';
}

export async function listMaintenanceCalendarEntries(
    db: Db,
): Promise<MaintenanceCalendarEntry[]> {
    const complaints = await db
        .collection<ScheduledComplaint>('complaints')
        .find(
            {
                status: { $in: ['Menunggu', 'Diproses', 'Selesai'] },
                maintenanceSchedule: { $exists: true, $ne: null },
            },
            {
                projection: {
                    assetName: 1,
                    assets: 1,
                    status: 1,
                    maintenanceSchedule: 1,
                },
            },
        )
        .toArray();

    return complaints
        .flatMap((complaint) => {
            const schedule = complaint.maintenanceSchedule;
            if (!schedule) return [];

            const start = dateOnly(schedule.startDate || schedule.date);
            const end = dateOnly(schedule.endDate || schedule.date) || start;
            if (!start || !end || end < start) return [];

            const assetNames = Array.from(
                new Set(
                    (complaint.assets ?? [])
                        .map((asset) => asset.name?.trim() ?? '')
                        .filter(Boolean),
                ),
            );

            return [
                {
                    id: complaint._id.toString(),
                    asset:
                        assetNames.join(', ') ||
                        complaint.assetName ||
                        'Aset',
                    start,
                    end,
                    startTime: schedule.startTime ?? '',
                    endTime: schedule.endTime ?? '',
                    status: 'Maintenance' as const,
                    workStatus: complaint.status,
                },
            ];
        })
        .sort((left, right) => left.start.localeCompare(right.start));
}
