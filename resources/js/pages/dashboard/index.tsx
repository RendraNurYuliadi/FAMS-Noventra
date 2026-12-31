import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import AssetManagementBanner from '../../components/dashboard/AssetManagementBanner';
import FallbackImage from '../../components/FallbackImage';
import DashboardMetricCard from '../../components/dashboard/DashboardMetricCard';
import DashboardMetricVisibility from '../../components/dashboard/DashboardMetricVisibility';
import AdminInsightsPanel from '../../components/dashboard/AdminInsightsPanel';
import BorrowingRoadmap from '../../components/dashboard/BorrowingRoadmap';
import StatusBadge from '../../components/dashboard/StatusBadge';
import Icon from '../../components/Icon';
import type { IconName } from '../../components/Icon';
import ModalImageGallery from '../../components/ModalImageGallery';
import Pagination from '../../components/Pagination';
import { Head, usePage } from '../../lib/next-compat';
import {
    getStatusColorClass,
    getStatusDotClass,
    getStatusIconName,
} from '../../lib/status-colors';
import type { MaintenanceCalendarEntry } from '@/types/calendar';
import {
    managementErrorMessage,
    managementRequest,
} from '../../lib/management-client';

type UserRole = 'admin' | 'pengelola' | 'peminjam';
type DashboardUser = {
    id: string;
    name: string;
    role: UserRole;
};
export type Asset = {
    id: string;
    code: string;
    name: string;
    category: string;
    quantity: number;
    condition: string;
    status: string;
    images?: string[];
    locationName?: string;
    locationImages?: string[];
    type?: string;
    brand?: string;
    model?: string;
    specification?: string;
    unit?: string;
    responsiblePerson?: string;
};
export type BorrowedAsset = {
    id?: string;
    code?: string;
    name: string;
    quantity: number;
    type?: string;
    image?: string;
    location?: string;
    condition?: string;
    summary?: string;
    images?: string[];
    locationName?: string;
    locationImages?: string[];
    assetTypeName?: string;
    brand?: string;
    model?: string;
    specification?: string;
    unit?: string;
    responsiblePerson?: string;
    acquisitionDate?: string;
    price?: number;
    fundingSource?: string;
};
export type Borrowing = {
    id: string;
    code: string;
    borrower: string;
    borrowerType: string;
    assets: BorrowedAsset[];
    asset: string;
    assetType?: string;
    quantity: number;
    borrowingCategory?: string;
    activityName?: string;
    purpose: string;
    borrowDate: string;
    startTime: string;
    endDate: string;
    endTime: string;
    returnDate: string;
    usageLocation?: string;
    participantCount?: string;
    approvalStatus: string;
    submittedAt: string;
    pickedUpAt?: string;
    isReturned?: boolean;
    calendarEnd?: string;
    calendarRedacted?: boolean;
    borrowerImage?: string;
    identity?: string;
    phone?: string;
    email?: string;
    faculty?: string;
    studyProgram?: string;
    position?: string;
    address?: string;
    organization?: string;
    responsiblePerson?: string;
    responsiblePhone?: string;
    documents?: Record<string, string>;
};
type ReturnRequest = {
    id: string;
    code: string;
    borrower: string;
    assets: (BorrowedAsset & { inspectionCondition?: string })[];
    returnDate: string;
    submittedAt: string;
};
type Complaint = {
    id: string;
    code: string;
    reporter: string;
    reporterId?: string;
    assetName: string;
    status: string;
    title: string;
    reportedAt: string;
    history?: {
        status: string;
        action: string;
        note: string;
        actor: string;
        date: string;
    }[];
};
type DashboardData = {
    assets: Asset[];
    borrowings: Borrowing[];
    returns: ReturnRequest[];
    complaints: Complaint[];
};
type DashboardSummary = {
    assets: number;
    users: number;
    organizations: number;
    borrowings: number;
    returns: number;
    complaints: number;
    unreadNotifications: number;
    contactSubmissions?: number;
    articles?: number;
    faqs?: number;
    testimonials?: number;
    subscribers?: number;
};
const requiredSummaryCounts = [
    'assets',
    'users',
    'organizations',
    'borrowings',
    'returns',
    'complaints',
    'unreadNotifications',
] as const;

function isDashboardSummary(value: unknown): value is DashboardSummary {
    if (
        typeof value !== 'object' ||
        value === null ||
        Array.isArray(value)
    ) {
        return false;
    }

    const summary = value as Record<string, unknown>;
    return requiredSummaryCounts.every((key) => {
        const count = summary[key];
        return (
            typeof count === 'number' &&
            Number.isSafeInteger(count) &&
            count >= 0
        );
    });
}

