import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon';

const WHATSAPP_NUMBER = '6281292731092';
const WHATSAPP_DISPLAY = '081292731092';
const INSTAGRAM_URL = 'https://www.instagram.com/fti.unsap/?hl=en';
const WEBSITE_URL = 'http://fti.unsap.ac.id/';

export default function FloatingActions({
    showScrollTop = true,
}: {
    showScrollTop?: boolean;
}) {
    const [showTop, setShowTop] = useState(false);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const handleScroll = () => setShowTop(window.scrollY > 400);

        window.addEventListener('scroll', handleScroll, { passive: true });
        handleScroll();

        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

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

    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Halo, saya ingin bertanya mengenai FAMS.')}`;

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-expanded={open}
                aria-haspopup="dialog"
                aria-label="Buka menu kontak FAMS"
                title="Hubungi kami"
                className="fixed right-3 bottom-3 z-40 flex h-12 w-12 items-center justify-center rounded-pill bg-primary-500 text-white shadow-lg shadow-primary-500/30 transition hover:scale-105 hover:bg-primary-600 sm:right-7 sm:bottom-7 sm:h-14 sm:w-14"
            >
                <Icon name="message" size={24} />
            </button>

            {open &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[100] flex items-end justify-end bg-neutral-950/45 p-3 pb-20 backdrop-blur-sm sm:p-7 sm:pb-24"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setOpen(false);
                            }
                        }}
                    >
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-label="Opsi kontak FAMS"
                            className="w-full max-w-sm overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
                        >
                            <div className="flex items-start justify-between gap-3 border-b border-neutral-100 p-5">
                                <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-primary-600">
                                        Pusat Informasi FTI UNSAP
                                    </p>
                                    <h2 className="mt-1 text-sm font-semibold text-neutral-900">
                                        Pilih saluran komunikasi
                                    </h2>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    aria-label="Tutup menu kontak"
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-950"
                                >
                                    <Icon name="close" size={18} />
                                </button>
                            </div>

                            <div className="divide-y divide-neutral-100 p-2">
                                <a
                                    href={whatsappUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={() => setOpen(false)}
                                    className="flex items-center justify-between gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-neutral-50"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                            <Icon name="message" size={17} />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold text-neutral-900">
                                                WhatsApp
                                            </p>
                                            <p className="truncate text-[11px] text-neutral-500">
                                                {WHATSAPP_DISPLAY}
                                            </p>
                                        </div>
                                    </div>
                                    <Icon
                                        name="arrow-up-right"
                                        size={15}
                                        className="shrink-0 text-neutral-400"
                                    />
                                </a>

                                <a
                                    href={INSTAGRAM_URL}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={() => setOpen(false)}
                                    className="flex items-center justify-between gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-neutral-50"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-primary-600">
                                            <Icon name="external" size={17} />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold text-neutral-900">
                                                Instagram
                                            </p>
                                            <p className="truncate text-[11px] text-neutral-500">
                                                @fti.unsap
                                            </p>
                                        </div>
                                    </div>
                                    <Icon
                                        name="arrow-up-right"
                                        size={15}
                                        className="shrink-0 text-neutral-400"
                                    />
                                </a>

                                <a
                                    href={WEBSITE_URL}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={() => setOpen(false)}
                                    className="flex items-center justify-between gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-neutral-50"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                                            <Icon name="external" size={17} />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold text-neutral-900">
                                                Website Resmi
                                            </p>
                                            <p className="truncate text-[11px] text-neutral-500">
                                                fti.unsap.ac.id
                                            </p>
                                        </div>
                                    </div>
                                    <Icon
                                        name="arrow-up-right"
                                        size={15}
                                        className="shrink-0 text-neutral-400"
                                    />
                                </a>
                            </div>
                        </section>
                    </div>,
                    document.body,
                )}

            {showScrollTop && showTop && (
                <button
                    type="button"
                    onClick={() =>
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                    }
                    aria-label="Kembali ke bagian Hero"
                    title="Kembali ke atas"
                    className="fixed bottom-3 left-3 z-40 flex h-11 w-11 items-center justify-center rounded-pill border border-neutral-200 bg-white text-neutral-700 shadow-lg transition hover:-translate-y-1 hover:border-primary-300 hover:text-primary-600 sm:bottom-7 sm:left-7 sm:h-12 sm:w-12"
                >
                    <Icon name="arrow-up" size={21} />
                </button>
            )}
        </>
    );
}
