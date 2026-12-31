import Button from '../components/Button';
import HeroTypewriterTitle, {
    type HeroTypewriterMessage,
} from '../components/HeroTypewriterTitle';
import Icon from '../components/Icon';
import aboutInventoryIllustration from '../../images/about-inventory-illustration.png';
import LandingSectionBadge from '../components/LandingSectionBadge';

const aboutHeroMessages: HeroTypewriterMessage[] = [
    { prefix: 'Pengelolaan aset lebih terarah dengan ', highlight: 'FAMS.' },
    { prefix: 'Inventaris fakultas tercatat dalam ', highlight: 'satu sistem.' },
    { prefix: 'Alur peminjaman dan pengembalian lebih ', highlight: 'terstruktur.' },
    { prefix: 'Pantau kondisi serta riwayat aset secara ', highlight: 'akurat.' },
];

export default function AssetFlowSection() {
    return (
        <section
            id="tentang"
            aria-labelledby="about-hero-title"
            className="landing-section relative overflow-hidden bg-[var(--palette-surface-subtle)] px-space-lg py-16 text-text-primary sm:py-24 lg:px-space-2xl lg:py-28"
        >
            <div className="pointer-events-none absolute -top-24 right-[8%] size-80 rounded-full border-[28px] border-primary-500/10" />
            <div className="pointer-events-none absolute -bottom-40 -left-32 size-96 rounded-full bg-primary-500/10 blur-3xl" />

            <div className="relative mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-20">
                <div className="relative z-10">
                    <LandingSectionBadge
                        label="Latar Belakang"
                        className="mb-6"
                    />
                    <h1
                        id="about-hero-title"
                        aria-label="Pengelolaan aset lebih terarah dengan FAMS."
                        className="max-w-2xl text-display-md leading-[1.12] font-semibold tracking-tight text-text-primary sm:text-display-lg lg:text-display-xl"
                    >
                        <HeroTypewriterTitle messages={aboutHeroMessages} />
                    </h1>

                    <p className="mt-6 max-w-xl text-body leading-8 text-text-secondary sm:text-subheading">
                        Informasi inventaris, lokasi, kondisi, ketersediaan,
                        dan riwayat transaksi yang tersebar dapat menyulitkan
                        pengelolaan aset. FAMS menyatukan pencatatan aset dengan
                        alur peminjaman, pengembalian, dan pemeliharaan dalam
                        satu sistem yang terstruktur.
                    </p>

                    <div className="mt-8 flex flex-wrap gap-3">
                        <Button href="#fitur">
                            Lihat fitur FAMS
                            <Icon name="arrow-right" size={16} />
                        </Button>
                        <Button href="#manual-book" variant="secondary">
                            <Icon name="book" size={16} />
                            Lihat Manual Book
                        </Button>
                    </div>

                    <div className="mt-10 grid max-w-xl grid-cols-3 gap-3 border-t border-border-default pt-6 sm:gap-6">
                        {[
                            { title: 'Inventaris', detail: 'Data terpusat' },
                            { title: 'Peminjaman', detail: 'Alur teratur' },
                            { title: 'Pemeliharaan', detail: 'Kondisi tercatat' },
                        ].map((item) => (
                            <div key={item.title}>
                                <p className="text-caption font-bold text-text-primary sm:text-body">
                                    {item.title}
                                </p>
                                <p className="mt-1 text-micro leading-5 text-text-secondary sm:text-caption">
                                    {item.detail}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
                    <div className="absolute -top-5 right-4 size-28 rounded-full bg-primary-500/15 blur-2xl sm:size-40" />
                    <div className="absolute -bottom-5 left-3 size-24 rounded-full border-[14px] border-primary-500/15 sm:size-32" />

                    <div className="relative overflow-hidden rounded-[1.7rem] border border-border-default bg-surface-primary p-2 shadow-[0_24px_70px_var(--palette-text-primary-alpha-12)] sm:rounded-[2rem] sm:p-3">
                        <div className="relative aspect-[4/3] overflow-hidden rounded-[1.3rem] bg-surface-subtle sm:rounded-[1.6rem]">
                            <img
                                src={aboutInventoryIllustration.src}
                                alt="Ilustrasi aset, pemindaian, dan pengelolaan fasilitas FAMS"
                                className="h-full w-full object-contain p-2 transition duration-700 hover:scale-[1.03] sm:p-4"
                            />
                            <div className="absolute top-4 left-4 flex items-center gap-2 rounded-xl border border-border-default bg-surface-primary/95 px-3 py-2 shadow-lg backdrop-blur-sm sm:top-5 sm:left-5">
                                <span className="flex size-8 items-center justify-center rounded-lg bg-primary-500 text-white">
                                    <Icon name="box" size={16} />
                                </span>
                                <span>
                                    <span className="block text-micro font-bold text-text-primary">
                                        Aset terdata
                                    </span>
                                    <span className="mt-0.5 block text-[10px] text-text-secondary">
                                        Tersusun dalam satu sistem
                                    </span>
                                </span>
                            </div>
                            <div className="absolute right-4 bottom-4 flex items-center gap-2 rounded-full bg-primary-500 px-3 py-2 text-[10px] font-semibold text-white shadow-lg shadow-primary-500/20 sm:right-5 sm:bottom-5 sm:text-micro">
                                <Icon name="check-circle" size={15} />
                                Status lebih mudah dipantau
                            </div>
                        </div>
                        <div className="flex items-center justify-between gap-3 px-3 py-3 sm:px-4">
                            <div>
                                <p className="text-micro font-semibold tracking-[0.18em] text-text-primary">
                                    FAMS · ASSET MANAGEMENT
                                </p>
                                <p className="mt-1 text-caption text-text-secondary">
                                    Inventaris, peminjaman, dan pemeliharaan
                                </p>
                            </div>
                            <span className="size-2 shrink-0 rounded-full bg-primary-500" />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
