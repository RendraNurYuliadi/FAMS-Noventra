import Icon from '../components/Icon';
import LandingSectionBadge from '../components/LandingSectionBadge';

const VIDEO_SRC = '/api/videos/alur-peminjaman';

export default function BorrowingVideoSection() {
    return (
        <section
            id="video-alur-peminjaman"
            className="landing-section relative overflow-hidden bg-white px-space-lg py-space-section sm:py-space-section-lg lg:px-space-2xl"
        >
            <div className="pointer-events-none absolute -top-32 -left-32 size-96 rounded-full bg-orange-200/40 blur-3xl" />

            <div className="relative mx-auto max-w-6xl">
                <div className="mx-auto max-w-2xl text-center">
                    <LandingSectionBadge
                        label="Video Panduan"
                        className="mb-4"
                    />
                    <h2 className="text-display-sm leading-tight font-semibold tracking-tight text-[var(--palette-text-primary)] sm:text-display-md lg:text-display-lg">
                        Alur Peminjaman Aset di{' '}
                        <span className="text-primary-500">FAMS.</span>
                    </h2>
                    <p className="mt-4 text-body leading-7 text-gray-600">
                        Tonton video singkat berikut untuk memahami langkah
                        pengajuan, persetujuan, pengambilan, hingga pengembalian
                        aset secara lebih jelas.
                    </p>
                </div>

                <div className="relative mx-auto mt-10 w-full overflow-hidden rounded-[1.75rem] border border-orange-200/80 bg-[var(--palette-surface-primary)] p-2.5 shadow-[0_24px_60px_var(--palette-charcoal-900-alpha-14)] sm:rounded-[2.25rem] sm:p-4">
                    <div className="overflow-hidden rounded-[1.25rem] border border-neutral-200/80 bg-black sm:rounded-[1.6rem]">
                        <video
                            src={VIDEO_SRC}
                            controls
                            playsInline
                            preload="metadata"
                            className="block aspect-video w-full object-contain"
                        >
                            Browser Anda tidak mendukung pemutaran video HTML5.
                        </video>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-2 pb-1">
                        <div className="flex items-center gap-2.5 text-caption font-medium text-neutral-600">
                            <span className="flex size-8 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                                <Icon name="info" size={16} />
                            </span>
                            <span>Video Alur Peminjaman FAMS</span>
                        </div>
                        <span className="rounded-full border border-orange-200/80 bg-orange-50 px-3 py-1 text-[11px] font-semibold text-primary-700">
                            MP4 · HD
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
}
