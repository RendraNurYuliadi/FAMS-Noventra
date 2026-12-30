import FloatingActions from '../../components/FloatingActions';
import { Head, Link, useForm } from '@/lib/next-compat';
import AuthInput from '../../components/auth/AuthInput';
import AuthBrand from '../../components/auth/AuthBrand';
import AuthThemeToggle from '../../components/AuthThemeToggle';
import AuthFooter from '../../components/auth/AuthFooter';
import Icon from '../../components/Icon';
import AuthVisualPanel from '../../components/auth/AuthVisualPanel';
import emailVerificationThumbnail from '../../../images/email-verification-thumbnail.png';

type Props = {
    status?: string;
};

export default function ForgotPassword({ status }: Props) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    function submit(e: React.FormEvent) {
        e.preventDefault();

        post('/forgot-password');
    }

    return (
        <>
            <Head title="Lupa Password - FAMS" />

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

                {/* Main Container */}
                <section className="auth-form-card relative z-10 animate-[fadeIn_0.6s_ease-out] overflow-hidden rounded-[28px] border border-neutral-200/85 bg-white shadow-[0_20px_60px_var(--palette-slate-900-alpha-06)]">
                    {/* LEFT: Forgot Password Form */}
                    <div className="auth-form-panel flex flex-col">
                        <div className="auth-form-header px-4 pt-5 sm:px-12 sm:pt-8 lg:px-14 lg:pt-11">
                        <div className="flex items-center justify-between gap-3">
                            <AuthBrand />
                            <AuthThemeToggle />
                        </div>

                        {/* Heading */}
                        <div className="mt-5 mb-0">
                            <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-semibold">
                                <span className="rounded-full bg-primary-500 px-2.5 py-1.5 text-white">
                                    1. Email
                                </span>
                                <span className="text-neutral-300">→</span>
                                <span className="rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-neutral-400">
                                    2. Kode OTP
                                </span>
                                <span className="text-neutral-300">→</span>
                                <span className="rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-neutral-400">
                                    3. Password Baru
                                </span>
                            </div>

                            <h1 className="mt-3.5 text-2xl font-bold tracking-tight text-neutral-900 sm:text-[30px]">
                                Lupa password?
                            </h1>

                            <p className="mt-1.5 max-w-[360px] text-[13px] leading-6 text-neutral-500">
                                Masukkan email akun Anda. Setelah kode berhasil
                                dikirim, Anda langsung diarahkan ke halaman
                                verifikasi untuk memasukkan kode 6 digit.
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

                        {/* Forgot Password Form */}
                        <form
                            id="forgot-password-form"
                            onSubmit={submit}
                            className="space-y-4 sm:space-y-5"
                        >
                            <AuthInput
                                label="EMAIL"
                                name="email"
                                type="email"
                                placeholder="nama@email.com"
                                autoComplete="email"
                                value={data.email}
                                onChange={(e) =>
                                    setData('email', e.target.value)
                                }
                                error={errors.email}
                                required
                            />
                        </form>

                        <div className="auth-form-actions mt-5">
                            <button
                                type="submit"
                                form="forgot-password-form"
                                disabled={processing}
                                className="group flex h-12 w-full items-center justify-between rounded-xl bg-primary-500 px-5 text-sm font-semibold text-white shadow-sm shadow-primary-500/25 transition-all duration-300 hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <span>
                                    {processing
                                        ? 'Mengirim kode...'
                                        : 'Kirim Kode Verifikasi'}
                                </span>

                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 transition-all duration-300 group-hover:translate-x-1 group-hover:bg-white/25">
                                    {processing ? (
                                        <Icon name="clock" size={16} />
                                    ) : (
                                        <Icon name="arrow-right" size={16} />
                                    )}
                                </span>
                            </button>
                        </div>

                        {/* Back to Login */}
                        <div className="mt-6 border-t border-neutral-100 pt-5 text-center">
                            <p className="text-[13px] text-neutral-500">
                                Ingat password Anda?
                            </p>

                            <Link
                                href="/login"
                                className="mx-auto mt-2 block w-fit text-sm font-semibold text-primary-600 underline decoration-primary-400 underline-offset-4 transition hover:text-primary-700"
                            >
                                Kembali ke halaman login
                            </Link>
                        </div>

                        <AuthFooter />
                        </div>
                    </div>

                    {/* RIGHT: Visual Panel */}
                    <AuthVisualPanel
                        image={emailVerificationThumbnail}
                        imageAlt="Ilustrasi pengiriman kode verifikasi ke email"
                    />
                </section>

                {/* Animation */}
                <style>{`
                    @keyframes fadeIn {
                        from {
                            opacity: 0                            ;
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
