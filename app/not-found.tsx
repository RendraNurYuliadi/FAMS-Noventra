'use client';

import { usePathname, useRouter } from 'next/navigation';
import Icon from '@/components/Icon';

export default function NotFound() {
    const router = useRouter();
    const pathname = usePathname();

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-neutral-950/50 p-4 backdrop-blur-sm">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="not-found-title"
                className="w-full max-w-md overflow-hidden rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
                <div className="flex items-start gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                            <line x1="12" y1="9" x2="12" y2="13" />
                            <line x1="12" y1="17" x2="12.01" y2="17" />
                        </svg>
                    </span>
                    <div className="min-w-0 flex-1">
                        <h2
                            id="not-found-title"
                            className="text-base font-bold text-neutral-900"
                        >
                            Halaman Tidak Ditemukan
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                            Halaman{' '}
                            <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-neutral-800">
                                {pathname || '/'}
                            </span>{' '}
                            tidak tersedia atau tidak ada di sistem FAMS.
                        </p>
                    </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => router.back()}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 text-xs font-semibold text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50"
                    >
                        <Icon name="arrow-left" size={14} />
                        Kembali
                    </button>
                    <button
                        type="button"
                        onClick={() =>
                            router.push(
                                pathname?.startsWith('/dashboard')
                                    ? '/dashboard'
                                    : '/',
                            )
                        }
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 text-xs font-semibold text-white transition hover:bg-primary-600"
                    >
                        <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                            <polyline points="9 22 9 12 15 12 15 22" />
                        </svg>
                        {pathname?.startsWith('/dashboard')
                            ? 'Ke Dashboard'
                            : 'Ke Beranda'}
                    </button>
                </div>
            </div>
        </div>
    );
}
