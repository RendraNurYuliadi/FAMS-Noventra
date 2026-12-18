import FloatingActions from '../../components/FloatingActions';
import { useEffect } from 'react';
import { Head, router } from '@/lib/next-compat';
import Icon from '../../components/Icon';

export default function Splash() {
    useEffect(() => {
        const timeout = window.setTimeout(() => {
            const params = new URLSearchParams(window.location.search);
            params.set('fromSplash', '1');
            router.visit(`/login?${params.toString()}`);
        }, 3000);

        return () => window.clearTimeout(timeout);
    }, []);

    return (
        <>
            <Head title="FAMS - Faculty Asset Management System" />

            <main
                className="auth-page-enter relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[var(--palette-surface-subtle)] px-6 text-neutral-900"
                aria-label="Memuat autentikasi FAMS"
                role="status"
            >
                <div className="pointer-events-none absolute inset-0">
                    <div
                        className="auth-splash-glow absolute inset-0"
                        style={{ backgroundImage: 'var(--gradient-auth-glow)' }}
                    />
                    <div
                        className="absolute inset-0 opacity-30"
                        style={{
                            backgroundImage:
                                'radial-gradient(var(--palette-primary-500-alpha-22) 1px, transparent 1px)',
                            backgroundSize: '28px 28px',
                            maskImage:
                                'radial-gradient(ellipse at center, black 10%, transparent 74%)',
                        }}
                    />
                    <div className="auth-splash-orb absolute top-1/4 -left-32 h-80 w-80 rounded-full bg-orange-200/40 blur-3xl" />
                    <div className="auth-splash-orb absolute -right-32 -bottom-20 h-96 w-96 rounded-full bg-primary-200/35 blur-3xl" />
                    <div className="auth-splash-ring absolute top-1/2 left-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 animate-[pulse_3s_ease-in-out_infinite] rounded-full border border-orange-200/70" />
                    <div className="auth-splash-ring absolute top-1/2 left-1/2 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 animate-[spin_25s_linear_infinite] rounded-full border border-dashed border-orange-300/60" />
                    <div className="auth-splash-center absolute top-1/2 left-1/2 h-[230px] w-[230px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/90 bg-white/40 shadow-[0_0_70px_var(--palette-primary-500-alpha-12)]" />
                </div>

                {/* Main content */}
                <div className="relative z-10 flex flex-col items-center animate-[splash-enter_1s_cubic-bezier(0.16,1,0.3,1)_both]">
                    <div className="relative flex h-28 w-28 items-center justify-center">
                        <div className="absolute inset-0 animate-[spin_8s_linear_infinite] rounded-[2rem] border border-orange-300/80" />
                        <div className="absolute -inset-3 animate-[spin_12s_linear_infinite_reverse] rounded-[2.5rem] border border-dashed border-orange-200" />
                        <span className="absolute top-5 -right-2 h-3 w-3 animate-pulse rounded-full bg-primary-500 shadow-[0_0_15px_var(--palette-primary-500-alpha-50)]" />
                        <span className="absolute -bottom-1 left-4 h-2.5 w-2.5 animate-pulse rounded-full bg-orange-300" />
                        <div className="relative flex h-20 w-20 animate-[splash-logo_1.2s_ease-out_both] items-center justify-center rounded-2xl border border-white/80 bg-gradient-to-br from-primary-500 to-primary-600 shadow-[0_18px_40px_var(--palette-primary-500-alpha-30)]">
                            <Icon
                                name="box"
                                size={38}
                                className="text-white"
                            />
                        </div>
                    </div>

                    <div className="mt-9 overflow-hidden text-center">
                        <h1 className="animate-[splash-text_0.8s_0.4s_both] text-display-md font-bold tracking-[0.24em] text-neutral-900">
                            FAMS<span className="text-primary-500">.</span>
                        </h1>
                        <p className="mt-space-sm animate-[splash-text_0.8s_0.6s_both] text-micro font-semibold tracking-[0.22em] text-primary-600 sm:text-caption">
                            FACULTY ASSET MANAGEMENT SYSTEM
                        </p>
                    </div>

                    <div
                        className="mt-10 w-48 animate-[splash-text_0.8s_0.8s_both]"
                        role="progressbar"
                        aria-label="Memuat autentikasi FAMS"
                        aria-valuemin={0}
                        aria-valuemax={100}
                    >
                        <div className="h-1.5 overflow-hidden rounded-full bg-orange-100">
                            <div className="h-full w-full origin-left animate-[splash-loading_2.8s_0.2s_ease-in-out_both] rounded-full bg-gradient-to-r from-primary-500 to-orange-400" />
                        </div>
                        <div className="mt-space-lg flex items-center justify-between">
                            <p className="text-micro font-semibold tracking-[0.18em] text-neutral-400 uppercase">
                                Initializing
                            </p>
                            <div className="flex gap-space-xs">
                                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary-600" />
                                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary-400 [animation-delay:150ms]" />
                                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange-200 [animation-delay:300ms]" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="absolute bottom-8 flex w-full items-center justify-center animate-[splash-text_1s_1s_both]">
                    <p className="text-micro font-medium tracking-[0.18em] text-neutral-400">
                        © {new Date().getFullYear()} FAMS
                    </p>
                </div>

                {/* Animations */}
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
                        }
                    }
                `}</style>
            </main>
        <FloatingActions />
        </>
    );
}
