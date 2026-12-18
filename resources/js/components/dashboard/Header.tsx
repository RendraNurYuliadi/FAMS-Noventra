import { useEffect, useRef, useState } from 'react';
import Icon from '../Icon';
import Breadcrumb from './Breadcrumb';
import NotificationDropdown from './NotificationDropdown';
import UserDropdown from './UserDropdown';

type Props = {
    onOpenSidebar: () => void;
};

export default function Header({ onOpenSidebar }: Props) {
    const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
    const mobileSearchRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (mobileSearchOpen) {
            mobileSearchRef.current?.focus();
        }
    }, [mobileSearchOpen]);

    return (
        <header className="sticky top-0 z-30 bg-[var(--palette-surface-subtle)]/75 px-3 pt-3 backdrop-blur-md sm:px-6 sm:pt-4 lg:px-8">
            <div className="dashboard-header-bar flex h-14 w-full shrink-0 items-center justify-between gap-2 rounded-2xl border border-neutral-200/85 bg-white px-3 text-neutral-900 shadow-[0_4px_20px_var(--palette-slate-900-alpha-04)] sm:h-[72px] sm:gap-4 sm:px-6 lg:px-7">
                <div className="flex h-full min-w-0 flex-1 items-center gap-3">
                    <button
                        type="button"
                        onClick={onOpenSidebar}
                        aria-label="Buka menu navigasi"
                        className="dashboard-header-control flex h-10 w-10 shrink-0 items-center justify-center self-center rounded-xl bg-primary-500 text-white shadow-sm shadow-primary-500/25 transition hover:bg-primary-600 sm:h-11 sm:w-11 lg:hidden"
                    >
                        <Icon name="menu" size={20} />
                    </button>
                    <div className="min-w-0 flex-1 self-center">
                        <Breadcrumb />
                    </div>
                </div>

                <div className="flex h-full shrink-0 items-center gap-1.5 sm:gap-2">
                    <form
                        role="search"
                        action="/dashboard/aset/katalog"
                        method="get"
                        className="hidden h-10 w-52 items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50/80 px-3 transition focus-within:border-primary-300 focus-within:bg-white focus-within:ring-2 focus-within:ring-primary-100 xl:flex xl:w-60 2xl:w-68"
                    >
                        <Icon
                            name="search"
                            size={16}
                            className="shrink-0 text-neutral-400"
                        />
                        <input
                            type="search"
                            name="search"
                            aria-label="Cari aset di katalog"
                            placeholder="Cari aset..."
                            className="w-full border-0 bg-transparent text-xs text-neutral-800 outline-none placeholder:text-neutral-400 focus:ring-0"
                        />
                        <span className="rounded border border-neutral-200 bg-white px-1.5 py-0.5 text-[9px] font-medium text-neutral-400">
                            /
                        </span>
                    </form>

                    {/* Mobile Search */}
                    <div className="flex min-w-0 items-center gap-1 xl:hidden">
                        {mobileSearchOpen && (
                            <form
                                role="search"
                                action="/dashboard/aset/katalog"
                                method="get"
                            >
                                <input
                                    ref={mobileSearchRef}
                                    type="search"
                                    name="search"
                                    aria-label="Cari aset di katalog"
                                    placeholder="Cari..."
                                    onKeyDown={(event) => {
                                        if (event.key === 'Escape') {
                                            setMobileSearchOpen(false);
                                        }
                                    }}
                                    className="h-10 w-[min(32vw,8rem)] rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 text-xs text-neutral-800 outline-none placeholder:text-neutral-400 focus:border-primary-300 focus:bg-white focus:ring-0 sm:h-11 sm:px-3"
                                />
                                <button type="submit" className="sr-only">
                                    Cari katalog aset
                                </button>
                            </form>
                        )}
                        <button
                            type="button"
                            aria-label={
                                mobileSearchOpen
                                    ? 'Tutup pencarian'
                                    : 'Buka pencarian'
                            }
                            aria-expanded={mobileSearchOpen}
                            onClick={() => setMobileSearchOpen((open) => !open)}
                            className="dashboard-header-control flex h-10 w-10 shrink-0 items-center justify-center self-center rounded-xl border border-neutral-200/80 bg-neutral-50 text-neutral-600 transition hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-900 sm:h-11 sm:w-11"
                        >
                            {mobileSearchOpen ? (
                                <Icon
                                    name="close"
                                    size={18}
                                    className="text-neutral-600"
                                />
                            ) : (
                                <Icon
                                    name="search"
                                    size={18}
                                    className="text-neutral-600"
                                />
                            )}
                        </button>
                    </div>

                    <div className="mx-1 hidden h-6 w-px bg-neutral-200/80 sm:block" />

                    <NotificationDropdown />

                    <div className="mx-1 hidden h-6 w-px bg-neutral-200/80 sm:block" />

                    <UserDropdown />
                </div>
            </div>
        </header>
    );
}
