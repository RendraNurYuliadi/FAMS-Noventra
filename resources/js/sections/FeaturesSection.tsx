import Icon from '../components/Icon';
import LandingSectionBadge from '../components/LandingSectionBadge';

const features = [
    {
        icon: 'box' as const,
        title: 'Manajemen Aset',
        text: 'Kelola identitas, kategori, lokasi, foto, kondisi, dan riwayat aset.',
        number: '01',
        tag: 'INVENTORY',
    },
    {
        icon: 'calendar' as const,
        title: 'Peminjaman Terstruktur',
        text: 'Atur tujuan, jadwal, penanggung jawab, dan persetujuan peminjaman.',
        number: '02',
        tag: 'BORROWING',
    },
    {
        icon: 'check' as const,
        title: 'Pengembalian',
        text: 'Catat pengembalian dan verifikasi kondisi aset.',
        number: '03',
        tag: 'RETURN',
    },
    {
        icon: 'wrench' as const,
        title: 'Perawatan Aset',
        text: 'Catat pengaduan, tindak lanjut, dan riwayat maintenance.',
        number: '04',
        tag: 'MAINTENANCE',
    },
    {
        icon: 'chart' as const,
        title: 'Laporan Pengelolaan',
        text: 'Siapkan ringkasan aset, transaksi, keterlambatan, dan perawatan.',
        number: '05',
        tag: 'REPORTING',
    },
];

export default function FeaturesSection() {
    return (
        <section
            id="fitur"
            className="landing-section relative overflow-hidden bg-[var(--palette-surface-subtle)] px-space-lg py-space-section sm:py-space-section-lg lg:px-space-2xl"
        >
            <div className="mx-auto max-w-7xl">
                <div className="max-w-3xl">
                    <LandingSectionBadge label="Fitur" className="mb-5" />
                    <h2 className="text-3xl leading-tight font-bold tracking-tight text-[var(--palette-text-primary)] sm:text-4xl lg:text-5xl">
                        Dirancang mengikuti kebutuhan{' '}
                        <span className="text-[var(--palette-primary-500)]">
                            pengelolaan aset.
                        </span>
                    </h2>
                    <p className="mt-5 max-w-2xl text-sm leading-7 text-text-secondary sm:text-base">
                        Fungsi utama FAMS disusun berdasarkan alur kerja
                        pengelola dan peminjam, bukan sekadar kumpulan menu.
                    </p>
                </div>

                <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
                    {features.map((feature, index) => (
                        <article
                            key={feature.title}
                            className={`group relative flex min-h-[265px] flex-col justify-between overflow-hidden rounded-2xl border border-border-default bg-surface-primary p-7 text-text-primary transition-all duration-300 hover:-translate-y-1 hover:border-primary-500/40 hover:shadow-xl ${index < 3 ? 'lg:col-span-2' : 'lg:col-span-3'}`}
                        >
                            <div className="flex items-start justify-between">
                                <div
                                    className="flex h-14 w-14 items-center justify-center rounded-2xl border border-primary-500/15 bg-primary-500/10 text-primary-600"
                                >
                                    <Icon name={feature.icon} size={25} />
                                </div>

                                <span
                                    className="text-sm font-semibold tracking-widest text-primary-500"
                                >
                                    {feature.number}
                                </span>
                            </div>

                            <div className="relative z-10 mt-10">
                                <span className="text-[10px] font-bold tracking-[0.2em] text-primary-600">
                                    {feature.tag}
                                </span>

                                <h3 className="mt-2 text-xl font-bold tracking-tight">
                                    {feature.title}
                                </h3>

                                <p className="mt-3 max-w-sm text-sm leading-6 text-text-secondary">
                                    {feature.text}
                                </p>
                            </div>

                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -right-8 -bottom-12 h-40 w-40 rounded-full border-[22px] border-primary-500/10"
                            />
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
