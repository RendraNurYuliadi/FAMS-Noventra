import { useState } from 'react';
import Icon from '../components/Icon';

export default function SubscriptionSection() {
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');

    function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setMessage('Masukkan alamat email yang valid.');
            return;
        }

        setMessage(
            'Form demo berhasil divalidasi. Fitur subscription belum terhubung ke server.',
        );
    }

    return (
        <section className="landing-section relative overflow-hidden bg-[var(--palette-surface-subtle)] px-space-lg py-space-section-sm lg:px-space-2xl">
            {/* Background Decoration */}
            <div className="pointer-events-none absolute top-10 -left-32 h-72 w-72 rounded-full bg-[var(--palette-primary-500)]/10 blur-3xl" />
            <div className="pointer-events-none absolute right-0 -bottom-32 h-80 w-80 rounded-full bg-orange-200/40 blur-3xl" />

            <div className="relative mx-auto max-w-7xl">
                <div className="relative overflow-hidden rounded-3xl border border-orange-200/80 bg-gradient-to-br from-white via-[var(--palette-surface-warm)] to-[var(--palette-surface-warm-end)] px-7 py-12 shadow-[0_16px_45px_var(--palette-primary-500-alpha-08)] sm:px-12 sm:py-16 lg:px-16">
                    {/* Orange Decoration */}
                    <div className="pointer-events-none absolute -top-32 -right-24 h-80 w-80 rounded-full bg-[var(--palette-primary-500)]/15 blur-3xl" />
                    <div className="pointer-events-none absolute -bottom-40 left-1/3 h-72 w-72 rounded-full bg-orange-500/10 blur-3xl" />

                    <div className="relative grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
                        {/* LEFT: CONTENT */}
                        <div className="max-w-xl">
                            <span className="inline-flex items-center gap-2 rounded-full border border-orange-200/80 bg-white/90 px-4 py-2 text-micro font-semibold tracking-[0.18em] text-primary-600 shadow-2xs">
                                <span className="h-1.5 w-1.5 rounded-full bg-primary-500" />
                                INFORMASI FAMS
                            </span>

                            <h2 className="mt-6 text-display-sm leading-tight font-bold tracking-tight text-neutral-900 sm:text-display-md">
                                Dapatkan informasi dan
                                <span className="block text-primary-600">
                                    pembaruan terbaru.
                                </span>
                            </h2>

                            <p className="mt-5 max-w-lg text-body leading-8 text-neutral-600">
                                Formulir ini merupakan contoh tampilan
                                subscription untuk mendapatkan informasi seputar
                                pengelolaan aset dan fasilitas FAMS.
                            </p>

                            <div className="mt-8 flex items-center gap-3">
                                <div className="h-[2px] w-10 bg-primary-500" />
                                <span className="text-micro font-medium tracking-[0.18em] text-neutral-500">
                                    STAY CONNECTED WITH FAMS
                                </span>
                            </div>
                        </div>

                        {/* RIGHT: SUBSCRIPTION FORM */}
                        <div className="relative rounded-2xl border border-orange-100 bg-white/95 p-6 shadow-xs sm:p-8">
                            <div className="mb-7 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-500 text-white shadow-xs shadow-primary-500/25">
                                <Icon name="mail" size={23} />
                            </div>

                            <h3 className="text-heading font-bold text-neutral-900">
                                Berlangganan Informasi
                            </h3>

                            <p className="mt-2 text-caption leading-6 text-neutral-500">
                                Masukkan email untuk mencoba formulir
                                subscription FAMS.
                            </p>

                            <form onSubmit={handleSubmit} className="mt-7">
                                <label
                                    htmlFor="subscription-email"
                                    className="mb-3 block text-caption font-semibold text-neutral-700"
                                >
                                    Alamat email
                                </label>

                                <div className="flex flex-col gap-3 sm:flex-row">
                                    <input
                                        id="subscription-email"
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(event) =>
                                            setEmail(event.target.value)
                                        }
                                        placeholder="nama@email.com"
                                        className="min-w-0 flex-1 rounded-xl border border-neutral-200 bg-neutral-50/70 px-4 py-3.5 text-body text-neutral-900 transition outline-none placeholder:text-neutral-400 focus:border-primary-400 focus:bg-white focus:ring-2 focus:ring-primary-100"
                                    />

                                    <button
                                        type="submit"
                                        className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary-500 px-6 py-3.5 text-body font-semibold text-white shadow-xs shadow-primary-500/25 transition hover:bg-primary-600"
                                    >
                                        Berlangganan
                                        <Icon name="arrow-right" size={16} />
                                    </button>
                                </div>

                                {message && (
                                    <p
                                        aria-live="polite"
                                        className="mt-4 text-caption leading-6 text-primary-600"
                                    >
                                        {message}
                                    </p>
                                )}

                                <p className="mt-4 text-micro leading-5 text-neutral-400">
                                    Belum ada email yang disimpan atau dikirim.
                                </p>
                            </form>
                        </div>
                    </div>

                    {/* Bottom Accent */}
                    <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-[var(--palette-primary-600)] via-[var(--palette-primary-500)] to-orange-300" />
                </div>
            </div>
        </section>
    );
}