export type Booking = {
    id: string;
    code: string;
    borrower: string;
    borrowerType: string;
    submittedAt: string;
    asset: string;
    assets: BorrowedAsset[];
    assetType: string;
    purpose: string;
    start: string;
    startTime: string;
    end: string;
    borrowEnd: string;
    returnDate: string;
    endTime: string;
    status: string;
    borrowingCategory: string;
    activityName: string;
    usageLocation: string;
    participantCount: string;
    identity: string;
    phone: string;
    email: string;
    faculty: string;
    studyProgram: string;
    position: string;
    address: string;
    organization: string;
    responsiblePerson: string;
    responsiblePhone: string;
    borrowerImage: string;
};
type CalendarCell = { day: number; date: string; outside: boolean };
type Activity = {
    id: string;
    category: 'borrowing' | 'return' | 'complaint';
    title: string;
    detail: string;
    date: string;
    status: string;
    color: string;
    icon: IconName;
    href: string;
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
const chartColors = ['var(--palette-primary-500)', 'var(--palette-primary-400)', 'var(--palette-primary-300)', 'var(--palette-primary-600)', 'var(--palette-warning-500)', 'var(--palette-primary-200)'];
const borrowingStatusOptions = [
    { name: 'Menunggu Persetujuan', color: 'var(--palette-warning-500)' },
    { name: 'Disetujui', color: 'var(--palette-primary-500)' },
    { name: 'Tidak Disetujui', color: 'var(--palette-slate-500)' },
    { name: 'Dibatalkan', color: 'var(--palette-slate-300)' },
    { name: 'Lainnya', color: 'var(--palette-slate-200)' },
];

function localDateString(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function jakartaDateParts() {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(new Date());
    const getPart = (type: Intl.DateTimeFormatPartTypes) =>
        Number(parts.find((part) => part.type === type)?.value);

    return {
        year: getPart('year'),
        month: getPart('month'),
        day: getPart('day'),
        hour: getPart('hour'),
    };
}

function jakartaToday() {
    const { year, month, day } = jakartaDateParts();
    return new Date(year, month - 1, day);
}

function dateOnly(value?: string) {
    if (!value) return '';
    const candidate = value.slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(candidate) ? candidate : '';
}

function formatDate(value: string) {
    const date = dateOnly(value);
    if (!date) return 'Tanggal tidak tersedia';
    return new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

function greeting(hour: number) {
    if (hour < 11) return 'Selamat pagi';
    if (hour < 15) return 'Selamat siang';
    if (hour < 18) return 'Selamat sore';
    return 'Selamat malam';
}

function displayStatus(status: string) {
    return status || 'Tidak diketahui';
}

export function buildBookings(
    borrowings: Borrowing[],
    catalogAssets: Asset[],
): Booking[] {
    return borrowings.flatMap((borrowing) => {
        if (
            !['Disetujui', 'Menunggu Persetujuan'].includes(
                borrowing.approvalStatus,
            )
        ) {
            return [];
        }
        const start = dateOnly(borrowing.borrowDate);
        const end =
            dateOnly(borrowing.calendarEnd) ||
            dateOnly(borrowing.returnDate) ||
            dateOnly(borrowing.endDate) ||
            start;
        if (!start || !end) return [];
        const selectedAssets =
            borrowing.assets?.length > 0
                ? borrowing.assets
                : [
                      {
                          name: borrowing.asset || 'Aset',
                          quantity: borrowing.quantity || 1,
                      },
                  ];
        const assets = selectedAssets.map((asset) => {
            const currentAsset = borrowing.calendarRedacted
                ? undefined
                : catalogAssets.find(
                      (catalogAsset) => catalogAsset.id === asset.id,
                  );
            return {
                ...asset,
                image:
                    asset.image ||
                    asset.images?.[0] ||
                    currentAsset?.images?.[0] ||
                    '',
                images:
                    asset.images?.length
                        ? asset.images
                        : currentAsset?.images ?? [],
                locationImages:
                    asset.locationImages?.length
                        ? asset.locationImages
                        : currentAsset?.locationImages ?? [],
                locationName:
                    asset.locationName ||
                    currentAsset?.locationName ||
                    asset.location ||
                    '',
                assetTypeName:
                    asset.assetTypeName || currentAsset?.type || '',
                brand: asset.brand || currentAsset?.brand || '',
                model: asset.model || currentAsset?.model || '',
                specification:
                    asset.specification || currentAsset?.specification || '',
                unit: asset.unit || currentAsset?.unit || '',
                responsiblePerson:
                    asset.responsiblePerson ||
                    currentAsset?.responsiblePerson ||
                    '',
                location:
                    asset.location ||
                    currentAsset?.locationName ||
                    '',
            };
        });
        return [
            {
                id: borrowing.id,
                code: borrowing.code,
                borrower: borrowing.borrower,
                borrowerType: borrowing.borrowerType || '',
                submittedAt: borrowing.submittedAt,
                asset:
                    assets.length > 1
                        ? `${assets[0].name} +${assets.length - 1}`
                        : assets[0].name,
                assets,
                assetType: borrowing.assetType || assets[0].type || 'Barang',
                purpose: borrowing.purpose,
                start,
                startTime: borrowing.startTime,
                end,
                borrowEnd: end,
                returnDate: end,
                endTime: borrowing.endTime,
                status: borrowing.approvalStatus,
                borrowingCategory: borrowing.borrowingCategory || '',
                activityName: borrowing.activityName || '',
                usageLocation: borrowing.usageLocation || '',
                participantCount: borrowing.participantCount || '',
                identity: borrowing.identity ?? '',
                phone: borrowing.phone ?? '',
                email: borrowing.email ?? '',
                faculty: borrowing.faculty ?? '',
                studyProgram: borrowing.studyProgram ?? '',
                position: borrowing.position ?? '',
                address: borrowing.address ?? '',
                organization: borrowing.organization ?? '',
                responsiblePerson: borrowing.responsiblePerson ?? '',
                responsiblePhone: borrowing.responsiblePhone ?? '',
                borrowerImage:
                    borrowing.borrowerImage ??
                    borrowing.documents?.photo ??
                    '',
            },
        ];
    });
}

function getCalendarCells(year: number, month: number): CalendarCell[] {
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: CalendarCell[] = [];
    for (let index = 0; index < firstWeekday; index += 1) {
        cells.push({ day: 0, date: '', outside: true });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
        cells.push({
            day,
            date: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
            outside: false,
        });
    }
    while (cells.length % 7 !== 0) {
        cells.push({ day: 0, date: '', outside: true });
    }
    return cells;
}

function getBorrowingAssetDetails(asset: BorrowedAsset) {
    const details: [string, string][] = [];
    const add = (label: string, value: string | number | undefined) => {
        if (value !== undefined && String(value).trim()) {
            details.push([label, String(value)]);
        }
    };

    add('Jenis / tipe', asset.assetTypeName);
    add('Lokasi', asset.locationName || asset.location);
    add('Merek', asset.brand);
    add('Model', asset.model);
    add('Spesifikasi', asset.specification);
    add('Satuan', asset.unit);
    add('Penanggung jawab', asset.responsiblePerson);
    add('Tanggal perolehan aset', asset.acquisitionDate);
    add(
        'Harga perolehan',
        asset.price === undefined
            ? undefined
            : new Intl.NumberFormat('id-ID', {
                  style: 'currency',
                  currency: 'IDR',
                  maximumFractionDigits: 0,
              }).format(asset.price),
    );
    add('Sumber dana', asset.fundingSource);
    return details;
}

function BookingDetailDisclosure({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <details className="group rounded-xl border border-neutral-200 bg-white">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-50 [&::-webkit-details-marker]:hidden">
                <span>
                    <span className="group-open:hidden">
                        Lihat {title.toLowerCase()}
                    </span>
                    <span className="hidden group-open:inline">
                        Sembunyikan {title.toLowerCase()}
                    </span>
                </span>
                <Icon
                    name="chevron-down"
                    size={15}
                    className="shrink-0 text-neutral-500 transition-transform group-open:rotate-180"
                />
            </summary>
            <div className="space-y-3 border-t border-neutral-100 p-4">
                {children}
            </div>
        </details>
    );
}

export function BookingCalendar({
    bookings,
    maintenance = [],
    onMonthSummaryChange,
}: {
    bookings: Booking[];
    maintenance?: MaintenanceCalendarEntry[];
    onMonthSummaryChange?: (summary: {
        bookingsCount: number;
        maintenanceCount: number;
    }) => void;
}) {
    const [currentDate, setCurrentDate] = useState(() => jakartaToday());
    const [today] = useState(() => localDateString(currentDate));
    const [selectedDate, setSelectedDate] = useState(today);
    const [selectedBookingId, setSelectedBookingId] = useState('');
    const [selectedMaintenanceEntry, setSelectedMaintenanceEntry] =
        useState<MaintenanceCalendarEntry | null>(null);
    const [selectedBookingsPage, setSelectedBookingsPage] = useState(1);
    const [dateModalOpen, setDateModalOpen] = useState(false);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const bookingsPerPage = 5;
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const cells = useMemo(() => getCalendarCells(year, month), [year, month]);
    const monthlyBookings = bookings.filter((booking) => {
        const monthStart = `${year}-${String(month + 1).padStart(2, '0')}-01`;
        const monthEnd = localDateString(new Date(year, month + 1, 0));
        return booking.start <= monthEnd && booking.end >= monthStart;
    });
    const monthlyMaintenance = maintenance.filter((entry) => {
        const monthStart = `${year}-${String(month + 1).padStart(2, '0')}-01`;
        const monthEnd = localDateString(new Date(year, month + 1, 0));
        return entry.start <= monthEnd && entry.end >= monthStart;
    });
    useEffect(() => {
        onMonthSummaryChange?.({
            bookingsCount: monthlyBookings.length,
            maintenanceCount: monthlyMaintenance.length,
        });
    }, [
        monthlyBookings.length,
        monthlyMaintenance.length,
        onMonthSummaryChange,
    ]);
    const selectedBookings = bookings.filter(
        (booking) =>
            selectedDate >= booking.start && selectedDate <= booking.end,
    );
    const selectedMaintenance = maintenance.filter(
        (entry) =>
            selectedDate >= entry.start && selectedDate <= entry.end,
    );
    const selectedBooking =
        selectedBookings.find((booking) => booking.id === selectedBookingId) ??
        selectedBookings[0] ??
        null;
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

    useEffect(() => {
        if (!dateModalOpen && !isDetailOpen && !selectedMaintenanceEntry) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            if (selectedMaintenanceEntry) {
                setSelectedMaintenanceEntry(null);
            } else if (isDetailOpen) {
                setIsDetailOpen(false);
            } else {
                setDateModalOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [dateModalOpen, isDetailOpen, selectedMaintenanceEntry]);

    useEffect(() => {
        if (!dateModalOpen) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [dateModalOpen]);

    function changeMonth(amount: number) {
        setCurrentDate(new Date(year, month + amount, 1));
    }

    function changeYear(amount: number) {
        setCurrentDate(new Date(year + amount, month, 1));
    }

    function selectDate(date: string) {
        setSelectedDate(date);
        setSelectedBookingsPage(1);
        setSelectedMaintenanceEntry(null);
        setIsDetailOpen(false);
        const firstBooking = bookings.find(
            (booking) => date >= booking.start && date <= booking.end,
        );
        setSelectedBookingId(firstBooking?.id ?? '');
        setDateModalOpen(true);
    }

    function selectBooking(booking: Booking, date: string) {
        setSelectedDate(date);
        setSelectedBookingId(booking.id);
        setSelectedMaintenanceEntry(null);
        const index = bookings
            .filter(
                (item) => date >= item.start && date <= item.end,
            )
            .findIndex((item) => item.id === booking.id);
        setSelectedBookingsPage(
            Math.floor(Math.max(index, 0) / bookingsPerPage) + 1,
        );
        setIsDetailOpen(true);
    }

    function selectMaintenance(
        entry: MaintenanceCalendarEntry,
        date: string,
    ) {
        setSelectedDate(date);
        setSelectedBookingsPage(1);
        setIsDetailOpen(false);
        setSelectedMaintenanceEntry(entry);
    }

    function goToToday() {
        const now = jakartaToday();
        const date = localDateString(now);
        setCurrentDate(new Date(now.getFullYear(), now.getMonth(), 1));
        selectDate(date);
    }

    return (
        <section className="relative isolate overflow-hidden">
            <div className="space-y-6">
                <div className="min-w-0 overflow-hidden rounded-[1.75rem] border border-orange-200/80 bg-white shadow-[0_12px_45px_var(--palette-primary-700-alpha-06)]">
                    <div className="relative overflow-hidden border-b border-orange-100 bg-gradient-to-r from-[var(--palette-surface-warm)] via-[var(--palette-surface-warm-canvas)] to-[var(--palette-surface-warm-deep)] px-5 py-6 text-neutral-900 sm:px-7">
                        <div className="pointer-events-none absolute -top-24 -right-10 size-64 rounded-full bg-orange-200/40 blur-3xl" />
                        <div className="pointer-events-none absolute right-1/3 -bottom-20 size-40 rounded-full bg-orange-100/60 blur-2xl" />
                        <div className="relative flex flex-wrap items-center justify-between gap-5">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="size-2 rounded-full bg-primary-500" />
                                    <p className="text-[9px] font-semibold tracking-[0.2em] text-primary-600 uppercase">
                                        Ringkasan Kalender
                                    </p>
                                </div>
                                <h3 className="mt-3 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
                                    {monthNames[month]}{' '}
                                    <span className="text-primary-600">
                                        {year}
                                    </span>
                                </h3>
                                <p className="mt-1.5 text-xs text-neutral-500">
                                    {monthlyBookings.length +
                                        monthlyMaintenance.length}{' '}
                                    jadwal tercatat pada bulan ini
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => changeYear(-1)}
                                    aria-label="Tahun sebelumnya"
                                    className="flex size-9 items-center justify-center rounded-xl border border-orange-200/80 bg-white text-neutral-600 transition hover:border-primary-400 hover:bg-primary-500 hover:text-white"
                                >
                                    «
                                </button>
                                <button
                                    type="button"
                                    onClick={() => changeMonth(-1)}
                                    aria-label="Bulan sebelumnya"
                                    className="flex size-9 items-center justify-center rounded-xl border border-orange-200/80 bg-white text-lg text-neutral-600 transition hover:border-primary-400 hover:bg-primary-500 hover:text-white"
                                >
                                    ‹
                                </button>
                                <button
                                    type="button"
                                    onClick={() => changeMonth(1)}
                                    aria-label="Bulan berikutnya"
                                    className="flex size-9 items-center justify-center rounded-xl border border-orange-200/80 bg-white text-lg text-neutral-600 transition hover:border-primary-400 hover:bg-primary-500 hover:text-white"
                                >
                                    ›
                                </button>
                                <button
                                    type="button"
                                    onClick={() => changeYear(1)}
                                    aria-label="Tahun berikutnya"
                                    className="flex size-9 items-center justify-center rounded-xl border border-orange-200/80 bg-white text-neutral-600 transition hover:border-primary-400 hover:bg-primary-500 hover:text-white"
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
                    <div className="mb-5 inline-flex w-fit max-w-full flex-wrap items-center gap-x-5 gap-y-3 rounded-xl bg-[var(--palette-primary-50)] px-4 py-3">
                        <span className="inline-flex items-center gap-2">
                            <span className="size-3 rounded-full bg-[var(--palette-primary-500)]" />
                            <span className="text-[10px] font-medium text-gray-700">
                                Tanggal dipilih
                            </span>
                        </span>
                        <span className="inline-flex items-center gap-2">
                            <span className="size-3 rounded-full border-2 border-[var(--palette-primary-600)] bg-white" />
                            <span className="text-[10px] font-medium text-gray-700">
                                Hari ini
                            </span>
                        </span>
                        <span className="inline-flex items-center gap-2">
                            <span className={`size-3 rounded-sm ${getStatusDotClass('Dipinjam')}`} />
                            <span className="text-[10px] font-medium text-gray-700">
                                Ada peminjaman
                            </span>
                        </span>
                        <span className="inline-flex items-center gap-2">
                            <span className={`size-3 rounded-sm ${getStatusDotClass('Menunggu')}`} />
                            <span className="text-[10px] font-medium text-gray-700">
                                Menunggu persetujuan
                            </span>
                        </span>
                        <span className="inline-flex items-center gap-2">
                            <span className={`size-3 rounded-sm ${getStatusDotClass('Maintenance')}`} />
                            <span className="text-[10px] font-medium text-gray-700">
                                Maintenance
                            </span>
                        </span>
                    </div>
                    <div className="grid grid-cols-7 border-b border-orange-100 pb-3">
                        {weekdays.map((day, index) => (
                            <div
                                key={day}
                                className={`text-center text-[10px] font-bold sm:text-xs ${
                                    index === 0 || index === 6
                                        ? 'text-[var(--palette-primary-600)]'
                                        : 'text-gray-500'
                                }`}
                            >
                                {day}
                            </div>
                        ))}
                    </div>
                    <div className="grid grid-cols-7">
                        {cells.map((cell, index) => {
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
                            const isToday = cell.date === today;
                            const isSelected = cell.date === selectedDate;
                            const dayScheduleCount =
                                dayBookings.length + dayMaintenance.length;
                            return (
                                <div
                                    key={cell.date || `empty-${index}`}
                                    className={`group relative min-h-[88px] border-r border-b border-orange-100/70 p-1.5 text-left transition duration-200 sm:min-h-[118px] sm:p-2 ${
                                        cell.outside
                                            ? 'cursor-default bg-gray-50/40'
                                            : 'cursor-pointer hover:bg-orange-50/60'
                                    } ${isSelected ? 'z-10 bg-orange-50 ring-2 ring-inset ring-[var(--palette-primary-500)]' : ''}`}
                                >
                                    <button
                                        type="button"
                                        disabled={cell.outside}
                                        onClick={() => selectDate(cell.date)}
                                        aria-label={
                                            cell.date
                                                ? `${cell.day} ${monthNames[month]} ${year}, ${dayBookings.length} peminjaman dan ${dayMaintenance.length} jadwal maintenance`
                                                : undefined
                                        }
                                        aria-pressed={isSelected}
                                        className="absolute inset-0 z-0 h-full w-full rounded-none"
                                    >
                                        <span
                                            className={`absolute left-1 top-1 flex size-7 items-center justify-center rounded-full text-[10px] font-bold transition sm:left-2 sm:top-2 sm:size-8 sm:text-sm ${
                                                isSelected
                                                    ? 'bg-[var(--palette-primary-500)] text-white shadow-md shadow-orange-200'
                                                    : isToday
                                                      ? 'border-2 border-[var(--palette-primary-600)] bg-white text-[var(--palette-primary-700)]'
                                                      : index % 7 === 0 ||
                                                          index % 7 === 6
                                                        ? 'text-[var(--palette-primary-700)] group-hover:bg-orange-100'
                                                        : 'text-gray-700 group-hover:bg-orange-100'
                                            }`}
                                        >
                                            {cell.day || ''}
                                        </span>
                                    </button>
                                    {isToday && (
                                        <span className="absolute top-2 right-1 z-10 hidden rounded-full bg-orange-100 px-1.5 py-0.5 text-[9px] font-bold text-[var(--palette-primary-700)] sm:inline">
                                            HARI INI
                                        </span>
                                    )}
                                    <div className="pointer-events-none relative z-10 mt-10 hidden space-y-1.5 sm:mt-12 md:block">
                                        {dayBookings.slice(0, 1).map((booking) => (
                                            <button
                                                key={booking.id}
                                                type="button"
                                                tabIndex={cell.outside ? -1 : 0}
                                                title={`${booking.asset} - ${booking.borrower}`}
                                                onClick={() =>
                                                    selectBooking(
                                                        booking,
                                                        cell.date,
                                                    )
                                                }
                                                aria-label={`Peminjaman ${booking.code}, ${booking.asset}, oleh ${booking.borrower}`}
                                                aria-pressed={
                                                    selectedBooking?.id ===
                                                        booking.id &&
                                                    selectedDate === cell.date
                                                }
                                                className={`pointer-events-auto flex w-full min-w-0 items-center gap-1.5 truncate rounded-md border px-1.5 py-1 text-left text-[9px] font-semibold transition sm:px-2 sm:text-[10px] ${getStatusColorClass(
                                                    booking.status === 'Disetujui'
                                                        ? 'Dipinjam'
                                                        : 'Menunggu',
                                                )} ${
                                                    selectedBooking?.id ===
                                                        booking.id &&
                                                    selectedDate === cell.date
                                                        ? 'ring-1 ring-orange-600'
                                                        : 'hover:ring-1 hover:ring-orange-300'
                                                }`}
                                            >
                                                <span
                                                    className={`size-1.5 shrink-0 rounded-full ${getStatusDotClass(
                                                        booking.status ===
                                                            'Disetujui'
                                                            ? 'Dipinjam'
                                                            : 'Menunggu',
                                                    )}`}
                                                />
                                                <span className="block truncate text-[9px] leading-tight font-bold sm:text-[10px]">
                                                    {booking.asset}
                                                </span>
                                            </button>
                                        ))}
                                        {dayMaintenance.slice(0, 1).map((entry) => (
                                            <button
                                                type="button"
                                                key={entry.id}
                                                onClick={() =>
                                                    selectMaintenance(
                                                        entry,
                                                        cell.date,
                                                    )
                                                }
                                                aria-label={`Lihat detail maintenance ${entry.asset}`}
                                                title={`Maintenance: ${entry.asset}`}
                                                className={`pointer-events-auto flex w-full min-w-0 items-center gap-1.5 truncate rounded-md border px-1.5 py-1 text-left text-[9px] font-semibold sm:px-2 sm:text-[10px] ${getStatusColorClass('Maintenance')}`}
                                            >
                                                <span
                                                    className={`size-1.5 shrink-0 rounded-full ${getStatusDotClass('Maintenance')}`}
                                                />
                                                <Icon
                                                    name="wrench"
                                                    size={11}
                                                    className="shrink-0"
                                                />
                                                <span className="block truncate text-[9px] leading-tight font-bold sm:text-[10px]">
                                                    {entry.asset}
                                                </span>
                                            </button>
                                        ))}
                                        {dayScheduleCount >
                                            Math.min(dayBookings.length, 1) +
                                                Math.min(
                                                    dayMaintenance.length,
                                                    1,
                                                ) && (
                                            <span className="block px-1 text-[9px] font-medium text-neutral-500">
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
                                            </span>
                                        )}
                                    </div>
                                    {dayScheduleCount > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (dayBookings.length) {
                                                    selectBooking(
                                                        dayBookings[0],
                                                        cell.date,
                                                    );
                                                } else {
                                                    selectDate(cell.date);
                                                }
                                            }}
                                            aria-label={`Lihat ${dayScheduleCount} jadwal tanggal ${cell.day} ${monthNames[month]}`}
                                            title={`${dayBookings.length} peminjaman, ${dayMaintenance.length} maintenance`}
                                            className={`absolute right-1 bottom-1 z-10 inline-flex h-5 min-w-7 items-center justify-center gap-0.5 rounded-md border px-1 text-[8px] font-bold md:hidden ${getStatusColorClass(
                                                dayMaintenance.length
                                                    ? 'Maintenance'
                                                    : dayBookings[0]?.status ===
                                                        'Disetujui'
                                                      ? 'Dipinjam'
                                                      : 'Menunggu',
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
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                    </div>
                </div>
            </div>

            {dateModalOpen &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[110] flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-sm"
                        role="dialog"
                        aria-modal="true"
                        aria-label={`Detail jadwal aset ${formatDate(selectedDate)}`}
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setDateModalOpen(false);
                            }
                        }}
                    >
                        <aside className="mobile-standard-detail-dialog flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-[1.75rem] border border-orange-200/80 bg-white shadow-2xl">
                            <div className="relative shrink-0 overflow-hidden border-b border-orange-100 bg-gradient-to-r from-[var(--palette-surface-warm)] to-[var(--palette-surface-warm-end)] px-5 py-5 text-neutral-900 sm:px-6">
                                <div className="pointer-events-none absolute -top-20 -right-12 size-48 rounded-full bg-orange-200/40 blur-3xl" />
                                <div className="relative flex items-start justify-between gap-4">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Icon
                                                name="calendar-days"
                                                size={17}
                                                className="text-primary-600"
                                            />
                                            <p className="text-micro font-bold tracking-widest text-primary-600 uppercase">
                                                Detail Jadwal Aset
                                            </p>
                                            {selectedDate === today && (
                                                <span className="rounded-full bg-primary-500 px-3 py-1 text-[10px] font-bold text-white">
                                                    HARI INI
                                                </span>
                                            )}
                                        </div>
                                        <h3 className="mt-3 text-xl font-bold tracking-tight text-neutral-900">
                                            {formatDate(selectedDate)}
                                        </h3>
                                        <p className="mt-1 text-caption text-neutral-500">
                                            {selectedBookings.length} peminjaman ·{' '}
                                            {selectedMaintenance.length} maintenance
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setDateModalOpen(false)}
                                        aria-label="Tutup detail jadwal aset"
                                        className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
                                    >
                                        <Icon name="close" size={17} />
                                    </button>
                                </div>
                            </div>
                            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4 sm:p-5">
                    {selectedBookings.length || selectedMaintenance.length ? (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {visibleSelectedBookings.map((booking) => (
                                    <article
                                        key={booking.id}
                                        className="overflow-hidden rounded-2xl border border-orange-100 bg-white transition duration-300 hover:border-orange-300 hover:shadow-[0_6px_20px_var(--palette-primary-700-alpha-07)]"
                                    >
                                        <button
                                            type="button"
                                            onClick={() =>
                                                selectBooking(
                                                    booking,
                                                    selectedDate,
                                                )
                                            }
                                            aria-label={`Buka peminjaman ${booking.asset}`}
                                            className="block w-full border-b border-orange-100 bg-[var(--palette-surface-warm-canvas)] p-4 text-left transition hover:bg-[var(--palette-surface-warm-pale)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500"
                                        >
                                            <div className="mb-3 flex items-center justify-between gap-2">
                                                <span
                                                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[10px] font-bold ${getStatusColorClass(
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
                                                        name={getStatusIconName(
                                                            booking.status,
                                                        )}
                                                        size={12}
                                                    />
                                                    {displayStatus(
                                                        booking.status,
                                                    )}
                                                </span>
                                                <span className="text-micro font-semibold text-gray-400">
                                                    #{booking.code}
                                                </span>
                                            </div>
                                            <h4 className="text-body font-bold text-[var(--palette-text-primary)]">
                                                {booking.asset}
                                            </h4>
                                            <p className="mt-1 text-micro text-gray-500">
                                                {booking.assets[0]?.code ||
                                                    booking.code}{' '}
                                                ·{' '}
                                                {booking.assets[0]?.type ||
                                                    booking.assetType}
                                            </p>
                                        </button>

                                        <div className="space-y-4 p-4">
                                            <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
                                                <FallbackImage
                                                    src={booking.borrowerImage}
                                                    fallback="profile"
                                                    alt={`Foto ${booking.borrower}`}
                                                    className="size-10 shrink-0 rounded-full object-cover"
                                                />
                                                <div className="min-w-0">
                                                    <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">
                                                        Peminjam
                                                    </p>
                                                    <p className="truncate text-sm font-bold text-gray-900">
                                                        {booking.borrower}
                                                    </p>
                                                    <p className="mt-0.5 truncate text-xs text-gray-500">
                                                        {booking.borrowerType}
                                                    </p>
                                                </div>
                                            </div>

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
                                                    selectBooking(
                                                        booking,
                                                        selectedDate,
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
                                        </div>
                                    </article>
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
                                                        {formatDate(entry.start)}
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
                                                        {formatDate(entry.end)}
                                                    </p>
                                                </div>
                                            </div>
                                            <p className="mt-3 border-t border-orange-100 pt-2 text-[10px] text-gray-500">
                                                Waktu:{' '}
                                                {entry.startTime || '--:--'} –{' '}
                                                {entry.endTime || '--:--'}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                selectMaintenance(
                                                    entry,
                                                    selectedDate,
                                                )
                                            }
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
                        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-orange-200 bg-[var(--palette-surface-warm-canvas)] px-5 py-10 text-center">
                            <Icon
                                name="calendar"
                                size={22}
                                className="text-orange-500"
                            />
                            <h4 className="mt-3 text-xs font-semibold text-neutral-800">
                                Tidak ada jadwal aset
                            </h4>
                            <p className="mt-2 max-w-52 text-[10px] leading-5 text-neutral-500">
                                Pilih tanggal lain untuk melihat jadwal yang
                                tercatat.
                            </p>
                        </div>
                    )}
                    {selectedBookings.length > bookingsPerPage && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-orange-100 pt-4">
                            <p className="text-[10px] text-neutral-500">
                                Menampilkan{' '}
                                {(safeSelectedBookingsPage - 1) *
                                    bookingsPerPage +
                                    1}
                                –
                                {Math.min(
                                    safeSelectedBookingsPage *
                                        bookingsPerPage,
                                    selectedBookings.length,
                                )}{' '}
                                dari {selectedBookings.length} jadwal
                            </p>
                            <Pagination
                                page={safeSelectedBookingsPage}
                                totalPages={selectedBookingsTotalPages}
                                onChange={setSelectedBookingsPage}
                            />
                        </div>
                    )}
                            </div>
                        </aside>
                    </div>,
                    document.body,
                )}
            {selectedMaintenanceEntry &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[130] flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-sm"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="maintenance-calendar-detail-title"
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
                                        id="maintenance-calendar-detail-title"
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
            {selectedBooking &&
                isDetailOpen &&
                typeof document !== 'undefined' &&
                createPortal(
                <div
                    className="fixed inset-0 z-[130] flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-sm"
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Detail peminjaman ${selectedBooking.code}`}
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setIsDetailOpen(false);
                        }
                    }}
                >
                    <article className="mobile-standard-detail-dialog flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-white shadow-2xl">
                        <header className="sticky top-0 z-20 flex shrink-0 items-center justify-between gap-4 border-b border-orange-100 bg-white px-4 py-4 sm:px-6">
                            <div className="min-w-0">
                                <p className="text-[9px] font-bold uppercase tracking-widest text-orange-700">
                                    Detail peminjaman
                                </p>
                                <h2 className="mt-1 text-lg font-bold text-neutral-900">
                                    {selectedBooking.asset}
                                </h2>
                                <p className="mt-1 text-xs text-neutral-500">
                                    {selectedBooking.code}
                                </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setIsDetailOpen(false)}
                                    aria-label="Tutup detail peminjaman"
                                    className="inline-flex size-9 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                                >
                                    <Icon name="close" size={17} />
                                </button>
                            </div>
                        </header>
                        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="text-[9px] font-semibold uppercase tracking-wider text-neutral-400">
                                                Peminjam
                                            </p>
                                            <div className="mt-2 flex items-center gap-3">
                                                <FallbackImage
                                                    src={selectedBooking.borrowerImage}
                                                    fallback="profile"
                                                    alt={`Foto ${selectedBooking.borrower}`}
                                                    className="size-12 rounded-full object-cover"
                                                />
                                                <div>
                                                    <p className="text-sm font-semibold text-neutral-900">
                                                        {selectedBooking.borrower}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-neutral-500">
                                                        {selectedBooking.borrowerType}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid gap-4 lg:grid-cols-2">
                                    <div className="min-w-0">
                                    <div className="mt-3 grid grid-cols-1 gap-2">
                                        {selectedBooking.assets.map(
                                            (asset, index) => {
                                                const sourceImages =
                                                    Array.from(
                                                        new Set([
                                                            ...(asset.images ??
                                                                []),
                                                            ...(asset.image
                                                                ? [asset.image]
                                                                : []),
                                                        ]),
                                                    );
                                                const locationImages =
                                                    asset.locationImages ?? [];
                                                const detailRows =
                                                    getBorrowingAssetDetails(
                                                        asset,
                                                    );

                                                return (
                                                <div
                                                    key={
                                                        asset.id ??
                                                        `${asset.name}-${index}`
                                                    }
                                                    className="rounded-lg border border-neutral-100 bg-neutral-50 p-2"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <FallbackImage
                                                            src={asset.image}
                                                            fallback="asset"
                                                            alt={`Foto ${asset.name}`}
                                                            loading="lazy"
                                                            className="size-14 shrink-0 rounded-lg object-cover"
                                                        />
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-[9px] font-semibold uppercase tracking-wider text-neutral-400">
                                                                {asset.type ||
                                                                    selectedBooking.assetType}
                                                            </p>
                                                            <p className="mt-0.5 break-words text-[11px] font-semibold text-neutral-900">
                                                                {asset.name}
                                                            </p>
                                                            <p className="mt-0.5 text-[9px] text-neutral-500">
                                                                {asset.code
                                                                    ? `${asset.code} · `
                                                                    : ''}
                                                                Jumlah:{' '}
                                                                {asset.quantity}
                                                            </p>
                                                        </div>
                                                        {asset.condition && (
                                                            <StatusBadge
                                                                status={asset.condition}
                                                                className="shrink-0"
                                                            />
                                                        )}
                                                    </div>
                                                    <div className="mt-2">
                                                        <BookingDetailDisclosure title="detail aset">
                                                            <div className="space-y-1 text-[9px] leading-4 text-neutral-600">
                                                                <p>
                                                                Lokasi aset:{' '}
                                                                {asset.location ||
                                                                    'Tidak tersedia'}
                                                                </p>
                                                                {asset.summary && (
                                                                <p className="break-words">
                                                                    Detail:{' '}
                                                                    {asset.summary}
                                                                </p>
                                                                )}
                                                            </div>
                                                            <div className="grid gap-3 md:grid-cols-2">
                                                                <ModalImageGallery
                                                                key={`${asset.id ?? asset.name}-source`}
                                                                images={sourceImages}
                                                                label={`Foto ${(asset.type || selectedBooking.assetType).toLowerCase()}`}
                                                                altText={asset.name}
                                                                />
                                                                <ModalImageGallery
                                                                key={`${asset.id ?? asset.name}-location`}
                                                                images={locationImages}
                                                                label="Foto lokasi"
                                                                altText={`Foto lokasi ${asset.locationName || asset.location || asset.name}`}
                                                                />
                                                            </div>
                                                            {detailRows.length > 0 && (
                                                                <dl className="grid gap-x-4 gap-y-2 border-t border-neutral-200 pt-3 md:grid-cols-2">
                                                                {detailRows.map(
                                                                    (
                                                                        [
                                                                            label,
                                                                            value,
                                                                        ],
                                                                        index,
                                                                    ) => (
                                                                        <div
                                                                            key={`${label}-${index}`}
                                                                            className="min-w-0"
                                                                        >
                                                                            <dt className="text-[9px] text-neutral-400">
                                                                                {label}
                                                                            </dt>
                                                                            <dd className="mt-0.5 break-words text-[10px] font-medium text-neutral-800">
                                                                                {value}
                                                                            </dd>
                                                                        </div>
                                                                    ),
                                                                )}
                                                                </dl>
                                                            )}
                                                        </BookingDetailDisclosure>
                                                    </div>
                                                </div>
                                                );
                                            },
                                        )}
                                    </div>
                                    </div>

                                    <div className="min-w-0">
                                    <BorrowingRoadmap
                                        status={selectedBooking.status}
                                        submittedAt={selectedBooking.submittedAt}
                                        start={selectedBooking.start}
                                        startTime={selectedBooking.startTime}
                                        returnDate={selectedBooking.returnDate}
                                        end={selectedBooking.end}
                                        endTime={selectedBooking.endTime}
                                    />
                                    <div className="mt-3 space-y-3">
                                        <BookingDetailDisclosure title="detail jadwal dan kegiatan">
                                            <dl className="grid grid-cols-1 gap-x-3 gap-y-2 text-[9px] md:grid-cols-2">
                                                <div>
                                                    <dt className="text-neutral-400">
                                                        Status
                                                    </dt>
                                                    <dd className="mt-1">
                                                        <StatusBadge
                                                            status={selectedBooking.status}
                                                            className="rounded-full px-2.5 py-1 text-[9px]"
                                                        >
                                                            {displayStatus(selectedBooking.status)}
                                                        </StatusBadge>
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-neutral-400">
                                                        Jenis peminjaman
                                                    </dt>
                                                    <dd className="mt-0.5 font-medium text-neutral-800">
                                                        {selectedBooking.assetType}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-neutral-400">
                                                        Jadwal
                                                    </dt>
                                                    <dd className="mt-0.5 leading-4 font-medium text-neutral-800">
                                                        {formatDate(selectedBooking.start)}{' '}
                                                        {selectedBooking.startTime || '--:--'}{' '}
                                                        –{' '}
                                                        {formatDate(selectedBooking.borrowEnd)}{' '}
                                                        {selectedBooking.endTime || '--:--'}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-neutral-400">
                                                        Batas pengembalian
                                                    </dt>
                                                    <dd className="mt-0.5 font-medium text-neutral-800">
                                                        {formatDate(selectedBooking.returnDate)}
                                                    </dd>
                                                </div>
                                                {selectedBooking.usageLocation && (
                                                    <div className="md:col-span-2">
                                                        <dt className="text-neutral-400">
                                                            Lokasi penggunaan
                                                        </dt>
                                                        <dd className="mt-0.5 font-medium text-neutral-800">
                                                            {selectedBooking.usageLocation}
                                                        </dd>
                                                    </div>
                                                )}
                                                {selectedBooking.activityName && (
                                                    <div className="md:col-span-2">
                                                        <dt className="text-neutral-400">
                                                            Kegiatan
                                                        </dt>
                                                        <dd className="mt-0.5 font-medium text-neutral-800">
                                                            {selectedBooking.activityName}
                                                        </dd>
                                                    </div>
                                                )}
                                                {selectedBooking.participantCount && (
                                                    <div>
                                                        <dt className="text-neutral-400">
                                                            Jumlah peserta
                                                        </dt>
                                                        <dd className="mt-0.5 font-medium text-neutral-800">
                                                            {selectedBooking.participantCount}
                                                        </dd>
                                                    </div>
                                                )}
                                                {selectedBooking.borrowingCategory && (
                                                    <div>
                                                        <dt className="text-neutral-400">
                                                            Kategori
                                                        </dt>
                                                        <dd className="mt-0.5 font-medium text-neutral-800">
                                                            {selectedBooking.borrowingCategory}
                                                        </dd>
                                                    </div>
                                                )}
                                                {selectedBooking.purpose && (
                                                    <div className="md:col-span-2">
                                                        <dt className="text-neutral-400">
                                                            Tujuan
                                                        </dt>
                                                        <dd className="mt-0.5 break-words font-medium text-neutral-800">
                                                            {selectedBooking.purpose}
                                                        </dd>
                                                    </div>
                                                )}
                                            </dl>
                                        </BookingDetailDisclosure>
                                        <BookingDetailDisclosure title="informasi peminjam">
                                            <dl className="grid gap-3 text-[10px] md:grid-cols-2">
                                                {[
                                                    ['NIM / NIP / NIK', selectedBooking.identity],
                                                    ['Nomor telepon', selectedBooking.phone],
                                                    ['Email', selectedBooking.email],
                                                    ['Fakultas / instansi', selectedBooking.faculty],
                                                    ['Program studi', selectedBooking.studyProgram],
                                                    ['Jabatan', selectedBooking.position],
                                                    ['Organisasi', selectedBooking.organization],
                                                    ['Penanggung jawab', selectedBooking.responsiblePerson],
                                                    ['Telepon penanggung jawab', selectedBooking.responsiblePhone],
                                                    ['Alamat', selectedBooking.address],
                                                ]
                                                    .filter(([, value]) => value)
                                                    .map(([label, value]) => (
                                                        <div key={label} className="min-w-0">
                                                            <dt className="text-neutral-500">
                                                                {label}
                                                            </dt>
                                                            <dd className="mt-0.5 break-words font-medium text-neutral-900">
                                                                {value}
                                                            </dd>
                                                        </div>
                                                    ))}
                                            </dl>
                                        </BookingDetailDisclosure>
                                    </div>
                                    </div>
                                    </div>
                        </div>
                    </article>
                </div>,
                document.body,
            )}
        </section>
    );
}

function buildSmoothLinePath(points: { x: number; y: number }[]) {
    if (points.length === 0) return '';
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
    let path = `M ${points[0].x} ${points[0].y}`;
    for (let index = 0; index < points.length - 1; index += 1) {
        const current = points[index];
        const next = points[index + 1];
        const controlX = (current.x + next.x) / 2;
        path += ` C ${controlX} ${current.y}, ${controlX} ${next.y}, ${next.x} ${next.y}`;
    }
    return path;
}

function BorrowingChart({ borrowings }: { borrowings: Borrowing[] }) {
    const [period, setPeriod] = useState<'mingguan' | 'bulanan'>('bulanan');
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
    const now = jakartaToday();
    const data = useMemo(() => {
        if (period === 'mingguan') {
            return Array.from({ length: 7 }, (_, index) => {
                const date = new Date(
                    now.getFullYear(),
                    now.getMonth(),
                    now.getDate() - 6 + index,
                );
                const key = localDateString(date);
                return {
                    label: date.toLocaleDateString('id-ID', {
                        weekday: 'short',
                    }),
                    value: borrowings.filter(
                        (booking) => dateOnly(booking.submittedAt) === key,
                    ).length,
                };
            });
        }
        return Array.from({ length: 6 }, (_, index) => {
            const date = new Date(
                now.getFullYear(),
                now.getMonth() - 5 + index,
                1,
            );
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            return {
                label: date.toLocaleDateString('id-ID', { month: 'short' }),
                value: borrowings.filter((booking) =>
                    dateOnly(booking.submittedAt).startsWith(monthKey),
                ).length,
            };
        });
    }, [borrowings, period, now.getDate(), now.getMonth(), now.getFullYear()]);
    const maxValue = Math.max(4, ...data.map((item) => item.value));
    const total = data.reduce((sum, item) => sum + item.value, 0);

    const chartWidth = 560;
    const chartHeight = 190;
    const padLeft = 30;
    const padRight = 18;
    const padTop = 18;
    const padBottom = 26;
    const innerWidth = chartWidth - padLeft - padRight;
    const innerHeight = chartHeight - padTop - padBottom;
    const baselineY = padTop + innerHeight;

    const points = data.map((item, index) => {
        const x =
            data.length > 1
                ? padLeft + (index / (data.length - 1)) * innerWidth
                : padLeft + innerWidth / 2;
        const y = baselineY - (item.value / maxValue) * innerHeight;
        return { x, y, ...item };
    });

    const linePath = buildSmoothLinePath(points);
    const areaPath = points.length
        ? `${linePath} L ${points[points.length - 1].x} ${baselineY} L ${points[0].x} ${baselineY} Z`
        : '';

    const gridTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
        y: baselineY - ratio * innerHeight,
        label: Math.round(maxValue * ratio),
    }));

    const activePoint =
        hoveredIndex !== null ? points[hoveredIndex] ?? null : null;

    return (
        <section className="relative overflow-hidden rounded-2xl border border-neutral-200/85 bg-white p-5 shadow-[0_3px_14px_var(--palette-slate-900-alpha-035)] sm:p-6">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.16]"
                style={{
                    backgroundImage:
                        'radial-gradient(var(--palette-primary-500) 0.9px, transparent 0.9px)',
                    backgroundSize: '16px 16px',
                    maskImage:
                        'radial-gradient(circle at 92% 14%, black 0%, transparent 45%)',
                }}
            />
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <span className="text-[9px] font-semibold uppercase tracking-widest text-primary-600">
                        Analitik Peminjaman
                    </span>
                    <h2 className="mt-1.5 text-sm font-semibold text-neutral-900">
                        Tren Pengajuan Peminjaman
                    </h2>
                    <p className="mt-1 text-[10px] text-neutral-500">
                        Jumlah pengajuan berdasarkan waktu pengiriman.
                    </p>
                </div>
                <div className="flex rounded-xl border border-neutral-200/70 bg-neutral-50 p-1">
                    {(['mingguan', 'bulanan'] as const).map((value) => (
                        <button
                            key={value}
                            type="button"
                            onClick={() => {
                                setPeriod(value);
                                setHoveredIndex(null);
                            }}
                            className={`rounded-lg px-3 py-1.5 text-[10px] font-semibold capitalize transition ${
                                period === value
                                    ? 'bg-primary-500 text-white shadow-xs'
                                    : 'text-neutral-500 hover:text-neutral-900'
                            }`}
                        >
                            {value}
                        </button>
                    ))}
                </div>
            </div>
            <div className="mt-5 flex items-end justify-between">
                <div>
                    <p className="text-[10px] text-neutral-400">
                        Pengajuan pada periode
                    </p>
                    <p className="mt-0.5 text-3xl font-bold tracking-tight text-neutral-900">
                        {total}
                    </p>
                </div>
                <span className="rounded-full border border-neutral-200/80 bg-neutral-50 px-2.5 py-1 text-[10px] font-medium text-neutral-500">
                    {activePoint
                        ? `${activePoint.label}: ${activePoint.value} pengajuan`
                        : 'Data transaksi aktual'}
                </span>
            </div>
            <div className="mt-4 w-full overflow-hidden">
                <svg
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    className="h-48 w-full overflow-visible"
                    role="img"
                    aria-label="Grafik tren pengajuan peminjaman"
                >
                    <defs>
                        <linearGradient
                            id="borrowingTrendFill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                        >
                            <stop
                                offset="0%"
                                stopColor="var(--palette-primary-500)"
                                stopOpacity="0.28"
                            />
                            <stop
                                offset="100%"
                                stopColor="var(--palette-primary-50)"
                                stopOpacity="0.02"
                            />
                        </linearGradient>
                    </defs>

                    {gridTicks.map((tick, idx) => (
                        <g key={`${tick.label}-${idx}`}>
                            <line
                                x1={padLeft}
                                x2={chartWidth - padRight}
                                y1={tick.y}
                                y2={tick.y}
                                stroke="var(--palette-slate-100)"
                                strokeWidth="1"
                                strokeDasharray={idx === 0 ? undefined : '4 4'}
                            />
                            <text
                                x={padLeft - 8}
                                y={tick.y + 3}
                                textAnchor="end"
                                className="fill-neutral-400 text-[9px] font-medium"
                            >
                                {tick.label}
                            </text>
                        </g>
                    ))}

                    {areaPath && (
                        <path d={areaPath} fill="url(#borrowingTrendFill)" />
                    )}
                    {linePath && (
                        <path
                            d={linePath}
                            fill="none"
                            stroke="var(--palette-primary-500)"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    )}

                    {points.map((point, index) => {
                        const isHovered = hoveredIndex === index;
                        return (
                            <g
                                key={`${period}-${point.label}`}
                                onMouseEnter={() => setHoveredIndex(index)}
                                onMouseLeave={() => setHoveredIndex(null)}
                                className="cursor-pointer"
                            >
                                {isHovered && (
                                    <line
                                        x1={point.x}
                                        x2={point.x}
                                        y1={padTop}
                                        y2={baselineY}
                                        stroke="var(--palette-primary-300)"
                                        strokeWidth="1"
                                        strokeDasharray="3 3"
                                    />
                                )}
                                <circle
                                    cx={point.x}
                                    cy={point.y}
                                    r={isHovered ? 6 : 4}
                                    fill="var(--palette-primary-500)"
                                    stroke="var(--palette-white)"
                                    strokeWidth="2"
                                />
                                <text
                                    x={point.x}
                                    y={point.y - 10}
                                    textAnchor="middle"
                                    className={`text-[9px] font-semibold transition-opacity ${
                                        isHovered || point.value > 0
                                            ? 'fill-neutral-700 opacity-100'
                                            : 'fill-neutral-400 opacity-0'
                                    }`}
                                >
                                    {point.value}
                                </text>
                                <text
                                    x={point.x}
                                    y={chartHeight - 5}
                                    textAnchor="middle"
                                    className="fill-neutral-400 text-[10px] font-medium"
                                >
                                    {point.label}
                                </text>
                                <rect
                                    x={point.x - 24}
                                    y={padTop}
                                    width={48}
                                    height={innerHeight + padBottom}
                                    fill="transparent"
                                />
                            </g>
                        );
                    })}
                </svg>
            </div>
        </section>
    );
}

