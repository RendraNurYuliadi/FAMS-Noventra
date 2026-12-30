import FloatingActions from '../../components/FloatingActions';
import { Head, Link, useForm } from '@/lib/next-compat';
import { useState } from 'react';
import PasswordInput from '../../components/auth/PasswordInput';
import AuthInput from '../../components/auth/AuthInput';
import AuthBrand from '../../components/auth/AuthBrand';
import AuthThemeToggle from '../../components/AuthThemeToggle';
import AuthFooter from '../../components/auth/AuthFooter';
import Icon from '../../components/Icon';
import AuthVisualPanel from '../../components/auth/AuthVisualPanel';
import DashboardWelcomePopup from '../../components/dashboard/DashboardWelcomePopup';
import updatePasswordThumbnail from '../../../images/update-password-thumbnail.png';

type ResetUser = {
    id: string;
    name: string;
    role: string;
    avatar?: string;
};

type Props = {
    email: string;
};

export default function ResetPassword({ email }: Props) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email,
        password: '',
        password_confirmation: '',
    });
    const [resetUser, setResetUser] = useState<ResetUser | null>(null);
    const [successError, setSuccessError] = useState('');

    function submit(e: React.FormEvent) {
        e.preventDefault();

        post('/reset-password', {
            onSuccess: (result) => {
                if (!result.user) {
                    setSuccessError(
                        'Kata sandi telah diperbarui, tetapi informasi akun tidak berhasil dimuat. Silakan masuk kembali.',
                    );
                    return;
                }
                setSuccessError('');
                setResetUser(result.user);
            },
            onFinish: () => reset('password', 'password_confirmation'),
        });
    }

    return (
        <>
            <Head title="Reset Password - FAMS" />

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
                    {/* LEFT: Reset Password Form */}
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
                                <span className="rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1.5 text-primary-600">
                                    2. Kode OTP
                                </span>
                                <span className="text-neutral-300">→</span>
                                <span className="rounded-full bg-primary-500 px-2.5 py-1.5 text-white">
                                    3. Password Baru
                                </span>
                            </div>

                            <h1 className="mt-3.5 text-2xl font-bold tracking-tight text-neutral-900 sm:text-[30px]">
                                Buat password baru
                            </h1>

                            <p className="mt-1.5 max-w-[350px] text-[13px] leading-6 text-neutral-500">
                                Buat password baru yang kuat untuk mengamankan
                                akun FAMS Anda.
                            </p>
                        </div>
                        </div>

                        <div className="auth-form-inputs px-4 py-3 sm:px-12 sm:py-4 lg:px-14">
                        {successError && (
                            <p
                                role="alert"
                                className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800"
                            >
                                {successError}
                            </p>
                        )}

                        {/* Reset Form */}
                        <form
                            id="reset-password-form"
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

                            <PasswordInput
                                label="PASSWORD BARU"
                                name="password"
                                placeholder="Masukkan password baru"
                                autoComplete="new-password"
                                value={data.password}
                                onChange={(e) =>
                                    setData('password', e.target.value)
                                }
                                error={errors.password}
                                required
                            />

                            <PasswordInput
                                label="KONFIRMASI PASSWORD"
                                name="password_confirmation"
                                placeholder="Ulangi password baru"
                                autoComplete="new-password"
                                value={data.password_confirmation}
                                onChange={(e) =>
                                    setData(
                                        'password_confirmation',
                                        e.target.value,
                                    )
                                }
                                error={errors.password_confirmation}
                                required
                            />

                        </form>

                        <div className="auth-form-actions mt-5">
                            <button
                                type="submit"
                                form="reset-password-form"
                                disabled={processing}
                                className="group flex h-12 w-full items-center justify-between rounded-xl bg-primary-500 px-5 text-sm font-semibold text-white shadow-sm shadow-primary-500/25 transition-all duration-300 hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <span>
                                    {processing
                                        ? 'Memproses...'
                                        : 'Ubah Password'}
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
                                Ingin membatalkan reset password?
                            </p>
                            <Link
                                href="/login"
                                className="mx-auto mt-2 block w-fit text-sm font-semibold text-primary-600 underline decoration-primary-400 underline-offset-4 transition hover:text-primary-700"
                            >
                                Kembali ke login
                            </Link>
                        </div>

                        <AuthFooter />
                        </div>
                    </div>

                    {/* RIGHT: Visual Panel */}
                    <AuthVisualPanel
                        image={updatePasswordThumbnail}
                        imageAlt="Ilustrasi pembaruan password akun"
                    />
                </section>

                <DashboardWelcomePopup
                    userOverride={resetUser}
                    variant="password-reset"
                    redirectTo="/login"
                />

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
