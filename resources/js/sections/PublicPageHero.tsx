import Button from '../components/Button';
import HeroTypewriterTitle, {
    type HeroTypewriterMessage,
} from '../components/HeroTypewriterTitle';
import Icon, { type IconName } from '../components/Icon';
import LandingSectionBadge from '../components/LandingSectionBadge';

type PublicHeroPage = 'catalog' | 'articles' | 'contact';

const pageContent: Record<
    PublicHeroPage,
    {
        badge: string;
        title: string;
        highlight: string;
        messages: HeroTypewriterMessage[];
        description: string;
        primaryHref: string;
        primaryLabel: string;
        secondaryHref: string;
        secondaryLabel: string;
        secondaryIcon?: IconName;
        points: string[];
    }
> = {
    catalog: {
        badge: 'Katalog Aset',
        title: 'Temukan fasilitas yang',
        highlight: 'sesuai kebutuhan.',
        messages: [
            { prefix: 'Temukan fasilitas yang ', highlight: 'sesuai kebutuhan.' },
            { prefix: 'Cek ketersediaan aset secara ', highlight: 'cepat & akurat.' },
            { prefix: 'Jelajahi barang dan ruangan ', highlight: 'dalam satu katalog.' },
            { prefix: 'Pilih fasilitas terbaik untuk ', highlight: 'kegiatan Anda.' },
        ],
        description:
            'Jelajahi aset berdasarkan nama, kategori, lokasi, dan status ketersediaannya sebelum mengajukan peminjaman.',
        primaryHref: '#aset',
        primaryLabel: 'Lihat daftar aset',
        secondaryHref: '/dashboard/peminjaman?openForm=1',
        secondaryLabel: 'Ajukan peminjaman',
        secondaryIcon: 'calendar',
        points: ['Informasi aset', 'Lokasi dan kategori', 'Status ketersediaan'],
    },
    articles: {
        badge: 'Artikel dan Wawasan',
        title: 'Bekal informasi untuk',
        highlight: 'mengelola aset.',
        messages: [
            { prefix: 'Bekal informasi untuk ', highlight: 'mengelola aset.' },
            { prefix: 'Panduan praktis perawatan dan ', highlight: 'pemeliharaan.' },
            { prefix: 'Wawasan terbaru seputar ', highlight: 'fasilitas fakultas.' },
            { prefix: 'Tips cerdas agar inventaris ', highlight: 'selalu terjaga.' },
        ],
        description:
            'Temukan panduan praktis seputar inventaris, peminjaman, pemeliharaan, dan penggunaan fasilitas.',
        primaryHref: '#artikel',
        primaryLabel: 'Jelajahi artikel',
        secondaryHref: '/tentang#manual-book',
        secondaryLabel: 'Lihat Manual Book',
        secondaryIcon: 'book',
        points: ['Panduan praktis', 'Tips pengelolaan', 'Wawasan FAMS'],
    },
    contact: {
        badge: 'Kontak FAMS',
        title: 'Punya pertanyaan tentang',
        highlight: 'pengelolaan aset?',
        messages: [
            { prefix: 'Punya pertanyaan tentang ', highlight: 'pengelolaan aset?' },
            { prefix: 'Sampaikan kendala layanan ', highlight: 'dengan mudah.' },
            { prefix: 'Tim pengelola siap membantu ', highlight: 'kebutuhan Anda.' },
            { prefix: 'Kirim masukan untuk layanan ', highlight: 'lebih baik.' },
        ],
        description:
            'Sampaikan pertanyaan, kendala, atau masukan melalui formulir kontak. Informasi yang jelas membantu pengelola menindaklanjuti kebutuhan Anda.',
        primaryHref: '#kontak',
        primaryLabel: 'Kirim pertanyaan',
        secondaryHref: '/tentang#manual-book',
        secondaryLabel: 'Lihat Manual Book',
        secondaryIcon: 'book',
        points: ['Pertanyaan umum', 'Kendala layanan', 'Masukan pengguna'],
    },
};

