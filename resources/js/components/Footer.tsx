import Icon from './Icon';
import EmailSubscriptionSection from '../sections/EmailSubscriptionSection';
import famsLogo from '../../images/fams-logo.png';

const groups = [
    {
        title: 'Jelajahi',
        links: [
            { label: 'Beranda', href: '/#beranda' },
            { label: 'Tentang', href: '/tentang' },
            { label: 'Katalog Aset', href: '/katalog' },
            { label: 'Artikel', href: '/artikel' },
            { label: 'Kontak', href: '/kontak' },
            { label: 'Kebijakan Privasi', href: '/privacy' },
        ],
    },
];

export default function Footer() {
    return (
        <footer className="relative overflow-hidden bg-[var(--palette-surface-subtle)] px-3 pt-6 pb-4 text-neutral-900 sm:px-6 sm:pt-8 sm:pb-6 lg:px-8 lg:pt-10 lg:pb-8">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-50"
                style={{
                    backgroundImage:
                        'radial-gradient(var(--palette-primary-300) 0.85px, transparent 0.85px)',
                    backgroundSize: '24px 24px',
                }}
            />
            <div className="relative z-10 mx-auto max-w-7xl overflow-hidden rounded-3xl border border-neutral-200/80 bg-white/95 px-6 pt-10 pb-8 shadow-[0_12px_40px_var(--palette-slate-900-alpha-08)] backdrop-blur-md sm:px-10 sm:pt-12 sm:pb-10 lg:px-12 lg:pt-14 lg:pb-10">
                <div className="mb-12">
                    <EmailSubscriptionSection />
                </div>

                <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_1fr] lg:gap-10">
                    {/* BRAND */}
                    <div>
                        <a
                            href="/#beranda"
                            className="inline-flex items-center gap-3"
                        >
                            <img
                                src={famsLogo.src}
                                alt=""
                                className="h-11 w-11 scale-[1.5] object-contain"
                            />

                            <span className="text-card-title font-bold tracking-tight text-neutral-900">
                                FAMS<span className="text-primary-500">.</span>
                            </span>
                        </a>

                        <p className="mt-5 max-w-sm text-body leading-7 text-neutral-500">
                            Faculty Asset Management System. Rancangan sistem
                            pengelolaan aset dan fasilitas fakultas yang
                            terstruktur dan terintegrasi.
                        </p>

                        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-orange-200/80 bg-primary-50/70 px-4 py-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary-500" />
                            <p className="text-caption font-medium text-primary-700">
                                Kelompok Noventra · Informatika 5A
                            </p>
                        </div>
                    </div>

                    {/* NAVIGATION GROUPS */}
                    {groups.map((group) => (
                        <div key={group.title}>
                            <h3 className="text-body font-bold text-neutral-900">
                                {group.title}
                            </h3>

                            <div className="mt-3 h-0.5 w-8 rounded-full bg-primary-500" />

                            <ul className="mt-6 space-y-4">
                                {group.links.map((link) => (
                                    <li key={link.href}>
                                        <a
                                            href={link.href}
                                            className="group inline-flex items-center gap-2 text-body text-neutral-500 transition hover:text-primary-600"
                                        >
                                            <span className="h-1 w-1 rounded-full bg-neutral-300 transition group-hover:bg-primary-500" />
                                            {link.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}

                    {/* CONTACT INFORMATION */}
                    <div>
                        <h3 className="text-body font-bold text-neutral-900">
                            Informasi Kontak
                        </h3>

                        <div className="mt-3 h-0.5 w-8 rounded-full bg-primary-500" />

                        <div className="mt-6 space-y-5">
                            <div className="flex items-start gap-3">
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary-100 bg-primary-50 text-primary-600">
                                    <Icon name="building" size={17} />
                                </span>

                                <p className="pt-1 text-body leading-6 text-neutral-500">
                                    Faculty Asset Management System
                                </p>
                            </div>

                            <div className="flex items-start gap-3">
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary-100 bg-primary-50 text-primary-600">
                                    <Icon name="users" size={17} />
                                </span>

                                <p className="pt-1 text-body leading-6 text-neutral-500">
                                    Kelompok Noventra
                                </p>
                            </div>

                            <div className="flex items-start gap-3">
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary-100 bg-primary-50 text-primary-600">
                                    <Icon name="mail" size={17} />
                                </span>

                                <p className="pt-1 text-body leading-6 text-neutral-500">
                                    Kontak resmi belum ditambahkan
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* BOTTOM FOOTER */}
                <div className="mt-12 flex flex-col gap-5 border-t border-neutral-100 pt-7 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-caption leading-6 text-neutral-400">
                        © {new Date().getFullYear()} FAMS
                        <span className="mx-2 text-primary-500">•</span>
                        Kelompok Noventra.
                    </p>

                    <a
                        href="/#beranda"
                        className="group inline-flex items-center gap-2 text-caption font-semibold text-neutral-500 transition hover:text-primary-600"
                    >
                        Kembali ke beranda
                        <span className="flex size-8 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-neutral-600 transition group-hover:border-primary-300 group-hover:bg-primary-500 group-hover:text-white">
                            <Icon name="arrow-up" size={14} />
                        </span>
                    </a>
                </div>
            </div>
        </footer>
    );
}
