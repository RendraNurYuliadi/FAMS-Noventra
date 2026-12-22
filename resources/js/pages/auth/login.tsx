import FloatingActions from '../../components/FloatingActions';
import { Head, Link, useForm } from '@/lib/next-compat';
import AuthInput from '../../components/auth/AuthInput';
import PasswordInput from '../../components/auth/PasswordInput';
import AuthBrand from '../../components/auth/AuthBrand';
import AuthFooter from '../../components/auth/AuthFooter';
import Icon from '../../components/Icon';
import AuthVisualPanel from '../../components/auth/AuthVisualPanel';
import GoogleAuthButton from '../../components/auth/GoogleAuthButton';

type Props = {
    status?: string;
};

function initialNextUrl() {
    if (typeof window === 'undefined') return '/dashboard';

    return new URLSearchParams(window.location.search).get('next_url') ===
        '/dashboard/peminjaman?openForm=1'
        ? '/dashboard/peminjaman?openForm=1'
        : '/dashboard';
}

export default function Login({ status }: Props) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
        next_url: initialNextUrl(),
    });

    function submit(e: React.FormEvent) {
        e.preventDefault();

        post('/login', {
            onFinish: () => reset('password'),
        });
    }

    return (
        <>
            <Head title="Masuk - FAMS" />

            <main className="auth-page-shell auth-page-enter relative bg-[var(--palette-surface-subtle)] font-sans text-neutral-900">
                {/* Background */}
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                    <div className="absolute top-10 -left-32 h-[420px] w-[420px] rounded-full bg-orange-200/35 blur-[110px]" />
                    <div className="absolute right-0 -bottom-32 h-[460px] w-[460px] rounded-full bg-primary-100/60 blur-[120px]" />

                    <div
                        className="absolute inset-0 opacity-35"
                        style={{
                            backgroundImage:
                                'radial-gradient(var(--palette-primary-300) 0.8px, transparent 0.8px)',
                            backgroundSize: '24px 24px',
                        }}
                    />
                </div>

                <div className="relative z-10 my-auto flex w-full max-w-[68.75rem] flex-col items-start gap-4">
                    {/* Main Container */}
                    <section className="auth-form-card auth-form-card-login relative z-10 animate-[fadeIn_0.6s_ease-out] overflow-hidden rounded-[28px] border border-neutral-200/85 bg-white shadow-[0_20px_60px_var(--palette-slate-900-alpha-06)]">
                        {/* LEFT: Login Form */}
                        <div className="auth-form-panel flex flex-col">
                            <div className="auth-form-header px-4 pt-5 sm:px-12 sm:pt-8 lg:px-14 lg:pt-11">
                            <AuthBrand />

                            {/* Heading */}
                            <div className="mt-5 mb-0">
                                <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-[30px]">
                                    Selamat datang kembali
                                </h1>

                                <p className="mt-1.5 max-w-[350px] text-[13px] leading-6 text-neutral-500">
                                    Masuk ke akun Anda untuk melanjutkan pengelolaan
                                    dan peminjaman aset fakultas.
                                </p>
                            </div>
                            </div>

                            <div className="auth-form-inputs px-4 py-3 sm:px-12 sm:py-4 lg:px-14">
                            {/* Status */}
                            {status && (
                                <div
                                    role="status"
                                    className="mb-5 rounded-xl border border-primary-200 bg-primary-50/70 p-4 text-xs leading-5 text-primary-800"
                                >
                                    {status}
                                </div>
                            )}

                            {/* Login Form */}
                            <form
                                id="login-form"
                                onSubmit={submit}
                                className="space-y-4 sm:space-y-5"
                            >
                                <AuthInput
                                    label="EMAIL"
                                    name="email"
                                    type="email"
                                    placeholder="nama@email.com"
                                    autoComplete="username"
                                    value={data.email}
                                    onChange={(e) =>
                                        setData('email', e.target.value)
                                    }
                                    error={errors.email}
                                    required
                                />

                                <PasswordInput
                                    label="PASSWORD"
                                    name="password"
                                    placeholder="Masukkan password"
                                    autoComplete="current-password"
                                    value={data.password}
                                    onChange={(e) =>
                                        setData('password', e.target.value)
                                    }
                                    error={errors.password}
                                    required
                                />

                                {/* Remember & Forgot */}
                                <div className="flex items-center justify-between gap-3 pt-1">
                                    <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-500 transition hover:text-text-primary">
                                        <input
                                            type="checkbox"
                                            checked={data.remember}
                                            onChange={(e) =>
                                                setData(
                                                    'remember',
                                                    e.target.checked,
                                                )
                                            }
                                            className="h-4 w-4 cursor-pointer rounded border-primary-200 accent-primary-500"
                                        />
                                        Ingat saya
                                    </label>

                                    <Link
                                        href="/forgot-password"
                                        className="text-xs font-medium text-primary-600 underline decoration-primary-400 underline-offset-4 transition hover:text-primary-700"
                                    >
                                        Lupa password?
                                    </Link>
                                </div>
                            </form>

                            <div className="auth-form-actions mt-5">
                                <button
                                    type="submit"
                                    form="login-form"
                                    disabled={processing}
                                    className="group flex h-12 w-full items-center justify-between rounded-xl bg-primary-500 px-5 text-sm font-semibold text-white shadow-sm shadow-primary-500/25 transition-all duration-300 hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <span>
                                        {processing ? 'Memproses...' : 'Masuk'}
                                    </span>

                                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 transition-all duration-300 group-hover:translate-x-1 group-hover:bg-white/25">
                                        {processing ? (
                                            <Icon name="clock" size={16} />
                                        ) : (
                                            <Icon name="arrow-right" size={16} />
                                        )}
                                    </span>
                                </button>
                                <div className="mt-4">
                                    <GoogleAuthButton
                                        label="Lanjutkan dengan Google"
                                    />
                                </div>
                            </div>

                            {/* Register */}
                            <div className="auth-form-login-register mt-6 border-t border-neutral-100 pt-5">
                                <p className="text-center text-[13px] text-neutral-500">
                                    Belum memiliki akun?{' '}
                                    <Link
                                        href="/register"
                                        className="font-semibold text-primary-600 underline decoration-primary-400 underline-offset-4 transition hover:text-primary-700"
                                    >
                                        Daftar sekarang
                                    </Link>
                                </p>
                            </div>

                            <AuthFooter />
                            </div>
                        </div>

                        {/* RIGHT: Visual Panel */}
                        <AuthVisualPanel />
                    </section>

                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white/80 px-4 py-2.5 text-sm font-medium text-neutral-700 shadow-sm transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                    >
                        <Icon name="arrow-left" size={16} />
                        Kembali ke landing page
                    </Link>
                </div>

                {processing && (
                    <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-neutral-950/35 p-4 backdrop-blur-sm">
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="login-loading-title"
                            aria-describedby="login-loading-description"
                            className="w-full max-w-sm animate-[fadeIn_0.25s_ease-out] rounded-3xl border border-orange-100 bg-white p-8 text-center shadow-[0_24px_70px_var(--palette-slate-900-alpha-16)]"
                        >
                            <div className="relative mx-auto flex size-20 items-center justify-center">
                                <span className="absolute inset-0 animate-[spin_2.4s_linear_infinite] rounded-[1.7rem] border-2 border-dashed border-orange-300 motion-reduce:animate-none" />
                                <span className="absolute -top-1 -right-1 size-3 animate-pulse rounded-full bg-primary-500" />
                                <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 text-white shadow-lg shadow-primary-500/30">
                                    <Icon name="box" size={28} />
                                </span>
                            </div>
                            <h2
                                id="login-loading-title"
                                className="mt-6 text-lg font-bold text-neutral-900"
                            >
                                Memvalidasi akun
                            </h2>
                            <p
                                id="login-loading-description"
                                className="mt-2 text-sm leading-6 text-neutral-500"
                            >
                                Sedang memeriksa email dan kata sandi Anda.
                                Mohon tunggu sebentar.
                            </p>
                            <div
                                role="status"
                                aria-label="Login sedang diproses"
                                className="mt-6 flex items-center justify-center gap-2"
                            >
                                <span className="size-2 animate-bounce rounded-full bg-primary-700 motion-reduce:animate-none" />
                                <span className="size-2 animate-bounce rounded-full bg-primary-500 [animation-delay:150ms] motion-reduce:animate-none" />
                                <span className="size-2 animate-bounce rounded-full bg-orange-300 [animation-delay:300ms] motion-reduce:animate-none" />
                            </div>
                        </section>
                    </div>
                )}

                {/* Animation */}
                <style>{`
                    @keyframes fadeIn {
                        from {
                            opacity: 0;
                            transform: translateY(14px);
                        }
                        to {
                            opacity: 1;
                            transform: translateY(0);
                        }
                    }

                    @media (prefers-reduced-motion: reduce) {
                        section {
                            animation: none !important;
                        }
                    }
                `}</style>
            </main>
        <FloatingActions />
        </>
    );
}
