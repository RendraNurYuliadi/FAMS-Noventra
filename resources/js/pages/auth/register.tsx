import { Head, Link, useForm } from '@/lib/next-compat';
import type { FormEvent } from 'react';
import FloatingActions from '../../components/FloatingActions';
import AuthBrand from '../../components/auth/AuthBrand';
import AuthFooter from '../../components/auth/AuthFooter';
import AuthInput from '../../components/auth/AuthInput';
import PasswordInput from '../../components/auth/PasswordInput';
import AuthVisualPanel from '../../components/auth/AuthVisualPanel';
import Icon from '../../components/Icon';
import type { IconName } from '../../components/Icon';
import GoogleAuthButton from '../../components/auth/GoogleAuthButton';
import registerThumbnail from '../../../images/register-thumbnail.png';

type BorrowerType = 'mahasiswa' | 'dosen' | 'staf' | 'eksternal';

const borrowerOptions: {
    value: BorrowerType;
    label: string;
    description: string;
    icon: IconName;
}[] = [
    {
        value: 'mahasiswa',
        label: 'Mahasiswa',
        description: 'Mahasiswa aktif',
        icon: 'user-round',
    },
    {
        value: 'dosen',
        label: 'Dosen',
        description: 'Tenaga pengajar',
        icon: 'user',
    },
    {
        value: 'staf',
        label: 'Tenaga Kependidikan',
        description: 'Staf dan pegawai kampus',
        icon: 'building',
    },
    {
        value: 'eksternal',
        label: 'Pihak Eksternal',
        description: 'Tamu, mitra, atau umum',
        icon: 'users',
    },
];

