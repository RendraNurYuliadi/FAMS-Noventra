import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import SectionHeading from '../components/SectionHeading';
import Icon from '../components/Icon';

import type { IconName } from '../components/Icon';

export const howItWorksSteps: {
    n: string;
    icon: IconName;
    title: string;
    subtitle: string;
    text: string;
    details: string[];
    result: string;
}[] = [
    {
        n: '01',
        icon: 'search',
        title: 'Cari & Pilih Aset',
        subtitle: 'Temukan kebutuhan fasilitas',
        text: 'Temukan barang atau ruangan yang dibutuhkan dan periksa ketersediaannya sebelum mengajukan peminjaman.',
        details: [
            'Jelajahi katalog barang dan ruangan.',
            'Lihat foto, kategori, lokasi, dan kondisi aset.',
            'Periksa status ketersediaan aset.',
        ],
        result: 'Aset yang sesuai berhasil ditemukan.',
    },
    {
        n: '02',
        icon: 'file',
        title: 'Ajukan Peminjaman',
        subtitle: 'Lengkapi informasi pengajuan',
        text: 'Buat pengajuan dengan mengisi tujuan penggunaan, periode peminjaman, serta informasi penanggung jawab.',
        details: [
            'Pilih aset yang akan dipinjam.',
            'Tentukan tanggal dan durasi peminjaman.',
            'Isi tujuan kegiatan dan data penanggung jawab.',
            'Kirim pengajuan untuk diproses.',
        ],
        result: 'Pengajuan tercatat dan menunggu persetujuan.',
    },
    {
        n: '03',
        icon: 'check',
        title: 'Persetujuan Pengelola',
        subtitle: 'Verifikasi dan konfirmasi',
        text: 'Pengelola memeriksa detail pengajuan, ketersediaan aset, serta kesesuaian dengan kebijakan fakultas.',
        details: [
            'Pengelola menerima notifikasi pengajuan.',
            'Periksa jadwal dan ketersediaan aset.',
            'Evaluasi tujuan dan kelengkapan pengajuan.',
            'Setujui atau tolak pengajuan disertai keterangan.',
        ],
        result: 'Peminjam menerima status keputusan pengajuan.',
    },
    {
        n: '04',
        icon: 'package',
        title: 'Gunakan & Kembalikan',
        subtitle: 'Serah terima dan pemeriksaan',
        text: 'Aset diserahkan kepada peminjam, digunakan sesuai kebutuhan, kemudian dikembalikan untuk diverifikasi kondisinya.',
        details: [
            'Lakukan serah terima dan pemeriksaan awal.',
            'Gunakan aset sesuai tujuan peminjaman.',
            'Kembalikan aset sesuai jadwal.',
            'Pengelola memeriksa kondisi dan mencatat pengembalian.',
        ],
        result: 'Peminjaman selesai dan riwayat tersimpan.',
    },
];

