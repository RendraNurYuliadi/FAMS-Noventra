import { useEffect } from 'react';
import type { Asset } from '../data/landing';
import Icon from './Icon';
import ModalImageGallery from './ModalImageGallery';
import StatusBadge from './dashboard/StatusBadge';

type Props = {
    asset: Asset | null;
    onClose: () => void;
};

export default function AssetDetailModal({ asset, onClose }: Props) {
    useEffect(() => {
        if (!asset) return;

        const handleKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };

        document.addEventListener('keydown', handleKey);
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', handleKey);
            document.body.style.overflow = '';
        };
    }, [asset, onClose]);

    if (!asset) return null;

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-space-lg backdrop-blur-sm"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="asset-modal-title"
                className="mobile-standard-detail-dialog relative my-auto grid max-h-[92vh] w-full max-w-6xl grid-cols-1 overflow-x-hidden overflow-y-auto rounded-panel bg-white shadow-2xl lg:grid-cols-2"
            >
                <div className="min-w-0 bg-neutral-50 p-4 sm:p-6">
                    <ModalImageGallery
                        key={asset.code}
                        images={
                            asset.images?.length
                                ? asset.images
                                : asset.image
                                  ? [asset.image]
                                  : []
                        }
                        label="Foto aset"
                        altText={asset.name}
                    />
                    {asset.locationImages?.length ? (
                        <div className="mt-4">
                            <ModalImageGallery
                                images={asset.locationImages}
                                label="Foto lokasi penyimpanan"
                                altText={`Lokasi ${asset.location}`}
                            />
                        </div>
                    ) : null}
                </div>

                <div className="relative min-w-0 p-space-xl sm:p-space-2xl">
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup detail aset"
                        className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-pill bg-gray-100 text-gray-700 transition hover:bg-gray-200"
                    >
                        <Icon name="x" />
                    </button>
                    <p className="text-caption font-semibold tracking-[0.2em] text-gray-500 uppercase">
                        {asset.category} / {asset.code}
                    </p>

                    <h2
                        id="asset-modal-title"
                        className="mt-space-md text-heading font-semibold tracking-tight"
                    >
                        {asset.name}
                    </h2>

                    <p className="mt-space-lg text-body leading-7 text-gray-500">
                        {asset.description}
                    </p>

                    <details className="group mt-space-xl rounded-card border border-gray-200">
                        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-space-md px-space-lg py-space-md text-body font-semibold text-gray-800 [&::-webkit-details-marker]:hidden">
                            <span>
                                <span className="group-open:hidden">
                                    Lihat informasi aset
                                </span>
                                <span className="hidden group-open:inline">
                                    Sembunyikan informasi aset
                                </span>
                            </span>
                            <Icon
                                name="chevron-down"
                                size={17}
                                className="transition-transform group-open:rotate-180"
                            />
                        </summary>
                        <div className="grid gap-space-md border-t border-gray-200 p-space-lg sm:grid-cols-2">
                            {[
                                ['Lokasi', asset.location],
                                ['Jenis / tipe', asset.type],
                                ['Merek', asset.brand],
                                ['Model', asset.model],
                                ['Satuan', asset.unit],
                                ['Penanggung jawab', asset.responsiblePerson],
                                ['Jumlah unit', asset.quantity ? String(asset.quantity) : ''],
                                ['Tanggal perolehan', asset.acquisitionDate],
                                ['Harga perolehan', asset.price !== undefined ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(asset.price) : ''],
                                ['Sumber dana', asset.fundingSource],
                            ]
                                .filter(([, value]) => Boolean(value))
                                .map(([label, value]) => (
                                    <div key={label} className="rounded-card border border-gray-200 p-space-lg">
                                        <p className="text-caption text-gray-500">{label}</p>
                                        <p className="mt-space-sm break-words text-body font-medium">
                                            {value}
                                        </p>
                                    </div>
                                ))}
                            {asset.condition && (
                                <div className="rounded-card border border-gray-200 p-space-lg">
                                    <p className="text-caption text-gray-500">
                                        Kondisi Aset
                                    </p>
                                    <div className="mt-space-sm">
                                        <StatusBadge status={asset.condition} />
                                    </div>
                                </div>
                            )}
                            <div className="rounded-card border border-gray-200 p-space-lg">
                                <p className="text-caption text-gray-500">
                                    Status simulasi
                                </p>
                                <div className="mt-space-sm">
                                    <StatusBadge status={asset.status} />
                                </div>
                            </div>
                        </div>
                    </details>

                    <p className="mt-5 text-caption leading-6 text-gray-400">
                        Status ketersediaan dapat berubah mengikuti proses
                        peminjaman, pengembalian, dan pemeliharaan.
                    </p>

                </div>
            </section>
        </div>
    );
}