export default function Register() {
    const {
        data,
        setData,
        post,
        processing,
        errors,
        reset,
    } = useForm({
        name: '',
        email: '',
        phone: '',
        borrower_type: 'mahasiswa' as BorrowerType,
        password: '',
        password_confirmation: '',
    });

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        post('/register', {
            onError: () => {
                document.getElementById('register-errors')?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                });
            },
            onFinish: () => reset('password', 'password_confirmation'),
        });
    }

    const errorLabels: Record<string, string> = {
        name: 'Nama lengkap',
        email: 'Email',
        phone: 'Nomor handphone',
        borrower_type: 'Kategori peminjam',
        password: 'Password',
        password_confirmation: 'Password',
    };

    return (
        <>
            <Head title="Daftar Akun - FAMS" />

            <main className="auth-page-shell auth-page-enter relative bg-[var(--palette-surface-subtle)] font-sans text-neutral-900">
                <div className="pointer-events-none fixed inset-0">
                    <div className="absolute top-1/2 left-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-200/35 blur-[110px]" />
                    <div className="absolute -top-24 -right-24 h-[380px] w-[380px] rounded-full bg-primary-100/50 blur-[100px]" />
                    <div
                        className="absolute inset-0 opacity-30"
                        style={{
                            backgroundImage:
                                'radial-gradient(var(--palette-primary-300) 0.7px, transparent 0.7px)',
                            backgroundSize: '22px 22px',
                        }}
                    />
                </div>

                <section className="auth-form-card auth-form-card-register relative z-10 animate-[fadeIn_0.6s_ease-out] overflow-hidden rounded-[28px] border border-neutral-200/85 bg-white shadow-[0_20px_60px_var(--palette-slate-900-alpha-06)]">
                    <div className="auth-form-panel flex min-h-0 w-full flex-col bg-white">
                        <div className="auth-form-header shrink-0 px-4 pt-5 pb-4 sm:px-9 sm:pt-7">
                            <AuthBrand />
                            <div className="mt-4">
                                <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
                                    Buat akun baru
                                </h1>
                                <p className="mt-1.5 max-w-[350px] text-[13px] leading-6 text-neutral-500">
                                    Isi informasi utama untuk mulai menggunakan
                                    layanan FAMS. Detail lainnya dapat dilengkapi
                                    dari menu profil.
                                </p>
                            </div>
                        </div>

                        <div className="auth-form-inputs min-h-0 flex-1 border-y border-neutral-100 px-4 py-4 sm:px-9 sm:py-6">
                            <form
                                id="register-form"
                                onSubmit={submit}
                                className="space-y-6"
                            >
                                {Object.keys(errors).length > 0 && (
                                    <div
                                        id="register-errors"
                                        role="alert"
                                        aria-live="assertive"
                                        className="scroll-mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900"
                                    >
                                        <p className="text-sm font-semibold">
                                            Pendaftaran belum berhasil. Periksa
                                            bagian berikut:
                                        </p>
                                        <ul className="mt-2 space-y-1.5">
                                            {Object.entries(errors).map(
                                                ([field, message]) => (
                                                    <li key={field}>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                const input =
                                                                    document.getElementById(
                                                                        field,
                                                                    );
                                                                input?.scrollIntoView(
                                                                    {
                                                                        behavior:
                                                                            'smooth',
                                                                        block: 'center',
                                                                    },
                                                                );
                                                                input?.focus({
                                                                    preventScroll: true,
                                                                });
                                                            }}
                                                            className="text-left text-xs leading-5 underline decoration-red-300 underline-offset-2 hover:decoration-red-700"
                                                        >
                                                            <span className="font-semibold">
                                                                {errorLabels[
                                                                    field
                                                                ] ?? field}
                                                                :
                                                            </span>{' '}
                                                            {message}
                                                        </button>
                                                    </li>
                                                ),
                                            )}
                                        </ul>
                                    </div>
                                )}

                                <div className="space-y-4">
                                    <AuthInput
                                        label="NAMA LENGKAP"
                                        name="name"
                                        placeholder="Masukkan nama lengkap"
                                        autoComplete="name"
                                        value={data.name}
                                        onChange={(event) =>
                                            setData('name', event.target.value)
                                        }
                                        error={errors.name}
                                        required
                                    />
                                    <AuthInput
                                        label="EMAIL"
                                        name="email"
                                        type="email"
                                        placeholder="nama@email.com"
                                        autoComplete="email"
                                        value={data.email}
                                        onChange={(event) =>
                                            setData('email', event.target.value)
                                        }
                                        error={errors.email}
                                        required
                                    />
                                    <AuthInput
                                        label="NOMOR HANDPHONE"
                                        name="phone"
                                        type="tel"
                                        placeholder="08xxxxxxxxxx"
                                        autoComplete="tel"
                                        value={data.phone}
                                        onChange={(event) =>
                                            setData('phone', event.target.value)
                                        }
                                        error={errors.phone}
                                        required
                                    />
                                </div>

                                <fieldset>
                                    <legend className="mb-2 text-[11px] font-semibold tracking-wider text-neutral-600">
                                        KATEGORI PEMINJAM
                                    </legend>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        {borrowerOptions.map((option) => (
                                            <button
                                                key={option.value}
                                                id={
                                                    option.value === 'mahasiswa'
                                                        ? 'borrower_type'
                                                        : undefined
                                                }
                                                type="button"
                                                aria-pressed={
                                                    data.borrower_type ===
                                                    option.value
                                                }
                                                onClick={() =>
                                                    setData(
                                                        'borrower_type',
                                                        option.value,
                                                    )
                                                }
                                                className={`rounded-xl border p-3.5 text-left transition ${
                                                    data.borrower_type ===
                                                    option.value
                                                        ? 'border-primary-500 bg-primary-50/75 ring-1 ring-primary-500/20'
                                                        : 'border-neutral-200 bg-white hover:border-primary-300 hover:bg-primary-50/30'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-sm font-semibold text-text-primary">
                                                        {option.label}
                                                    </span>
                                                    <Icon
                                                        name={option.icon}
                                                        size={17}
                                                    />
                                                </div>
                                                <p className="mt-1 text-xs text-gray-500">
                                                    {option.description}
                                                </p>
                                            </button>
                                        ))}
                                    </div>
                                    {errors.borrower_type && (
                                        <p className="mt-2 text-xs text-red-600">
                                            {errors.borrower_type}
                                        </p>
                                    )}
                                </fieldset>

                                <PasswordInput
                                    label="PASSWORD"
                                    name="password"
                                    placeholder="Minimal 8 karakter"
                                    autoComplete="new-password"
                                    value={data.password}
                                    onChange={(event) =>
                                        setData((current) => ({
                                            ...current,
                                            password: event.target.value,
                                            password_confirmation:
                                                event.target.value,
                                        }))
                                    }
                                    error={
                                        errors.password ??
                                        errors.password_confirmation
                                    }
                                    required
                                />
                                <input
                                    type="hidden"
                                    name="password_confirmation"
                                    value={data.password_confirmation}
                                    readOnly
                                />
                            </form>
                        </div>

                        <div className="auth-form-actions shrink-0 px-4 py-3 sm:px-9 sm:py-4">
                            <button
                                type="submit"
                                form="register-form"
                                disabled={processing}
                                className="group flex h-12 w-full items-center justify-between rounded-xl bg-primary-500 px-5 text-sm font-semibold text-white shadow-sm shadow-primary-500/25 transition-all duration-300 hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <span>
                                    {processing
                                        ? 'Memproses...'
                                        : 'Buat Akun FAMS'}
                                </span>
                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 transition-all duration-300 group-hover:translate-x-1 group-hover:bg-white/25">
                                    {processing ? (
                                        <Icon name="clock" size={16} />
                                    ) : (
                                        <Icon name="arrow-right" size={16} />
                                    )}
                                </span>
                            </button>
                            <div className="mt-3">
                                <GoogleAuthButton
                                    label="Daftar dengan Google"
                                />
                            </div>
                        </div>

                        <div className="shrink-0 px-4 pb-4 sm:px-9">
                            <div className="mt-3 flex items-center justify-center gap-1.5 text-[12px] text-neutral-500">
                                Sudah memiliki akun?
                                <Link
                                    href="/login"
                                    className="font-semibold text-primary-600 underline decoration-primary-400 underline-offset-4 transition hover:text-primary-700"
                                >
                                    Masuk sekarang
                                </Link>
                            </div>
                            <AuthFooter />
                        </div>
                    </div>
                    <AuthVisualPanel
                        image={registerThumbnail}
                        imageAlt="Ilustrasi pendaftaran akun FAMS"
                    />
                </section>
                <style>{`
                    @keyframes fadeIn {
                        from { opacity: 0; transform: translateY(14px); }
                        to { opacity: 1; transform: translateY(0); }
                    }
                    @media (prefers-reduced-motion: reduce) {
                        section { animation: none !important; }
                    }
                `}</style>
            </main>
            <FloatingActions />
        </>
    );
}
