import FloatingActions from '../../components/FloatingActions';
import { Head, Link, useForm } from '@/lib/next-compat';
import { useState } from 'react';
import AuthBrand from '../../components/auth/AuthBrand';
import AuthThemeToggle from '../../components/AuthThemeToggle';
import AuthFooter from '../../components/auth/AuthFooter';
import Icon from '../../components/Icon';
import AuthVisualPanel from '../../components/auth/AuthVisualPanel';
import verificationCodeThumbnail from '../../../images/verification-code-thumbnail.png';

type Props = {
    email: string;
    status?: string;
};

export default function PasswordResetSent({ email, status }: Props) {
    const { data, setData, post, processing, errors } = useForm({
        email,
        code: '',
    });

    const [codeFocused, setCodeFocused] = useState(false);

    function continueToReset() {
        post('/forgot-password/verify');
    }

    function resendCode() {
        post('/forgot-password', {
            preserveScroll: true,
            onSuccess: () => setData('code', ''),
        });
    }

    return (
        <>
            <Head title="Verifikasi Reset Password - FAMS" />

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
                    {/* LEFT: Verification Form */}
                    <div className="auth-form-panel flex flex-col">
                        <div className="auth-form-header px-4 pt-5 sm:px-12 sm:pt-8 lg:px-14 lg:pt-11">
                        <div className="flex items-center justify-between gap-3">
                            <AuthBrand />
                            <AuthThemeToggle />
                        </div>

                        {/* Heading */}
                        <div className="mt-5 mb-0">
                            <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-semibold">
                                <span className="rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1.5 text-primary-600">
                                    1. Email
                                </span>
                                <span className="text-neutral-300">→</span>
                                <span className="rounded-full bg-primary-500 px-2.5 py-1.5 text-white">
                                    2. Kode OTP
                                </span>
                                <span className="text-neutral-300">→</span>
                                <span className="rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-neutral-400">
                                    3. Password Baru
                                </span>
                            </div>

                            <h1 className="mt-3.5 text-2xl font-bold tracking-tight text-neutral-900 sm:text-[30px]">
                                Masukkan kode verifikasi
                            </h1>

                            <p className="mt-1.5 max-w-[360px] text-[13px] leading-6 text-neutral-500">
                                Masukkan 6 digit kode yang dikirim ke email Anda
                                untuk melanjutkan reset password.
                            </p>
                        </div>
                        </div>

                        <div className="auth-form-inputs px-4 py-3 sm:px-12 sm:py-4 lg:px-14">
                        {/* Email Information */}
                        <div className="mb-5 flex items-center gap-3 rounded-2xl border border-orange-100 bg-gradient-to-r from-primary-50/80 to-white p-4">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500 text-white shadow-xs shadow-primary-500/25">
                                <Icon name="mail" size={19} />
                            </div>

                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-neutral-900">
                                    Kode verifikasi dikirim ke
                                </p>
                                <p className="mt-0.5 text-xs leading-5 break-all text-neutral-500">
                                    {data.email || 'Email belum diisi'}
                                </p>
                            </div>
                        </div>

                        {/* Status */}
                        {status && (
                            <div
                                role="status"
                                className="mb-5 flex items-start gap-2.5 rounded-xl border border-primary-200 bg-primary-50/70 p-4 text-xs leading-5 text-primary-800"
                            >
                                <Icon
                                    name="info"
                                    size={16}
                                    className="mt-0.5 shrink-0 text-primary-600"
                                />
                                <span>{status}</span>
                            </div>
                        )}

                        {/* Verification Form */}
                        <form
                            id="verification-code-form"
                            onSubmit={(event) => {
                                event.preventDefault();
                                continueToReset();
                            }}
                            className="space-y-4 sm:space-y-5"
                        >
                            <div className="mb-5">
                                <label
                                    htmlFor="verification-code"
                                    className="mb-2.5 block text-[11px] font-semibold tracking-wider text-neutral-600"
                                >
                                    KODE VERIFIKASI
                                </label>

                                <div
                                    className={`relative flex h-[62px] items-center justify-center rounded-2xl border bg-neutral-50/60 transition ${
                                        codeFocused
                                            ? 'border-primary-400 bg-white ring-2 ring-primary-100'
                                            : 'border-neutral-200'
                                    }`}
                                >
                                    <div
                                        aria-hidden="true"
                                        className="flex gap-2 sm:gap-2.5"
                                    >
                                        {Array.from(
                                            { length: 6 },
                                            (_, index) => (
                                                <span
                                                    key={index}
                                                    className={`flex h-10 w-9 items-center justify-center rounded-xl border text-lg font-bold transition sm:w-10 ${
                                                        data.code[index]
                                                            ? 'border-primary-400 bg-primary-50 text-primary-600 shadow-2xs'
                                                            : 'border-neutral-200 bg-white text-neutral-300'
                                                    }`}
                                                >
                                                    {data.code[index] || '•'}
                                                </span>
                                            ),
                                        )}
                                    </div>

                                    <input
                                        id="verification-code"
                                        aria-label="Masukkan kode verifikasi 6 digit"
                                        autoComplete="one-time-code"
                                        inputMode="numeric"
                                        pattern="[0-9]*"
                                        maxLength={6}
                                        value={data.code}
                                        onChange={(event) =>
                                            setData(
                                                'code',
                                                event.target.value
                                                    .replace(/\D/g, '')
                                                    .slice(0, 6),
                                            )
                                        }
                                        onFocus={() => setCodeFocused(true)}
                                        onBlur={() => setCodeFocused(false)}
                                        className="absolute inset-0 h-full w-full cursor-text opacity-0"
                                    />
                                </div>

                                <div className="mt-3 flex items-center justify-between gap-3 text-[11px]">
                                    <span className="text-neutral-400">
                                        Masukkan kode 6 digit
                                    </span>

                                    <button
                                        type="button"
                                        onClick={resendCode}
                                        disabled={processing}
                                        className="font-semibold text-primary-600 underline underline-offset-2 transition hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        Kirim ulang kode
                                    </button>
                                </div>

                                {errors.code && (
                                    <p className="mt-2 text-xs text-red-600">
                                        {errors.code}
                                    </p>
                                )}
                            </div>

                            {/* Information */}
                            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-orange-100 bg-primary-50/50 p-3.5 text-[11px] leading-4 text-neutral-600">
                                <Icon
                                    name="info"
                                    size={14}
                                    className="mt-0.5 shrink-0 text-primary-600"
                                />
                                <span>
                                    Kode hanya berlaku selama 10 menit dan
                                    maksimal 5 kali percobaan.
                                </span>
                            </div>
                        </form>

                        <div className="auth-form-actions mt-4">
                            <button
                                type="submit"
                                form="verification-code-form"
                                disabled={data.code.length !== 6 || processing}
                                className="group flex h-12 w-full items-center justify-between rounded-xl bg-primary-500 px-5 text-sm font-semibold text-white shadow-sm shadow-primary-500/25 transition-all duration-300 hover:bg-primary-600 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400 disabled:shadow-none"
                            >
                                <span>
                                    {processing
                                        ? 'Memverifikasi...'
                                        : 'Verifikasi & Lanjutkan'}
                                </span>

                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 transition-all duration-300 group-hover:translate-x-1 group-hover:bg-white/25">
                                    <Icon name="arrow-right" size={16} />
                                </span>
                            </button>
                        </div>

                        {/* Back to Email */}
                        <div className="mt-6 border-t border-neutral-100 pt-5 text-center">
                            <p className="text-[13px] text-neutral-500">
                                Perlu mengganti alamat email?
                            </p>
                            <Link
                                href="/forgot-password"
                                className="mx-auto mt-2 block w-fit text-sm font-semibold text-primary-600 underline decoration-primary-400 underline-offset-4 transition hover:text-primary-700"
                            >
                                Ganti alamat email
                            </Link>
                        </div>

                        <AuthFooter />
                        </div>
                    </div>

                    {/* RIGHT: Visual Panel */}
                    <AuthVisualPanel
                        image={verificationCodeThumbnail}
                        imageAlt="Ilustrasi verifikasi kode OTP melalui email"
                    />
                </section>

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
