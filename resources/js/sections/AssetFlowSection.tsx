import famsHeroImage from '../../images/fams-hero.jpg';
import LandingSectionBadge from '../components/LandingSectionBadge';

export default function AssetFlowSection() {
    return (
        <section className="landing-section relative overflow-hidden bg-white py-space-section text-neutral-900 md:py-space-section-xl">
            {/* Background Decoration */}
            <div className="pointer-events-none absolute top-20 -right-40 h-96 w-96 rounded-full bg-orange-100/70 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-primary-50/80 blur-3xl" />

            <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-space-xl lg:grid-cols-2 lg:gap-20">
                {/* LEFT: CONTENT */}
                <div>
                    <LandingSectionBadge className="mb-space-xl" />

                    <h2 className="max-w-xl text-display-md leading-[1.15] font-bold tracking-tight text-neutral-900 md:text-display-lg lg:text-display-xl">
                        Membangun pengelolaan aset
                        <span className="mt-space-sm block text-primary-500">
                            yang lebih terarah.
                        </span>
                    </h2>

                    <p className="mt-7 max-w-lg text-body leading-8 text-neutral-600 md:text-body">
                        FAMS menghadirkan sistem pengelolaan aset fakultas yang
                        terintegrasi. Mulai dari pendataan, peminjaman,
                        pengembalian, hingga pemeliharaan, seluruh proses
                        dirancang agar lebih terstruktur, transparan, dan
                        efisien.
                    </p>

                    <div className="mt-10 flex items-center gap-space-lg">
                        <div className="h-px w-12 bg-primary-500" />
                        <span className="text-micro font-medium tracking-[0.25em] text-neutral-400">
                            ONE SYSTEM. BETTER MANAGEMENT.
                        </span>
                    </div>
                </div>

                {/* RIGHT: IMAGE */}
                <div className="mx-auto w-full max-w-xl">
                    <div className="relative aspect-square overflow-hidden rounded-2xl border border-neutral-200/85 bg-neutral-100 shadow-[0_18px_45px_var(--palette-primary-500-alpha-12)] sm:rounded-3xl">
                        {/* Main Image */}
                        <img
                            src={famsHeroImage.src}
                            alt="Ilustrasi pengelolaan aset dan fasilitas FAMS"
                            className="absolute inset-0 h-full w-full object-cover object-center"
                        />

                        {/* Image Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/85" />

                        {/* Bottom Image Label */}
                        <div className="absolute right-0 bottom-0 left-0 z-10 p-6 sm:p-8">
                            <span className="text-micro font-semibold tracking-[0.22em] text-[var(--palette-primary-400)]">
                                FACULTY ASSET MANAGEMENT SYSTEM
                            </span>

                            <h3 className="mt-3 max-w-md text-heading leading-tight font-semibold text-white sm:text-display-sm">
                                Satu sistem untuk pengelolaan aset yang lebih
                                baik.
                            </h3>

                            <p className="mt-3 max-w-sm text-caption leading-6 text-white/75">
                                Mendukung pengelolaan fasilitas fakultas melalui
                                proses digital yang terstruktur.
                            </p>

                            <div className="mt-5 flex items-center gap-3">
                                <div className="h-[2px] w-9 bg-[var(--palette-primary-500)]" />
                                <span className="text-micro tracking-[0.2em] text-white/70">
                                    MANAGE SMARTER
                                </span>
                            </div>
                        </div>

                        {/* Orange Bottom Accent */}
                        <div className="absolute bottom-0 left-0 z-20 h-1 w-full bg-[var(--palette-primary-500)]" />
                    </div>

                    {/* Image Footer */}
                    <div className="mt-5 flex items-center justify-between px-1 text-micro tracking-[0.18em] text-gray-500">
                        <span>BUILDING BETTER FACILITIES</span>
                        <span>FAMS - 2026</span>
                    </div>
                </div>
            </div>
        </section>
    );
}
