'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon, { type IconName } from './Icon';

export type AppLoadingOverlayProps = {
    open: boolean;
    title?: string;
    description?: string;
    statusLabel?: string;
    icon?: IconName;
};

export default function AppLoadingOverlay({
    open,
    title = 'Memuat data',
    description = 'Sedang memproses permintaan Anda. Mohon tunggu sebentar.',
    statusLabel = 'Sedang memproses',
    icon = 'box',
}: AppLoadingOverlayProps) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!open || !mounted) return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[9998] flex items-center justify-center bg-neutral-950/35 p-4 backdrop-blur-sm"
            aria-busy="true"
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="app-loading-title"
                aria-describedby="app-loading-description"
                className="w-full max-w-sm animate-[famsLoadingFadeIn_0.22s_ease-out] rounded-3xl border border-orange-100 bg-white p-8 text-center shadow-[0_24px_70px_var(--palette-slate-900-alpha-16)]"
            >
                <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 text-white shadow-lg shadow-primary-500/25">
                    <Icon name={icon} size={28} />
                </div>

                <h2
                    id="app-loading-title"
                    className="mt-6 text-lg font-bold text-neutral-900"
                >
                    {title}
                </h2>
                <p
                    id="app-loading-description"
                    className="mt-2 text-sm leading-6 text-neutral-500"
                >
                    {description}
                </p>

                <div
                    role="status"
                    aria-label={statusLabel}
                    className="mx-auto mt-6 h-1.5 w-48 overflow-hidden rounded-full bg-orange-100"
                >
                    <div className="h-full w-2/5 animate-[famsLoadingBar_1.2s_ease-in-out_infinite] rounded-full bg-primary-500 motion-reduce:animate-none" />
                </div>
            </section>

            <style>{`
                @keyframes famsLoadingFadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(12px) scale(0.98);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                @keyframes famsLoadingBar {
                    0% {
                        transform: translateX(-100%);
                    }
                    50% {
                        transform: translateX(100%);
                    }
                    100% {
                        transform: translateX(220%);
                    }
                }
            `}</style>
        </div>,
        document.body,
    );
}
