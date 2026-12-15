import famsHeroImage from '../../../images/fams-hero.jpg';
import Icon from '../Icon';

type AuthVisualPanelProps = {
    className?: string;
};

export default function AuthVisualPanel({
    className = '',
}: AuthVisualPanelProps) {
    return (
        <aside
            className={`relative hidden h-full min-h-0 overflow-hidden border-l border-orange-100 bg-gradient-to-br from-[#FFFDFB] via-[#FFF4E8] to-[#FFE2C6] text-neutral-900 lg:flex lg:flex-col lg:justify-between lg:gap-3.5 lg:p-7 xl:p-9 ${className}`}
        >
            {/* Flowing luminous wave decoration */}
            <svg
                aria-hidden="true"
                viewBox="0 0 600 800"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
            >
                <defs>
                    <linearGradient
                        id="authPanelWaveA"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                    >
                        <stop offset="0%" stopColor="#FFF7ED" stopOpacity="0" />
                        <stop offset="55%" stopColor="#FDBA74" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#F97316" stopOpacity="0.26" />
                    </linearGradient>
                    <linearGradient
                        id="authPanelWaveB"
                        x1="100%"
                        y1="0%"
                        x2="0%"
                        y2="100%"
                    >
                        <stop offset="0%" stopColor="#FB923C" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="#FFEDD5" stopOpacity="0" />
                    </linearGradient>
                </defs>
                <path
                    d="M0,560 C180,470 380,620 600,480 L600,800 L0,800 Z"
                    fill="url(#authPanelWaveA)"
                />
                <path
                    d="M160,0 C280,140 440,80 600,220 L600,0 Z"
                    fill="url(#authPanelWaveB)"
                />
            </svg>

            {/* Hero image card */}
            <div className="relative flex min-h-0 flex-1 flex-col justify-end overflow-hidden rounded-2xl border border-white/90 bg-white shadow-[0_14px_36px_rgba(249,115,22,0.14)]">
                <img
                    src={famsHeroImage.src}
                    alt="Fasilitas dan aset fakultas"
                    className="absolute inset-0 h-full w-full object-cover"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-[#1C120B]/88 via-[#1C120B]/30 to-transparent" />
                <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/20 to-transparent" />

                <div className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/95 px-3.5 py-1.5 shadow-sm backdrop-blur-md">
                    <span className="size-2 rounded-full bg-primary-500" />
                    <span className="text-[10px] font-bold tracking-[0.16em] text-neutral-900">
                        NOVENTRA
                    </span>
                </div>

                <div className="relative z-10 p-5 xl:p-6">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-300/40 bg-primary-500/90 px-2.5 py-1 text-[9px] font-semibold tracking-[0.14em] text-white uppercase backdrop-blur-sm">
                        Smart Asset Platform
                    </span>

                    <h2 className="mt-2.5 text-2xl leading-[1.18] font-bold tracking-tight text-white xl:text-[28px]">
                        Kelola aset.{' '}
                        <span className="text-orange-300">Lebih mudah,</span>
                        <br />
                        lebih terorganisir.
                    </h2>

                    <p className="mt-2 max-w-[360px] text-xs leading-5 text-white/85">
                        Satu platform untuk memantau aset, mengelola peminjaman,
                        dan memastikan fasilitas fakultas selalu terkontrol.
                    </p>
                </div>
            </div>

            {/* Feature highlights */}
            <div className="relative z-10 grid shrink-0 grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white bg-white/95 p-3.5 shadow-[0_6px_20px_rgba(249,115,22,0.08)]">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 text-white shadow-xs shadow-primary-500/25">
                        <Icon name="building" size={17} />
                    </div>

                    <p className="mt-2.5 text-xs font-bold text-neutral-900 xl:text-sm">
                        Manajemen Aset
                    </p>

                    <p className="mt-0.5 text-[11px] leading-4 text-neutral-500">
                        Data dan kondisi aset terorganisir.
                    </p>
                </div>

                <div className="rounded-2xl border border-white bg-white/95 p-3.5 shadow-[0_6px_20px_rgba(249,115,22,0.08)]">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-primary-600 text-white shadow-xs shadow-primary-500/25">
                        <Icon name="clock" size={17} />
                    </div>

                    <p className="mt-2.5 text-xs font-bold text-neutral-900 xl:text-sm">
                        Peminjaman
                    </p>

                    <p className="mt-0.5 text-[11px] leading-4 text-neutral-500">
                        Proses pinjam &amp; kembali lebih praktis.
                    </p>
                </div>
            </div>

            {/* Footer */}
            <div className="relative z-10 flex shrink-0 items-center justify-between border-t border-orange-200/70 pt-3">
                <div>
                    <p className="text-xs font-semibold text-neutral-800">
                        Satu sistem, kendali lebih baik.
                    </p>

                    <p className="mt-0.5 text-[10px] text-neutral-500">
                        Faculty Asset Management System
                    </p>
                </div>

                <span className="rounded-full bg-primary-500 px-3 py-1 text-[10px] font-bold tracking-[0.18em] text-white shadow-xs shadow-primary-500/25">
                    FAMS.
                </span>
            </div>
        </aside>
    );
}
