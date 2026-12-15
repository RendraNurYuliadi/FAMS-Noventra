import { Head, Link, useForm } from '@/lib/next-compat';
import AuthBrand from '../../components/auth/AuthBrand';
import AuthFooter from '../../components/auth/AuthFooter';
import Icon from '../../components/Icon';
import AuthVisualPanel from '../../components/auth/AuthVisualPanel';

type Props = {
    status?: string;
};

export default function VerifyEmail({ status }: Props) {
    const { post, processing } = useForm({});

    function resend() {
        post('/email/verification-notification');
    }

    return (
        <>
            <Head title="Verifikasi Email — FAMS" />

            <main className="auth-page-shell auth-page-enter relative bg-[#F8F9FB] font-sans text-neutral-900">
                {/* Background */}
                <div className="pointer-events-none absolute inset-0">
                    <div className="absolute top-1/2 left-1/4 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-200/35 blur-[110px]" />
                    <div className="absolute top-0 right-0 h-[380px] w-[380px] rounded-full bg-primary-100/50 blur-[100px]" />

                    <div
                        className="absolute inset-0 opacity-30"
                        style={{
                            backgroundImage:
                                'radial-gradient(#FDBA74 0.7px, transparent 0.7px)',
                            backgroundSize: '22px 22px',
                        }}
                    />
                </div>

                {/* Main Container */}
                <section className="auth-form-card relative z-10 animate-[fadeIn_0.6s_ease-out] overflow-hidden rounded-[28px] border border-neutral-200/85 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.06)]">
                    {/* LEFT: Verification */}
                    <div className="auth-form-panel flex flex-col">
                        <div className="auth-form-header px-4 pt-5 sm:px-12 sm:pt-8 lg:px-14 lg:pt-11">
                        <AuthBrand />

                        {/* Heading */}
                        <div className="mt-5 mb-0">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/80 bg-primary-50 px-3 py-1 text-[9px] font-semibold tracking-[0.18em] text-primary-600">
                                <span className="size-1.5 rounded-full bg-primary-500" />
                                EMAIL VERIFICATION
                            </span>

                            <h1 className="mt-3 text-2xl font-bold tracking-tight text-neutral-900 sm:text-[30px]">
                                Verifikasi email Anda
                            </h1>

                            <p className="mt-1.5 max-w-[350px] text-[13px] leading-6 text-neutral-500">
                                Satu langkah lagi. Silakan verifikasi alamat
                                email Anda melalui tautan yang telah kami
                                kirimkan sebelum melanjutkan ke FAMS.
                            </p>
                        </div>
                        </div>

                        <div className="auth-form-inputs px-4 py-3 sm:px-12 sm:py-4 lg:px-14">
                        {/* Email Illustration */}
                        <div className="mb-6 flex items-center gap-4 rounded-2xl border border-orange-100 bg-gradient-to-r from-primary-50/80 to-white p-5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-500 text-white shadow-xs shadow-primary-500/25">
                                <Icon name="mail" size={20} />
                            </div>

                            <div>
                                <p className="text-sm font-semibold text-neutral-900">
                                    Periksa kotak masuk email
                                </p>

                                <p className="mt-1 text-xs leading-5 text-neutral-500">
                                    Cari email verifikasi dari FAMS, lalu klik
                                    tautan yang tersedia.
                                </p>
                            </div>
                        </div>

                        {/* Status */}
                        {status === 'verification-link-sent' && (
                            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-green-200 bg-green-50 p-4 text-xs leading-5 text-green-800">
                                <Icon
                                    name="check-circle"
                                    size={16}
                                    className="mt-0.5 shrink-0"
                                />
                                <span>
                                    Tautan verifikasi baru berhasil dikirim ke
                                    email Anda.
                                </span>
                            </div>
                        )}

                        {/* Help */}
                        <p className="mt-4 text-center text-xs leading-5 text-neutral-400">
                            Tidak menerima email? Periksa folder spam atau coba
                            kirim ulang tautan verifikasi.
                        </p>

                        <div className="auth-form-actions mt-5">
                            {/* Resend Button */}
                            <button
                                type="button"
                                onClick={resend}
                                disabled={processing}
                                className="group flex h-12 w-full items-center justify-between rounded-xl bg-primary-500 px-5 text-sm font-semibold text-white shadow-sm shadow-primary-500/25 transition-all duration-300 hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <span>
                                    {processing
                                        ? 'Mengirim...'
                                        : 'Kirim Ulang Email Verifikasi'}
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

                        {/* Logout */}
                        <div className="mt-6 border-t border-neutral-100 pt-5">
                            <Link
                                href="/logout"
                                method="post"
                                as="button"
                                className="group mx-auto flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white text-sm font-semibold text-neutral-700 transition-all duration-300 hover:border-primary-300 hover:bg-primary-50/50 hover:text-primary-600"
                            >
                                <Icon name="arrow-left" size={15} />
                                <span>Keluar dari akun</span>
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
        </>
    );
}
