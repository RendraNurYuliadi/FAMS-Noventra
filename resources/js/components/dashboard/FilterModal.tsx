import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../Icon';

type Props = {
    title?: string;
    activeCount?: number;
    onReset?: () => void;
    onApply?: () => void;
    children: ReactNode;
};

export default function FilterModal({
    title = 'Filter Data',
    activeCount = 0,
    onReset,
    onApply,
    children,
}: Props) {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!open) return;

        const previousOverflow = document.body.style.overflow;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };

        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-expanded={open}
                aria-haspopup="dialog"
                className="inline-flex h-10 w-fit min-w-[96px] max-w-[140px] shrink-0 items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 text-xs font-semibold text-neutral-700 transition hover:border-primary-300 hover:bg-primary-50/50 hover:text-primary-700"
            >
                <Icon name="filter" size={15} />
                <span>Filter</span>
                {activeCount > 0 && (
                    <span className="flex min-w-5 items-center justify-center rounded-full bg-primary-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {activeCount}
                    </span>
                )}
            </button>

            {open &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[130] flex items-center justify-center bg-neutral-950/45 p-4 backdrop-blur-sm"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setOpen(false);
                            }
                        }}
                    >
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="filter-modal-title"
                            className="w-full max-w-lg overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
                        >
                            <div className="flex items-center justify-between gap-3 border-b border-neutral-100 p-5">
                                <div className="flex items-center gap-2.5">
                                    <span className="flex size-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                                        <Icon name="filter" size={16} />
                                    </span>
                                    <div>
                                        <h2
                                            id="filter-modal-title"
                                            className="text-sm font-bold text-neutral-900"
                                        >
                                            {title}
                                        </h2>
                                        <p className="text-[11px] text-neutral-500">
                                            Sesuaikan filter lalu klik Terapkan.
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    aria-label="Tutup filter"
                                    className="flex size-9 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                                >
                                    <Icon name="close" size={18} />
                                </button>
                            </div>

                            <div className="max-h-[65vh] space-y-4 overflow-y-auto p-5">
                                {children}
                            </div>

                            <div className="flex items-center justify-between gap-3 border-t border-neutral-100 bg-neutral-50/60 px-5 py-3.5">
                                {onReset ? (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onReset();
                                            setOpen(false);
                                        }}
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100"
                                    >
                                        <Icon name="rotate-ccw" size={14} />
                                        Reset
                                    </button>
                                ) : (
                                    <span />
                                )}
                                <button
                                    type="button"
                                    onClick={() => {
                                        onApply?.();
                                        setOpen(false);
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary-500 px-5 py-2 text-xs font-semibold text-white shadow-sm shadow-primary-500/20 transition hover:bg-primary-600"
                                >
                                    <Icon name="check" size={14} />
                                    Terapkan
                                </button>
                            </div>
                        </section>
                    </div>,
                    document.body,
                )}
        </>
    );
}
