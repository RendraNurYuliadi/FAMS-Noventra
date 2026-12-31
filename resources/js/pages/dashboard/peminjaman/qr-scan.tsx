import { useAutoRefresh } from '@/lib/use-auto-refresh';
import { useUserViewMode } from '@/components/UserPreferencesProvider';
import { useEffect, useRef, useState } from 'react';
import DashboardLayout from '@/components/layouts/DashboardLayout';
import DataViewToggle from '@/components/dashboard/DataViewToggle';
import AssetManagementBanner from '@/components/dashboard/AssetManagementBanner';
import Icon from '@/components/Icon';
import StatusBadge from '@/components/dashboard/StatusBadge';
import {
    managementErrorMessage,
    managementRequest,
} from '@/lib/management-client';

type QrReadyBorrowing = {
    id: string;
    code: string;
    borrower: string;
    action: 'pickup' | 'return';
    assets: {
        id: string;
        code: string;
        name: string;
        type: 'Barang' | 'Ruangan';
        quantity: number;
        unit?: string;
        unitIds?: string[];
        unitCodes?: string[];
    }[];
    borrowDate: string;
    returnDate: string;
};

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

function formatDate(value: string) {
    if (!value) return '-';
    return new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

type ScanResult = {
    operation: 'pickup' | 'return';
    message: string;
    borrowingCode: string;
    assets: {
        id: string;
        code: string;
        name: string;
        previousStatus: string;
        status: string;
        unitIds: string[];
        unitCodes: string[];
        quantity: number;
    }[];
};

export default function BorrowingQrScanPage() {
    const [qrPayload, setQrPayload] = useState('');
    const [startingCamera, setStartingCamera] = useState(false);
    const [cameraActive, setCameraActive] = useState(false);
    const [scanInProgress, setScanInProgress] = useState(false);
    const [error, setError] = useState('');
    const [scanResult, setScanResult] = useState<ScanResult | null>(null);
    const [readyBorrowings, setReadyBorrowings] = useState<
        QrReadyBorrowing[]
    >([]);
    const [readyBorrowingsLoading, setReadyBorrowingsLoading] =
        useState(true);
    const [readyBorrowingsError, setReadyBorrowingsError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    useAutoRefresh(() => setReloadKey((current) => current + 1));
    const [viewMode, setViewMode] = useUserViewMode('/dashboard/peminjaman/qr-scan');
    const videoRef = useRef<HTMLVideoElement>(null);
    const stopScannerRef = useRef<(() => void) | null>(null);
    const scanInProgressRef = useRef(false);
    const cameraRequestIdRef = useRef(0);

    function stopCamera() {
        cameraRequestIdRef.current += 1;
        stopScannerRef.current?.();
        stopScannerRef.current = null;
        setCameraActive(false);
    }

    async function processBorrowingQr(value: string) {
        const payload = value.trim();
        if (!payload || scanInProgressRef.current) return;

        scanInProgressRef.current = true;
        setScanInProgress(true);
        stopCamera();
        setError('');
        setScanResult(null);
        try {
            const result = await managementRequest<ScanResult>(
                '/api/borrowings/qr-scan',
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ payload }),
                },
            );
            setScanResult(result);
            setQrPayload('');
            window.dispatchEvent(new Event('fams:data-changed'));
            setReloadKey((current) => current + 1);
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            scanInProgressRef.current = false;
            setScanInProgress(false);
        }
    }

    async function startCamera() {
        if (!videoRef.current) return;
        const requestId = ++cameraRequestIdRef.current;
        setError('');
        setStartingCamera(true);
        try {
            const { BrowserQRCodeReader } = await import('@zxing/browser');
            const video = videoRef.current;
            if (!video || cameraRequestIdRef.current !== requestId) return;

            const reader = new BrowserQRCodeReader();
            const controls = await reader.decodeFromVideoDevice(
                undefined,
                video,
                (result) => {
                    if (!result || scanInProgressRef.current) return;
                    void processBorrowingQr(result.getText());
                },
            );
            if (
                scanInProgressRef.current ||
                cameraRequestIdRef.current !== requestId
            ) {
                controls.stop();
                return;
            }
            stopScannerRef.current = () => controls.stop();
            setCameraActive(true);
        } catch (cause) {
            setError(
                cause instanceof Error
                    ? `Kamera QR tidak dapat digunakan: ${cause.message}`
                    : 'Kamera QR tidak dapat digunakan. Periksa izin kamera browser.',
            );
        } finally {
            setStartingCamera(false);
        }
    }

    useEffect(
        () => () => {
            cameraRequestIdRef.current += 1;
            stopScannerRef.current?.();
            stopScannerRef.current = null;
        },
        [],
    );

    useEffect(() => {
        let active = true;
        setReadyBorrowingsLoading(true);
        setReadyBorrowingsError('');
        managementRequest<{ readyBorrowings: QrReadyBorrowing[] }>(
            '/api/borrowings/qr-scan',
        )
            .then((response) => {
                if (!Array.isArray(response.readyBorrowings)) {
                    throw new Error(
                        'Data peminjaman yang siap dipindai tidak valid.',
                    );
                }
                if (active) setReadyBorrowings(response.readyBorrowings);
            })
            .catch((cause: unknown) => {
                if (active) {
                    setReadyBorrowingsError(
                        managementErrorMessage(cause),
                    );
                }
            })
            .finally(() => {
                if (active) setReadyBorrowingsLoading(false);
            });

        return () => {
            active = false;
        };
    }, [reloadKey]);

    const pickupReadyCount = readyBorrowings.filter(
        (borrowing) => borrowing.action === 'pickup',
    ).length;
    const returnReadyCount = readyBorrowings.filter(
        (borrowing) => borrowing.action === 'return',
    ).length;
    const readyAssetQuantity = readyBorrowings.reduce(
        (total, borrowing) =>
            total +
            borrowing.assets.reduce((assetTotal, asset) => {
                return assetTotal + asset.quantity;
            }, 0),
        0,
    );

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Proses QR Peminjaman."
                    description="Pindai QR pada peminjaman untuk memproses penyerahan atau pengembalian aset."
                    contextLabel="Proses peminjaman"
                    icon="qr-code"
                    statusLabel="QR peminjaman"
                    metrics={[
                        {
                            label: 'Formulir Siap Dipindai',
                            value: readyBorrowings.length,
                            icon: 'qr-code',
                            description: 'Total antrean proses QR',
                        },
                        {
                            label: 'Penyerahan Aset',
                            value: pickupReadyCount,
                            icon: 'package',
                            description: 'Menunggu QR penyerahan',
                        },
                        {
                            label: 'Pengembalian Aset',
                            value: returnReadyCount,
                            icon: 'rotate-ccw',
                            description: 'Siap masuk pemeriksaan',
                        },
                        {
                            label: 'Jumlah Aset',
                            value: readyAssetQuantity,
                            icon: 'box',
                            description: 'Unit dalam antrean',
                        },
                    ]}
                />

                <section className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-8">
                    <div>
                        <h2 className="text-base font-semibold text-neutral-900">
                            Scan QR Peminjaman
                        </h2>
                        <p className="mt-1 max-w-2xl text-sm leading-6 text-neutral-500">
                            Pindai QR peminjaman yang telah disetujui saat
                            penyerahan aset. Pindai QR yang sama kembali saat
                            aset fisik diterima untuk memulai pemeriksaan.
                        </p>
                    </div>
                    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,440px)_minmax(320px,1fr)]">
                        <div className="w-full max-w-[440px] justify-self-center overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-950 lg:justify-self-start">
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                muted
                                aria-label="Pratinjau kamera pemindai QR"
                                className={`aspect-square w-full object-cover ${
                                    cameraActive ? '' : 'hidden'
                                }`}
                            />
                            {!cameraActive && (
                                <div className="flex aspect-square flex-col items-center justify-center gap-3 px-6 text-center text-neutral-300">
                                    <Icon
                                        name="qr-code"
                                        size={40}
                                        className="text-orange-300"
                                    />
                                    <p className="text-sm">
                                        Kamera belum aktif. Izinkan akses kamera
                                        untuk mulai memindai.
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="space-y-4">
                            {error && (
                                <p
                                    role="alert"
                                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                                >
                                    {error}
                                </p>
                            )}

                            <div className="rounded-2xl border border-neutral-200 p-4">
                                <h3 className="text-sm font-semibold text-neutral-900">
                                    Kamera
                                </h3>
                                <p className="mt-1 text-xs leading-5 text-neutral-500">
                                    Arahkan QR peminjaman ke dalam pratinjau
                                    kamera.
                                </p>
                                <div className="mt-3">
                                    {cameraActive ? (
                                        <button
                                            type="button"
                                            onClick={stopCamera}
                                            className="rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50"
                                        >
                                            Hentikan kamera
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => void startCamera()}
                                            disabled={startingCamera}
                                            className="inline-flex items-center gap-2 rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <Icon name="qr-code" size={16} />
                                            {startingCamera
                                                ? 'Membuka kamera...'
                                                : 'Aktifkan kamera'}
                                        </button>
                                    )}
                                </div>
                            </div>

                            <form
                                className="space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    void processBorrowingQr(qrPayload);
                                }}
                            >
                                <label
                                    htmlFor="borrowing-qr-payload"
                                    className="block text-sm font-semibold text-neutral-800"
                                >
                                    Masukkan isi QR
                                </label>
                                <p className="text-xs leading-5 text-neutral-500">
                                    Gunakan jika kamera tidak tersedia.
                                </p>
                                <div className="flex flex-col gap-2 sm:flex-row">
                                    <input
                                        id="borrowing-qr-payload"
                                        value={qrPayload}
                                        onChange={(event) =>
                                            setQrPayload(event.target.value)
                                        }
                                        placeholder="FAMS-BORROWING:..."
                                        className={inputClass}
                                    />
                                    <button
                                        type="submit"
                                        disabled={
                                            !qrPayload.trim() || scanInProgress
                                        }
                                        className="shrink-0 rounded-xl bg-primary-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {scanInProgress
                                            ? 'Memproses...'
                                            : 'Proses QR'}
                                    </button>
                                </div>
                            </form>

                            <section
                                aria-live="polite"
                                className="min-h-36 rounded-2xl border border-neutral-200 bg-white p-4"
                            >
                                {scanResult ? (
                                    <>
                                        <div className="border-b border-neutral-100 pb-3">
                                            <p className="text-sm font-semibold text-neutral-900">
                                                {scanResult.operation ===
                                                'pickup'
                                                    ? 'Penyerahan berhasil'
                                                    : 'Pengembalian berhasil'}
                                            </p>
                                            <p className="mt-1 text-xs text-neutral-600">
                                                {scanResult.message}
                                            </p>
                                            <p className="mt-2 text-xs font-medium text-neutral-500">
                                                Peminjaman:{' '}
                                                {scanResult.borrowingCode}
                                            </p>
                                        </div>
                                        <ul className="mt-3 max-h-64 space-y-2.5 overflow-y-auto">
                                            {scanResult.assets.map((asset) => (
                                                <li
                                                    key={`${asset.id}:${asset.unitCodes.join(',')}`}
                                                    className={`rounded-xl border p-3.5 ${
                                                        scanResult.operation ===
                                                        'pickup'
                                                            ? 'border-primary-200/80 bg-primary-50/35'
                                                            : 'border-emerald-200/80 bg-emerald-50/35'
                                                    }`}
                                                >
                                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <p className="text-sm font-semibold text-neutral-900">
                                                                {asset.name}
                                                            </p>
                                                            <p className="mt-0.5 text-xs text-neutral-600">
                                                                Kode aset:{' '}
                                                                <span className="font-medium text-neutral-800">
                                                                    {asset.code}
                                                                </span>
                                                            </p>
                                                            {asset.unitCodes.length ? (
                                                                <p className="mt-1 break-words text-xs text-neutral-600">
                                                                    QR unit:{' '}
                                                                    {asset.unitCodes.join(
                                                                        ', ',
                                                                    )}
                                                                </p>
                                                            ) : null}
                                                            <p className="mt-1 text-xs text-neutral-600">
                                                                Jumlah unit:{' '}
                                                                {asset.quantity}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="mt-2.5 rounded-lg border border-neutral-200/80 bg-white px-3 py-2">
                                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                                                            Perubahan Status Aset
                                                        </p>
                                                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                                            <StatusBadge
                                                                status={
                                                                    asset.previousStatus
                                                                }
                                                                className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                                                            />
                                                            <span
                                                                aria-hidden="true"
                                                                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-neutral-100 text-xs font-bold text-neutral-500"
                                                            >
                                                                →
                                                            </span>
                                                            <StatusBadge
                                                                status={
                                                                    asset.status
                                                                }
                                                                className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                                                            />
                                                        </div>
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    </>
                                ) : (
                                    <div className="flex min-h-28 flex-col justify-center">
                                        <p className="text-sm font-semibold text-neutral-800">
                                            Hasil pemindaian
                                        </p>
                                        <p className="mt-1 text-xs leading-5 text-neutral-500">
                                            Nama aset dan perubahan status akan
                                            muncul di sini setelah QR berhasil
                                            diproses.
                                        </p>
                                    </div>
                                )}
                            </section>
                        </div>
                    </div>
                </section>

                <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-neutral-900">
                                Formulir Siap Dipindai
                            </h2>
                            <p className="mt-1 text-sm text-neutral-500">
                                Daftar pengajuan yang sudah siap diproses
                                melalui QR.
                            </p>
                        </div>
                    </div>

                        <div className="overflow-x-auto">
                            {readyBorrowingsError ? (
                                <p
                                    role="alert"
                                    className="p-4 text-sm text-red-700"
                                >
                                    {readyBorrowingsError}
                                </p>
                            ) : readyBorrowingsLoading ? (
                                <p
                                    role="status"
                                    className="p-4 text-sm text-neutral-500"
                                >
                                    Memuat formulir siap dipindai...
                                </p>
                            ) : readyBorrowings.length === 0 ? (
                                <p
                                    role="status"
                                    className="p-4 text-sm text-neutral-500"
                                >
                                    Belum ada formulir yang siap dipindai.
                                </p>
                            ) : (
                                <>
                                {viewMode === 'table' ? (
                                <table className="w-full min-w-[900px] text-left text-sm">
                                    <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-neutral-500">
                                        <tr>
                                            <th className="px-4 py-3 font-semibold">
                                                Formulir
                                            </th>
                                            <th className="px-4 py-3 font-semibold">
                                                Peminjam
                                            </th>
                                            <th className="px-4 py-3 font-semibold">
                                                Aset siap diproses
                                            </th>
                                            <th className="px-4 py-3 font-semibold">
                                                Periode
                                            </th>
                                            <th className="px-4 py-3 font-semibold">
                                                Tahap
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-neutral-100">
                                        {readyBorrowings.map((borrowing) => (
                                            <tr
                                                key={borrowing.id}
                                                className="align-top text-neutral-700"
                                            >
                                                <td className="px-4 py-3">
                                                    <p className="font-semibold text-neutral-900">
                                                        {borrowing.code}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3">
                                                    {borrowing.borrower}
                                                </td>
                                                <td className="max-w-md px-4 py-3">
                                                    <ul className="space-y-1">
                                                        {borrowing.assets.map(
                                                            (asset) => (
                                                                <li
                                                                    key={`${asset.id}:${asset.unitCodes?.join(',') ?? ''}`}
                                                                >
                                                                    <span className="font-medium text-neutral-900">
                                                                        {
                                                                            asset.name
                                                                        }
                                                                    </span>
                                                                    <span className="text-neutral-500">
                                                                        {' '}
                                                                        ({asset.code}
                                                                        {' · '}
                                                                        {
                                                                            asset.quantity
                                                                        }{' '}
                                                                        {asset.unit || 'unit'}
                                                                        )
                                                                    </span>
                                                                    {asset.unitCodes?.length ? (
                                                                        <span className="block text-xs text-neutral-500">
                                                                            QR:{' '}
                                                                            {asset.unitCodes.join(
                                                                                ', ',
                                                                            )}
                                                                        </span>
                                                                    ) : null}
                                                                </li>
                                                            ),
                                                        )}
                                                    </ul>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-xs">
                                                    {formatDate(
                                                        borrowing.borrowDate,
                                                    )}
                                                    <span className="mx-1 text-neutral-400">
                                                        –
                                                    </span>
                                                    {formatDate(
                                                        borrowing.returnDate,
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className="inline-flex whitespace-nowrap rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700">
                                                        {borrowing.action ===
                                                        'pickup'
                                                            ? 'Penyerahan'
                                                            : 'Pengembalian'}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                ) : (
                                    <div className="grid gap-5 p-5 sm:grid-cols-2 xl:grid-cols-3">
                                        {readyBorrowings.map((borrowing) => (
                                            <article
                                                key={borrowing.id}
                                                className="group relative overflow-hidden rounded-[22px] border border-neutral-200/90 bg-white shadow-[0_10px_30px_rgba(15,23,42,0.07)] transition duration-300 hover:-translate-y-1 hover:border-orange-300 hover:shadow-[0_18px_42px_rgba(249,115,22,0.16)]"
                                            >
                                                <div className="px-5 pt-5">
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div className="min-w-0">
                                                            <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-orange-600">
                                                                <span className="size-1.5 rounded-full bg-orange-500" />
                                                                Formulir siap dipindai
                                                            </p>
                                                            <p className="mt-2 truncate text-lg font-black tracking-tight text-neutral-950">
                                                                {borrowing.code}
                                                            </p>
                                                            <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                                                                Peminjam
                                                            </p>
                                                            <p className="mt-0.5 truncate text-xs font-medium text-neutral-600">
                                                                {borrowing.borrower}
                                                            </p>
                                                        </div>
                                                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1.5 text-[10px] font-bold text-orange-700 ring-1 ring-orange-200">
                                                            <span className="size-1.5 rounded-full bg-orange-500" />
                                                            {borrowing.action === 'pickup'
                                                                ? 'PENYERAHAN'
                                                                : 'PENGEMBALIAN'}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="px-5 py-4">
                                                    <div className="flex items-center justify-between gap-3">
                                                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                                                            Aset siap diproses
                                                        </p>
                                                        <span className="rounded-lg bg-neutral-100 px-2 py-1 text-[10px] font-bold text-neutral-600">
                                                            {borrowing.assets.length} aset
                                                        </span>
                                                    </div>
                                                    <ul className="mt-3 space-y-2.5">
                                                        {borrowing.assets.map((asset) => (
                                                            <li
                                                                key={`${asset.id}:${asset.unitCodes?.join(',') ?? ''}`}
                                                                className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 transition group-hover:border-orange-200"
                                                            >
                                                                <div className="flex items-start justify-between gap-3">
                                                                    <span className="min-w-0 truncate text-sm font-bold text-neutral-900">
                                                                        {asset.name}
                                                                    </span>
                                                                        <span className="shrink-0 rounded-md bg-orange-500 px-2 py-1 text-[10px] font-bold text-white">
                                                                            {asset.quantity} {asset.unit || 'unit'}
                                                                        </span>
                                                                </div>
                                                                    <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[11px] text-neutral-500">
                                                                        <span className="shrink-0 font-semibold uppercase tracking-wider">
                                                                            Kode aset
                                                                        </span>
                                                                        <span className="truncate">
                                                                            {asset.code}
                                                                        </span>
                                                                    </div>
                                                                {asset.unitCodes?.length ? (
                                                                        <div className="mt-2 rounded-md border border-neutral-200 bg-white px-2 py-1.5">
                                                                            <p className="text-[9px] font-bold uppercase tracking-wider text-neutral-400">
                                                                                QR unit
                                                                            </p>
                                                                            <p className="mt-0.5 truncate font-mono text-[10px] text-neutral-600">
                                                                                {asset.unitCodes.join(', ')}
                                                                            </p>
                                                                        </div>
                                                                ) : null}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                                <div className="mx-5 mb-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl bg-neutral-950 px-4 py-3 text-[10px] font-semibold text-[#fff]">
                                                    <div>
                                                        <p className="text-[9px] uppercase tracking-wider text-[#fff]/45">
                                                            Mulai
                                                        </p>
                                                        <p className="mt-0.5">{formatDate(borrowing.borrowDate)}</p>
                                                    </div>
                                                    <span className="flex size-7 items-center justify-center rounded-full bg-orange-500 text-xs">→</span>
                                                    <div className="text-right">
                                                        <p className="text-[9px] uppercase tracking-wider text-[#fff]/45">
                                                            Selesai
                                                        </p>
                                                        <p className="mt-0.5">{formatDate(borrowing.returnDate)}</p>
                                                    </div>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                )}
                                </>
                            )}
                        </div>
                </section>
            </div>
        </DashboardLayout>
    );
}
