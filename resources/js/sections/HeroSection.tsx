import { useEffect, useState } from 'react';
import Button from '../components/Button';
import Icon from '../components/Icon';
import LandingSectionBadge from '../components/LandingSectionBadge';
import famsHeroImage from '../../images/fams-hero.jpg';

const heroMessages = [
    'Kelola Aset Lebih Mudah.',
    'Inventaris Tersusun Rapi.',
    'Peminjaman Lebih Terorganisir.',
    'Pantau Kondisi Aset Berkala.',
    'Kelola Fasilitas Terintegrasi.',
    'Data Aset dalam Satu Sistem.',
];

const stats = [
    { value: '01', label: 'Data aset terpusat' },
    { value: '02', label: 'Peminjaman terorganisir' },
    { value: '03', label: 'Pemantauan kondisi' },
];

export default function HeroSection() {
    const [messageIndex, setMessageIndex] = useState(0);
    const [visibleCharacters, setVisibleCharacters] = useState(0);

    useEffect(() => {
        let typingTimer: number;
        let cycleTimer: number;
        let currentIndex = 0;

        const typeMessage = (index: number) => {
            setMessageIndex(index);
            setVisibleCharacters(0);

            let characterIndex = 0;

            typingTimer = window.setInterval(() => {
                characterIndex += 1;
                setVisibleCharacters(characterIndex);

                if (characterIndex >= heroMessages[index].length) {
                    window.clearInterval(typingTimer);
                }
            }, 55);

            cycleTimer = window.setTimeout(() => {
                window.clearInterval(typingTimer);
                currentIndex = (index + 1) % heroMessages.length;
                typeMessage(currentIndex);
            }, 5000);
        };

        typeMessage(currentIndex);

        return () => {
            window.clearInterval(typingTimer);
            window.clearTimeout(cycleTimer);
        };
    }, []);

    return (
        <section
            id="beranda"
            className="landing-section relative overflow-hidden bg-[var(--palette-surface-subtle)]"
        >
            {/* Background Decoration */}
            <div className="pointer-events-none absolute inset-0">
                <div className="absolute top-0 right-0 h-full w-[42%] bg-gradient-to-bl from-[var(--palette-surface-warm-highlight)] via-[var(--palette-surface-warm-bright)] to-transparent" />

                <div className="absolute top-20 right-[34%] h-24 w-24 rounded-full border-[18px] border-orange-200/70" />

                <div className="absolute bottom-10 left-10 h-28 w-28 rounded-full border border-orange-200/70" />

                <div
                    className="absolute inset-0 opacity-[0.06]"
                    style={{
                        backgroundImage:
                            'linear-gradient(var(--palette-primary-500) 1px, transparent 1px), linear-gradient(90deg, var(--palette-primary-500) 1px, transparent 1px)',
                        backgroundSize: '48px 48px',
                        maskImage:
                            'radial-gradient(ellipse at 30% 50%, black 0%, transparent 75%)',
                    }}
                />
            </div>

            <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-5 py-20 sm:py-28 lg:grid-cols-2 lg:gap-20 lg:px-space-2xl lg:py-32">
                {/* Left Content */}
                <div className="relative z-10">
                    <LandingSectionBadge className="mb-7" />

                    <h1
                        aria-label={heroMessages[messageIndex]}
                        className="max-w-2xl text-display-md leading-[1.15] font-semibold tracking-tight text-[var(--palette-text-primary)] sm:text-display-lg lg:text-display-xl"
                    >
                        <span className="block min-h-[3.45em] sm:min-h-[2.3em]">
                            <span aria-hidden="true">
                                {heroMessages[messageIndex].slice(
                                    0,
                                    visibleCharacters,
                                )}
                            </span>

                            <span
                                aria-hidden="true"
                                className="ml-space-xs inline-block h-[0.85em] translate-y-[0.08em] animate-pulse border-r-2 border-[var(--palette-primary-500)]"
                            />
                        </span>
                    </h1>

                    <p className="mt-7 max-w-xl text-body leading-8 text-gray-600 sm:text-subheading">
                        FAMS membantu fakultas mengelola aset dan fasilitas,
                        memproses peminjaman, memantau kondisi, serta mencatat
                        pengembalian dalam satu sistem terpusat.
                    </p>

                    <div className="mt-9 flex flex-wrap gap-space-md">
                        <Button href="#fitur">
                            Jelajahi FAMS <Icon name='arrow-right' size={16} />
                        </Button>

                        <Button href="#cara-kerja" variant="secondary">
                            Pelajari Cara Kerja
                        </Button>
                    </div>

                    {/* Statistics */}
                    <div className="mt-12 grid max-w-lg grid-cols-3 gap-space-lg border-t border-orange-200 pt-space-xl">
                        {stats.map((stat) => (
                            <div key={stat.value}>
                                <p className="text-heading font-semibold tracking-tight text-[var(--palette-text-primary)]">
                                    {stat.value}
                                </p>

                                <p className="mt-space-sm text-caption leading-5 text-gray-500 sm:text-body">
                                    {stat.label}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Right Visual */}
                <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
                    {/* Decorative Background */}
                    <div className="absolute -top-6 -right-6 h-32 w-32 rounded-full border-[10px] border-[var(--palette-primary-500)] sm:h-40 sm:w-40" />

                    <div className="absolute -bottom-6 -left-6 h-32 w-32 rounded-full bg-[var(--palette-primary-600)] sm:h-40 sm:w-40" />

                    {/* Main Image Frame - Minimalist */}
                    <div className="relative rounded-[1.5rem] border border-orange-200 bg-white p-2 shadow-[0_15px_40px_var(--palette-text-primary-alpha-10)] sm:rounded-[1.8rem] sm:p-2.5">
                        {/* Inner Image */}
                        <div className="relative overflow-hidden rounded-[1.1rem] bg-[var(--palette-surface-stone-light)] sm:rounded-[1.4rem]">
                            <div className="relative aspect-[4/4.2] overflow-hidden">
                                <img
                                    src={famsHeroImage.src}
                                    alt="Ilustrasi aset dan fasilitas FAMS"
                                    className="h-full w-full object-cover transition duration-700 hover:scale-105"
                                />

                                {/* Image Overlay */}
                                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                                {/* Image Label */}
                                <div className="absolute right-5 bottom-5 left-5 flex items-end justify-between gap-space-md sm:right-6 sm:bottom-6 sm:left-6">
                                    <div className="text-white">
                                        <p className="text-micro font-medium tracking-[0.2em] text-orange-200">
                                            FACULTY ASSET MANAGEMENT SYSTEM
                                        </p>

                                        <h2 className="mt-space-sm text-card-title font-semibold tracking-tight sm:text-heading">
                                            Manage Better.
                                            <br />
                                            Work Smarter.
                                        </h2>
                                    </div>

                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--palette-primary-500)] text-lg text-white shadow-md sm:h-10 sm:w-10">
                                        <Icon name='arrow-up-right' size={18} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Bottom Frame Detail */}
                        <div className="flex items-center justify-between px-space-sm pt-space-md pb-space-xs sm:px-space-md">
                            <div>
                                <p className="text-micro font-semibold tracking-[0.2em] text-[var(--palette-text-primary)]">
                                    FAMS SYSTEM
                                </p>

                                <p className="mt-space-xs text-caption font-medium text-gray-500">
                                    Integrated Asset Management
                                </p>
                            </div>

                            <div className="flex items-center gap-space-sm">
                                <span className="h-2 w-2 rounded-pill bg-[var(--palette-primary-500)]" />

                                <span className="text-micro font-medium text-gray-500">
                                    SMART MANAGEMENT
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Floating Card - Asset Management */}
                    <div className="group absolute top-10 -left-3 hidden rounded-xl border border-orange-100 bg-white p-3 shadow-[0_8px_25px_var(--palette-text-primary-alpha-10)] transition duration-300 hover:-translate-y-1 hover:border-orange-300 hover:shadow-[0_12px_30px_var(--palette-primary-600-alpha-16)] sm:block lg:-left-8">
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--palette-primary-500)] text-lg text-white transition duration-300 group-hover:scale-105 group-hover:bg-[var(--palette-primary-600)]">
                                <Icon name='box' size={18} />
                            </div>

                            <div>
                                <p className="text-caption font-semibold text-[var(--palette-text-primary)]">
                                    Asset Tracking
                                </p>

                                <p className="mt-space-xs text-micro text-gray-500">
                                    Pemantauan terintegrasi
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Decorative Dots */}
                    <div className="absolute top-1/2 -right-5 hidden grid-cols-3 gap-space-sm sm:grid">
                        {Array.from({ length: 9 }).map((_, index) => (
                            <span
                                key={index}
                                className="h-1.5 w-1.5 rounded-pill bg-[var(--palette-primary-700)]"
                            />
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