function CatalogVisual() {
    const assets = [
        { name: 'Proyektor', detail: 'Ruang Multimedia', icon: 'box' as const },
        { name: 'Laptop', detail: 'Laboratorium', icon: 'hard-drive' as const },
        { name: 'Ruang Kelas', detail: 'Gedung Utama', icon: 'building-2' as const },
    ];

    return (
        <div
            aria-hidden="true"
            className="relative mx-auto w-full max-w-xl"
        >
            <div className="absolute -top-8 right-8 size-36 rounded-full border-[18px] border-orange-500/15" />
            <div className="absolute -bottom-8 left-4 size-28 rounded-full bg-primary-500/10 blur-2xl" />

            <div className="relative rounded-[2rem] border border-border-default bg-surface-primary p-4 shadow-[0_24px_70px_var(--palette-text-primary-alpha-12)] sm:p-6">
                <div className="flex items-center justify-between border-b border-border-default pb-4">
                    <div className="flex items-center gap-3">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-primary-500 text-white shadow-md shadow-primary-500/20">
                            <Icon name="layers" size={20} />
                        </span>
                        <div>
                            <p className="text-caption font-bold text-text-primary">
                                Katalog FAMS
                            </p>
                            <p className="mt-1 text-micro text-text-secondary">
                                Pilih fasilitas yang dibutuhkan
                            </p>
                        </div>
                    </div>
                    <span className="rounded-full border border-orange-500/20 bg-primary-500/10 px-3 py-1 text-micro font-semibold text-primary-600">
                        ASET
                    </span>
                </div>

                <div className="mt-4 flex items-center gap-3 rounded-xl border border-border-default bg-surface-subtle px-4 py-3 text-caption text-text-secondary">
                    <Icon name="search" size={16} />
                    Cari nama, kategori, atau lokasi
                </div>

                <div className="mt-4 space-y-3">
                    {assets.map((asset, index) => (
                        <div
                            key={asset.name}
                            className={`flex items-center gap-3 rounded-2xl border border-border-default bg-surface-primary p-3 shadow-sm ${
                                index === 1 ? 'sm:ml-8' : ''
                            }`}
                        >
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-500/10 text-primary-600">
                                <Icon name={asset.icon} size={20} />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="text-caption font-semibold text-text-primary">
                                    {asset.name}
                                </p>
                                <p className="mt-1 text-micro text-text-secondary">
                                    {asset.detail}
                                </p>
                            </div>
                            <span className="rounded-full bg-primary-500/10 px-2.5 py-1 text-[10px] font-semibold text-primary-700">
                                Tersedia
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

function ArticlesVisual() {
    return (
        <div
            aria-hidden="true"
            className="relative mx-auto w-full max-w-xl px-5 py-4 sm:px-8"
        >
            <div className="absolute top-1 right-2 h-52 w-4/5 rotate-6 rounded-[2rem] border border-border-default bg-surface-primary shadow-lg" />
            <div className="absolute bottom-1 left-2 h-48 w-4/5 -rotate-6 rounded-[2rem] border border-border-default bg-surface-primary shadow-lg" />

            <div className="relative overflow-hidden rounded-[2rem] border border-orange-500/20 bg-surface-primary p-6 shadow-[0_28px_70px_var(--palette-text-primary-alpha-16)] sm:p-8">
                <div className="absolute -top-12 -right-10 size-40 rounded-full bg-primary-500/10 blur-2xl" />
                <div className="relative flex items-center justify-between">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-500 text-white shadow-lg shadow-primary-500/20">
                        <Icon name="book" size={23} />
                    </span>
                    <span className="text-micro font-bold tracking-[0.2em] text-primary-600">
                        WAWASAN FAMS
                    </span>
                </div>

                <div className="relative mt-8">
                    <p className="text-micro font-semibold uppercase tracking-[0.18em] text-text-secondary">
                        Pengelolaan aset
                    </p>
                    <h2 className="mt-3 max-w-sm text-heading font-bold leading-tight text-text-primary sm:text-display-sm">
                        Panduan yang membantu setiap langkah.
                    </h2>
                    <div className="mt-6 space-y-3">
                        {[
                            'Kenali status dan kondisi aset',
                            'Ajukan peminjaman dengan tepat',
                            'Rawat fasilitas secara teratur',
                        ].map((item, index) => (
                            <div
                                key={item}
                                className="flex items-center gap-3 rounded-xl border border-border-default bg-surface-primary/80 px-3 py-3"
                            >
                                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-500/10 text-primary-600">
                                    <Icon
                                        name={index === 0 ? 'file-text' : index === 1 ? 'calendar' : 'wrench'}
                                        size={16}
                                    />
                                </span>
                                <span className="text-caption font-medium text-text-primary">
                                    {item}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

function ContactVisual() {
    return (
        <div
            aria-hidden="true"
            className="relative mx-auto w-full max-w-xl"
        >
            <div className="absolute -top-7 right-12 size-32 rounded-full bg-primary-500/10 blur-2xl" />
            <div className="relative rounded-[2rem] border border-border-default bg-surface-primary p-6 shadow-[0_24px_70px_var(--palette-text-primary-alpha-12)] sm:p-8">
                <div className="flex items-center gap-4">
                    <span className="flex size-14 items-center justify-center rounded-2xl bg-primary-500 text-white shadow-lg shadow-primary-500/20">
                        <Icon name="message" size={25} />
                    </span>
                    <div>
                        <p className="text-caption font-bold text-text-primary">
                            Kanal informasi FAMS
                        </p>
                        <p className="mt-1 text-micro text-text-secondary">
                            Untuk pertanyaan dan masukan
                        </p>
                    </div>
                </div>

                <div className="mt-8 space-y-4">
                    <div className="flex items-start gap-2.5">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border-default bg-surface-subtle text-text-secondary">
                            <Icon name="user" size={17} />
                        </span>
                        <div className="max-w-[85%] rounded-2xl rounded-tl-sm border border-border-default bg-surface-subtle p-4">
                            <p className="text-micro font-semibold text-primary-600">
                                Anda
                            </p>
                            <p className="mt-2 text-caption leading-6 text-text-primary">
                                Bagaimana cara menanyakan ketersediaan fasilitas?
                            </p>
                        </div>
                    </div>
                    <div className="flex items-start justify-end gap-2.5">
                        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-primary-500 p-4 text-white shadow-md shadow-primary-500/15">
                            <p className="text-micro font-semibold text-white/80">
                                Pengelola FAMS
                            </p>
                            <p className="mt-2 text-caption leading-6">
                                Kirim pertanyaan melalui formulir kontak di bawah.
                            </p>
                        </div>
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600 ring-1 ring-primary-200/80">
                            <Icon name="user" size={17} />
                        </span>
                    </div>
                </div>

                <div className="mt-6 flex items-center gap-2 border-t border-border-default pt-5 text-micro font-medium text-text-secondary">
                    <Icon name="shield-check" size={16} className="text-primary-600" />
                    Pesan diteruskan ke kanal pengelola
                </div>
            </div>
        </div>
    );
}

export default function PublicPageHero({
    page,
}: {
    page: PublicHeroPage;
}) {
    const content = pageContent[page];

    return (
        <section
            aria-labelledby={`${page}-hero-title`}
            className="landing-section relative overflow-hidden bg-[var(--palette-surface-subtle)] px-space-lg py-16 sm:py-24 lg:px-space-2xl lg:py-28"
        >
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-32 right-[4%] size-80 rounded-full border-[34px] border-primary-500/10"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-28 -left-24 size-80 rounded-full bg-primary-500/10 blur-3xl"
            />

            <div className="relative mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
                <div className="relative z-10">
                    <LandingSectionBadge
                        label={content.badge}
                        className="mb-6"
                    />
                    <h1
                        id={`${page}-hero-title`}
                        aria-label={`${content.title} ${content.highlight}`}
                        className="max-w-2xl text-display-md leading-[1.12] font-semibold tracking-tight text-text-primary sm:text-display-lg lg:text-display-xl"
                    >
                        <HeroTypewriterTitle messages={content.messages} />
                    </h1>
                    <p className="mt-6 max-w-xl text-body leading-8 text-text-secondary sm:text-subheading">
                        {content.description}
                    </p>

                    <div className="mt-8 flex flex-wrap gap-3">
                        <Button href={content.primaryHref}>
                            {content.primaryLabel}
                            <Icon name="arrow-right" size={16} />
                        </Button>
                        <Button
                            href={content.secondaryHref}
                            variant="secondary"
                        >
                            {content.secondaryIcon && (
                                <Icon name={content.secondaryIcon} size={16} />
                            )}
                            {content.secondaryLabel}
                        </Button>
                    </div>

                    <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-3">
                        {content.points.map((point) => (
                            <li
                                key={point}
                                className="inline-flex items-center gap-2 text-caption font-medium text-text-secondary"
                            >
                                <Icon
                                    name="check"
                                    size={15}
                                    className="text-primary-500"
                                />
                                {point}
                            </li>
                        ))}
                    </ul>
                </div>

                {page === 'catalog' ? (
                    <CatalogVisual />
                ) : page === 'articles' ? (
                    <ArticlesVisual />
                ) : (
                    <ContactVisual />
                )}
            </div>
        </section>
    );
}
