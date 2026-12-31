import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import Icon from '../Icon';
import { borrowingQrPayload } from '../../lib/borrowing-qr';

type Props = {
    borrowingId: string;
    borrowingCode: string;
};

const PNG_WIDTH = 1240;
const PNG_HEIGHT = 1754;

function roundedRect(
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
) {
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
}

function drawPolkaDots(
    context: CanvasRenderingContext2D,
    color: string,
    offsetY = 0,
    opacity = 0.18,
) {
    context.save();
    context.globalAlpha = opacity;
    context.fillStyle = color;
    for (let y = 38 + offsetY; y < PNG_HEIGHT; y += 54) {
        for (let x = 28 + ((Math.floor(y / 54) % 2) * 27); x < PNG_WIDTH; x += 54) {
            context.beginPath();
            context.arc(x, y, 4.5, 0, Math.PI * 2);
            context.fill();
        }
    }
    context.restore();
}

async function createQrArtwork(
    qrDataUrl: string,
    borrowingCode: string,
) {
    const canvas = document.createElement('canvas');
    canvas.width = PNG_WIDTH;
    canvas.height = PNG_HEIGHT;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas tidak tersedia.');

    const qrImage = new Image();
    qrImage.src = qrDataUrl;
    await qrImage.decode();

    context.fillStyle = '#fff7f1';
    context.fillRect(0, 0, PNG_WIDTH, PNG_HEIGHT);
    drawPolkaDots(context, '#f97316', 0, 0.22);

    context.fillStyle = '#fff7f1';
    context.fillRect(0, 1220, PNG_WIDTH, PNG_HEIGHT - 1220);
    drawPolkaDots(context, '#f97316', 1080, 0.24);

    context.strokeStyle = '#f97316';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(82, 1190);
    context.lineTo(1158, 1190);
    context.stroke();

    context.fillStyle = '#f97316';
    context.beginPath();
    context.arc(1080, 1190, 16, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = '#f97316';
    roundedRect(context, 82, 76, 96, 96, 18);
    context.fill();
    context.fillStyle = '#ffffff';
    context.font = '900 42px Arial, sans-serif';
    context.fillText('F', 111, 140);
    context.fillStyle = '#09090b';
    context.font = '900 54px Arial, sans-serif';
    context.fillText('FAMS', 205, 142);
    context.font = '600 22px Arial, sans-serif';
    context.fillText('Faculty Asset Management System', 205, 178);

    context.save();
    context.translate(1050, 80);
    context.rotate(-0.08);
    context.fillStyle = '#f97316';
    roundedRect(context, -72, -32, 144, 64, 16);
    context.fill();
    context.fillStyle = '#ffffff';
    context.font = '900 28px Arial, sans-serif';
    context.textAlign = 'center';
    context.fillText('QR', 0, 10);
    context.restore();
    context.textAlign = 'left';

    context.fillStyle = '#09090b';
    context.font = '900 68px Arial, sans-serif';
    context.fillText('QR', 82, 330);
    context.fillStyle = '#f97316';
    context.font = '900 68px Arial, sans-serif';
    context.fillText('Peminjaman', 205, 330);
    context.fillStyle = '#09090b';
    context.font = '700 30px Arial, sans-serif';
    context.fillText('Serah terima aset yang aman dan terverifikasi.', 82, 370);

    context.fillStyle = '#ffffff';
    context.shadowColor = 'rgba(15,23,42,0.18)';
    context.shadowBlur = 28;
    context.shadowOffsetY = 14;
    roundedRect(context, 170, 520, 900, 900, 34);
    context.fill();
    context.shadowColor = 'transparent';

    context.fillStyle = '#fff';
    roundedRect(context, 310, 585, 620, 620, 18);
    context.fill();
    context.drawImage(qrImage, 340, 615, 560, 560);

    context.fillStyle = '#09090b';
    context.textAlign = 'center';
    context.font = '900 42px Arial, sans-serif';
    context.fillText(borrowingCode, PNG_WIDTH / 2, 1305);
    context.fillStyle = '#f97316';
    context.font = '900 24px Arial, sans-serif';
    context.fillText('PINDAI MELALUI MENU PROSES QR PEMINJAMAN', PNG_WIDTH / 2, 1360);

    context.fillStyle = '#09090b';
    context.font = '700 24px Arial, sans-serif';
    context.fillText('Cepat, aman, dan terverifikasi', PNG_WIDTH / 2, 1575);
    context.font = '500 18px Arial, sans-serif';
    context.fillStyle = '#525252';
    context.fillText('fams-noventra.vercel.app', PNG_WIDTH / 2, 1618);
    context.textAlign = 'left';
    return canvas.toDataURL('image/png');
}

export default function BorrowingQrCode({
    borrowingId,
    borrowingCode,
}: Props) {
    const [dataUrl, setDataUrl] = useState('');
    const [error, setError] = useState('');
    const [actionError, setActionError] = useState('');
    const [open, setOpen] = useState(false);

    useEffect(() => {
        let active = true;
        setDataUrl('');
        setError('');

        QRCode.toDataURL(borrowingQrPayload(borrowingId), {
            width: 480,
            margin: 3,
            errorCorrectionLevel: 'M',
            color: { dark: '#111827', light: '#ffffff' },
        })
            .then((value) => {
                if (active) setDataUrl(value);
            })
            .catch(() => {
                if (active) setError('QR peminjaman tidak dapat dibuat.');
            });

        return () => {
            active = false;
        };
    }, [borrowingId]);

    async function downloadPng() {
        if (!dataUrl) return;
        setActionError('');
        try {
            const artwork = await createQrArtwork(dataUrl, borrowingCode);
            const anchor = document.createElement('a');
            const fileCode = borrowingCode.replace(/[^a-zA-Z0-9_-]/g, '-');
            anchor.href = artwork;
            anchor.download = `FAMS-QR-Peminjaman-${fileCode}.png`;
            document.body.append(anchor);
            anchor.click();
            anchor.remove();
        } catch {
            setActionError('Desain QR peminjaman gagal dibuat.');
        }
    }

    function printPdf() {
        if (!dataUrl) return;
        setActionError('');
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            setActionError(
                'Izinkan pop-up untuk mencetak atau menyimpan QR sebagai PDF.',
            );
            return;
        }

        printWindow.opener = null;
        const printDocument = printWindow.document;
        printDocument.title = `QR Peminjaman ${borrowingCode}`;
        const style = printDocument.createElement('style');
        style.textContent = `
            @page { size: A4 portrait; margin: 0; }
            * { box-sizing: border-box; }
            html, body { width: 210mm; height: 297mm; margin: 0; overflow: hidden; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
            body { color: #09090b; font-family: Poppins, Arial, sans-serif; background: #fff7f1; }
            main { position: relative; width: 210mm; height: 297mm; overflow: hidden; background: #fff7f1; text-align: center; }
            main::before { content: ''; position: absolute; inset: 0; opacity: .18; background-image: radial-gradient(#f97316 1.2mm, transparent 1.2mm); background-size: 9mm 9mm; }
            .dark-band { position: absolute; left: 0; right: 0; bottom: 0; height: 91mm; background: #fff7f1; }
            .dark-band::before { content: ''; position: absolute; inset: 0; opacity: .24; background-image: radial-gradient(#f97316 1.2mm, transparent 1.2mm); background-size: 9mm 9mm; }
            .orange-slant { position: absolute; left: 14mm; right: 14mm; bottom: 84mm; height: 1mm; background: #f97316; }
            .brand { position: absolute; top: 14mm; left: 14mm; z-index: 2; display: flex; align-items: center; gap: 4mm; text-align: left; }
            .brand-mark { width: 16mm; height: 16mm; border-radius: 3mm; display: flex; align-items: center; justify-content: center; background: #f97316; color: #fff; font-size: 7mm; font-weight: 900; }
            .brand strong { display: block; font-size: 9mm; line-height: 1; }
            .brand span { display: block; margin-top: 1.5mm; font-size: 3mm; font-weight: 700; color: #525252; }
            .title { position: absolute; top: 49mm; left: 14mm; z-index: 2; text-align: left; }
            .title h1 { margin: 0; display: flex; align-items: baseline; gap: 3mm; font-size: 11mm; line-height: 1; white-space: nowrap; }
            .title h1 span { color: #f97316; }
            .title p { margin: 2mm 0 0; font-size: 4mm; font-weight: 700; }
            .card { position: absolute; top: 95mm; left: 30mm; width: 150mm; height: 115mm; z-index: 3; border-radius: 7mm; background: #fff; box-shadow: 0 5mm 10mm rgba(15,23,42,.18); display: flex; flex-direction: column; align-items: center; justify-content: flex-start; }
            .qr-shell { display: flex; align-items: center; justify-content: center; width: 82mm; height: 82mm; margin-top: 5mm; padding: 4mm; border-radius: 4mm; background: #fff; }
            .qr-shell img { width: 74mm; height: 74mm; object-fit: contain; }
            .code { position: absolute; left: 0; right: 0; bottom: 5mm; margin: 0; font-size: 6.5mm; font-weight: 900; }
            .hint { position: absolute; z-index: 4; left: 0; right: 0; bottom: 29mm; color: #f97316; font-size: 3.5mm; font-weight: 900; letter-spacing: .08em; }
            .footer { position: absolute; z-index: 4; left: 14mm; right: 14mm; bottom: 15mm; color: #09090b; }
            .footer strong { display: block; font-size: 4.2mm; }
            .footer span { display: inline-block; margin-top: 3mm; padding: 3mm 12mm; border-radius: 99mm; background: #f97316; color: #fff; font-size: 3.6mm; font-weight: 800; }
        `;
        printDocument.head.append(style);

        const main = printDocument.createElement('main');
        const darkBand = printDocument.createElement('div');
        darkBand.className = 'dark-band';
        const orangeSlant = printDocument.createElement('div');
        orangeSlant.className = 'orange-slant';
        const brand = printDocument.createElement('div');
        brand.className = 'brand';
        const brandName = printDocument.createElement('strong');
        brandName.textContent = 'FAMS.';
        const brandCaption = printDocument.createElement('span');
        brandCaption.textContent = 'FACULTY ASSET MANAGEMENT SYSTEM';
        brand.append(brandName, brandCaption);
        const title = printDocument.createElement('div');
        title.className = 'title';
        const heading = printDocument.createElement('h1');
        heading.append('QR');
        const headingAccent = printDocument.createElement('span');
        headingAccent.textContent = 'Peminjaman';
        heading.append(headingAccent);
        const subtitle = printDocument.createElement('p');
        subtitle.textContent = 'Serah terima aset yang aman dan terverifikasi';
        title.append(heading, subtitle);
        const card = printDocument.createElement('div');
        card.className = 'card';
        const qrShell = printDocument.createElement('div');
        qrShell.className = 'qr-shell';
        const image = printDocument.createElement('img');
        image.src = dataUrl;
        image.alt = `QR peminjaman ${borrowingCode}`;
        qrShell.append(image);
        const code = printDocument.createElement('p');
        code.className = 'code';
        code.textContent = borrowingCode;
        const hint = printDocument.createElement('p');
        hint.className = 'hint';
        hint.textContent = 'PINDAI MELALUI MENU PROSES QR PEMINJAMAN';
        card.append(qrShell, code);
        const footer = printDocument.createElement('div');
        footer.className = 'footer';
        const footerText = printDocument.createElement('strong');
        footerText.textContent = 'Cepat, aman, dan terverifikasi';
        const footerBadge = printDocument.createElement('span');
        footerBadge.textContent = 'FAMS • FAST • SECURE • VERIFIED';
        footer.append(footerText, footerBadge);
        main.append(darkBand, orangeSlant, brand, title, card, hint, footer);
        printDocument.body.replaceChildren(main);

        image.onload = () => {
            printWindow.addEventListener(
                'afterprint',
                () => printWindow.close(),
                { once: true },
            );
            printWindow.focus();
            printWindow.print();
        };
        image.onerror = () => {
            setActionError('QR peminjaman gagal disiapkan untuk dicetak.');
            printWindow.close();
        };
    }

    return (
        <>
            <button
                type="button"
                onClick={() => {
                    setActionError('');
                    setOpen(true);
                }}
                aria-label={`Tampilkan QR peminjaman ${borrowingCode}`}
                title={error || `Tampilkan QR ${borrowingCode}`}
                className="borrowing-qr-trigger inline-flex size-12 shrink-0 items-center justify-center rounded-lg border border-primary-200 bg-primary-50 p-1 transition hover:border-primary-300 hover:bg-primary-100"
            >
                {dataUrl ? (
                    <img
                        src={dataUrl}
                        alt=""
                        className="size-10 aspect-square shrink-0 rounded border border-neutral-200 bg-white p-0.5 object-contain"
                    />
                ) : (
                    <Icon name="qr-code" size={20} />
                )}
            </button>

            {open &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[160] flex items-center justify-center bg-neutral-950/55 p-4 backdrop-blur-sm"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setOpen(false);
                            }
                        }}
                    >
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby={`borrowing-qr-title-${borrowingId}`}
                            className="w-full max-w-md overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
                        >
                            <div className="flex items-start justify-between gap-4 border-b border-neutral-100 p-5">
                                <div>
                                    <h2
                                        id={`borrowing-qr-title-${borrowingId}`}
                                        className="text-base font-bold text-neutral-900"
                                    >
                                        QR Peminjaman
                                    </h2>
                                    <p className="mt-1 text-xs text-neutral-500">
                                        {borrowingCode}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    aria-label="Tutup QR peminjaman"
                                    className="flex size-9 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                                >
                                    <Icon name="close" size={17} />
                                </button>
                            </div>
                            <div className="space-y-3 p-5 text-center">
                                {dataUrl ? (
                                    <img
                                        src={dataUrl}
                                        alt={`QR peminjaman ${borrowingCode}`}
                                        className="mx-auto size-80 max-w-full rounded-xl border border-neutral-200 bg-white p-3"
                                    />
                                ) : error ? (
                                    <p
                                        role="alert"
                                        className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                                    >
                                        {error}
                                    </p>
                                ) : (
                                    <p className="rounded-lg bg-neutral-50 p-8 text-sm text-neutral-500">
                                        Membuat QR peminjaman...
                                    </p>
                                )}
                                <p className="text-xs leading-5 text-neutral-600">
                                    Tunjukkan QR ini pada menu Proses QR
                                    Peminjaman.
                                    QR yang sama digunakan untuk penyerahan
                                    setelah disetujui dan pengembalian setelah
                                    diajukan serta diperiksa.
                                </p>
                                {actionError && (
                                    <p
                                        role="alert"
                                        className="text-left text-xs text-red-700"
                                    >
                                        {actionError}
                                    </p>
                                )}
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={printPdf}
                                        disabled={!dataUrl}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-500 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <Icon name="file-text" size={15} />
                                        Cetak PDF
                                    </button>
                                    <button
                                        type="button"
                                        onClick={downloadPng}
                                        disabled={!dataUrl}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <Icon name="download" size={15} />
                                        Unduh PNG
                                    </button>
                                </div>
                            </div>
                        </section>
                    </div>,
                    document.body,
                )}
        </>
    );
}