function BorrowingStatusChart({
    borrowings,
    scopeLabel,
}: {
    borrowings: Borrowing[];
    scopeLabel: string;
}) {
    const distribution = useMemo(() => {
        const counts = new Map<string, number>();
        for (const borrowing of borrowings) {
            const knownStatus = borrowingStatusOptions.some(
                (status) => status.name === borrowing.approvalStatus,
            );
            const status = knownStatus
                ? borrowing.approvalStatus
                : 'Lainnya';
            counts.set(status, (counts.get(status) ?? 0) + 1);
        }
        return borrowingStatusOptions.map((status) => ({
            ...status,
            total: counts.get(status.name) ?? 0,
        }));
    }, [borrowings]);
    const total = distribution.reduce((sum, item) => sum + item.total, 0);
    let start = 0;
    const gradient = total
        ? distribution
              .filter((item) => item.total > 0)
              .map((item) => {
                  const end = start + (item.total / total) * 100;
                  const section = `${item.color} ${start}% ${end}%`;
                  start = end;
                  return section;
              })
              .join(', ')
        : 'var(--palette-border-dashboard) 0% 100%';

    return (
        <section className="relative overflow-hidden rounded-2xl border border-neutral-200/85 bg-white p-5 shadow-[0_3px_14px_var(--palette-slate-900-alpha-035)] sm:p-6">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 size-36 rounded-full border border-orange-100/90"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full border border-primary-100/80"
            />
            <span className="text-[9px] font-semibold uppercase tracking-widest text-primary-600">
                Status Peminjaman
            </span>
            <h2 className="mt-1.5 text-sm font-semibold text-neutral-900">
                Komposisi Status Pengajuan
            </h2>
            <p className="mt-1 text-[10px] text-neutral-500">
                Distribusi status peminjaman {scopeLabel}.
            </p>
            <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
                <div
                    className="relative flex size-40 shrink-0 items-center justify-center rounded-full"
                    style={{ background: `conic-gradient(${gradient})` }}
                    aria-label={`${total} pengajuan peminjaman`}
                >
                    <div className="flex size-28 flex-col items-center justify-center rounded-full bg-white">
                        <span className="text-3xl font-bold text-neutral-950">
                            {total}
                        </span>
                        <span className="text-[9px] text-neutral-400">
                            Total pengajuan
                        </span>
                    </div>
                </div>
                <div className="w-full flex-1 space-y-3">
                    {distribution.map((item) => {
                        const percentage =
                            total > 0
                                ? Math.round((item.total / total) * 100)
                                : 0;
                        return (
                            <div key={item.name}>
                                <span className="mb-1.5 flex items-center justify-between gap-2">
                                    <span className="flex items-center gap-2 text-[10px] font-medium text-neutral-600">
                                        <span
                                            className="size-2.5 rounded-full"
                                            style={{
                                                backgroundColor: item.color,
                                            }}
                                        />
                                        {item.name}
                                    </span>
                                    <span className="text-[10px] font-semibold text-neutral-900">
                                        {item.total} ({percentage}%)
                                    </span>
                                </span>
                                <span className="block h-1.5 overflow-hidden rounded-full bg-neutral-100">
                                    <span
                                        className="block h-full rounded-full transition-all"
                                        style={{
                                            width: `${percentage}%`,
                                            backgroundColor: item.color,
                                        }}
                                    />
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

function BorrowerDistribution({ borrowings }: { borrowings: Borrowing[] }) {
    const [selectedType, setSelectedType] = useState('Semua');
    const distribution = useMemo(() => {
        const counts = new Map<string, number>();
        for (const borrowing of borrowings) {
            const label = borrowing.borrowerType || 'Lainnya';
            counts.set(label, (counts.get(label) ?? 0) + 1);
        }
        return Array.from(counts, ([name, total]) => ({ name, total })).sort(
            (left, right) => right.total - left.total,
        );
    }, [borrowings]);
    const total = distribution.reduce((sum, item) => sum + item.total, 0);
    const visible = distribution.filter(
        (item) => selectedType === 'Semua' || item.name === selectedType,
    );
    let start = 0;
    const gradient = distribution.length
        ? distribution
              .map((item, index) => {
                  const end = start + (item.total / total) * 100;
                  const section = `${chartColors[index % chartColors.length]} ${start}% ${end}%`;
                  start = end;
                  return section;
              })
              .join(', ')
        : 'var(--palette-border-dashboard) 0% 100%';

    return (
        <section className="relative overflow-hidden rounded-2xl border border-neutral-200/85 bg-white p-5 shadow-[0_3px_14px_var(--palette-slate-900-alpha-035)] sm:p-6">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 size-36 rounded-full border border-orange-100/90"
            />
            <span className="text-[9px] font-semibold uppercase tracking-widest text-primary-600">
                Statistik Pengguna
            </span>
            <h2 className="mt-1.5 text-sm font-semibold text-neutral-900">
                Distribusi Peminjam
            </h2>
            <p className="mt-1 text-[10px] text-neutral-500">
                Jumlah pengajuan menurut kategori peminjam.
            </p>
            <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
                <div
                    className="relative flex size-40 shrink-0 items-center justify-center rounded-full"
                    style={{ background: `conic-gradient(${gradient})` }}
                    aria-label={`${total} pengajuan peminjaman`}
                >
                    <div className="flex size-28 flex-col items-center justify-center rounded-full bg-white">
                        <span className="text-3xl font-bold text-neutral-950">
                            {total}
                        </span>
                        <span className="text-[9px] text-neutral-400">
                            Total pengajuan
                        </span>
                    </div>
                </div>
                <div className="w-full flex-1 space-y-3">
                    {distribution.length ? (
                        distribution.map((item, index) => {
                            const percentage =
                                total > 0
                                    ? Math.round((item.total / total) * 100)
                                    : 0;
                            return (
                                <button
                                    type="button"
                                    key={item.name}
                                    onClick={() =>
                                        setSelectedType(
                                            selectedType === item.name
                                                ? 'Semua'
                                                : item.name,
                                        )
                                    }
                                    className="block w-full text-left"
                                    aria-pressed={selectedType === item.name}
                                >
                                    <span className="mb-1.5 flex items-center justify-between">
                                        <span className="flex items-center gap-2 text-[10px] font-medium text-neutral-600">
                                            <span
                                                className="size-2.5 rounded-full"
                                                style={{
                                                    backgroundColor:
                                                        chartColors[
                                                            index %
                                                                chartColors.length
                                                        ],
                                                }}
                                            />
                                            {item.name}
                                        </span>
                                        <span className="text-[10px] font-semibold text-neutral-900">
                                            {item.total} ({percentage}%)
                                        </span>
                                    </span>
                                    <span className="block h-1.5 overflow-hidden rounded-full bg-neutral-100">
                                        <span
                                            className="block h-full rounded-full transition-all"
                                            style={{
                                                width: `${percentage}%`,
                                                backgroundColor:
                                                    chartColors[
                                                        index %
                                                            chartColors.length
                                                    ],
                                            }}
                                        />
                                    </span>
                                </button>
                            );
                        })
                    ) : (
                        <p className="text-xs text-neutral-400">
                            Belum ada data peminjaman.
                        </p>
                    )}
                </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-4">
                <button
                    type="button"
                    onClick={() => setSelectedType('Semua')}
                    className={`rounded-lg px-3 py-1.5 text-[10px] font-semibold transition ${
                        selectedType === 'Semua'
                            ? 'bg-primary-500 text-white shadow-xs'
                            : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200/70'
                    }`}
                >
                    Semua
                </button>
                {visible.map((item) => (
                    <span
                        key={item.name}
                        className="rounded-lg bg-neutral-100 px-3 py-1.5 text-[10px] text-neutral-600"
                    >
                        {item.name}: {item.total}
                    </span>
                ))}
            </div>
        </section>
    );
}

function AssetCategoryCard({ assets }: { assets: Asset[] }) {
    const categories = useMemo(() => {
        const counts = new Map<string, number>();
        for (const asset of assets) {
            const category = asset.category || 'Lainnya';
            counts.set(category, (counts.get(category) ?? 0) + 1);
        }
        return Array.from(counts, ([name, total]) => ({ name, total })).sort(
            (left, right) => right.total - left.total,
        );
    }, [assets]);
    const max = Math.max(1, ...categories.map((category) => category.total));

    return (
        <section className="relative overflow-hidden rounded-2xl border border-neutral-200/85 bg-white p-5 shadow-[0_3px_14px_var(--palette-slate-900-alpha-035)] sm:p-6">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.045] text-primary-600"
                style={{
                    backgroundImage:
                        'repeating-linear-gradient(135deg, currentColor 0, currentColor 1px, transparent 1px, transparent 14px)',
                    maskImage:
                        'radial-gradient(circle at 90% 10%, black 0%, transparent 45%)',
                }}
            />
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="text-sm font-semibold text-neutral-900">
                        Distribusi Kategori Aset
                    </h2>
                    <p className="mt-1 text-[10px] text-neutral-500">
                        Berdasarkan data katalog aset saat ini.
                    </p>
                </div>
                <span className="rounded-lg border border-primary-100 bg-primary-50/70 px-3 py-1.5 text-[9px] font-semibold text-primary-700">
                    {assets.length} aset
                </span>
            </div>
            <div className="mt-6 space-y-4">
                {categories.length ? (
                    categories.map((category, index) => (
                        <div key={category.name}>
                            <div className="mb-1.5 flex justify-between gap-3 text-[10px]">
                                <span className="font-medium text-neutral-700">
                                    {category.name}
                                </span>
                                <span className="text-neutral-400">
                                    {category.total} aset ·{' '}
                                    {assets.length
                                        ? Math.round(
                                              (category.total /
                                                  assets.length) *
                                                  100,
                                          )
                                        : 0}
                                    %
                                </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
                                <div
                                    className="h-full rounded-full transition-all"
                                    style={{
                                        width: `${(category.total / max) * 100}%`,
                                        backgroundColor:
                                            chartColors[
                                                index % chartColors.length
                                            ],
                                    }}
                                />
                            </div>
                        </div>
                    ))
                ) : (
                    <p className="py-6 text-center text-xs text-neutral-400">
                        Belum ada aset terdaftar.
                    </p>
                )}
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-neutral-100 pt-4">
                <div>
                    <p className="text-[10px] text-neutral-400">
                        Total kategori
                    </p>
                    <p className="mt-1 text-xl font-semibold text-neutral-900">
                        {categories.length}
                    </p>
                </div>
                <div>
                    <p className="text-[10px] text-neutral-400">
                        Total aset
                    </p>
                    <p className="mt-1 text-xl font-semibold text-neutral-900">
                        {assets.length}
                    </p>
                </div>
            </div>
        </section>
    );
}

function PopularAssets({
    borrowings,
    assets,
    isBorrower,
}: {
    borrowings: Borrowing[];
    assets: Asset[];
    isBorrower: boolean;
}) {
    const popular = useMemo(() => {
        const counts = new Map<
            string,
            {
                key: string;
                id?: string;
                code?: string;
                name: string;
                count: number;
                snapshot: BorrowedAsset;
            }
        >();
        for (const borrowing of borrowings) {
            const assetsCountedForBorrowing = new Set<string>();
            const borrowedAssets =
                borrowing.assets?.length > 0
                    ? borrowing.assets
                    : [
                          {
                              name: borrowing.asset || 'Aset',
                              quantity: borrowing.quantity || 1,
                          },
                      ];
            for (const asset of borrowedAssets) {
                const id = asset.id?.trim();
                const code = asset.code?.trim();
                const key = id
                    ? `id:${id}`
                    : code
                      ? `code:${code}`
                      : `name:${asset.name.trim().toLocaleLowerCase()}`;
                if (assetsCountedForBorrowing.has(key)) continue;
                assetsCountedForBorrowing.add(key);
                const current = counts.get(key) ?? {
                    key,
                    id,
                    code,
                    name: asset.name,
                    count: 0,
                    snapshot: asset,
                };
                current.count += 1;
                counts.set(key, current);
            }
        }
        return Array.from(counts.values())
            .sort(
                (left, right) =>
                    right.count - left.count ||
                    left.name.localeCompare(right.name, 'id'),
            )
            .slice(0, 5);
    }, [borrowings]);
    const [selectedKey, setSelectedKey] = useState('');
    const selectedAsset =
        popular.find((asset) => asset.key === selectedKey) ?? popular[0];
    const selectedInventoryAsset = selectedAsset
        ? assets.find(
              (asset) =>
                  (selectedAsset.id && asset.id === selectedAsset.id) ||
                  (selectedAsset.code && asset.code === selectedAsset.code) ||
                  asset.name.toLocaleLowerCase() ===
                      selectedAsset.name.toLocaleLowerCase(),
          )
        : undefined;
    const assetDetails = selectedAsset
        ? [
              {
                  label: 'Kode aset',
                  value:
                      selectedInventoryAsset?.code ??
                      selectedAsset.code ??
                      '—',
              },
              {
                  label: 'Kategori',
                  value:
                      selectedInventoryAsset?.category ??
                      selectedAsset.snapshot.assetTypeName ??
                      selectedAsset.snapshot.type ??
                      '—',
              },
              {
                  label: 'Status',
                  value:
                      selectedInventoryAsset?.status ??
                      'Tercatat di riwayat peminjaman',
              },
              {
                  label: 'Kondisi',
                  value:
                      selectedInventoryAsset?.condition ??
                      selectedAsset.snapshot.condition ??
                      '—',
              },
              {
                  label: 'Jumlah inventaris',
                  value:
                      selectedInventoryAsset?.quantity.toLocaleString(
                          'id-ID',
                      ) ??
                      selectedAsset.snapshot.quantity.toLocaleString('id-ID'),
              },
              {
                  label: 'Lokasi',
                  value:
                      selectedInventoryAsset?.locationName ??
                      selectedAsset.snapshot.locationName ??
                      selectedAsset.snapshot.location ??
                      '—',
              },
              {
                  label: 'Merek / model',
                  value: [
                      selectedInventoryAsset?.brand ??
                          selectedAsset.snapshot.brand,
                      selectedInventoryAsset?.model ??
                          selectedAsset.snapshot.model,
                  ]
                      .filter(Boolean)
                      .join(' / ') || '—',
              },
          ]
        : [];
    const selectedImage =
        selectedInventoryAsset?.images?.[0] ??
        selectedAsset?.snapshot.images?.[0] ??
        selectedAsset?.snapshot.image;

    return (
        <section className="relative overflow-hidden rounded-2xl border border-neutral-200/85 bg-gradient-to-br from-white via-white to-[var(--palette-surface-warm-alt)] p-5 shadow-[0_3px_14px_var(--palette-slate-900-alpha-035)] sm:p-6">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <span className="text-[9px] font-semibold uppercase tracking-widest text-primary-600">
                        Statistik Aset
                    </span>
                    <h2 className="mt-1.5 text-sm font-semibold text-neutral-900">
                        {isBorrower
                            ? 'Aset yang Paling Sering Saya Pinjam'
                            : 'Aset Paling Sering Dipinjam'}
                    </h2>
                    <p className="mt-1 text-[10px] text-neutral-500">
                        {isBorrower
                            ? 'Frekuensi berdasarkan transaksi akun Anda.'
                            : 'Frekuensi berdasarkan transaksi seluruh pengguna.'}
                    </p>
                </div>
                <span className="flex size-10 items-center justify-center rounded-xl border border-primary-100 bg-primary-50 text-primary-600">
                    <Icon name="building" size={19} />
                </span>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
                <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
                    <div className="border-b border-neutral-100 px-4 py-3">
                        <h3 className="text-xs font-semibold text-neutral-800">
                            Daftar aset
                        </h3>
                    </div>
                    {popular.length ? (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[320px] text-left">
                                <thead>
                                    <tr className="bg-neutral-50 text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
                                        <th className="px-4 py-2.5">Nama aset</th>
                                        <th className="px-4 py-2.5 text-right">
                                            Frekuensi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-neutral-100">
                                    {popular.map((asset, index) => {
                                        const selected =
                                            selectedAsset?.key === asset.key;
                                        return (
                                            <tr
                                                key={asset.key}
                                                className={
                                                    selected
                                                        ? 'bg-primary-50/70'
                                                        : 'hover:bg-neutral-50'
                                                }
                                            >
                                                <td className="px-3 py-1.5">
                                                    <button
                                                        type="button"
                                                        aria-pressed={selected}
                                                        onClick={() =>
                                                            setSelectedKey(
                                                                asset.key,
                                                            )
                                                        }
                                                        className="flex w-full min-w-0 items-center gap-2 rounded-lg px-1 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                                                    >
                                                        <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-orange-50 text-[10px] font-bold text-primary-700">
                                                            {index + 1}
                                                        </span>
                                                        <span className="min-w-0">
                                                            <span className="block truncate text-xs font-semibold text-neutral-800">
                                                                {asset.name}
                                                            </span>
                                                            <span className="block truncate text-[10px] text-neutral-500">
                                                                {asset.code ??
                                                                    'Pilih untuk melihat detail'}
                                                            </span>
                                                        </span>
                                                    </button>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2 text-right text-xs font-bold text-neutral-900">
                                                    {asset.count.toLocaleString(
                                                        'id-ID',
                                                    )}
                                                    x
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="px-4 py-8 text-center text-xs text-neutral-400">
                            Belum ada riwayat peminjaman untuk dirangkum.
                        </p>
                    )}
                </div>

                <div className="min-w-0 rounded-xl border border-neutral-200 bg-white p-4">
                    <div className="flex items-center justify-between gap-3">
                        <h3 className="text-xs font-semibold text-neutral-800">
                            Detail aset
                        </h3>
                        {selectedAsset && (
                            <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[10px] font-semibold text-primary-700">
                                {selectedAsset.count.toLocaleString('id-ID')}{' '}
                                transaksi
                            </span>
                        )}
                    </div>
                    {selectedAsset ? (
                        <>
                            <div className="mt-3 flex items-center gap-3 rounded-xl bg-neutral-50 p-3">
                                <FallbackImage
                                    src={selectedImage}
                                    fallback="asset"
                                    alt={`Foto ${selectedAsset.name}`}
                                    className="size-16 shrink-0 rounded-lg border border-neutral-200 bg-white object-cover"
                                />
                                <div className="min-w-0">
                                    <h4 className="truncate text-sm font-bold text-neutral-900">
                                        {selectedAsset.name}
                                    </h4>
                                    <p className="mt-1 text-[10px] text-neutral-500">
                                        {selectedInventoryAsset?.category ??
                                            selectedAsset.snapshot.assetTypeName ??
                                            selectedAsset.snapshot.type ??
                                            'Aset'}
                                    </p>
                                </div>
                            </div>
                            <dl className="mt-3 grid grid-cols-2 gap-2">
                                {assetDetails.map((detail) => (
                                    <div
                                        key={detail.label}
                                        className="min-w-0 rounded-lg border border-neutral-100 bg-white px-3 py-2"
                                    >
                                        <dt className="text-[9px] font-medium text-neutral-500">
                                            {detail.label}
                                        </dt>
                                        <dd className="mt-1 truncate text-[11px] font-semibold text-neutral-800">
                                            {detail.value}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </>
                    ) : (
                        <p className="py-8 text-center text-xs text-neutral-400">
                            Detail aset akan tampil setelah ada riwayat
                            peminjaman.
                        </p>
                    )}
                </div>
            </div>
            <p className="mt-4 rounded-xl border border-orange-100/80 bg-gradient-to-r from-[var(--palette-surface-warm-alt)] to-white p-3 text-[10px] leading-5 text-neutral-600">
                Klik nama aset pada daftar untuk melihat detailnya.
            </p>
        </section>
    );
}

function buildActivities(data: DashboardData, role: UserRole): Activity[] {
    const borrowingHref =
        role === 'peminjam'
            ? '/dashboard/peminjaman'
            : '/dashboard/peminjaman/persetujuan';
    const returnHref =
        role === 'peminjam'
            ? '/dashboard/pengembalian'
            : '/dashboard/pengembalian/pemeriksaan';
    const activities: Activity[] = [
        ...data.borrowings.map((borrowing) => ({
            id: `borrowing-${borrowing.id}`,
            category: 'borrowing' as const,
            title: 'Pengajuan peminjaman',
            detail: `${borrowing.asset || borrowing.assets?.[0]?.name || 'Aset'} · ${borrowing.borrower}`,
            date: dateOnly(borrowing.submittedAt),
            status: borrowing.approvalStatus,
            color: 'var(--palette-primary-500)',
            icon: 'clipboard-list' as const,
            href: borrowingHref,
        })),
        ...data.returns.map((request) => ({
            id: `return-${request.id}`,
            category: 'return' as const,
            title: 'Pemeriksaan pengembalian',
            detail: `${request.assets.map((asset) => asset.name).join(', ') || request.code} · ${request.borrower}`,
            date: dateOnly(request.submittedAt),
            status: request.assets.some((asset) => asset.inspectionCondition)
                ? 'Diperiksa'
                : 'Menunggu Pemeriksaan',
            color: 'var(--palette-primary-600)',
            icon: 'package' as const,
            href: returnHref,
        })),
        ...data.complaints.flatMap((complaint) =>
            complaint.history?.length
                ? complaint.history.map((event, index) => ({
                      id: `complaint-${complaint.id}-${index}`,
                      category: 'complaint' as const,
                      title:
                          index === 0
                              ? 'Pengajuan laporan kerusakan'
                              : `Progres pengaduan: ${event.action}`,
                      detail: `${complaint.assetName} · ${event.note || complaint.title}`,
                      date: dateOnly(event.date),
                      status: event.status,
                      color: 'var(--palette-primary-700)',
                      icon: 'wrench' as const,
                      href: '/dashboard/pengaduan?tab=history',
                  }))
                : [
                      {
                          id: `complaint-${complaint.id}`,
                          category: 'complaint' as const,
                          title: 'Laporan kerusakan',
                          detail: `${complaint.assetName} · ${complaint.reporter}`,
                          date: dateOnly(complaint.reportedAt),
                          status: complaint.status,
                          color: 'var(--palette-primary-700)',
                          icon: 'wrench' as const,
                          href: '/dashboard/pengaduan?tab=history',
                      },
                  ],
        ),
    ];
    const sortedActivities = activities
        .filter((activity) => activity.date)
        .sort((left, right) => right.date.localeCompare(left.date));
    const visibleActivities = new Map<string, Activity>();
    for (const category of ['borrowing', 'return', 'complaint'] as const) {
        const latestForCategory = sortedActivities.find(
            (activity) => activity.category === category,
        );
        if (latestForCategory) {
            visibleActivities.set(latestForCategory.id, latestForCategory);
        }
    }
    for (const activity of sortedActivities) {
        if (visibleActivities.size >= 7) break;
        visibleActivities.set(activity.id, activity);
    }
    return Array.from(visibleActivities.values())
        .sort((left, right) => right.date.localeCompare(left.date))
        .slice(0, 7);
}

function RecentActivities({
    activities,
    role,
    userName,
}: {
    activities: Activity[];
    role: UserRole;
    userName: string;
}) {
    const [selectedDate, setSelectedDate] = useState(() =>
        localDateString(jakartaToday()),
    );
    const [scopeFilter, setScopeFilter] = useState<'all' | 'mine'>('all');

    const scopedActivities =
        role === 'admin' && scopeFilter === 'mine'
            ? activities.filter((item) =>
                  item.detail.toLowerCase().includes(userName.toLowerCase()),
              )
            : activities;

    const sevenDayBuckets = (() => {
        const end = new Date(`${selectedDate}T00:00:00`);
        if (Number.isNaN(end.getTime())) return [];

        const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
        const buckets: {
            dateKey: string;
            dayLabel: string;
            shortDate: string;
            count: number;
        }[] = [];

        for (let offset = 6; offset >= 0; offset -= 1) {
            const d = new Date(end);
            d.setDate(end.getDate() - offset);
            const dateKey = localDateString(d);
            const count = scopedActivities.filter(
                (item) => item.date.slice(0, 10) === dateKey,
            ).length;

            buckets.push({
                dateKey,
                dayLabel: dayNames[d.getDay()],
                shortDate: d.toLocaleDateString('id-ID', {
                    day: '2-digit',
                    month: 'short',
                }),
                count,
            });
        }

        return buckets;
    })();

    const maxTraffic = Math.max(
        1,
        ...sevenDayBuckets.map((bucket) => bucket.count),
    );
    const peakBucket = sevenDayBuckets.reduce<{
        dayLabel: string;
        shortDate: string;
        count: number;
    } | null>(
        (best, item) => (!best || item.count > best.count ? item : best),
        null,
    );

    const filteredActivities = scopedActivities.filter((item) => {
        const itemDate = item.date.slice(0, 10);
        if (!sevenDayBuckets.length) return true;
        return (
            itemDate >= sevenDayBuckets[0].dateKey &&
            itemDate <= sevenDayBuckets[sevenDayBuckets.length - 1].dateKey
        );
    });

    return (
        <section className="overflow-hidden rounded-2xl border border-neutral-200/85 bg-white shadow-[0_3px_14px_var(--palette-slate-900-alpha-035)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 bg-gradient-to-r from-[var(--palette-surface-warm-alt)]/80 via-white to-white px-5 py-4 sm:px-6 sm:py-5">
                <div>
                    <h2 className="text-sm font-semibold text-neutral-900">
                        Aktivitas Terbaru
                    </h2>
                    <p className="mt-1 text-[10px] text-neutral-500">
                        {role === 'admin'
                            ? scopeFilter === 'mine'
                                ? 'Menampilkan aktivitas pada akun Anda dalam 7 hari terakhir.'
                                : 'Menampilkan semua aktivitas pengguna dan peran dalam 7 hari terakhir.'
                            : 'Menampilkan aktivitas transaksi pada akun Anda dalam 7 hari terakhir.'}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {role === 'admin' && (
                        <div className="inline-flex rounded-xl border border-neutral-200 bg-white p-0.5">
                            <button
                                type="button"
                                onClick={() => setScopeFilter('all')}
                                className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold transition ${
                                    scopeFilter === 'all'
                                        ? 'bg-primary-500 text-white'
                                        : 'text-neutral-500 hover:text-neutral-800'
                                }`}
                            >
                                Semua
                            </button>
                            <button
                                type="button"
                                onClick={() => setScopeFilter('mine')}
                                className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold transition ${
                                    scopeFilter === 'mine'
                                        ? 'bg-primary-500 text-white'
                                        : 'text-neutral-500 hover:text-neutral-800'
                                }`}
                            >
                                Diri Saya
                            </button>
                        </div>
                    )}
                    <input
                        type="date"
                        aria-label="Pilih tanggal akhir 7 hari aktivitas"
                        value={selectedDate}
                        onChange={(event) => {
                            if (event.target.value) {
                                setSelectedDate(event.target.value);
                            }
                        }}
                        className="rounded-xl border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-700 outline-none focus:border-primary-400"
                    />
                    <span className="rounded-xl border border-primary-100 bg-primary-50/70 px-3 py-1.5 text-[10px] font-semibold text-primary-700">
                        {filteredActivities.length} aktivitas
                    </span>
                </div>
            </div>

            {sevenDayBuckets.length > 0 && (
                <div className="border-b border-neutral-100 bg-neutral-50/40 px-5 py-4 sm:px-6">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <p className="text-xs font-semibold text-neutral-800">
                                Grafik Aktivitas 7 Hari
                            </p>
                            {peakBucket && (
                                <p className="mt-0.5 text-[10px] text-neutral-500">
                                    Puncak:{' '}
                                    <span className="font-semibold text-primary-700">
                                        {peakBucket.dayLabel},{' '}
                                        {peakBucket.shortDate} (
                                        {peakBucket.count} aktivitas)
                                    </span>
                                </p>
                            )}
                        </div>
                    </div>
                    <div className="grid grid-cols-7 items-end gap-2 pt-2">
                        {sevenDayBuckets.map((bucket) => {
                            const heightPercent =
                                bucket.count === 0
                                    ? 8
                                    : Math.max(
                                          18,
                                          Math.round(
                                              (bucket.count / maxTraffic) * 100,
                                          ),
                                      );
                            const isPeak =
                                peakBucket &&
                                peakBucket.count > 0 &&
                                bucket.dateKey ===
                                    sevenDayBuckets.find(
                                        (b) =>
                                            b.shortDate === peakBucket.shortDate,
                                    )?.dateKey;
                            return (
                                <div
                                    key={bucket.dateKey}
                                    className="flex flex-col items-center gap-1"
                                >
                                    <span className="text-[10px] font-semibold text-neutral-600">
                                        {bucket.count}
                                    </span>
                                    <div className="flex h-16 w-full max-w-[36px] items-end rounded-lg bg-orange-100/50 p-1">
                                        <div
                                            className={`w-full rounded-md transition-all ${
                                                bucket.count === 0
                                                    ? 'bg-neutral-200'
                                                    : isPeak
                                                      ? 'bg-primary-500'
                                                      : 'bg-primary-300'
                                            }`}
                                            style={{
                                                height: `${heightPercent}%`,
                                            }}
                                        />
                                    </div>
                                    <span className="text-[10px] font-semibold text-neutral-700">
                                        {bucket.dayLabel}
                                    </span>
                                    <span className="text-[9px] text-neutral-400">
                                        {bucket.shortDate}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
            {filteredActivities.length ? (
                <div className="divide-y divide-neutral-100">
                    {filteredActivities.map((activity) => (
                        <a
                            key={activity.id}
                            href={activity.href}
                            className="flex flex-col gap-3 px-5 py-4 transition hover:bg-orange-50/35 sm:flex-row sm:items-center sm:px-6"
                        >
                            <span
                                className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary-100/80 bg-primary-50/70"
                                style={{ color: activity.color }}
                            >
                                <Icon name={activity.icon} size={16} />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-xs font-semibold text-neutral-900">
                                    {activity.title}
                                </span>
                                <span className="mt-0.5 block truncate text-[10px] text-neutral-500">
                                    {activity.detail}
                                </span>
                            </span>
                            <span className="flex items-center justify-between gap-4 sm:justify-end">
                                <span className="text-[10px] text-neutral-400">
                                    {formatDate(activity.date)}
                                </span>
                                <StatusBadge
                                    status={activity.status}
                                    className="rounded-full px-3 py-1"
                                >
                                    {displayStatus(activity.status)}
                                </StatusBadge>
                            </span>
                        </a>
                    ))}
                </div>
            ) : (
                <p className="p-8 text-center text-xs text-neutral-400">
                    Belum ada aktivitas transaksi.
                </p>
            )}
        </section>
    );
}

function SummaryCard({
    title,
    description,
    value,
    icon,
    href,
}: {
    title: string;
    description: string;
    value: number;
    icon: IconName;
    href: string;
}) {
    return (
        <a
            href={href}
            className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-neutral-200/85 bg-white p-5 shadow-[0_2px_12px_var(--palette-slate-900-alpha-03)] transition hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-[0_12px_26px_var(--palette-primary-500-alpha-10)]"
        >
            <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-5 -bottom-5 size-16 rounded-full bg-primary-50/80 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary-100 bg-primary-50 text-primary-600 transition group-hover:scale-105 group-hover:bg-primary-500 group-hover:text-white">
                <Icon name={icon} size={20} />
            </span>
            <span className="min-w-0">
                <span className="block text-xs font-semibold text-neutral-900">
                    {title}
                </span>
                <span className="mt-1 block text-[10px] leading-5 text-neutral-500">
                    {value} {description}
                </span>
            </span>
            <Icon
                name="arrow-up-right"
                size={15}
                className="ml-auto shrink-0 text-neutral-300 transition group-hover:text-primary-500"
            />
        </a>
    );
}

export default function DashboardIndex() {
    const { auth } = usePage<{
        auth: { user: DashboardUser | null };
    }>().props;
    const user = auth.user;
    const role = user?.role ?? 'peminjam';
    const [data, setData] = useState<DashboardData>({
        assets: [],
        borrowings: [],
        returns: [],
        complaints: [],
    });
    const [summary, setSummary] = useState<DashboardSummary>({
        assets: 0,
        users: 0,
        organizations: 0,
        borrowings: 0,
        returns: 0,
        complaints: 0,
        unreadNotifications: 0,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);
    const [borrowingJourneyPage, setBorrowingJourneyPage] = useState(1);
    const [maintenanceJourneyPage, setMaintenanceJourneyPage] = useState(1);

    const refresh = useCallback(async () => {
        setLoading(true);
        setError('');
        const scope = role === 'peminjam' ? '' : '?scope=all';
        try {
            const [
                assetResult,
                borrowingResult,
                returnResult,
                complaintResult,
                dashboardSummary,
            ] = await Promise.all([
                    managementRequest<{ assets: Asset[] }>(
                        role === 'peminjam'
                            ? '/api/catalog/assets'
                            : '/api/admin/assets',
                    ),
                    managementRequest<{ borrowings: Borrowing[] }>(
                        `/api/borrowings${scope}`,
                    ),
                    managementRequest<{ returns: ReturnRequest[] }>(
                        `/api/returns${scope}`,
                    ),
                    managementRequest<{ complaints: Complaint[] }>(
                        role === 'peminjam'
                            ? '/api/complaints?scope=mine'
                            : '/api/complaints',
                    ),
                    managementRequest<{ summary: DashboardSummary }>(
                        '/api/dashboard/menu-counts',
                    ),
                ]);
            setData({
                assets: assetResult.assets,
                borrowings: borrowingResult.borrowings,
                returns: returnResult.returns,
                complaints: complaintResult.complaints,
            });
            if (!isDashboardSummary(dashboardSummary.summary)) {
                throw new Error('Ringkasan dashboard tidak valid.');
            }
            setSummary(dashboardSummary.summary);
        } catch (requestError) {
            setError(managementErrorMessage(requestError));
        } finally {
            setLoading(false);
        }
    }, [role]);

    useEffect(() => {
        void refresh();
    }, [refresh, refreshKey]);

    const activities = useMemo(
        () => buildActivities(data, role),
        [data, role],
    );
    const totalAssets = data.assets.length;
    const availableAssets = data.assets.filter(
        (asset) => asset.status === 'Tersedia',
    ).length;
    const borrowedAssets = data.assets.filter(
        (asset) => asset.status === 'Dipinjam',
    ).length;
    const maintenanceAssets = data.assets.filter(
        (asset) => asset.status === 'Maintenance',
    ).length;
    const pendingBorrowings = data.borrowings.filter(
        (borrowing) => borrowing.approvalStatus === 'Menunggu Persetujuan',
    ).length;
    const todayStr = localDateString(jakartaToday());
    const returnCodes = new Set(data.returns.map((item) => item.code));
    const activeBorrowingCount = data.borrowings.filter(
        (item) =>
            item.approvalStatus === 'Disetujui' &&
            Boolean(item.pickedUpAt) &&
            !item.isReturned,
    ).length;
    const overdueCount = data.borrowings.filter(
        (item) =>
            item.approvalStatus === 'Disetujui' &&
            Boolean(item.pickedUpAt) &&
            !item.isReturned &&
            Boolean(item.returnDate) &&
            item.returnDate < todayStr &&
            !returnCodes.has(item.code),
    ).length;
    const approvedPendingScanCount = data.borrowings.filter(
        (item) =>
            item.approvalStatus === 'Disetujui' &&
            !item.pickedUpAt &&
            !item.isReturned,
    ).length;
    const pendingReturnScanCount = data.returns.filter((request) =>
        request.assets.some((asset) => !asset.inspectionCondition),
    ).length;
    const pendingMaintenanceCount = data.complaints.filter(
        (item) =>
            item.status === 'Menunggu Persetujuan' ||
            item.status === 'Menunggu' ||
            item.status === 'Dilaporkan',
    ).length;
    const currentJakartaDate = jakartaDateParts();
    const manager = role === 'admin' || role === 'pengelola';
    const stats: {
        title: string;
        value: string;
        description: string;
        icon: IconName;
        trend: string;
    }[] = [
        {
            title: 'Total Aset',
            value: String(totalAssets),
            description: 'Aset terdaftar pada katalog',
            icon: 'building',
            trend: 'Data terkini',
        },
        {
            title: 'Aset Tersedia',
            value: String(availableAssets),
            description: 'Siap digunakan atau dipinjam',
            icon: 'shield',
            trend: `${totalAssets ? Math.round((availableAssets / totalAssets) * 100) : 0}% dari total`,
        },
        {
            title: 'Sedang Dipinjam',
            value: String(borrowedAssets),
            description: 'Aset dengan status dipinjam',
            icon: 'users',
            trend: `${data.borrowings.length} pengajuan tercatat`,
        },
        {
            title: manager ? 'Menunggu Persetujuan' : 'Pengajuan Diproses',
            value: String(pendingBorrowings),
            description: 'Peminjaman belum diputuskan',
            icon: 'clock',
            trend: 'Perlu ditinjau',
        },
    ];
    const managerStats = [
        {
            title: 'Menunggu Persetujuan',
            value: String(pendingBorrowings),
            description: 'Pengajuan peminjaman perlu ditinjau',
            icon: 'clock' as const,
            trend: 'Tindak lanjut',
        },
        {
            title: 'Pemeriksaan Pengembalian',
            value: String(
                data.returns.filter((request) =>
                    request.assets.some((asset) => !asset.inspectionCondition),
                ).length,
            ),
            description: 'Pengembalian belum diperiksa',
            icon: 'package' as const,
            trend: 'Perlu diperiksa',
        },
        {
            title: 'Laporan Kerusakan',
            value: String(
                data.complaints.filter(
                    (complaint) => complaint.status === 'Menunggu',
                ).length,
            ),
            description: 'Laporan menunggu tindak lanjut',
            icon: 'shield' as const,
            trend: 'Perlu ditinjau',
        },
        {
            title: 'Aset Maintenance',
            value: String(maintenanceAssets),
            description: 'Aset sedang dalam pemeliharaan',
            icon: 'wrench' as const,
            trend: 'Operasional',
        },
    ];
    const borrowerStats = [
        {
            title: 'Pengajuan Saya',
            value: String(data.borrowings.length),
            description: 'Total pengajuan peminjaman akun Anda',
            icon: 'clipboard-list' as const,
            trend: 'Akun Anda',
        },
        {
            title: 'Pengembalian Saya',
            value: String(data.returns.length),
            description: 'Permohonan pengembalian akun Anda',
            icon: 'rotate-ccw' as const,
            trend: 'Akun Anda',
        },
        {
            title: 'Sedang Dipinjam',
            value: String(activeBorrowingCount),
            description: 'Peminjaman Anda yang belum dikembalikan',
            icon: 'package' as const,
            trend: 'Akun Anda',
        },
        {
            title: 'Menunggu Persetujuan',
            value: String(pendingBorrowings),
            description: 'Pengajuan Anda belum diputuskan',
            icon: 'clock' as const,
            trend: 'Status terbaru',
        },
    ];

    const secondaryStats: {
        title: string;
        value: number;
        description: string;
        icon: IconName;
        trend: string;
    }[] =
        role === 'peminjam'
            ? [
                  {
                      title: 'Melewati Batas Waktu',
                      value: overdueCount,
                      description: 'Aset Anda belum dikembalikan',
                      icon: 'alert-circle',
                      trend: overdueCount > 0 ? 'Perlu segera' : 'Aman',
                  },
                  {
                      title: 'ACC, Belum Scan QR',
                      value: approvedPendingScanCount,
                      description: 'Disetujui, menunggu serah terima',
                      icon: 'qr-code',
                      trend: 'Tindak lanjut',
                  },
                  {
                      title: 'Pengembalian Masuk',
                      value: pendingReturnScanCount,
                      description: 'Pengembalian Anda menunggu pemeriksaan',
                      icon: 'rotate-ccw',
                      trend: 'Siap diperiksa',
                  },
                  {
                      title: 'Pemeliharaan Pending',
                      value: pendingMaintenanceCount,
                      description: 'Laporan Anda menunggu tindak lanjut',
                      icon: 'wrench',
                      trend: 'Perlu tinjauan',
                  },
              ]
            : [
                  {
                      title: 'Melewati Batas Waktu',
                      value: overdueCount,
                      description: 'Peminjam belum mengembalikan aset',
                      icon: 'alert-circle',
                      trend: overdueCount > 0 ? 'Perlu ditindak' : 'Terkendali',
                  },
                  {
                      title: 'ACC, Belum Scan QR',
                      value: approvedPendingScanCount,
                      description: 'Disetujui, belum dipindai serah terima',
                      icon: 'qr-code',
                      trend: 'Antrean QR',
                  },
                  {
                      title: 'Pengembalian Masuk',
                      value: pendingReturnScanCount,
                      description: 'Aset menunggu pemeriksaan pengelola',
                      icon: 'rotate-ccw',
                      trend: 'Siap diperiksa',
                  },
                  {
                      title: 'Pemeliharaan Pending',
                      value: pendingMaintenanceCount,
                      description: 'Laporan kerusakan menunggu tindak lanjut',
                      icon: 'wrench',
                      trend: 'Perlu tinjauan',
                  },
              ];

    const dashboardStats =
        role === 'peminjam'
            ? borrowerStats
            : role === 'pengelola'
              ? managerStats
              : stats;
    const adminCards: {
        title: string;
        description: string;
        value: number;
        icon: IconName;
        href: string;
    }[] = [
        {
            title: 'Data Aset',
            description: 'aset terdaftar dalam inventaris.',
            value: summary.assets,
            icon: 'package',
            href: '/dashboard/aset',
        },
        {
            title: 'Pengguna',
            description: 'akun terdaftar di FAMS.',
            value: summary.users,
            icon: 'users',
            href: '/dashboard/pengguna',
        },
        {
            title: 'Organisasi',
            description: 'organisasi dan unit terdaftar.',
            value: summary.organizations,
            icon: 'layers',
            href: '/dashboard/pengguna/organisasi',
        },
        {
            title: 'Peminjaman',
            description: 'pengajuan peminjaman tercatat.',
            value: summary.borrowings,
            icon: 'clipboard-list',
            href: '/dashboard/laporan/peminjaman',
        },
        {
            title: 'Pengembalian',
            description: 'pengembalian aset tercatat.',
            value: summary.returns,
            icon: 'rotate-ccw',
            href: '/dashboard/laporan/pengembalian',
        },
        {
            title: 'Pengaduan',
            description: 'laporan kerusakan tercatat.',
            value: summary.complaints,
            icon: 'shield',
            href: '/dashboard/pengaduan',
        },
        {
            title: 'Notifikasi Belum Dibaca',
            description: 'notifikasi menunggu dibaca.',
            value: summary.unreadNotifications,
            icon: 'bell',
            href: '/dashboard/notifikasi',
        },
        {
            title: 'Pesan Kontak',
            description: 'pesan masuk dari landing page.',
            value: summary.contactSubmissions ?? 0,
            icon: 'mail',
            href: '/dashboard/pengaturan/pesan-kontak',
        },
        {
            title: 'Konten Landing',
            description: 'artikel, FAQ, testimoni, dan subscriber.',
            value:
                (summary.articles ?? 0) +
                (summary.faqs ?? 0) +
                (summary.testimonials ?? 0) +
                (summary.subscribers ?? 0),
            icon: 'file-text',
            href: '/dashboard/pengaturan/artikel',
        },
    ];
    const managerCards = [
        {
            title: 'Data Aset',
            description: 'aset terdaftar dalam inventaris.',
            value: summary.assets,
            icon: 'package' as const,
            href: '/dashboard/aset',
        },
        {
            title: 'Persetujuan Peminjaman',
            description: 'pengajuan menunggu tindak lanjut.',
            value: pendingBorrowings,
            icon: 'clock' as const,
            href: '/dashboard/peminjaman/persetujuan',
        },
        {
            title: 'Pemeriksaan Pengembalian',
            description: 'pengembalian menunggu pemeriksaan.',
            value: data.returns.filter((request) =>
                request.assets.some((asset) => !asset.inspectionCondition),
            ).length,
            icon: 'package' as const,
            href: '/dashboard/pengembalian/pemeriksaan',
        },
        {
            title: 'Laporan Kerusakan',
            description: 'laporan menunggu tindak lanjut.',
            value: data.complaints.filter(
                (complaint) => complaint.status === 'Menunggu',
            ).length,
            icon: 'shield' as const,
            href: '/dashboard/pengaduan',
        },
        {
            title: 'Pemeliharaan',
            description: 'aset dalam proses pemeliharaan.',
            value: maintenanceAssets,
            icon: 'wrench' as const,
            href: '/dashboard/pemeliharaan',
        },
        {
            title: 'Notifikasi Belum Dibaca',
            description: 'notifikasi menunggu dibaca.',
            value: summary.unreadNotifications,
            icon: 'bell' as const,
            href: '/dashboard/notifikasi',
        },
    ];
    const borrowerCards = [
        {
            title: 'Katalog Aset',
            description: 'aset tersedia untuk dipilih.',
            value: availableAssets,
            icon: 'package' as const,
            href: '/dashboard/aset/katalog',
        },
        {
            title: 'Peminjaman Saya',
            description: 'pengajuan tercatat di akun Anda.',
            value: data.borrowings.length,
            icon: 'clipboard-list' as const,
            href: '/dashboard/peminjaman',
        },
        {
            title: 'Pengembalian Saya',
            description: 'permohonan pengembalian tercatat.',
            value: data.returns.length,
            icon: 'package' as const,
            href: '/dashboard/pengembalian',
        },
        {
            title: 'Laporan Saya',
            description: 'laporan kerusakan yang dikirim.',
            value: data.complaints.length,
            icon: 'wrench' as const,
            href: '/dashboard/pengaduan?tab=history',
        },
        {
            title: 'Notifikasi Belum Dibaca',
            description: 'notifikasi menunggu dibaca.',
            value: summary.unreadNotifications,
            icon: 'bell' as const,
            href: '/dashboard/notifikasi',
        },
    ];
    const dashboardCards =
        role === 'peminjam'
            ? borrowerCards
            : role === 'pengelola'
              ? managerCards
              : adminCards;
    const activeBorrowingJourneyItems = data.borrowings.filter(
        (item) => item.approvalStatus === 'Disetujui',
    );
    const activeMaintenanceJourneyItems = data.complaints.filter(
        (item) =>
            item.status !== 'Ditolak' &&
            item.status !== 'Tidak Disetujui',
    );
    const journeyItemsPerPage = 2;
    const borrowingJourneyTotalPages = Math.max(
        1,
        Math.ceil(activeBorrowingJourneyItems.length / journeyItemsPerPage),
    );
    const safeBorrowingJourneyPage = Math.min(
        borrowingJourneyPage,
        borrowingJourneyTotalPages,
    );
    const visibleBorrowingJourneyItems = activeBorrowingJourneyItems.slice(
        (safeBorrowingJourneyPage - 1) * journeyItemsPerPage,
        safeBorrowingJourneyPage * journeyItemsPerPage,
    );
    const maintenanceJourneyTotalPages = Math.max(
        1,
        Math.ceil(activeMaintenanceJourneyItems.length / journeyItemsPerPage),
    );
    const safeMaintenanceJourneyPage = Math.min(
        maintenanceJourneyPage,
        maintenanceJourneyTotalPages,
    );
    const visibleMaintenanceJourneyItems =
        activeMaintenanceJourneyItems.slice(
            (safeMaintenanceJourneyPage - 1) * journeyItemsPerPage,
            safeMaintenanceJourneyPage * journeyItemsPerPage,
        );
    const hasBorrowingJourney =
        role === 'peminjam' && activeBorrowingJourneyItems.length > 0;
    const hasMaintenanceJourney = activeMaintenanceJourneyItems.length > 0;
    const hasBothJourneyPanels =
        hasBorrowingJourney && hasMaintenanceJourney;

    return (
        <DashboardLayout>
            <Head title="Dashboard - FAMS" />
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title={`${greeting(currentJakartaDate.hour)}, ${
                        user?.name ?? 'Pengguna'
                    }!`}
                    description={
                        role === 'peminjam'
                            ? 'Pantau status peminjaman, pengembalian, dan laporan Anda dalam satu tempat.'
                            : role === 'pengelola'
                              ? 'Pantau antrean persetujuan, pengembalian, kerusakan, dan pemeliharaan aset.'
                              : 'Pantau ringkasan aset dan aktivitas terbaru FAMS yang diperbarui dari data operasional.'
                    }
                    icon="chart"
                    contextLabel="Manajemen Aset"
                />

                {error && (
                    <div
                        role="alert"
                        className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center"
                    >
                        <Icon name="alert-circle" size={18} />
                        <p className="flex-1">{error}</p>
                        <button
                            type="button"
                            onClick={() => setRefreshKey((key) => key + 1)}
                            className="font-semibold underline"
                        >
                            Coba lagi
                        </button>
                    </div>
                )}

                <section>
                    <div className="mb-4 flex items-center justify-between gap-3">
                        <div>
                            <h2 className="text-sm font-semibold text-neutral-900">
                                {role === 'peminjam'
                                    ? 'Ringkasan Aktivitas Saya'
                                    : role === 'pengelola'
                                      ? 'Tugas Operasional'
                                      : 'Ringkasan Operasional'}
                            </h2>
                            <p className="mt-1 text-[10px] text-neutral-400">
                                {role === 'peminjam'
                                    ? 'Status transaksi dan laporan pada akun Anda.'
                                    : role === 'pengelola'
                                      ? 'Prioritas yang perlu ditindaklanjuti pengelola.'
                                      : 'Statistik aset dan transaksi berdasarkan data terkini.'}
                            </p>
                        </div>
                        {loading && (
                            <span className="text-[10px] text-neutral-400">
                                Memperbarui...
                            </span>
                        )}
                    </div>
                    <DashboardMetricVisibility showChildrenForBorrower>
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                                {dashboardStats.map((stat, index) => (
                                    <DashboardMetricCard
                                        key={stat.title}
                                        label={stat.title}
                                        value={stat.value}
                                        description={stat.description}
                                        icon={stat.icon}
                                        trend={stat.trend}
                                        index={index}
                                    />
                                ))}
                            </div>

                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                {secondaryStats.map((stat) => (
                                    <div
                                        key={stat.title}
                                        className="group flex items-center justify-between gap-3 rounded-2xl border border-neutral-200/85 bg-white/95 px-4 py-3 shadow-[0_2px_10px_var(--palette-slate-900-alpha-03)] transition hover:border-primary-300 hover:shadow-[0_8px_20px_var(--palette-primary-500-alpha-08)]"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-orange-200/80 bg-orange-50/80 text-primary-600">
                                                <Icon
                                                    name={stat.icon}
                                                    size={16}
                                                />
                                            </span>
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-semibold text-neutral-900">
                                                    {stat.title}
                                                </p>
                                                <p className="truncate text-[11px] text-neutral-500">
                                                    {stat.description}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2.5">
                                            <span className="hidden rounded-full border border-orange-200/80 bg-primary-50/70 px-2.5 py-0.5 text-[10px] font-medium text-primary-700 sm:inline-flex">
                                                {stat.trend}
                                            </span>
                                            <span className="text-xl font-bold tracking-tight text-neutral-900">
                                                {stat.value.toLocaleString(
                                                    'id-ID',
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </DashboardMetricVisibility>
                </section>

                {role !== 'peminjam' &&
                    (hasBorrowingJourney || hasMaintenanceJourney) && (
                    <div
                        className={`grid grid-cols-1 gap-4 ${hasBothJourneyPanels ? 'xl:grid-cols-2' : ''}`}
                    >
                    {hasBorrowingJourney && (
                        <section className="rounded-2xl border border-neutral-200/85 bg-white p-5 shadow-[0_3px_14px_var(--palette-slate-900-alpha-035)] sm:p-6">
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <span className="text-[9px] font-semibold uppercase tracking-widest text-primary-600">
                                        Pelacakan Real-Time
                                    </span>
                                    <h2 className="mt-1 text-sm font-semibold text-neutral-900">
                                        Perjalanan Peminjaman Saya
                                    </h2>
                                    <p className="mt-0.5 text-[10px] text-neutral-500">
                                        Pantau progres aset yang telah disetujui
                                        hingga proses pengembalian.
                                    </p>
                                </div>
                                <span className="rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-[10px] font-semibold text-primary-700">
                                    {
                                        data.borrowings.filter(
                                            (item) =>
                                                item.approvalStatus ===
                                                'Disetujui',
                                        ).length
                                    }{' '}
                                    peminjaman aktif
                                </span>
                            </div>
                            <div className="grid grid-cols-1 gap-4">
                                {visibleBorrowingJourneyItems.map((item) => {
                                        const isReturned = returnCodes.has(
                                            item.code,
                                        );
                                        return (
                                            <div
                                                key={item.id}
                                                className="rounded-xl border border-neutral-200/80 bg-neutral-50/50 p-4"
                                            >
                                                <div className="mb-3 flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="truncate text-xs font-bold text-neutral-900">
                                                            {item.asset}
                                                        </p>
                                                        <p className="mt-0.5 text-[10px] text-neutral-500">
                                                            {item.code}
                                                        </p>
                                                    </div>
                                                    <StatusBadge
                                                        status={
                                                            isReturned
                                                                ? 'Dikembalikan'
                                                                : item.approvalStatus
                                                        }
                                                    />
                                                </div>
                                                <BorrowingRoadmap
                                                    status={
                                                        isReturned
                                                            ? 'Dikembalikan'
                                                            : item.approvalStatus
                                                    }
                                                    submittedAt={
                                                        item.submittedAt
                                                    }
                                                    start={item.borrowDate}
                                                    returnDate={item.returnDate}
                                                />
                                            </div>
                                        );
                                    })}
                            </div>
                            {activeBorrowingJourneyItems.length >
                                journeyItemsPerPage && (
                                <div className="mt-4 border-t border-neutral-100 pt-4">
                                    <Pagination
                                        page={safeBorrowingJourneyPage}
                                        totalPages={borrowingJourneyTotalPages}
                                        onChange={setBorrowingJourneyPage}
                                    />
                                </div>
                            )}
                        </section>
                    )}

                {hasMaintenanceJourney && (
                    <section className="rounded-2xl border border-neutral-200/85 bg-white p-5 shadow-[0_3px_14px_var(--palette-slate-900-alpha-035)] sm:p-6">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <span className="text-[9px] font-semibold uppercase tracking-widest text-primary-600">
                                    Pelacakan Real-Time
                                </span>
                                <h2 className="mt-1 text-sm font-semibold text-neutral-900">
                                    Perjalanan Pemeliharaan Aset
                                </h2>
                                <p className="mt-0.5 text-[10px] text-neutral-500">
                                    Pantau progres pengajuan pemeliharaan aset
                                    yang sedang berjalan.
                                </p>
                            </div>
                            <span className="rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-[10px] font-semibold text-primary-700">
                                {
                                    data.complaints.filter(
                                        (item) =>
                                            item.status !== 'Ditolak' &&
                                            item.status !== 'Tidak Disetujui',
                                    ).length
                                }{' '}
                                laporan aktif
                            </span>
                        </div>
                        <div className="grid grid-cols-1 gap-4">
                            {visibleMaintenanceJourneyItems.map((complaint) => {
                                    const step2Active =
                                        complaint.status === 'Diproses' ||
                                        complaint.status === 'Disetujui' ||
                                        complaint.status === 'Dalam Proses' ||
                                        complaint.status ===
                                            'Dalam Pemeliharaan' ||
                                        complaint.status === 'Selesai';
                                    const step3Done =
                                        complaint.status === 'Selesai';
                                    const maintenanceSteps = [
                                        {
                                            label: 'Dilaporkan',
                                            value: complaint.reportedAt,
                                            complete: true,
                                            active: false,
                                        },
                                        {
                                            label: 'Penanganan',
                                            value: step2Active
                                                ? 'Diproses'
                                                : 'Menunggu ACC',
                                            complete: step3Done,
                                            active:
                                                step2Active && !step3Done,
                                        },
                                        {
                                            label: 'Selesai',
                                            value: step3Done
                                                ? 'Tuntas'
                                                : 'Menunggu',
                                            complete: step3Done,
                                            active: false,
                                        },
                                    ];

                                    return (
                                        <div
                                            key={complaint.id}
                                            className="rounded-xl border border-neutral-200/80 bg-neutral-50/50 p-4"
                                        >
                                            <div className="mb-3 flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <p className="truncate text-xs font-bold text-neutral-900">
                                                        {complaint.assetName ||
                                                            complaint.title}
                                                    </p>
                                                    <p className="mt-0.5 truncate text-[10px] text-neutral-500">
                                                        {complaint.code} ·{' '}
                                                        {complaint.title}
                                                    </p>
                                                </div>
                                                <StatusBadge
                                                    status={complaint.status}
                                                />
                                            </div>
                                            <div className="rounded-xl border border-neutral-200 bg-white p-4">
                                                <h3 className="text-sm font-bold text-neutral-900">
                                                    Perjalanan pemeliharaan
                                                </h3>
                                                <div className="mt-4 grid grid-cols-3 gap-2">
                                                    {maintenanceSteps.map(
                                                        (step, index) => {
                                                            const nextStep =
                                                                maintenanceSteps[
                                                                    index + 1
                                                                ];
                                                            const connectorActive =
                                                                nextStep &&
                                                                (nextStep.complete ||
                                                                    nextStep.active);
                                                            const emphasized =
                                                                step.complete ||
                                                                step.active;

                                                            return (
                                                                <div
                                                                    key={
                                                                        step.label
                                                                    }
                                                                    className="relative min-w-0 text-center"
                                                                >
                                                                    {nextStep && (
                                                                        <span
                                                                            className={`absolute left-[62%] top-[9px] h-0.5 w-[76%] ${
                                                                                connectorActive
                                                                                    ? 'bg-orange-400'
                                                                                    : 'bg-neutral-200'
                                                                            }`}
                                                                        />
                                                                    )}
                                                                    <span
                                                                        className={`relative z-10 mx-auto flex size-5 items-center justify-center rounded-full text-[9px] font-bold text-white ${
                                                                            emphasized
                                                                                ? 'bg-orange-600'
                                                                                : 'bg-neutral-300'
                                                                        }`}
                                                                    >
                                                                        {step.complete ? (
                                                                            <Icon
                                                                                name="check"
                                                                                size={
                                                                                    12
                                                                                }
                                                                            />
                                                                        ) : (
                                                                            index +
                                                                            1
                                                                        )}
                                                                    </span>
                                                                    <p
                                                                        className={`mt-2 text-[10px] font-bold ${
                                                                            emphasized
                                                                                ? 'text-neutral-900'
                                                                                : 'text-neutral-500'
                                                                        }`}
                                                                    >
                                                                        {
                                                                            step.label
                                                                        }
                                                                    </p>
                                                                    <p className="mt-1 break-words text-[9px] leading-4 text-neutral-500">
                                                                        {
                                                                            step.value
                                                                        }
                                                                    </p>
                                                                </div>
                                                            );
                                                        },
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                        </div>
                        {activeMaintenanceJourneyItems.length >
                            journeyItemsPerPage && (
                            <div className="mt-4 border-t border-neutral-100 pt-4">
                                <Pagination
                                    page={safeMaintenanceJourneyPage}
                                    totalPages={maintenanceJourneyTotalPages}
                                    onChange={setMaintenanceJourneyPage}
                                />
                            </div>
                        )}
                    </section>
                )}
                    </div>
                )}

                {role === 'pengelola' && (
                    <>
                        <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                            <BorrowingChart borrowings={data.borrowings} />
                            <BorrowingStatusChart
                                borrowings={data.borrowings}
                                scopeLabel="dari semua pengguna"
                            />
                        </section>

                        <section className="grid grid-cols-1 gap-5">
                            <AssetCategoryCard assets={data.assets} />
                            <PopularAssets
                                borrowings={data.borrowings}
                                assets={data.assets}
                                isBorrower={false}
                            />
                        </section>
                    </>
                )}

                {role === 'admin' && (
                    <>
                        <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                            <BorrowingChart borrowings={data.borrowings} />
                            <BorrowerDistribution
                                borrowings={data.borrowings}
                            />
                        </section>

                        <section className="grid grid-cols-1 gap-5">
                            <AssetCategoryCard assets={data.assets} />
                            <PopularAssets
                                borrowings={data.borrowings}
                                assets={data.assets}
                                isBorrower={false}
                            />
                        </section>

                        <AdminInsightsPanel />
                    </>
                )}

                {role === 'peminjam' && (
                    <PopularAssets
                        borrowings={data.borrowings}
                        assets={data.assets}
                        isBorrower
                    />
                )}

                <RecentActivities
                    activities={activities}
                    role={role}
                    userName={user?.name ?? ''}
                />

                <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {dashboardCards.map((card) => (
                        <SummaryCard key={card.title} {...card} />
                    ))}
                </section>

                <div className="flex flex-col justify-between gap-2 border-t border-neutral-200 pt-4 sm:flex-row sm:items-center">
                    <p className="text-[9px] text-neutral-400">
                        FAMS · Faculty Asset Management System
                    </p>
                    <p className="text-[9px] text-neutral-400">
                        Statistik, aktivitas, dan kalender bersumber dari data
                        transaksi.
                    </p>
                </div>
            </div>
        </DashboardLayout>
    );
}
