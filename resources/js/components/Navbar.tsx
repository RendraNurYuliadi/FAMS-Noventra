import { useEffect, useRef, useState } from 'react';
import Button from './Button';
import Icon from './Icon';
import FallbackImage from './FallbackImage';
import LogoutAction from './dashboard/LogoutAction';
import { useTheme } from './ThemeProvider';
import { usePage } from '../lib/next-compat';
import famsLogo from '../../images/fams-logo.png';

const links = [
    { label: 'Beranda', href: '/#beranda' },
    { label: 'Tentang', href: '/tentang' },
    { label: 'Katalog Aset', href: '/katalog#aset' },
    { label: 'Artikel', href: '/artikel#artikel' },
    { label: 'Kontak', href: '/kontak' },
];

function isLinkActive(href: string, activeSection: string) {
    if (href === '/tentang' && (activeSection === '/tentang' || activeSection === '#tentang')) return true;
    if (href.startsWith('/#')) return activeSection === href.slice(1);
    return activeSection === href.split('#')[0];
}

function SectionNavigation({
    activeSection,
    variant,
    dark,
}: {
    activeSection: string;
    variant: 'desktop' | 'tablet';
    dark: boolean;
}) {
    const containerRef = useRef<HTMLDivElement>(null);
    const measureRef = useRef<HTMLDivElement>(null);
    const [isCompact, setIsCompact] = useState(false);
    const [moreOpen, setMoreOpen] = useState(false);

    useEffect(() => {
        const container = containerRef.current;
        const measurement = measureRef.current;

        if (!container || !measurement) return;

        const updateVisibleLinks = () => {
            setIsCompact(measurement.scrollWidth > container.clientWidth);
        };

        const observer = new ResizeObserver(updateVisibleLinks);
        observer.observe(container);
        observer.observe(measurement);
        updateVisibleLinks();

        return () => observer.disconnect();
    }, []);

    const visibleLinks = isCompact ? links.slice(0, 4) : links;
    const hiddenLinks = isCompact ? links.slice(4) : [];
    const spacing = 'gap-space-xs';

    const linkStyle =
        variant === 'desktop'
            ? 'rounded-full px-space-sm py-space-sm text-caption'
            : 'shrink-0 rounded-full px-space-md py-space-sm text-body';

    return (
        <div
            ref={containerRef}
            className={`relative flex min-w-0 items-center justify-center ${spacing}`}
        >
            <div
                ref={measureRef}
                aria-hidden="true"
                className={`pointer-events-none absolute -z-10 flex w-max items-center ${spacing} opacity-0`}
            >
                {links.map((link) => (
                    <span
                        key={link.href}
                        className={`${linkStyle} font-medium`}
                    >
                        {link.label}
                    </span>
                ))}
            </div>

            {visibleLinks.map((link) => (
                <a
                    key={link.href}
                    href={link.href}
                    aria-current={
                        isLinkActive(link.href, activeSection)
                            ? 'location'
                            : undefined
                    }
                    className={`${linkStyle} shrink-0 transition-all duration-200 ${
                        isLinkActive(link.href, activeSection)
                            ? dark
                                ? 'font-bold text-primary-500'
                                : 'font-bold text-primary-600'
                            : dark
                              ? 'font-medium text-neutral-500 hover:bg-primary-100 hover:text-neutral-900'
                              : 'font-medium text-neutral-600 hover:bg-primary-100 hover:text-text-primary'
                    }`}
                >
                    {link.label}
                </a>
            ))}

            {hiddenLinks.length > 0 && (
                <div className="relative shrink-0">
                    <button
                        type="button"
                        aria-expanded={moreOpen}
                        aria-haspopup="true"
                        onClick={() => setMoreOpen((isOpen) => !isOpen)}
                        className={`${linkStyle} inline-flex items-center gap-space-xs font-semibold transition ${
                            dark
                                ? 'text-neutral-500 hover:bg-primary-100 hover:text-neutral-900'
                                : 'text-neutral-600 hover:bg-primary-100 hover:text-text-primary'
                        }`}
                    >
                        Lainnya
                        <Icon name="menu" size={14} />
                    </button>

                    {moreOpen && (
                        <div
                            className={`absolute top-full right-0 z-[60] mt-space-sm min-w-44 rounded-card border p-space-sm shadow-xl ${
                                dark
                                    ? 'border-white/10 bg-charcoal-800 text-white'
                                    : 'border-primary-100 bg-white text-text-primary'
                            }`}
                        >
                            {hiddenLinks.map((link) => (
                                <a
                                    key={link.href}
                                    href={link.href}
                                    aria-current={
                                        isLinkActive(link.href, activeSection)
                                            ? 'location'
                                            : undefined
                                    }
                                    onClick={() => setMoreOpen(false)}
                                    className={`block rounded-lg px-space-md py-2.5 text-body transition ${
                                        isLinkActive(link.href, activeSection)
                                            ? dark
                                                ? 'font-bold text-primary-500'
                                                : 'font-bold text-primary-600'
                                            : dark
                                              ? 'font-medium text-neutral-500 hover:bg-primary-100 hover:text-neutral-900'
                                              : 'font-medium text-neutral-600 hover:bg-primary-50 hover:text-text-primary'
                                    }`}
                                >
                                    {link.label}
                                </a>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default function Navbar() {
    const { theme, setTheme } = useTheme();
    const isDark = theme === 'dark';
    const [open, setOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [activeSection, setActiveSection] = useState('#beranda');
    const [accountOpen, setAccountOpen] = useState(false);
    const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
    const mobileNavigationRef = useRef<HTMLElement>(null);
    const { auth } = usePage<{
        auth: {
            user: {
                name: string;
                email: string;
                role: string;
                avatar?: string;
            } | null;
        };
    }>().props;
    const user = auth.user;

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 24);

        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });

        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        if (window.location.pathname !== '/') {
            setActiveSection(window.location.pathname);
            return;
        }

        const sections = links
            .filter((link) => link.href.startsWith('/#'))
            .map((link) =>
                document.querySelector<HTMLElement>(link.href.slice(1)),
            )
            .filter((section): section is HTMLElement => section !== null);

        const observer = new IntersectionObserver(
            (entries) => {
                const visibleSections = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort(
                        (first, second) =>
                            second.intersectionRatio - first.intersectionRatio,
                    );

                if (visibleSections[0]?.target instanceof HTMLElement) {
                    setActiveSection(`#${visibleSections[0].target.id}`);
                }
            },
            {
                rootMargin: '-20% 0px -65% 0px',
                threshold: [0, 0.15, 0.35, 0.6],
            },
        );

        sections.forEach((section) => observer.observe(section));

        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!open) return;

        if (window.matchMedia('(min-width: 768px)').matches) {
            setOpen(false);
            return;
        }

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const closeOnOutsidePointer = (event: PointerEvent) => {
            const target = event.target;

            if (
                !(target instanceof Node) ||
                mobileNavigationRef.current?.contains(target) ||
                mobileMenuButtonRef.current?.contains(target)
            ) {
                return;
            }

            setOpen(false);
        };

        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };

        const closeOnDesktopResize = () => {
            if (window.matchMedia('(min-width: 768px)').matches) {
                setOpen(false);
            }
        };

        document.addEventListener('pointerdown', closeOnOutsidePointer);
        document.addEventListener('keydown', closeOnEscape);
        window.addEventListener('resize', closeOnDesktopResize);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('pointerdown', closeOnOutsidePointer);
            document.removeEventListener('keydown', closeOnEscape);
            window.removeEventListener('resize', closeOnDesktopResize);
        };
    }, [open]);

    return (
        <LogoutAction user={user} redirectTo="/">
            {(requestLogout) => (
                <>
                    {open && (
                        <button
                            type="button"
                            aria-label="Tutup navigasi"
                            onClick={() => setOpen(false)}
                            className="fixed inset-0 z-[49] bg-charcoal-900/55 md:hidden"
                        />
                    )}
                <header
                    className="sticky top-0 z-50 px-3 pt-3 sm:px-5 lg:px-8"
                >
            <div
                className={`landing-navbar mx-auto max-w-7xl rounded-2xl border text-neutral-900 backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-300 ${
                    scrolled
                        ? 'border-neutral-200/70 bg-white/95 shadow-[0_6px_24px_var(--palette-slate-900-alpha-06)]'
                        : 'border-transparent bg-white/90'
                }`}
            >
                <nav className="mx-auto flex items-center justify-between gap-4 px-5 py-space-lg lg:px-space-2xl">
                    {/* BRAND */}
                    <a
                        href="/#beranda"
                        className="flex shrink-0 items-center gap-space-md"
                    >
                        <img
                            src={famsLogo.src}
                            alt=""
                            className="h-10 w-10 scale-[1.5] object-contain"
                        />

                        <span>
                            <span className="block text-subheading font-bold tracking-tight text-neutral-900">
                                FAMS<span className="text-primary-500">.</span>
                            </span>

                            <span className="hidden text-micro font-medium tracking-[0.16em] text-neutral-400 sm:block">
                                FACULTY ASSET MANAGEMENT SYSTEM
                            </span>
                        </span>
                    </a>

                    {/* DESKTOP NAVIGATION */}
                    <div className="hidden min-w-0 flex-1 justify-center px-space-lg xl:flex">
                        <SectionNavigation
                            activeSection={activeSection}
                            variant="desktop"
                            dark={isDark}
                        />
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                    {user ? (
                        <>
                        <div className="relative hidden shrink-0 md:block">
                            <button
                                type="button"
                                onClick={() =>
                                    setAccountOpen((current) => !current)
                                }
                                aria-expanded={accountOpen}
                                aria-haspopup="menu"
                                className="flex items-center gap-2 rounded-full border border-neutral-200 bg-white p-1.5 pr-3 text-neutral-900 shadow-2xs transition hover:border-primary-300 hover:bg-neutral-50"
                            >
                                <span className="flex size-9 items-center justify-center overflow-hidden rounded-full bg-primary-500 text-xs font-bold text-white">
                                    <FallbackImage
                                        src={user.avatar}
                                        fallback="profile"
                                        alt={user.name}
                                        className="h-full w-full object-cover"
                                    />
                                </span>
                                <span className="hidden max-w-28 truncate text-xs font-semibold lg:block">
                                    {user.name}
                                </span>
                                <Icon
                                    name="chevron-down"
                                    size={14}
                                    className="text-neutral-400"
                                />
                            </button>

                            {accountOpen && (
                                <div
                                    role="menu"
                                    className="absolute top-full right-0 z-[60] mt-3 w-52 rounded-xl border border-neutral-200 bg-white p-2 text-text-primary shadow-xl"
                                >
                                    <div className="border-b border-neutral-100 px-3 py-2">
                                        <p className="truncate text-xs font-semibold text-neutral-900">
                                            {user.name}
                                        </p>
                                        <p className="mt-0.5 truncate text-[10px] text-neutral-500">
                                            {user.email}
                                        </p>
                                    </div>
                                    <a
                                        href="/dashboard"
                                        role="menuitem"
                                        onClick={() => setAccountOpen(false)}
                                        className="mt-1 flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-neutral-700 hover:bg-primary-50 hover:text-primary-700"
                                    >
                                        <Icon
                                            name="chart"
                                            size={15}
                                            className="shrink-0"
                                        />
                                        Buka Dasbor
                                    </a>
                                    <a
                                        href={
                                            user.role === 'admin' ||
                                            user.role === 'pengelola'
                                                ? '/dashboard/aset'
                                                : '/dashboard/peminjaman'
                                        }
                                        role="menuitem"
                                        onClick={() => setAccountOpen(false)}
                                        className="flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-neutral-700 hover:bg-primary-50 hover:text-primary-700"
                                    >
                                        <Icon
                                            name="arrow-up-right"
                                            size={15}
                                            className="shrink-0"
                                        />
                                        {user.role === 'admin' ||
                                        user.role === 'pengelola'
                                            ? 'Pantau Kondisi Aset'
                                            : 'Pinjam Aset'}
                                    </a>
                                    <a
                                        href="/dashboard/pengaturan/profil"
                                        role="menuitem"
                                        onClick={() => setAccountOpen(false)}
                                        className="flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-neutral-700 hover:bg-primary-50 hover:text-primary-700"
                                    >
                                        <Icon
                                            name="user"
                                            size={15}
                                            className="shrink-0"
                                        />
                                        Profil Saya
                                    </a>
                                    <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                            setAccountOpen(false);
                                            requestLogout();
                                        }}
                                        className="flex h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                                    >
                                        <Icon
                                            name="arrow-right"
                                            size={15}
                                            className="shrink-0"
                                        />
                                        Keluar
                                    </button>
                                </div>
                            )}
                        </div>
                        </>
                    ) : (
                        <>
                            <div className="hidden shrink-0 items-center gap-2 xl:flex">
                                <a
                                    href="/login?next_url=/dashboard/peminjaman"
                                    className="inline-flex h-10 items-center gap-2 rounded-pill bg-primary-500 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-600"
                                >
                                    <Icon name="clipboard-list" size={16} />
                                    Ajukan Peminjaman
                                </a>
                                <a
                                    href="/login"
                                    className="inline-flex h-10 items-center gap-2 rounded-pill border border-neutral-300 bg-white px-5 text-sm font-semibold text-neutral-700 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
                                >
                                    Masuk
                                    <Icon
                                        name="arrow-up-right"
                                        size={16}
                                    />
                                </a>
                            </div>

                            <div className="hidden shrink-0 items-center gap-2 md:flex xl:hidden">
                                <a
                                    href="/login?next_url=/dashboard/peminjaman"
                                    className="inline-flex h-10 items-center gap-1.5 rounded-pill bg-primary-500 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-primary-600"
                                >
                                    <Icon name="clipboard-list" size={14} />
                                    Ajukan Peminjaman
                                </a>
                                <a
                                    href="/login"
                                    className="inline-flex h-10 items-center gap-1.5 rounded-pill border border-neutral-300 bg-white px-4 text-xs font-semibold text-neutral-700 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
                                >
                                    Masuk
                                    <Icon
                                        name="arrow-up-right"
                                        size={14}
                                    />
                                </a>
                            </div>
                        </>
                    )}

                    <button
                        type="button"
                        onClick={() =>
                            setTheme(isDark ? 'light' : 'dark')
                        }
                        aria-label={
                            isDark
                                ? 'Aktifkan tema terang'
                                : 'Aktifkan tema gelap'
                        }
                        aria-pressed={isDark}
                        title={
                            isDark
                                ? 'Aktifkan tema terang'
                                : 'Aktifkan tema gelap'
                        }
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-transparent text-neutral-700 transition hover:border-primary-400 hover:bg-primary-500 hover:text-white"
                    >
                        <Icon name={isDark ? 'sun' : 'moon'} size={18} />
                    </button>

                    {/* MOBILE MENU BUTTON */}
                    <button
                        ref={mobileMenuButtonRef}
                        type="button"
                        aria-label={open ? 'Tutup navigasi' : 'Buka navigasi'}
                        aria-expanded={open}
                        aria-controls="mobile-navigation"
                        onClick={() => setOpen((isOpen) => !isOpen)}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pill border border-neutral-200 bg-white text-neutral-700 transition hover:border-primary-400 hover:bg-primary-50 hover:text-primary-600 md:hidden"
                    >
                        <Icon name={open ? 'close' : 'menu'} />
                    </button>
                    </div>
                </nav>

                {/* TABLET NAVIGATION */}
                <nav
                    aria-label="Navigasi section"
                    className="hidden border-t border-neutral-100 px-5 py-space-sm md:block xl:hidden"
                >
                    <div className="mx-auto max-w-7xl">
                        <SectionNavigation
                            activeSection={activeSection}
                            variant="tablet"
                            dark={isDark}
                        />
                    </div>
                </nav>

                {/* MOBILE NAVIGATION */}
                {open && (
                    <nav
                        id="mobile-navigation"
                        ref={mobileNavigationRef}
                        aria-label="Navigasi seluler"
                        className="rounded-b-2xl border-t border-neutral-100 bg-white px-5 py-5 md:hidden"
                    >
                        <div className="mx-auto max-w-7xl">
                            <div className="grid grid-cols-2 gap-space-sm sm:grid-cols-3">
                                {links.map((link) => (
                                    <a
                                        key={link.href}
                                        href={link.href}
                                        onClick={() => setOpen(false)}
                                        aria-current={isLinkActive(link.href, activeSection) ? 'location' : undefined}
                                        className={`rounded-xl px-space-md py-space-md text-body transition ${
                                            isLinkActive(link.href, activeSection)
                                                ? 'font-bold text-primary-600'
                                                : 'font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                                        }`}
                                    >
                                        {link.label}
                                    </a>
                                ))}
                            </div>

                            <div className="mt-space-lg">
                                {user ? (
                                    <div className="rounded-xl border border-primary-200 bg-white p-3">
                                        <div className="flex items-center gap-3">
                                            <span className="flex size-10 items-center justify-center overflow-hidden rounded-full bg-primary-500 text-xs font-bold text-white">
                                                <FallbackImage
                                                    src={user.avatar}
                                                    fallback="profile"
                                                    alt={user.name}
                                                    className="h-full w-full object-cover"
                                                />
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-xs font-semibold text-neutral-900">
                                                    {user.name}
                                                </p>
                                                <p className="truncate text-[10px] text-neutral-500">
                                                    {user.email}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="mt-3 grid grid-cols-2 gap-2">
                                            <a
                                                href="/dashboard"
                                                onClick={() => setOpen(false)}
                                                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary-500 px-3 text-sm font-semibold text-white"
                                            >
                                                <Icon
                                                    name="chart"
                                                    size={14}
                                                    className="shrink-0"
                                                />
                                                Dashboard
                                            </a>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setOpen(false);
                                                    requestLogout();
                                                }}
                                                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-semibold text-red-700 disabled:opacity-50"
                                            >
                                                <Icon
                                                    name="arrow-right"
                                                    size={14}
                                                    className="shrink-0"
                                                />
                                                Keluar
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 gap-2">
                                        <a
                                            href="/login?next_url=/dashboard/peminjaman"
                                            onClick={() => setOpen(false)}
                                            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-600"
                                        >
                                            <Icon name="clipboard-list" size={15} />
                                            Ajukan Peminjaman
                                        </a>
                                        <Button
                                            href="/login"
                                            variant="secondary"
                                            onClick={() => setOpen(false)}
                                            className="w-full !rounded-xl"
                                        >
                                            Masuk ke Sistem{' '}
                                            <Icon
                                                name="arrow-up-right"
                                                size={16}
                                            />
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </nav>
                )}
            </div>
                </header>
                </>
            )}
        </LogoutAction>
    );
}
