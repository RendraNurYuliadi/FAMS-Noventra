import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

export default function SplashScreen() {
    const [isExiting, setIsExiting] = useState(false);
    const [isMounted, setIsMounted] = useState(false);
    const shouldShowRef = useRef<boolean | null>(null);

    useEffect(() => {
        if (shouldShowRef.current === null) {
            const now = new Date();
            const dateKey = [
                now.getFullYear(),
                String(now.getMonth() + 1).padStart(2, '0'),
                String(now.getDate()).padStart(2, '0'),
            ].join('-');
            const cookieName = 'fams_landing_splash';
            const hasShownToday = document.cookie
                .split(';')
                .some(
                    (cookie) =>
                        cookie.trim() === `${cookieName}=${dateKey}`,
                );

            shouldShowRef.current = !hasShownToday;
            if (!hasShownToday) {
                const expiresAt = new Date(
                    now.getFullYear(),
                    now.getMonth(),
                    now.getDate() + 1,
                );
                const secure =
                    window.location.protocol === 'https:' ? '; Secure' : '';
                document.cookie = `${cookieName}=${dateKey}; expires=${expiresAt.toUTCString()}; path=/; SameSite=Lax${secure}`;
            }
        }

        if (!shouldShowRef.current) return;

        setIsMounted(true);

        const exitTimer = window.setTimeout(() => {
            setIsExiting(true);
        }, 3500);

        const removeTimer = window.setTimeout(() => {
            setIsMounted(false);
        }, 4000);

        return () => {
            window.clearTimeout(exitTimer);
            window.clearTimeout(removeTimer);
        };
    }, []);

    if (!isMounted) return null;

    return (
        <div
            className={`auth-splash-screen fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[var(--palette-surface-subtle)] transition-all duration-700 ${
                isExiting ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
            aria-label="Memuat FAMS"
            role="status"
        >
            {/* Background Decoration */}
            <div className="pointer-events-none absolute inset-0">
                {/* Soft Background */}
                <div
                    className="auth-splash-glow absolute inset-0"
                    style={{ backgroundImage: 'var(--gradient-auth-glow)' }}
                />

                {/* Grid Pattern */}
                <div
                    className="absolute inset-0 opacity-30"
                    style={{
                        backgroundImage:
                            'radial-gradient(color-mix(in srgb, var(--palette-primary-500) 22%, transparent) 1.5px, transparent 1.5px)',
                        backgroundSize: '88px 88px',
                    }}
                />

                {/* Orange Blur */}
                <div className="auth-splash-orb absolute top-1/4 -left-32 h-80 w-80 rounded-full bg-orange-200/40 blur-3xl" />
                <div className="auth-splash-orb absolute -right-32 -bottom-20 h-96 w-96 rounded-full bg-primary-200/35 blur-3xl" />

                {/* Center Rings */}
                <div className="auth-splash-ring absolute top-1/2 left-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 animate-[pulse_3s_ease-in-out_infinite] rounded-full border border-black/60" />

                <div className="auth-splash-ring absolute top-1/2 left-1/2 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 animate-[spin_25s_linear_infinite] rounded-full border border-dashed border-black/45" />

                <div className="auth-splash-center absolute top-1/2 left-1/2 h-[230px] w-[230px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-black/20 bg-black/10 shadow-[0_0_70px_var(--palette-black-alpha-10)]" />
            </div>

            {/* Main Content */}
            <div
                className={`relative z-10 flex flex-col items-center transition-all duration-700 ${
                    isExiting
                        ? '-translate-y-8 scale-95 opacity-0'
                        : 'animate-[splash-enter_1s_cubic-bezier(0.16,1,0.3,1)_both]'
                }`}
            >
                {/* Animated Logo */}
                <div className="relative flex h-28 w-28 items-center justify-center">
                    {/* Rotating Rings */}
                    <div className="absolute inset-0 animate-[spin_8s_linear_infinite] rounded-[2rem] border border-orange-400/70" />

                    <div className="absolute -inset-3 animate-[spin_12s_linear_infinite_reverse] rounded-[2.5rem] border border-dashed border-orange-300" />

                    {/* Orbit Dot */}
                    <span className="absolute top-5 -right-2 h-3 w-3 animate-pulse rounded-full bg-[var(--palette-primary-500)] shadow-[0_0_15px_var(--palette-primary-500-alpha-50)]" />

                    <span className="absolute -bottom-1 left-4 h-2 w-2 animate-pulse rounded-full bg-gray-400" />

                    {/* Logo Box */}
                    <div className="relative flex h-20 w-20 animate-[splash-logo_1.2s_ease-out_both] items-center justify-center rounded-2xl border border-white/80 bg-gradient-to-br from-primary-500 to-primary-600 shadow-[0_18px_40px_var(--palette-primary-500-alpha-30)]">
                        <Icon name="box" size={38} className="text-white" />
                    </div>
                </div>

                {/* Brand Name */}
                <div className="mt-9 overflow-hidden text-center">
                    <h1 className="animate-[splash-text_0.8s_0.4s_both] text-display-md font-bold tracking-[0.24em] text-neutral-900">
                        FAMS<span className="text-primary-500">.</span>
                    </h1>

                    <p className="mt-space-sm animate-[splash-text_0.8s_0.6s_both] text-micro font-semibold tracking-[0.22em] text-primary-600 sm:text-caption">
                        FACULTY ASSET MANAGEMENT SYSTEM
                    </p>
                </div>

                {/* Loading Animation */}
                <div
                    className="mt-12 w-44 animate-[splash-text_0.8s_0.8s_both]"
                    role="progressbar"
                    aria-label="Memuat FAMS"
                    aria-valuemin={0}
                    aria-valuemax={100}
                >
                    <div className="h-1.5 overflow-hidden rounded-full bg-orange-200/80">
                        <div className="h-full w-full origin-left animate-[splash-loading_3.2s_0.2s_ease-in-out_both] rounded-full bg-[var(--palette-primary-500)]" />
                    </div>

                    <div className="mt-space-lg flex items-center justify-between">
                        <p className="text-micro font-medium tracking-[0.2em] text-gray-500 uppercase">
                            Initializing
                        </p>

                        <div className="flex gap-space-xs">
                            <span className="h-1 w-1 animate-pulse rounded-full bg-[var(--palette-text-primary)]" />
                            <span className="h-1 w-1 animate-pulse rounded-full bg-[var(--palette-primary-500)] [animation-delay:150ms]" />
                            <span className="h-1 w-1 animate-pulse rounded-full bg-orange-300 [animation-delay:300ms]" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div
                className={`absolute bottom-8 flex w-full items-center justify-center transition-opacity duration-500 ${
                    isExiting ? 'opacity-0' : 'animate-[splash-text_1s_1s_both]'
                }`}
            >
                <p className="text-micro font-medium tracking-[0.18em] text-gray-400">
                    © {new Date().getFullYear()} FAMS
                </p>
            </div>

            {/* Custom Animations */}
            <style>{`
                @keyframes splash-enter {
                    from {
                        opacity: 0;
                        transform: translateY(25px) scale(0.94);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                @keyframes splash-logo {
                    0% {
                        opacity: 0;
                        transform: scale(0.5) rotate(-15deg);
                    }
                    70% {
                        opacity: 1;
                        transform: scale(1.1) rotate(5deg);
                    }
                    100% {
                        opacity: 1;
                        transform: scale(1) rotate(0);
                    }
                }

                @keyframes splash-text {
                    from {
                        opacity: 0;
                        transform: translateY(15px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                @keyframes splash-loading {
                    from {
                        transform: scaleX(0);
                    }
                    to {
                        transform: scaleX(1);
                    }
                }

                @media (prefers-reduced-motion: reduce) {
                    *,
                    *::before,
                    *::after {
                        animation-duration: 0.01ms !important;
                        animation-iteration-count: 1 !important;
                        transition-duration: 0.01ms !important;
                    }
                }
            `}</style>
        </div>
    );
}
