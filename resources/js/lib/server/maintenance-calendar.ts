import 'server-only';
import type { Db, ObjectId } from 'mongodb';
import type { MaintenanceCalendarEntry } from '@/types/calendar';

type ScheduledComplaint = {
    _id: ObjectId;
    assetName?: string;
    assets?: { name?: string }[];
    status: string;
    updatedAt?: Date | string;
    history?: {
        status: string;
        createdAt?: Date | string;
    }[];
    maintenanceSchedule?: {
        startDate?: string;
        endDate?: string;
        date?: string;
        startTime?: string;
        endTime?: string;
    } | null;
};

function dateOnly(value: unknown) {
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const parsed = new Date(`${value}T00:00:00Z`);
        return !Number.isNaN(parsed.getTime()) &&
            parsed.toISOString().slice(0, 10) === value
            ? value
            : '';
    }

    const date =
        value instanceof Date
            ? value
            : typeof value === 'string'
              ? new Date(value)
              : null;
    if (!date || Number.isNaN(date.getTime())) return '';

    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(date);
    const part = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((item) => item.type === type)?.value ?? '';

    return `${part('year')}-${part('month')}-${part('day')}`;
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
                    updatedAt: 1,
                    'history.status': 1,
                    'history.createdAt': 1,
                    maintenanceSchedule: 1,
                },
            },
        )
        .toArray();

    return complaints
        .flatMap((complaint) => {
            const schedule = complaint.maintenanceSchedule;
            if (!schedule) return [];

            const completedEvents =
                complaint.history?.filter(
                    (event) => event.status === 'Selesai',
                ) ?? [];
            const completedAt =
                complaint.status === 'Selesai'
                    ? dateOnly(
                          completedEvents[completedEvents.length - 1]
                              ?.createdAt,
                      ) || dateOnly(complaint.updatedAt)
                    : '';
            const scheduledStart = dateOnly(
                schedule.startDate || schedule.date,
            );
            const start = completedAt || scheduledStart;
            const end = completedAt
                ? completedAt
                : dateOnly(schedule.endDate || schedule.date) || start;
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
