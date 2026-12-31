import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../components/Icon';
import FallbackImage from '../components/FallbackImage';
import LandingSectionBadge from '../components/LandingSectionBadge';
import BookingDetailsModal, {
    type BookingDetails,
} from '../components/dashboard/BookingDetailsModal';
import {
    getStatusColorClass,
    getStatusDotClass,
    getStatusIconName,
} from '../lib/status-colors';
import type { MaintenanceCalendarEntry } from '../types/calendar';
import {
    managementErrorMessage,
    managementRequest,
} from '../lib/management-client';

export type BookingCalendarEntry = {
    id: number | string;
    asset: string;
    assetCode: string;
    category: string;
    borrower: string;
    borrowerType: string;
    identity: string;
    organization?: string;
    phone: string;
    email: string;
    purpose: string;
    start: string;
    end: string;
    status: 'Disetujui' | 'Berlangsung' | 'Menunggu';
    borrowerImage?: string;
    publicView?: boolean;
    details?: BookingDetails;
};

type CalendarDay = {
    day: number;
    date: string;
    outside: boolean;
};

const monthNames = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
];

const weekdays = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function getLocalDateString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

function formatDate(date: string): string {
    return new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

export default function BookingCalendarSection() {
    const [bookings, setBookings] = useState<BookingCalendarEntry[]>([]);
    const [maintenance, setMaintenance] = useState<
        MaintenanceCalendarEntry[]
    >([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [today] = useState(() => getLocalDateString(new Date()));
    const [currentDate, setCurrentDate] = useState(() => new Date());
    const [selectedDate, setSelectedDate] = useState(today);
    const [dateModalOpen, setDateModalOpen] = useState(false);
    const [selectedBookingsPage, setSelectedBookingsPage] = useState(1);
    const [selectedBooking, setSelectedBooking] =
        useState<BookingCalendarEntry | null>(null);
    const [selectedMaintenanceEntry, setSelectedMaintenanceEntry] =
        useState<MaintenanceCalendarEntry | null>(null);

    useEffect(() => {
        if (!dateModalOpen) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow =
                previousOverflow === 'hidden' ? '' : previousOverflow;
        };
    }, [dateModalOpen]);

    useEffect(() => {
        if (!dateModalOpen) return;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (
                event.key === 'Escape' &&
                !selectedBooking &&
                !selectedMaintenanceEntry
            ) {
                setDateModalOpen(false);
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [dateModalOpen, selectedBooking, selectedMaintenanceEntry]);

    useEffect(() => {
        let current = true;
        let requestPending = false;

        async function loadBookings() {
            if (!current || requestPending) return;
            requestPending = true;

            try {
                const result = await managementRequest<{
                    bookings: BookingCalendarEntry[];
                    maintenance: MaintenanceCalendarEntry[];
                }>('/api/landing/bookings', { cacheDurationMs: 0 });
                if (
                    !Array.isArray(result.bookings) ||
                    !Array.isArray(result.maintenance)
                ) {
                    throw new Error('Data kalender peminjaman tidak valid.');
                }
                if (current) {
                    setBookings(result.bookings);
                    setMaintenance(result.maintenance);
                    setSelectedBooking((selected) =>
                        selected
                            ? result.bookings.find(
                                  (booking) =>
                                      String(booking.id) ===
                                      String(selected.id),
                              ) ?? null
                            : null,
                    );
                    setLoadError('');
                }
            } catch (error: unknown) {
                if (current) setLoadError(managementErrorMessage(error));
            } finally {
                requestPending = false;
                if (current) setLoading(false);
            }
        }

        function reloadWhenVisible() {
            if (document.visibilityState === 'visible') {
                void loadBookings();
            }
        }

        void loadBookings();
        const interval = window.setInterval(reloadWhenVisible, 30_000);
        window.addEventListener('focus', reloadWhenVisible);
        window.addEventListener('fams:data-changed', reloadWhenVisible);
        document.addEventListener('visibilitychange', reloadWhenVisible);

        return () => {
            current = false;
            window.clearInterval(interval);
            window.removeEventListener('focus', reloadWhenVisible);
            window.removeEventListener('fams:data-changed', reloadWhenVisible);
            document.removeEventListener(
                'visibilitychange',
                reloadWhenVisible,
            );
        };
    }, []);

    useEffect(() => {
        if (!selectedMaintenanceEntry) return;

        const previousOverflow = document.body.style.overflow;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setSelectedMaintenanceEntry(null);
            }
        };

        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [selectedMaintenanceEntry]);

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const calendarDays = useMemo<CalendarDay[]>(() => {
        const firstDay = new Date(year, month, 1).getDay();
        const totalDays = new Date(year, month + 1, 0).getDate();

        const cells: CalendarDay[] = [];

        for (let i = 0; i < firstDay; i++) {
            cells.push({ day: 0, date: '', outside: true });
        }

        for (let day = 1; day <= totalDays; day++) {
            const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

            cells.push({ day, date, outside: false });
        }

        const remaining = (7 - (cells.length % 7)) % 7;

        for (let i = 0; i < remaining; i++) {
            cells.push({ day: 0, date: '', outside: true });
        }

        return cells;
    }, [year, month]);

    const selectedBookings = bookings.filter(
        (booking) =>
            selectedDate >= booking.start && selectedDate <= booking.end,
    );
    const selectedMaintenance = maintenance.filter(
        (entry) =>
            selectedDate >= entry.start && selectedDate <= entry.end,
    );
    const bookingsPerPage = 3;
    const selectedBookingsTotalPages = Math.max(
        1,
        Math.ceil(selectedBookings.length / bookingsPerPage),
    );
    const safeSelectedBookingsPage = Math.min(
        selectedBookingsPage,
        selectedBookingsTotalPages,
    );
    const visibleSelectedBookings = selectedBookings.slice(
        (safeSelectedBookingsPage - 1) * bookingsPerPage,
        safeSelectedBookingsPage * bookingsPerPage,
    );
    const monthlyBookings = bookings.filter((booking) => {
        const bookingStart = new Date(`${booking.start}T00:00:00`);
        const bookingEnd = new Date(`${booking.end}T00:00:00`);
        const monthStart = new Date(year, month, 1);
        const monthEnd = new Date(year, month + 1, 0);

        return bookingStart <= monthEnd && bookingEnd >= monthStart;
    });
    const monthlyMaintenance = maintenance.filter((entry) => {
        const maintenanceStart = new Date(`${entry.start}T00:00:00`);
        const maintenanceEnd = new Date(`${entry.end}T00:00:00`);
        const monthStart = new Date(year, month, 1);
        const monthEnd = new Date(year, month + 1, 0);

        return maintenanceStart <= monthEnd && maintenanceEnd >= monthStart;
    });

    const changeMonth = (amount: number) => {
        setCurrentDate(new Date(year, month + amount, 1));
    };

    const changeYear = (amount: number) => {
        setCurrentDate(new Date(year + amount, month, 1));
    };

    const goToToday = () => {
        const now = new Date();

        setCurrentDate(new Date(now.getFullYear(), now.getMonth(), 1));
        setSelectedDate(getLocalDateString(now));
        setSelectedBookingsPage(1);
    };

    return (
        <section
            id="kalender"
            className="landing-section relative isolate overflow-hidden bg-white py-space-section sm:py-space-section-lg"
        >
            {/* BACKGROUND TEXTURE */}
            <div
                className="pointer-events-none absolute inset-0 -z-10 opacity-[0.045]"
                style={{
                    backgroundImage:
                        'radial-gradient(var(--palette-primary-700) 0.8px, transparent 0.8px)',
                    backgroundSize: '22px 22px',
                    maskImage:
                        'linear-gradient(to bottom right, black, transparent 85%)',
                }}
            />

            {/* SOFT ORANGE ACCENTS */}
            <div className="pointer-events-none absolute -top-40 -right-40 -z-10 size-[480px] rounded-full bg-orange-200/40 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-40 -left-40 -z-10 size-[420px] rounded-full bg-white/80 blur-3xl" />

            <div className="relative mx-auto max-w-7xl px-5 sm:px-space-2xl">
                {/* SECTION HEADING */}
                <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
                    <div className="max-w-2xl">
                        <LandingSectionBadge
                            label="Kalender Peminjaman"
                            className="mb-5"
                        />

                        <h2 className="text-display-sm font-bold tracking-tight text-[var(--palette-text-primary)] sm:text-display-md lg:text-display-lg">
                            Kalender Peminjaman{' '}
                            <span className="text-[var(--palette-primary-600)]">Aset.</span>
                        </h2>

                        <p className="mt-5 max-w-xl text-body leading-7 text-gray-600">
                            Pantau jadwal peminjaman dan pemeliharaan aset
                            fakultas berdasarkan tanggal secara lebih mudah dan
                            terorganisir.
                        </p>
                    </div>

                    <div className="grid w-full max-w-[360px] grid-cols-2 gap-2.5 rounded-2xl border border-orange-200/80 bg-[var(--palette-surface-primary)]/90 p-2.5 shadow-sm backdrop-blur-md">
                        <div className="flex min-w-0 flex-col gap-1.5 rounded-xl border border-neutral-200/80 bg-[var(--palette-surface-primary)] p-3">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-orange-200/80 bg-primary-50 text-primary-500">
                                <Icon name="calendar-days" size={16} />
                            </span>
                            <div className="min-w-0">
                                <p className="text-[11px] font-medium text-neutral-500">
                                    Peminjaman Bulan Ini
                                </p>
                                <p className="mt-0.5 text-lg leading-tight font-bold text-neutral-900">
                                    {loading
                                        ? '...'
                                        : loadError
                                          ? '-'
                                          : monthlyBookings.length.toLocaleString('id-ID')}
                                </p>
                            </div>
                        </div>
                        <div className="flex min-w-0 flex-col gap-1.5 rounded-xl border border-neutral-200/80 bg-[var(--palette-surface-primary)] p-3">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-orange-200/80 bg-primary-50 text-primary-500">
                                <Icon name="wrench" size={16} />
                            </span>
                            <div className="min-w-0">
                                <p className="text-[11px] font-medium text-neutral-500">
                                    Maintenance Bulan Ini
                                </p>
                                <p className="mt-0.5 text-lg leading-tight font-bold text-neutral-900">
                                    {loading
                                        ? '...'
                                        : loadError
                                          ? '-'
                                          : monthlyMaintenance.length.toLocaleString('id-ID')}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {loadError && (
                    <p
                        role="alert"
                        className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                        Jadwal peminjaman belum dapat dimuat: {loadError}
                    </p>
                )}

                {/* CALENDAR AND DETAILS */}
                <div className="space-y-6">
                    {/* CALENDAR CARD */}
                    <div className="min-w-0 overflow-hidden rounded-[1.75rem] border border-orange-200/80 bg-white shadow-[0_12px_45px_var(--palette-primary-700-alpha-07)]">
                        {/* CALENDAR TOP HEADER */}
                        <div className="relative overflow-hidden border-b border-orange-100 bg-gradient-to-r from-[var(--palette-surface-warm)] via-[var(--palette-surface-warm-canvas)] to-[var(--palette-surface-warm-deep)] px-5 py-6 text-neutral-900 sm:px-7">
                            <div className="pointer-events-none absolute -top-24 -right-10 size-64 rounded-full bg-orange-200/40 blur-3xl" />
                            <div className="pointer-events-none absolute right-1/3 -bottom-20 size-40 rounded-full bg-orange-100/60 blur-2xl" />

                            <div className="relative flex flex-wrap items-center justify-between gap-5">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="size-2 rounded-full bg-primary-500" />
                                        <p className="text-micro font-semibold tracking-[0.2em] text-primary-600 uppercase">
                                            Ringkasan Kalender
                                        </p>
                                    </div>

                                    <h3 className="mt-3 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
                                        {monthNames[month]}{' '}
                                        <span className="text-primary-600">
                                            {year}
                                        </span>
                                    </h3>

                                    <p className="mt-1.5 text-caption text-neutral-500">
                                        {monthlyBookings.length +
                                            monthlyMaintenance.length}{' '}
                                        jadwal tercatat pada bulan ini
                                    </p>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => changeYear(-1)}
                                        className="flex size-9 items-center justify-center rounded-xl border border-orange-200/80 bg-white text-neutral-600 transition hover:border-primary-400 hover:bg-primary-500 hover:text-white"
                                        aria-label="Tahun sebelumnya"
                                    >
                                        «
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => changeMonth(-1)}
                                        className="flex size-9 items-center justify-center rounded-xl border border-orange-200/80 bg-white text-lg text-neutral-600 transition hover:border-primary-400 hover:bg-primary-500 hover:text-white"
                                        aria-label="Bulan sebelumnya"
                                    >
                                        ‹
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => changeMonth(1)}
                                        className="flex size-9 items-center justify-center rounded-xl border border-orange-200/80 bg-white text-lg text-neutral-600 transition hover:border-primary-400 hover:bg-primary-500 hover:text-white"
                                        aria-label="Bulan berikutnya"
                                    >
                                        ›
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => changeYear(1)}
                                        className="flex size-9 items-center justify-center rounded-xl border border-orange-200/80 bg-white text-neutral-600 transition hover:border-primary-400 hover:bg-primary-500 hover:text-white"
                                        aria-label="Tahun berikutnya"
                                    >
                                        »
                                    </button>

                                    <button
                                        type="button"
                                        onClick={goToToday}
                                        className="ml-1 rounded-xl bg-primary-500 px-4 py-2.5 text-[10px] font-bold text-white shadow-xs shadow-primary-500/20 transition hover:bg-primary-600"
                                    >
                                        Hari ini
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="p-3 sm:p-6">
                            {/* CALENDAR GUIDE */}
                            <div className="mb-5 inline-flex w-fit max-w-full flex-wrap items-center gap-x-5 gap-y-3 rounded-xl bg-[var(--palette-primary-50)] px-4 py-3">
                                <div className="flex items-center gap-2">
                                    <span className="size-3 rounded-full bg-[var(--palette-primary-500)]" />
                                    <span className="text-micro font-medium text-gray-700">
                                        Tanggal dipilih
                                    </span>
                                </div>

                                <div className="flex items-center gap-2">
                                    <span className="size-3 rounded-full border-2 border-[var(--palette-primary-600)] bg-white" />
                                    <span className="text-micro font-medium text-gray-700">
                                        Hari ini
                                    </span>
                                </div>

                                <div className="flex items-center gap-2">
                                    <span className={`size-3 rounded-sm ${getStatusDotClass('Dipinjam')}`} />
                                    <span className="text-micro font-medium text-gray-700">
                                        Ada peminjaman
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className={`size-3 rounded-sm ${getStatusDotClass('Menunggu')}`} />
                                    <span className="text-micro font-medium text-gray-700">
                                        Menunggu persetujuan
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className={`size-3 rounded-sm ${getStatusDotClass('Maintenance')}`} />
                                    <span className="text-micro font-medium text-gray-700">
                                        Maintenance
                                    </span>
                                </div>
                            </div>

                            {/* WEEKDAYS */}
                            <div className="grid grid-cols-7 border-b border-orange-100 pb-3">
                                {weekdays.map((day, index) => (
                                    <div
                                        key={day}
                                        className={`text-center text-micro font-bold sm:text-caption ${
                                            index === 0 || index === 6
                                                ? 'text-[var(--palette-primary-600)]'
                                                : 'text-gray-500'
                                        }`}
                                    >
                                        {day}
                                    </div>
                                ))}
                            </div>

                            {/* CALENDAR GRID */}
                            <div className="grid grid-cols-7">
                                {calendarDays.map((cell, index) => {
                                    const dayBookings = cell.date
                                        ? bookings.filter(
                                              (booking) =>
                                                  cell.date >= booking.start &&
                                                  cell.date <= booking.end,
                                          )
                                        : [];
                                    const dayMaintenance = cell.date
                                        ? maintenance.filter(
                                              (entry) =>
                                                  cell.date >= entry.start &&
                                                  cell.date <= entry.end,
                                          )
                                        : [];
                                    const dayScheduleCount =
                                        dayBookings.length +
                                        dayMaintenance.length;

                                    const isToday = cell.date === today;
                                    const isSelected =
                                        cell.date === selectedDate;

                                    const weekdayIndex = index % 7;

                                    return (
                                        <button
                                            key={cell.date || `empty-${index}`}
                                            type="button"
                                            disabled={cell.outside}
                                            onClick={() => {
                                                setSelectedDate(cell.date);
                                                setSelectedBookingsPage(1);
                                                setDateModalOpen(true);
                                            }}
                                            aria-pressed={isSelected}
                                            aria-label={
                                                cell.date
                                                    ? `${cell.day} ${monthNames[month]} ${year}${isToday ? ', hari ini' : ''}, ${dayBookings.length} peminjaman`
                                                        + ` dan ${dayMaintenance.length} jadwal maintenance`
                                                    : undefined
                                            }
                                            className={`group relative min-h-[88px] border-r border-b border-orange-100/70 p-1.5 text-left transition duration-200 sm:min-h-[118px] sm:p-2 ${
                                                cell.outside
                                                    ? 'cursor-default bg-gray-50/40'
                                                    : isSelected
                                                      ? 'z-10 bg-orange-50 ring-2 ring-[var(--palette-primary-500)] ring-inset'
                                                      : 'cursor-pointer bg-white hover:bg-orange-50/60'
                                            }`}
                                        >
                                            {/* DATE NUMBER */}
                                            <div className="flex items-center justify-between gap-1">
                                                <span
                                                    className={`flex size-7 items-center justify-center rounded-full text-caption font-bold transition sm:size-8 sm:text-body ${
                                                        isSelected
                                                            ? 'bg-[var(--palette-primary-500)] text-white shadow-md shadow-orange-200'
                                                            : isToday
                                                              ? 'border-2 border-[var(--palette-primary-600)] bg-white text-[var(--palette-primary-700)]'
                                                              : weekdayIndex ===
                                                                      0 ||
                                                                  weekdayIndex ===
                                                                      6
                                                                ? 'text-[var(--palette-primary-700)] group-hover:bg-orange-100'
                                                                : 'text-gray-700 group-hover:bg-orange-100'
                                                    }`}
                                                >
                                                    {cell.day || ''}
                                                </span>

                                                {isToday && (
                                                    <span className="hidden rounded-full bg-orange-100 px-1.5 py-0.5 text-[9px] font-bold text-[var(--palette-primary-700)] sm:inline">
                                                        TODAY
                                                    </span>
                                                )}
                                            </div>

                                            {/* BOOKING TAGS */}
                                            <div className="mt-2 hidden space-y-1 md:block">
                                                {dayBookings
                                                    .slice(0, 1)
                                                    .map((booking) => (
                                                        <div
                                                            key={booking.id}
                                                            className={`flex items-center gap-1 overflow-hidden rounded-md border px-1 py-1 sm:px-1.5 ${getStatusColorClass(
                                                                booking.status ===
                                                                    'Menunggu'
                                                                    ? 'Menunggu'
                                                                    : 'Dipinjam',
                                                            )}`}
                                                            title={
                                                                booking.asset
                                                            }
                                                        >
                                                            <span
                                                                className={`size-1.5 shrink-0 rounded-full ${getStatusDotClass(
                                                                    booking.status ===
                                                                        'Menunggu'
                                                                        ? 'Menunggu'
                                                                        : 'Dipinjam',
                                                                )}`}
                                                            />

                                                            <span className="hidden truncate text-[9px] leading-tight font-bold sm:block">
                                                                {booking.asset}
                                                            </span>
                                                            <span className="block text-[9px] font-bold sm:hidden">
                                                                {booking.id}
                                                            </span>
                                                        </div>
                                                    ))}
                                                {dayMaintenance
                                                    .slice(0, 1)
                                                    .map((entry) => (
                                                        <div
                                                            key={entry.id}
                                                            className={`flex items-center gap-1 overflow-hidden rounded-md border px-1 py-1 sm:px-1.5 ${getStatusColorClass('Maintenance')}`}
                                                            title={`Maintenance: ${entry.asset}`}
                                                        >
                                                            <span
                                                                className={`size-1.5 shrink-0 rounded-full ${getStatusDotClass('Maintenance')}`}
                                                            />
                                                            <Icon
                                                                name="wrench"
                                                                size={10}
                                                                className="shrink-0"
                                                            />
                                                            <span className="hidden truncate text-[9px] leading-tight font-bold sm:block">
                                                                {entry.asset}
                                                            </span>
                                                            <span className="block text-[9px] font-bold sm:hidden">
                                                                M
                                                            </span>
                                                        </div>
                                                    ))}

                                                {dayScheduleCount >
                                                    Math.min(dayBookings.length, 1) +
                                                        Math.min(
                                                            dayMaintenance.length,
                                                            1,
                                                        ) && (
                                                    <p className="px-1 text-[9px] font-bold text-[var(--palette-primary-700)]">
                                                        +
                                                        {dayScheduleCount -
                                                            Math.min(
                                                                dayBookings.length,
                                                                1,
                                                            ) -
                                                            Math.min(
                                                                dayMaintenance.length,
                                                                1,
                                                            )}{' '}
                                                        lainnya
                                                    </p>
                                                )}
                                            </div>

                                            {/* BOOKING INDICATOR ON MOBILE */}
                                            {dayScheduleCount > 0 && (
                                                <div
                                                    aria-hidden="true"
                                                    className={`absolute right-1 bottom-1 inline-flex h-5 min-w-7 items-center justify-center gap-0.5 rounded-md border px-1 text-[8px] font-bold md:hidden ${getStatusColorClass(
                                                        dayMaintenance.length
                                                            ? 'Maintenance'
                                                            : dayBookings[0]
                                                                  ?.status ===
                                                              'Menunggu'
                                                              ? 'Menunggu'
                                                              : 'Dipinjam',
                                                    )}`}
                                                >
                                                    <Icon
                                                        name={
                                                            dayMaintenance.length
                                                                ? 'wrench'
                                                                : 'package'
                                                        }
                                                        size={10}
                                                    />
                                                    <span>+{dayScheduleCount}</span>
                                                </div>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                        </div>
                    </div>

                    {/* BOOKING DETAILS MODAL */}
                    {dateModalOpen &&
                        createPortal(
                            <div
                                className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
                                onMouseDown={(event) => {
                                    if (event.target === event.currentTarget) {
                                        setDateModalOpen(false);
                                    }
                                }}
                            >
                    <aside
                        role="dialog"
                        aria-modal="true"
                        aria-label={`Detail jadwal aset ${formatDate(selectedDate)}`}
                        className="flex max-h-[90vh] w-full max-w-4xl min-w-0 flex-col overflow-hidden rounded-[1.75rem] border border-orange-200/80 bg-white shadow-2xl"
                    >
                        {/* DETAIL HEADER */}
                        <div className="relative shrink-0 overflow-hidden border-b border-orange-100 bg-gradient-to-r from-[var(--palette-surface-warm)] to-[var(--palette-surface-warm-end)] px-5 py-6 text-neutral-900">
                            <div className="pointer-events-none absolute -top-20 -right-12 size-48 rounded-full bg-orange-200/40 blur-3xl" />

                            <div className="relative">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <Icon
                                            name="calendar-days"
                                            size={17}
                                            className="text-primary-600"
                                        />
                                        <p className="text-micro font-bold tracking-widest text-primary-600 uppercase">
                                            Detail Jadwal Aset
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {selectedDate === today && (
                                            <span className="rounded-full bg-primary-500 px-3 py-1 text-[10px] font-bold text-white">
                                                HARI INI
                                            </span>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => setDateModalOpen(false)}
                                            aria-label="Tutup detail jadwal"
                                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-orange-200/80 bg-white/80 text-neutral-600 transition hover:bg-white hover:text-neutral-900"
                                        >
                                            <Icon name="x" size={16} />
                                        </button>
                                    </div>
                                </div>

                                <h3 className="mt-4 text-xl font-bold tracking-tight text-neutral-900">
                                    {formatDate(selectedDate)}
                                </h3>

                                <p className="mt-1.5 text-caption text-neutral-500">
                                    {selectedBookings.length} peminjaman ·{' '}
                                    {selectedMaintenance.length} maintenance
                                </p>
                            </div>
                        </div>

                        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4 sm:p-5">
                            {selectedBookings.length > bookingsPerPage && (
                                <div className="mb-4 flex items-center justify-between gap-3">
                                    <p className="text-micro text-gray-500">
                                        Slide {safeSelectedBookingsPage} dari{' '}
                                        {selectedBookingsTotalPages}
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setSelectedBookingsPage(
                                                    Math.max(
                                                        1,
                                                        safeSelectedBookingsPage -
                                                            1,
                                                    ),
                                                )
                                            }
                                            disabled={
                                                safeSelectedBookingsPage === 1
                                            }
                                            aria-label="Peminjaman sebelumnya"
                                            className="flex size-9 items-center justify-center rounded-lg border border-orange-200 bg-white text-neutral-700 transition hover:border-primary-400 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            <Icon
                                                name="chevron-left"
                                                size={16}
                                            />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setSelectedBookingsPage(
                                                    Math.min(
                                                        selectedBookingsTotalPages,
                                                        safeSelectedBookingsPage +
                                                            1,
                                                    ),
                                                )
                                            }
                                            disabled={
                                                safeSelectedBookingsPage ===
                                                selectedBookingsTotalPages
                                            }
                                            aria-label="Peminjaman berikutnya"
                                            className="flex size-9 items-center justify-center rounded-lg border border-orange-200 bg-white text-neutral-700 transition hover:border-primary-400 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            <Icon
                                                name="chevron-right"
                                                size={16}
                                            />
                                        </button>
                                    </div>
                                </div>
                            )}
                            {selectedBookings.length > 0 ||
                            selectedMaintenance.length > 0 ? (
                                <div
                                    role="region"
                                    aria-roledescription="carousel"
                                    aria-label={`Jadwal aset tanggal ${formatDate(selectedDate)}`}
                                    className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
                                >
                                    {visibleSelectedBookings.map((booking, index) => (
                                        <div
                                            key={booking.id}
                                            role="group"
                                            aria-roledescription="slide"
                                            aria-label={`Peminjaman ${(safeSelectedBookingsPage - 1) * bookingsPerPage + index + 1} dari ${selectedBookings.length}`}
                                            className="overflow-hidden rounded-2xl border border-orange-100 bg-white transition duration-300 hover:border-orange-300 hover:shadow-[0_6px_20px_var(--palette-primary-700-alpha-07)]"
                                        >
                                            {/* ASSET INFO */}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setSelectedBooking(booking)
                                                }
                                                aria-label={`Buka peminjaman ${booking.asset}`}
                                                className="block w-full border-b border-orange-100 bg-[var(--palette-surface-warm-canvas)] p-4 text-left transition hover:bg-[var(--palette-surface-warm-pale)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500"
                                            >
                                                <div className="mb-3 flex items-center justify-between gap-2">
                                                    <span
                                                        className={`rounded-full border px-3 py-1 text-[10px] font-bold ${getStatusColorClass(
                                                            booking.status ===
                                                                'Berlangsung'
                                                                ? 'Dipinjam'
                                                                : booking.status ===
                                                                    'Menunggu'
                                                                  ? 'Menunggu'
                                                                  : 'Disetujui',
                                                        )}`}
                                                    >
                                                        <Icon
                                                            name={getStatusIconName(booking.status)}
                                                            size={12}
                                                            className="mr-1 inline-block"
                                                        />
                                                        {booking.status}
                                                    </span>

                                                    <span className="text-micro font-semibold text-gray-400">
                                                        #
                                                        {String(
                                                            booking.id,
                                                        ).padStart(3, '0')}
                                                    </span>
                                                </div>

                                                <h4 className="text-body font-bold text-[var(--palette-text-primary)]">
                                                    {booking.asset}
                                                </h4>
                                                <p className="mt-1 text-micro text-gray-500">
                                                    {booking.assetCode} ·{' '}
                                                    {booking.category}
                                                </p>
                                            </button>

                                            <div className="space-y-4 p-4">
                                                {booking.publicView ? (
                                                    <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
                                                        <FallbackImage
                                                            src={booking.borrowerImage}
                                                            fallback="profile"
                                                            alt={`Foto ${booking.borrower}`}
                                                            className="size-10 rounded-full object-cover"
                                                        />
                                                        <div className="min-w-0">
                                                            <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">
                                                                Peminjam
                                                            </p>
                                                            <p className="truncate text-sm font-bold text-gray-900">
                                                                {booking.borrower}
                                                            </p>
                                                            {booking.borrowerType && (
                                                                <p className="mt-0.5 truncate text-xs text-gray-500">
                                                                    {booking.borrowerType}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <>
                                                {/* BORROWER */}
                                                <div>
                                                    <p className="mb-2 text-[10px] font-bold tracking-widest text-gray-400 uppercase">
                                                        Informasi Peminjam
                                                    </p>

                                                    <div className="flex items-center gap-3">
                                                        <FallbackImage
                                                            src={booking.borrowerImage}
                                                            fallback="profile"
                                                            alt={`Foto ${booking.borrower}`}
                                                            className="size-10 rounded-full object-cover"
                                                        />
                                                        <p className="text-caption font-bold text-gray-900">
                                                            {booking.borrower}
                                                        </p>
                                                    </div>

                                                    <span className="mt-2 inline-flex rounded-full bg-orange-50 px-3 py-1 text-[10px] font-semibold text-[var(--palette-primary-700)]">
                                                        {booking.borrowerType}
                                                    </span>
                                                </div>

                                                {/* IDENTITY */}
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div className="rounded-xl bg-gray-50 p-3">
                                                        <p className="text-[10px] text-gray-400">
                                                            NIM / NIP
                                                        </p>
                                                        <p className="mt-1 text-micro font-semibold break-all text-gray-700">
                                                            {booking.identity}
                                                        </p>
                                                    </div>

                                                    {booking.organization && (
                                                        <div className="rounded-xl bg-gray-50 p-3">
                                                            <p className="text-[10px] text-gray-400">
                                                                Organisasi
                                                            </p>
                                                            <p className="mt-1 text-micro font-semibold text-gray-700">
                                                                {
                                                                    booking.organization
                                                                }
                                                            </p>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* CONTACT */}
                                                <div className="border-t border-gray-100 pt-4">
                                                    <p className="mb-3 text-[10px] font-bold tracking-widest text-gray-400 uppercase">
                                                        Informasi Kontak
                                                    </p>

                                                    <a
                                                        href={`tel:${booking.phone}`}
                                                        className="flex items-center gap-3 text-micro text-gray-600 transition hover:text-[var(--palette-primary-600)]"
                                                    >
                                                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-[var(--palette-primary-600)]">
                                                            <Icon
                                                                name="phone"
                                                                size={14}
                                                            />
                                                        </span>
                                                        {booking.phone}
                                                    </a>

                                                    <a
                                                        href={`mailto:${booking.email}`}
                                                        className="mt-2 flex min-w-0 items-center gap-3 text-micro text-gray-600 transition hover:text-[var(--palette-primary-600)]"
                                                    >
                                                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-[var(--palette-primary-600)]">
                                                            <Icon
                                                                name="mail"
                                                                size={14}
                                                            />
                                                        </span>
                                                        <span className="truncate">
                                                            {booking.email}
                                                        </span>
                                                    </a>
                                                </div>
                                                    </>
                                                )}

                                                {/* PERIOD */}
                                                <div className="rounded-xl border border-orange-100 bg-[var(--palette-primary-50)] p-3">
                                                    <p className="mb-3 text-[10px] font-bold tracking-widest text-[var(--palette-primary-700)] uppercase">
                                                        Periode Peminjaman
                                                    </p>

                                                    <div className="flex items-center justify-between gap-2">
                                                        <div>
                                                            <p className="text-[10px] text-gray-500">
                                                                Tanggal pinjam
                                                            </p>
                                                            <p className="mt-1 text-micro font-bold text-gray-800">
                                                                {formatDate(
                                                                    booking.start,
                                                                )}
                                                            </p>
                                                        </div>

                                                        <Icon
                                                            name="arrow-right"
                                                            size={16}
                                                            color="var(--palette-primary-600)"
                                                        />

                                                        <div className="text-right">
                                                            <p className="text-[10px] text-gray-500">
                                                                Batas kembali
                                                            </p>
                                                            <p className="mt-1 text-micro font-bold text-gray-800">
                                                                {formatDate(
                                                                    booking.end,
                                                                )}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSelectedBooking(
                                                            booking,
                                                        )
                                                    }
                                                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 py-2 text-micro font-bold text-white transition hover:bg-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                                                >
                                                    Lihat detail peminjaman
                                                    <Icon
                                                        name="arrow-right"
                                                        size={14}
                                                    />
                                                </button>

                                                {/* PURPOSE */}
                                                {!booking.publicView && (
                                                <div>
                                                    <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">
                                                        Keperluan Peminjaman
                                                    </p>
                                                    <p className="mt-2 text-micro leading-5 text-gray-600">
                                                        {booking.purpose}
                                                    </p>
                                                </div>
                                                )}

                                                {/* ACTIONS */}
                                                {!booking.publicView && (
                                                <div className="grid grid-cols-2 gap-2 border-t border-gray-100 pt-4">
                                                    <a
                                                        href={`tel:${booking.phone}`}
                                                        className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-3 text-micro font-bold text-gray-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-[var(--palette-primary-700)]"
                                                    >
                                                        <Icon
                                                            name="phone"
                                                            size={14}
                                                        />
                                                        Telepon
                                                    </a>

                                                    <a
                                                        href={`mailto:${booking.email}`}
                                                        className="flex items-center justify-center gap-2 rounded-xl bg-primary-500 px-3 py-3 text-micro font-bold text-white transition hover:bg-primary-600"
                                                    >
                                                        <Icon
                                                            name="mail"
                                                            size={14}
                                                        />
                                                        Email
                                                    </a>
                                                </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                    {selectedMaintenance.map((entry) => (
                                        <article
                                            key={entry.id}
                                            className="overflow-hidden rounded-2xl border border-orange-100 bg-white transition duration-300 hover:border-orange-300 hover:shadow-[0_6px_20px_var(--palette-primary-700-alpha-07)]"
                                        >
                                            <div className="border-b border-orange-100 bg-[var(--palette-surface-warm-canvas)] p-4">
                                                <div className="mb-3 flex items-center justify-between gap-2">
                                                    <span
                                                        className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[10px] font-bold ${getStatusColorClass('Maintenance')}`}
                                                    >
                                                        <Icon
                                                            name="wrench"
                                                            size={12}
                                                        />
                                                        Maintenance
                                                    </span>
                                                    <span className="text-micro font-semibold text-gray-400">
                                                        JADWAL ASET
                                                    </span>
                                                </div>
                                                <h4 className="text-body font-bold text-[var(--palette-text-primary)]">
                                                    {entry.asset}
                                                </h4>
                                                <p className="mt-1 text-micro text-gray-500">
                                                    Pemeliharaan aset
                                                </p>
                                            </div>
                                            <div className="space-y-4 p-4">
                                                <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
                                                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
                                                        <Icon
                                                            name="wrench"
                                                            size={17}
                                                        />
                                                    </span>
                                                    <div className="min-w-0">
                                                        <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">
                                                            Status pekerjaan
                                                        </p>
                                                        <p className="mt-1 truncate text-sm font-bold text-gray-900">
                                                            {entry.workStatus}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="rounded-xl border border-orange-100 bg-[var(--palette-primary-50)] p-3">
                                                    <p className="mb-3 text-[10px] font-bold tracking-widest text-[var(--palette-primary-700)] uppercase">
                                                        Periode Maintenance
                                                    </p>
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div>
                                                            <p className="text-[10px] text-gray-500">
                                                                Tanggal mulai
                                                            </p>
                                                            <p className="mt-1 text-micro font-bold text-gray-800">
                                                                {formatDate(
                                                                    entry.start,
                                                                )}
                                                            </p>
                                                        </div>
                                                        <Icon
                                                            name="arrow-right"
                                                            size={16}
                                                            color="var(--palette-primary-600)"
                                                        />
                                                        <div className="text-right">
                                                            <p className="text-[10px] text-gray-500">
                                                                Tanggal selesai
                                                            </p>
                                                            <p className="mt-1 text-micro font-bold text-gray-800">
                                                                {formatDate(
                                                                    entry.end,
                                                                )}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <p className="mt-3 border-t border-orange-100 pt-2 text-[10px] text-gray-500">
                                                        Waktu:{' '}
                                                        {entry.startTime ||
                                                            '--:--'}{' '}
                                                        –{' '}
                                                        {entry.endTime ||
                                                            '--:--'}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedBooking(null);
                                                        setSelectedMaintenanceEntry(
                                                            entry,
                                                        );
                                                    }}
                                                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 py-2 text-micro font-bold text-white transition hover:bg-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                                                >
                                                    Lihat detail maintenance
                                                    <Icon
                                                        name="arrow-right"
                                                        size={14}
                                                    />
                                                </button>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-orange-200 bg-[var(--palette-surface-warm-canvas)] px-5 py-12 text-center">
                                    <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-orange-100 text-[var(--palette-primary-600)]">
                                        <Icon name="calendar" size={25} />
                                    </div>

                                    <h4 className="text-body font-bold text-gray-800">
                                        Tidak ada jadwal aset
                                    </h4>

                                    <p className="mt-2 max-w-52 text-micro leading-5 text-gray-500">
                                        Belum ada peminjaman atau maintenance
                                        pada tanggal ini. Pilih tanggal lain
                                        untuk melihat jadwal.
                                    </p>
                                </div>
                            )}

                            {/* FOOTER NOTE */}
                            <div className="mt-5 border-t border-orange-100 pt-4">
                                <div className="flex gap-2">
                                    <Icon
                                        name="info"
                                        size={14}
                                        color="var(--palette-primary-600)"
                                    />
                                    <p className="text-micro leading-5 text-gray-400">
                                        {selectedBookings.length === 0 &&
                                        selectedMaintenance.length > 0
                                            ? 'Pilih kartu maintenance untuk melihat detail jadwal.'
                                            : selectedBookings.some(
                                            (booking) => booking.publicView,
                                        )
                                              ? 'Identitas peminjam hanya dapat dilihat oleh pengelola pada dashboard.'
                                              : 'Informasi peminjam ditampilkan untuk membantu pengelola melakukan konfirmasi dan koordinasi pengembalian aset.'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </aside>
                            </div>,
                            document.body,
                        )}
                </div>
            </div>
            <BookingDetailsModal
                booking={
                    selectedBooking?.details ??
                    (selectedBooking
                        ? {
                              id: String(selectedBooking.id),
                              code: selectedBooking.assetCode,
                              asset: selectedBooking.asset,
                              assetType: selectedBooking.category,
                              status: selectedBooking.status,
                              borrower: selectedBooking.borrower,
                              borrowerType: selectedBooking.borrowerType,
                              borrowerImage:
                                  selectedBooking.borrowerImage,
                              identity: selectedBooking.identity,
                              organization: selectedBooking.organization,
                              phone: selectedBooking.phone,
                              email: selectedBooking.email,
                              purpose: selectedBooking.purpose,
                              hideBorrowerDetails:
                                  selectedBooking.publicView,
                              start: selectedBooking.start,
                              end: selectedBooking.end,
                              returnDate: selectedBooking.end,
                              assets: [
                                  {
                                      name: selectedBooking.asset,
                                      code: selectedBooking.assetCode,
                                      type: selectedBooking.category,
                                      quantity: 1,
                                  },
                              ],
                          }
                        : null)
                }
                onClose={() => setSelectedBooking(null)}
            />
            {selectedMaintenanceEntry &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[130] flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-sm"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="landing-maintenance-detail-title"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setSelectedMaintenanceEntry(null);
                            }
                        }}
                    >
                        <article className="mobile-standard-detail-dialog flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-white shadow-2xl">
                            <header className="flex shrink-0 items-center justify-between gap-4 border-b border-orange-100 bg-orange-50 px-5 py-4 sm:px-7">
                                <div className="min-w-0">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-orange-700">
                                        Detail jadwal maintenance
                                    </p>
                                    <h2
                                        id="landing-maintenance-detail-title"
                                        className="mt-1 truncate text-lg font-bold text-neutral-900"
                                    >
                                        {selectedMaintenanceEntry.asset}
                                    </h2>
                                </div>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setSelectedMaintenanceEntry(null)
                                    }
                                    aria-label="Tutup detail maintenance"
                                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition hover:bg-neutral-100"
                                >
                                    <Icon name="close" size={17} />
                                </button>
                            </header>
                            <div className="min-h-0 overflow-y-auto p-5 sm:p-7">
                                <div className="flex items-start gap-4 rounded-2xl border border-orange-200 bg-orange-50/60 p-4">
                                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
                                        <Icon name="wrench" size={20} />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-orange-700">
                                            Pemeliharaan aset
                                        </p>
                                        <p className="mt-1 text-sm font-bold text-neutral-900">
                                            {selectedMaintenanceEntry.asset}
                                        </p>
                                        <span
                                            className={`mt-2 inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${getStatusColorClass('Maintenance')}`}
                                        >
                                            Maintenance
                                        </span>
                                    </div>
                                </div>
                                <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                                    <div className="rounded-xl border border-neutral-200 bg-white p-4">
                                        <dt className="text-[10px] font-medium text-neutral-500">
                                            Tanggal mulai
                                        </dt>
                                        <dd className="mt-1 text-sm font-semibold text-neutral-900">
                                            {formatDate(
                                                selectedMaintenanceEntry.start,
                                            )}
                                        </dd>
                                    </div>
                                    <div className="rounded-xl border border-neutral-200 bg-white p-4">
                                        <dt className="text-[10px] font-medium text-neutral-500">
                                            Tanggal selesai
                                        </dt>
                                        <dd className="mt-1 text-sm font-semibold text-neutral-900">
                                            {formatDate(
                                                selectedMaintenanceEntry.end,
                                            )}
                                        </dd>
                                    </div>
                                    <div className="rounded-xl border border-neutral-200 bg-white p-4">
                                        <dt className="text-[10px] font-medium text-neutral-500">
                                            Waktu pemeliharaan
                                        </dt>
                                        <dd className="mt-1 text-sm font-semibold text-neutral-900">
                                            {selectedMaintenanceEntry.startTime ||
                                                '--:--'}{' '}
                                            –{' '}
                                            {selectedMaintenanceEntry.endTime ||
                                                '--:--'}
                                        </dd>
                                    </div>
                                    <div className="rounded-xl border border-neutral-200 bg-white p-4">
                                        <dt className="text-[10px] font-medium text-neutral-500">
                                            Status pekerjaan
                                        </dt>
                                        <dd className="mt-1 text-sm font-semibold text-neutral-900">
                                            {selectedMaintenanceEntry.workStatus}
                                        </dd>
                                    </div>
                                </dl>
                            </div>
                        </article>
                    </div>,
                    document.body,
                )}
        </section>
    );
}
