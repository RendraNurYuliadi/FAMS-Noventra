import Icon from '../components/Icon';
import LandingSectionBadge from '../components/LandingSectionBadge';

const programs = ['Informatika', 'Sistem Informasi'];

export default function ApplicationScopeSection() {
    return (
        <section
            id="lingkup-aplikasi"
            className="landing-section relative overflow-hidden bg-[var(--palette-surface-subtle)] px-space-lg py-space-section-sm sm:py-space-section lg:px-space-2xl"
        >
            <div className="pointer-events-none absolute -top-32 -right-32 size-80 rounded-full bg-orange-200/25 blur-3xl" />

            <div className="relative mx-auto max-w-7xl">
                <div className="space-y-6 rounded-3xl border border-orange-200/80 bg-[var(--palette-surface-primary)] p-6 shadow-[0_12px_35px_var(--palette-black-alpha-10)] sm:p-8">
                    <div className="flex items-start gap-4">
                        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-500 text-white">
                            <Icon name="building" size={22} />
                        </span>
                        <div className="max-w-2xl">
                            <LandingSectionBadge label="Ruang Lingkup" />
                            <h2 className="mt-2 text-subheading font-bold text-neutral-900 sm:text-heading">
                                Peminjaman aset di Fakultas Teknologi Informasi
                            </h2>
                            <p className="mt-2 text-body leading-7 text-neutral-600">
                                FAMS mencakup pengelolaan dan pengajuan
                                peminjaman aset untuk program studi di
                                lingkungan FTI.
                            </p>
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        {programs.map((program) => (
                            <article
                                key={program}
                                className="rounded-2xl border border-orange-200/80 bg-[var(--palette-surface-warm)] p-5"
                            >
                                <span className="flex size-10 items-center justify-center rounded-xl bg-primary-500 text-white">
                                    <Icon name="book" size={19} />
                                </span>
                                <p className="mt-4 text-micro font-semibold tracking-[0.12em] text-primary-600 uppercase">
                                    Program Studi
                                </p>
                                <h3 className="mt-1 text-body font-bold text-neutral-900">
                                    {program}
                                </h3>
                                <p className="mt-2 text-caption leading-5 text-neutral-600">
                                    Pengelolaan dan pengajuan peminjaman aset.
                                </p>
                            </article>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
