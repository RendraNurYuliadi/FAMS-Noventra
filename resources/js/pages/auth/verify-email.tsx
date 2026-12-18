import FloatingActions from '../../components/FloatingActions';
import { useState } from 'react';
import { Head, Link, useForm } from '@/lib/next-compat';
import AuthBrand from '../../components/auth/AuthBrand';
import AuthFooter from '../../components/auth/AuthFooter';
import Icon from '../../components/Icon';
import AuthVisualPanel from '../../components/auth/AuthVisualPanel';

type Props = {
    email: string;
    status?: string;
};

export default function VerifyEmail({ email, status }: Props) {
    const { data, setData, post, processing, errors } = useForm({
        email,
        code: '',
    });
    const [codeFocused, setCodeFocused] = useState(false);

    function resend() {
        post('/email/verification-notification', { preserveScroll: true });
    }

    function verify(event: React.FormEvent) {
        event.preventDefault();
        post('/email/verification-verify');
    }

    return (
        <>
            <Head title="Verifikasi Email - FAMS" />

            <main className="auth-page-shell auth-page-enter relative bg-[var(--palette-surface-subtle)] font-sans text-neutral-900">
                {/* Background */}
                <div className="pointer-events-none absolute inset-0">
                    <div className="absolute top-1/2 left-1/4 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-200/35 blur-[110px]" />
                    <div className="absolute top-0 right-0 h-[380px] w-[380px] rounded-full bg-primary-100/50 blur-[100px]" />

                    <div
                        className="absolute inset-0 opacity-30"
                        style={{
                            backgroundImage:
                                'radial-gradient(var(--palette-primary-300) 0.7px, transparent 0.7px)',
                            backgroundSize: '22px 22px',
                        }}
                    />
                </div>

                {/* Main Container */}
                <section className="auth-form-card relative z-10 animate-[fadeIn_0.6s_ease-out] overflow-hidden rounded-[28px] border border-neutral-200/85 bg-white shadow-[0_20px_60px_var(--palette-slate-900-alpha-06)]">
                    {/* LEFT: Verification */}
                    <div className="auth-form-panel flex flex-col">
                        <div className="auth-form-header px-4 pt-5 sm:px-12 sm:pt-8 lg:px-14 lg:pt-11">
                        <AuthBrand />

                        {/* Heading */}
                        <div className="mt-5 mb-0">
                            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-[30px]">
                                Verifikasi email Anda
                            </h1>

                            <p className="mt-1.5 max-w-[350px] text-[13px] leading-6 text-neutral-500">
                                Masukkan kode 6 digit yang dikirim ke email
                                Anda untuk memastikan alamat tersebut benar
                                milik Anda.
                            </p>
                        </div>
                        </div>

                        <div className="auth-form-inputs px-4 py-3 sm:px-12 sm:py-4 lg:px-14">
                        {/* Email Illustration */}
                        <div className="mb-6 flex items-center gap-4 rounded-2xl border border-orange-100 bg-gradient-to-r from-primary-50/80 to-white p-5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-500 text-white shadow-xs shadow-primary-500/25">
                                <Icon name="mail" size={20} />
                            </div>

                            <div className="min-w-0 flex-1">
                                <label
                                    htmlFor="verification-email"
                                    className="text-[10px] font-semibold tracking-wider text-neutral-600"
                                >
                                    EMAIL YANG DIDAFTARKAN
                                </label>
                                <input
                                    id="verification-email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    readOnly={Boolean(email)}
                                    value={data.email}
                                    onChange={(event) =>
                                        setData('email', event.target.value)
                                    }
                                    className="mt-1 h-9 w-full border-0 bg-transparent p-0 text-sm font-medium text-neutral-900 outline-none placeholder:text-neutral-400 read-only:cursor-default"
                                    placeholder="nama@email.com"
                                />
                            </div>
                        </div>
                        {errors.email && (
                            <p className="-mt-4 mb-5 text-xs text-red-600">
                                {errors.email}
                            </p>
                        )}

                        {/* Status */}
                        {status && (
                            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-primary-200 bg-primary-50/70 p-4 text-xs leading-5 text-primary-800">
                                <Icon
                                    name="info"
                                    size={16}
                                    className="mt-0.5 shrink-0 text-primary-600"
                                />
                                <span>{status}</span>
                            </div>
                        )}

                        <form
                            id="email-verification-form"
                            onSubmit={verify}
                            className="space-y-4"
                        >
                            <label
                                htmlFor="verification-code"
                                className="block text-[11px] font-semibold tracking-wider text-neutral-600"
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
                                    {Array.from({ length: 6 }, (_, index) => (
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
                                    ))}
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
                            {errors.code && (
                                <p className="text-xs text-red-600">
                                    {errors.code}
                                </p>
                            )}
                            <p className="text-center text-[11px] leading-5 text-neutral-400">
                                Kode berlaku 10 menit. Periksa folder spam jika
                                belum menerima email.
                            </p>
                            <div className="auth-form-actions pt-1">
                                <button
                                    type="submit"
                                    disabled={
                                        data.code.length !== 6 ||
                                        !data.email ||
                                        processing
                                    }
                                    className="group flex h-12 w-full items-center justify-between rounded-xl bg-primary-500 px-5 text-sm font-semibold text-white shadow-sm shadow-primary-500/25 transition-all duration-300 hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <span>
                                        {processing
                                            ? 'Memverifikasi...'
                                            : 'Verifikasi email'}
                                    </span>
                                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
                                        <Icon name="arrow-right" size={16} />
                                    </span>
                                </button>
                            </div>
                        </form>

                        <div className="auth-form-actions mt-3">
                            <button
                                type="button"
                                onClick={resend}
                                disabled={!data.email || processing}
                                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-5 text-sm font-semibold text-neutral-700 transition hover:border-primary-300 hover:bg-primary-50/50 hover:text-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Icon
                                    name={processing ? 'clock' : 'refresh-cw'}
                                    size={15}
                                />
                                Kirim ulang kode
                            </button>
                        </div>

                        <div className="mt-6 border-t border-neutral-100 pt-5">
                            <Link
                                href="/login"
                                className="group mx-auto flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white text-sm font-semibold text-neutral-700 transition-all duration-300 hover:border-primary-300 hover:bg-primary-50/50 hover:text-primary-600"
                            >
                                <Icon name="arrow-left" size={15} />
                                <span>Kembali ke halaman masuk</span>
                            </Link>
                        </div>

                        <AuthFooter />
                        </div>
                    </div>

                    {/* RIGHT: Visual Panel */}
                    <AuthVisualPanel />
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
