import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import Icon from '../Icon';

const EMPTY_UNITS: { code: string; status: string }[] = [];

type Props = {
    code: string;
    units?: { code: string; status: string }[];
};

export default function AssetQrCode({ code, units = EMPTY_UNITS }: Props) {
    const [dataUrl, setDataUrl] = useState('');
    const [unitDataUrls, setUnitDataUrls] = useState<
        { code: string; status: string; dataUrl: string }[]
    >([]);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        const options = {
            width: 320,
            margin: 2,
            color: { dark: '#111111', light: '#ffffff' },
        };
        const baseUrl = window.location.origin;
        Promise.all([
            QRCode.toDataURL(
                `${baseUrl}/aset/${encodeURIComponent(code)}`,
                options,
            ),
            ...units.map((unit) =>
                QRCode.toDataURL(
                    `${baseUrl}/aset/${encodeURIComponent(unit.code)}`,
                    options,
                ),
            ),
        ])
            .then(([assetQr, ...unitQrs]) => {
                if (!active) return;
                setDataUrl(assetQr);
                setUnitDataUrls(
                    units.map((unit, index) => ({
                        ...unit,
                        dataUrl: unitQrs[index],
                    })),
                );
            })
            .catch(() => {
                if (active) setError('QR aset tidak dapat dibuat.');
            });

        return () => {
            active = false;
        };
    }, [code, units]);

    function printQr() {
        if (!dataUrl) return;
        const printWindow = window.open('', '_blank');
        if (!printWindow) return;
        printWindow.opener = null;
        printWindow.document.write(`
            <!doctype html>
            <html>
                <head>
                    <title>QR ${code}</title>
                    <style>
                        body { margin: 0; display: grid; place-items: center; min-height: 100vh; font-family: 'Poppins', sans-serif; color: var(--palette-text-primary); }
                        main { text-align: center; }
                        img { width: 280px; height: 280px; border: 1px solid var(--palette-neutral-300); padding: 16px; }
                        h1 { margin: 18px 0 6px; font-size: 20px; }
                        p { margin: 0; font-size: 12px; color: var(--palette-neutral-600); }
                    </style>
                </head>
                <body>
                    <main>
                        <img src="${dataUrl}" alt="QR aset ${code}" />
                        <h1>${code}</h1>
                        <p>Faculty Asset Management System</p>
                    </main>
                    <script>window.onload = () => { window.print(); window.close(); };</script>
                </body>
            </html>
        `);
        printWindow.document.close();
    }

    return (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <p className="text-xs font-semibold text-neutral-900">
                        QR Aset
                    </p>
                    <p className="mt-1 text-[10px] text-neutral-500">
                        Scan untuk membuka detail aset publik.
                    </p>
                </div>
                <button
                    type="button"
                    disabled={!dataUrl}
                    onClick={printQr}
                    className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-50"
                >
                    <Icon name="image" size={14} />
                    Cetak QR
                </button>
            </div>
            <div className="mt-4 flex justify-center rounded-xl border border-neutral-200 bg-white p-3">
                {dataUrl ? (
                    <img
                        src={dataUrl}
                        alt={`QR aset ${code}`}
                        className="h-40 w-40"
                    />
                ) : (
                    <p className="py-16 text-xs text-neutral-500">
                        {error || 'Membuat QR aset...'}
                    </p>
                )}
            </div>
            {unitDataUrls.length > 0 && (
                <div className="mt-5">
                    <p className="text-xs font-semibold text-neutral-900">
                        QR per unit ({unitDataUrls.length})
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {unitDataUrls.map((unit) => (
                            <div
                                key={unit.code}
                                className="rounded-lg border border-neutral-200 bg-white p-3 text-center"
                            >
                                <img
                                    src={unit.dataUrl}
                                    alt={`QR unit ${unit.code}`}
                                    className="mx-auto size-28"
                                />
                                <p className="mt-2 break-all text-[10px] font-semibold text-neutral-800">
                                    {unit.code}
                                </p>
                                <p className="mt-1 text-[10px] text-neutral-500">
                                    {unit.status}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
