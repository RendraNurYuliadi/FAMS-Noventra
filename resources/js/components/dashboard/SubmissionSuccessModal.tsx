import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../Icon';

type Props = {
    open: boolean;
    onClose: () => void;
    title: string;
    subtitle?: string;
    steps: string[];
    referenceCode?: string;
    primaryLabel?: string;
};

export default function SubmissionSuccessModal({
    open,
    onClose,
    title,
    subtitle,
    steps,
    referenceCode,
    primaryLabel = 'Mengerti',
}: Props) {
    useEffect(() => {
        if (!open) return;

        const previousOverflow = document.body.style.overflow;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, onClose]);

    if (!open) return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[130] flex items-center justify-center bg-neutral-950/45 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="submission-success-title"
                className="w-full max-w-lg overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
            >
                <div className="flex items-start justify-between gap-3 border-b border-neutral-100 bg-gradient-to-r from-[var(--palette-primary-50)] via-white to-white p-5">
                    <div className="flex items-start gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
                            <Icon name="check-circle" size={20} />
                        </span>
                        <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-primary-600">
                                Pengajuan Berhasil Dikirim
                            </p>
                            <h2
                                id="submission-success-title"
                                className="mt-0.5 text-base font-bold text-neutral-900"
                            >
                                {title}
                            </h2>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup informasi pengajuan"
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                    >
                        <Icon name="close" size={18} />
                    </button>
                </div>

                <div className="space-y-4 p-5">
                    {subtitle && (
                        <p className="text-xs leading-5 text-neutral-600 sm:text-sm">
                            {subtitle}
                        </p>
                    )}

                    {referenceCode && (
                        <div className="flex items-center justify-between rounded-xl border border-orange-200/80 bg-orange-50/60 px-4 py-2.5">
                            <span className="text-xs font-medium text-neutral-600">
                                Kode Referensi
                            </span>
                            <span className="text-xs font-bold tracking-wide text-primary-700">
                                {referenceCode}
                            </span>
                        </div>
                    )}

                    <div className="rounded-xl border border-neutral-200/80 bg-neutral-50/70 p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                            Langkah Selanjutnya
                        </p>
                        <ol className="mt-2.5 space-y-2">
                            {steps.map((step, index) => (
                                <li
                                    key={step}
                                    className="flex items-start gap-2.5 text-xs leading-5 text-neutral-700"
                                >
                                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary-500 text-[10px] font-bold text-white">
                                        {index + 1}
                                    </span>
                                    <span>{step}</span>
                                </li>
                            ))}
                        </ol>
                    </div>
                </div>

                <div className="flex justify-end border-t border-neutral-100 bg-neutral-50/50 px-5 py-3.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex items-center justify-center rounded-xl bg-primary-500 px-5 py-2.5 text-xs font-semibold text-white shadow-sm shadow-primary-500/20 transition hover:bg-primary-600 sm:text-sm"
                    >
                        {primaryLabel}
                    </button>
                </div>
            </section>
        </div>,
        document.body,
    );
}