export default function HowItWorksSection() {
    const [selectedStep, setSelectedStep] = useState<
        (typeof howItWorksSteps)[number] | null
    >(null);

    useEffect(() => {
        if (!selectedStep) return;

        const previousOverflow = document.body.style.overflow;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setSelectedStep(null);
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [selectedStep]);

    return (
        <section
            id="cara-kerja"
            className="landing-section relative overflow-hidden bg-[var(--palette-surface-subtle)] px-space-lg py-space-section text-neutral-900 sm:py-space-section-lg lg:px-space-2xl"
        >
            {/* Background Decoration */}
            <div className="pointer-events-none absolute top-20 -right-40 h-96 w-96 rounded-full bg-orange-200/35 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-primary-100/50 blur-3xl" />

            <div className="relative mx-auto max-w-7xl">
                {/* Section Heading */}
                <div className="flex flex-col gap-space-2xl lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-2xl">
                        <SectionHeading
                            title="Dari pengajuan hingga pengembalian."
                            description="Proses peminjaman aset dirancang lebih terstruktur, transparan, dan mudah dipantau melalui satu sistem terintegrasi."
                            centered={false}
                            landingBadge
                            badgeLabel="Alur Kerja"
                        />
                    </div>

                    <div className="flex shrink-0 items-center gap-space-md rounded-2xl border border-orange-200/80 bg-white px-5 py-space-lg shadow-xs">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-500 text-white shadow-xs shadow-primary-500/20">
                            <Icon name="workflow" size={21} />
                        </div>

                        <div>
                            <p className="text-caption font-semibold text-neutral-900">
                                4 Tahapan Utama
                            </p>
                            <p className="mt-space-xs text-micro text-neutral-500">
                                Alur peminjaman FAMS
                            </p>
                        </div>
                    </div>
                </div>

                {/* Process Timeline */}
                <div className="relative mt-10 sm:mt-12">
                    <div className="mb-7 hidden items-center gap-3 lg:flex">
                        <span className="text-[10px] font-bold tracking-[0.2em] text-neutral-400 uppercase">
                            START
                        </span>
                        <div className="h-px flex-1 bg-gradient-to-r from-primary-400/70 via-neutral-200 to-primary-400/70" />
                        <span className="text-[10px] font-bold tracking-[0.2em] text-neutral-400 uppercase">
                            FINISH
                        </span>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {howItWorksSteps.map((step, index) => (
                            <button
                                key={step.n}
                                type="button"
                                onClick={() => setSelectedStep(step)}
                                aria-label={step.title}
                                className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-neutral-200/85 bg-white p-6 text-left shadow-[0_2px_12px_var(--palette-black-alpha-08)] transition-all duration-300 hover:-translate-y-1.5 hover:border-primary-300 hover:shadow-[0_18px_40px_var(--palette-black-alpha-18)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500"
                            >
                                {/* Card Header */}
                                <div className="flex w-full items-center">
                                    <span className="text-[10px] font-bold tracking-[0.2em] text-primary-600">
                                        STEP {step.n}
                                    </span>
                                </div>

                                {/* Main Icon */}
                                <div className="relative mt-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 text-white shadow-md shadow-primary-500/25 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <Icon name={step.icon} size={25} />
                                </div>

                                {/* Large Number */}
                                <span className="pointer-events-none absolute top-16 right-5 text-6xl leading-none font-black tracking-tighter text-neutral-100 transition-colors group-hover:text-orange-100">
                                    {step.n}
                                </span>

                                {/* Overview Content */}
                                <div className="mt-8 flex-1">
                                    <p className="text-[10px] font-semibold tracking-[0.15em] text-primary-600 uppercase">
                                        {step.subtitle}
                                    </p>

                                    <h3 className="mt-3 text-lg font-bold tracking-tight text-neutral-900">
                                        {step.title}
                                    </h3>

                                    <p className="mt-3 text-sm leading-7 text-neutral-500">
                                        {step.text}
                                    </p>
                                </div>

                                {/* Bottom Accent */}
                                <div
                                    className={`absolute bottom-0 left-0 h-1 bg-primary-500 transition-all duration-300 ${
                                        index === 0
                                            ? 'w-1/4 group-hover:w-full'
                                            : index === 1
                                              ? 'w-2/4 group-hover:w-full'
                                              : index === 2
                                                ? 'w-3/4 group-hover:w-full'
                                                : 'w-full'
                                    }`}
                                />
                            </button>
                        ))}
                    </div>
                </div>

                {/* Bottom Note */}
                <div className="mt-space-2xl flex flex-col gap-space-sm border-t border-neutral-200/80 pt-space-xl sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-caption leading-6 text-neutral-500">
                        Alur konseptual FAMS yang dapat disesuaikan dengan SOP
                        dan kebijakan fakultas.
                    </p>

                    <p className="text-micro font-medium tracking-[0.15em] text-neutral-400 uppercase">
                        Faculty Asset Management System
                    </p>
                </div>
            </div>

            {/* Detail Modal */}
            {selectedStep &&
                createPortal(
                    <div
                        className="animate-in fade-in fixed inset-0 z-[10000] flex items-center justify-center overflow-y-auto bg-neutral-950/50 p-2 backdrop-blur-sm duration-200 sm:p-4"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setSelectedStep(null);
                            }
                        }}
                    >
                        <div
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="process-modal-title"
                            className="mobile-standard-detail-dialog animate-in zoom-in-95 slide-in-from-bottom-3 relative flex h-[min(90dvh,820px)] max-h-[calc(100dvh-1rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl duration-300"
                        >
                            {/* Modal Header */}
                            <div className="relative shrink-0 overflow-hidden border-b border-orange-100 bg-gradient-to-r from-[var(--palette-surface-warm)] to-[var(--palette-surface-warm-end)] p-space-lg sm:p-space-2xl">
                                <div className="relative flex items-start justify-between gap-space-lg">
                                    <div>
                                        <span className="inline-flex items-center gap-space-sm rounded-full border border-orange-200/80 bg-white/90 px-space-md py-1.5 text-[10px] font-bold tracking-wider text-primary-600">
                                            TAHAP {selectedStep.n} DARI 04
                                        </span>

                                        <div className="mt-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-500 text-white shadow-sm shadow-primary-500/25 sm:mt-5 sm:h-14 sm:w-14">
                                            <Icon
                                                name={selectedStep.icon}
                                                size={24}
                                            />
                                        </div>

                                        <h3
                                            id="process-modal-title"
                                            className="mt-4 text-xl font-bold tracking-tight text-neutral-900 sm:mt-5 sm:text-heading"
                                        >
                                            {selectedStep.title}
                                        </h3>

                                        <p className="mt-space-sm text-sm text-neutral-600">
                                            {selectedStep.subtitle}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setSelectedStep(null)}
                                        aria-label="Tutup detail proses"
                                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-500 transition hover:border-primary-300 hover:bg-primary-500 hover:text-white"
                                    >
                                        <Icon name="close" size={19} />
                                    </button>
                                </div>
                            </div>

                            {/* Modal Body */}
                            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-space-lg sm:p-space-2xl">
                                <div>
                                    <p className="text-[10px] font-bold tracking-[0.18em] text-primary-600 uppercase">
                                        Gambaran Proses
                                    </p>

                                    <p className="mt-space-md text-sm leading-7 text-neutral-600">
                                        {selectedStep.text}
                                    </p>
                                </div>

                                {/* Detail List */}
                                <div className="mt-space-2xl">
                                    <p className="text-[10px] font-bold tracking-[0.18em] text-primary-600 uppercase">
                                        Langkah-langkah
                                    </p>

                                    <div className="mt-5 space-y-5">
                                        {selectedStep.details.map(
                                            (detail, index) => (
                                                <div
                                                    key={index}
                                                    className="flex items-start gap-space-lg"
                                                >
                                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary-600">
                                                        {String(
                                                            index + 1,
                                                        ).padStart(2, '0')}
                                                    </div>

                                                    <div className="flex-1 border-b border-neutral-100 pb-5">
                                                        <p className="text-sm leading-6 text-neutral-600">
                                                            {detail}
                                                        </p>
                                                    </div>
                                                </div>
                                            ),
                                        )}
                                    </div>
                                </div>

                                {/* Result */}
                                <div className="mt-7 rounded-xl border border-orange-200/80 bg-primary-50/70 p-4 sm:p-5">
                                    <div className="flex items-center gap-space-sm">
                                        <Icon
                                            name="check-circle"
                                            size={18}
                                            className="text-primary-600"
                                        />

                                        <p className="text-[10px] font-bold tracking-wider text-primary-600 uppercase">
                                            Hasil Tahapan
                                        </p>
                                    </div>

                                    <p className="mt-space-md text-sm leading-6 text-neutral-800">
                                        {selectedStep.result}
                                    </p>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="flex shrink-0 flex-col gap-3 border-t border-neutral-100 bg-neutral-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 sm:px-space-2xl">
                                <span className="text-[10px] text-neutral-500 sm:text-xs">
                                    FAMS · Alur Peminjaman
                                </span>

                                <div className="flex w-full gap-space-sm sm:w-auto">
                                    {selectedStep.n !== '01' && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const previousIndex =
                                                    howItWorksSteps.findIndex(
                                                        (step) =>
                                                            step.n ===
                                                            selectedStep.n,
                                                    );

                                                setSelectedStep(
                                                    howItWorksSteps[previousIndex - 1],
                                                );
                                            }}
                                            className="flex min-h-11 flex-1 items-center justify-center gap-space-sm whitespace-nowrap rounded-lg border border-white/15 px-3 py-2.5 text-[11px] font-medium text-gray-300 transition hover:border-orange-500/50 hover:text-orange-400 sm:flex-none sm:px-space-md sm:text-xs"
                                        >
                                            <Icon
                                                name="chevron-left"
                                                size={15}
                                            />
                                            Sebelumnya
                                        </button>
                                    )}

                                    {selectedStep.n !== '04' ? (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const currentIndex =
                                                    howItWorksSteps.findIndex(
                                                        (step) =>
                                                            step.n ===
                                                            selectedStep.n,
                                                    );

                                                setSelectedStep(
                                                    howItWorksSteps[currentIndex + 1],
                                                );
                                            }}
                                            className="flex min-h-11 flex-1 items-center justify-center gap-space-sm whitespace-nowrap rounded-lg bg-[var(--palette-primary-500)] px-3 py-2.5 text-[11px] font-bold text-white transition hover:bg-orange-600 sm:flex-none sm:px-space-lg sm:text-xs"
                                        >
                                            Selanjutnya
                                            <Icon
                                                name="chevron-right"
                                                size={15}
                                            />
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setSelectedStep(null)
                                            }
                                            className="flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[var(--palette-primary-500)] px-3 py-2.5 text-[11px] font-bold text-white transition hover:bg-orange-600 sm:flex-none sm:px-space-lg sm:text-xs"
                                        >
                                            <Icon name="check" size={15} />
                                            Selesai
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body,
                )}
        </section>
    );
}
