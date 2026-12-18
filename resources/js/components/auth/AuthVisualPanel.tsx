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
            className={`relative hidden h-full min-h-0 overflow-hidden border-l border-neutral-100 bg-white text-neutral-900 lg:flex lg:flex-col lg:justify-between lg:gap-3.5 lg:p-7 xl:p-9 ${className}`}
        >
            {/* Hero image card */}
            <div className="relative flex min-h-0 flex-1 flex-col justify-end overflow-hidden rounded-2xl border border-neutral-200/80 bg-neutral-100 shadow-xs">
                <img
                    src={famsHeroImage.src}
                    alt="Fasilitas dan aset fakultas"
                    className="absolute inset-0 h-full w-full object-cover"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-[var(--palette-charcoal-950)]/85 via-[var(--palette-charcoal-950)]/25 to-transparent" />
                <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/15 to-transparent" />

                <div className="relative z-10 p-5 xl:p-6">
                    <h2 className="text-2xl leading-[1.18] font-bold tracking-tight text-white xl:text-[28px]">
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
                <div className="rounded-2xl border border-neutral-200/85 bg-neutral-50/60 p-3.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 text-white shadow-xs shadow-primary-500/20">
                        <Icon name="building" size={17} />
                    </div>

                    <p className="mt-2.5 text-xs font-bold text-neutral-900 xl:text-sm">
                        Manajemen Aset
                    </p>

                    <p className="mt-0.5 text-[11px] leading-4 text-neutral-500">
                        Data dan kondisi aset terorganisir.
                    </p>
                </div>

                <div className="rounded-2xl border border-neutral-200/85 bg-neutral-50/60 p-3.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-primary-600 text-white shadow-xs shadow-primary-500/20">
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
            <div className="relative z-10 flex shrink-0 items-center justify-between border-t border-neutral-100 pt-3">
                <div>
                    <p className="text-xs font-semibold text-neutral-800">
                        Satu sistem, kendali lebih baik.
                    </p>

                    <p className="mt-0.5 text-[10px] text-neutral-400">
                        Faculty Asset Management System
                    </p>
                </div>

                <span className="rounded-full bg-primary-500 px-3 py-1 text-[10px] font-bold tracking-[0.18em] text-white shadow-xs shadow-primary-500/20">
                    NOVENTRA
                </span>
            </div>
        </aside>
    );
}
