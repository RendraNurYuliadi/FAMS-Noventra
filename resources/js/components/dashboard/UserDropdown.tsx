import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePage } from '@/lib/next-compat';
import Icon from '../Icon';
import FallbackImage from '../FallbackImage';
import LogoutAction from './LogoutAction';
import { useTheme } from '../ThemeProvider';
import { useUserPreferences } from '../UserPreferencesProvider';

export default function UserDropdown() {
    const [open, setOpen] = useState(false);
    const { theme } = useTheme();
    const { setAccountTheme } = useUserPreferences();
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
    const [account, setAccount] = useState(user);

    const name = account?.name ?? 'Admin FAMS';
    const email = account?.email ?? 'admin@fams.ac.id';
    const role = account?.role ?? 'admin';
    const roleLabel =
        role === 'peminjam'
            ? 'Peminjam'
            : role === 'pengelola'
              ? 'Pengelola'
              : 'Administrator';


    useEffect(() => {
        setAccount(user);
    }, [user]);

    useEffect(() => {
        const handleProfileUpdate = (event: Event) => {
            const detail = (
                event as CustomEvent<{
                    name?: string;
                    email?: string;
                    role?: string;
                    avatar?: string;
                }>
            ).detail;
            if (!detail) return;
            setAccount((current) =>
                current
                    ? {
                          ...current,
                          name: detail.name ?? current.name,
                          email: detail.email ?? current.email,
                          role: detail.role ?? current.role,
                          avatar: detail.avatar,
                      }
                    : current,
            );
        };
        window.addEventListener('fams:profile-updated', handleProfileUpdate);
        return () =>
            window.removeEventListener(
                'fams:profile-updated',
                handleProfileUpdate,
            );
    }, []);

    useEffect(() => {
        if (!open) return;

        const previousOverflow = document.body.style.overflow;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };

        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

    return (
        <LogoutAction
            user={{
                name,
                role,
                avatar: account?.avatar,
            }}
        >
            {(requestLogout) => (
                <div className="relative flex h-full items-center">
                    <button
                        type="button"
                        onClick={() => setOpen(!open)}
                        className="dashboard-header-control flex h-10 w-10 items-center justify-center self-center rounded-xl border border-neutral-200/80 bg-white p-0.5 text-neutral-800 transition hover:border-primary-200 hover:bg-primary-50/40 sm:h-11 sm:w-11 md:w-[196px] md:justify-between md:gap-2.5 md:px-2.5 md:py-1.5"
                        aria-expanded={open}
                        aria-haspopup="dialog"
                        aria-label="Menu pengguna"
                    >
                        <div className="flex min-w-0 flex-1 items-center justify-center md:justify-start md:gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-500 text-xs font-semibold text-white ring-2 ring-primary-100">
                                <FallbackImage
                                    src={account?.avatar}
                                    fallback="profile"
                                    alt={name}
                                    className="h-full w-full object-cover"
                                />
                            </div>

                            <div className="hidden min-w-0 flex-1 text-left md:block">
                                <p className="truncate text-xs font-semibold text-neutral-900">
                                    {name}
                                </p>
                                <p className="truncate text-[10px] text-neutral-500">
                                    {roleLabel}
                                </p>
                            </div>
                        </div>
                        <span className="hidden shrink-0 text-neutral-400 md:inline-flex">
                            <Icon
                                name="chevron-down"
                                size={14}
                            />
                        </span>
                    </button>

                    {open &&
                        createPortal(
                            <div
                                className="theme-portal fixed inset-0 z-[100] flex items-start justify-end bg-black/45 p-3 pt-[72px] backdrop-blur-sm sm:p-6 sm:pt-[88px]"
                                data-theme={theme}
                                onMouseDown={(event) => {
                                    if (event.target === event.currentTarget) {
                                        setOpen(false);
                                    }
                                }}
                            >
                                <section
                                    role="dialog"
                                    aria-modal="true"
                                    aria-labelledby="account-modal-title"
                                    className="mobile-popup-dialog w-full max-w-md overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
                                >
                                    <div className="flex items-start justify-between gap-3 border-b border-neutral-100 p-5">
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-500 text-sm font-semibold text-white">
                                                    <FallbackImage
                                                        src={account?.avatar}
                                                        fallback="profile"
                                                        alt={name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                </div>
                                                <div className="min-w-0">
                                                    <h2
                                                        id="account-modal-title"
                                                        className="truncate text-sm font-semibold text-neutral-900"
                                                    >
                                                        {name}
                                                    </h2>
                                                    <p className="truncate text-xs text-neutral-400">
                                                        {email}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className="mt-3 inline-flex rounded-full bg-primary-500 px-2.5 py-1 text-[10px] font-semibold text-white">
                                                {roleLabel}
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setOpen(false)}
                                            aria-label="Tutup profil akun"
                                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-950"
                                        >
                                            <Icon name="close" size={18} />
                                        </button>
                                    </div>

                                    <div className="border-b border-neutral-100 p-2">
                                        <a
                                            href="/dashboard/pengaturan/profil"
                                            onClick={() => setOpen(false)}
                                            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-neutral-600 transition hover:bg-neutral-50 hover:text-neutral-950"
                                        >
                                            <Icon name="users" size={16} />
                                            Profil Saya
                                        </a>
                                    </div>

                                    <div className="border-b border-neutral-100 p-2">
                                        <div className="flex items-center justify-between gap-4 rounded-lg px-3 py-2.5">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <Icon
                                                    name={
                                                        theme === 'dark'
                                                            ? 'moon'
                                                            : 'sun'
                                                    }
                                                    size={16}
                                                    className="shrink-0 text-neutral-500"
                                                />
                                                <div className="min-w-0">
                                                    <p className="text-xs font-medium text-neutral-800">
                                                        Tampilan
                                                    </p>
                                                    <p className="text-[10px] text-neutral-500">
                                                        {theme === 'dark'
                                                            ? 'Mode gelap'
                                                            : 'Mode terang'}
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                role="switch"
                                                aria-checked={theme === 'dark'}
                                                aria-label={
                                                    theme === 'dark'
                                                        ? 'Aktifkan mode terang'
                                                        : 'Aktifkan mode gelap'
                                                }
                                                onClick={() =>
                                                    void setAccountTheme(
                                                        theme === 'dark'
                                                            ? 'light'
                                                            : 'dark',
                                                    )
                                                }
                                                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 ${
                                                    theme === 'dark'
                                                        ? 'bg-primary-500'
                                                        : 'bg-neutral-300'
                                                }`}
                                            >
                                                <span
                                                    className={`inline-block h-4 w-4 rounded-full bg-[white] shadow transition-transform ${
                                                        theme === 'dark'
                                                            ? 'translate-x-6'
                                                            : 'translate-x-1'
                                                    }`}
                                                />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="p-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setOpen(false);
                                                requestLogout();
                                            }}
                                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950"
                                        >
                                            <Icon
                                                name="arrow-right"
                                                size={16}
                                            />
                                            Keluar dari akun
                                        </button>
                                    </div>
                                </section>
                            </div>,
                            document.body,
                        )}
                </div>
            )}
        </LogoutAction>
    );
}
