'use client';

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import AppLoadingOverlay from './AppLoadingOverlay';
import type { IconName } from './Icon';

type LoadingCopy = {
    title: string;
    description: string;
    statusLabel?: string;
    icon?: IconName;
};

type GlobalLoadingContextValue = {
    isLoading: boolean;
    startLoading: (copy?: Partial<LoadingCopy>) => () => void;
    withLoading: <T>(
        task: Promise<T> | (() => Promise<T>),
        copy?: Partial<LoadingCopy>,
    ) => Promise<T>;
};

const GlobalLoadingContext = createContext<GlobalLoadingContextValue>({
    isLoading: false,
    startLoading: () => () => {},
    withLoading: async (task) => (typeof task === 'function' ? task() : task),
});

const BACKGROUND_API_PREFIXES = [
    '/api/auth/heartbeat',
    '/api/dashboard/menu-counts',
    '/api/notifications',
    '/api/admin/dashboard-insights',
    '/api/user/preferences',
    '/api/profile/avatar',
];

function shouldTrackRequest(url: string, method: string): boolean {
    if (!url.startsWith('/api/')) return false;
    if (method === 'HEAD' || method === 'OPTIONS') return false;
    const cleanPath = url.split('?')[0];
    if (
        method === 'GET' &&
        BACKGROUND_API_PREFIXES.some(
            (prefix) =>
                cleanPath === prefix || cleanPath.startsWith(`${prefix}/`),
        )
    ) {
        return false;
    }
    if (cleanPath === '/api/auth/heartbeat') return false;
    return true;
}

function getLoadingCopyForRequest(url: string, method: string): LoadingCopy {
    const cleanPath = url.split('?')[0];

    if (cleanPath === '/api/auth/login') {
        return {
            title: 'Memvalidasi akun',
            description:
                'Sedang memeriksa email dan kata sandi Anda. Mohon tunggu sebentar.',
            statusLabel: 'Login sedang diproses',
            icon: 'box',
        };
    }
    if (cleanPath === '/api/auth/register') {
        return {
            title: 'Mendaftarkan akun',
            description:
                'Sedang menyimpan data pendaftaran Anda. Mohon tunggu sebentar.',
            statusLabel: 'Pendaftaran sedang diproses',
            icon: 'users',
        };
    }
    if (
        cleanPath === '/api/auth/password-request' ||
        cleanPath === '/api/auth/password-verify' ||
        cleanPath === '/api/auth/password-reset'
    ) {
        return {
            title: 'Memproses pemulihan akun',
            description:
                'Sedang memverifikasi permintaan reset kata sandi Anda.',
            statusLabel: 'Pemulihan akun sedang diproses',
            icon: 'shield',
        };
    }
    if (cleanPath === '/api/auth/logout') {
        return {
            title: 'Keluar dari akun',
            description: 'Sedang menutup sesi Anda dengan aman.',
            statusLabel: 'Logout sedang diproses',
            icon: 'box',
        };
    }
    if (cleanPath.startsWith('/api/borrowings')) {
        return {
            title:
                method === 'GET'
                    ? 'Memuat data peminjaman'
                    : 'Memproses peminjaman',
            description:
                method === 'GET'
                    ? 'Sedang mengambil daftar dan status peminjaman terbaru.'
                    : 'Sedang menyimpan perubahan data peminjaman.',
            icon: 'clipboard-list',
        };
    }
    if (cleanPath.startsWith('/api/returns')) {
        return {
            title:
                method === 'GET'
                    ? 'Memuat data pengembalian'
                    : 'Memproses pengembalian',
            description:
                method === 'GET'
                    ? 'Sedang mengambil data pengembalian aset.'
                    : 'Sedang menyimpan data pengembalian aset.',
            icon: 'package',
        };
    }
    if (cleanPath.startsWith('/api/complaints')) {
        return {
            title:
                method === 'GET'
                    ? 'Memuat data pemeliharaan'
                    : 'Memproses laporan',
            description:
                method === 'GET'
                    ? 'Sedang mengambil daftar pengaduan dan pemeliharaan.'
                    : 'Sedang menyimpan laporan pemeliharaan aset.',
            icon: 'wrench',
        };
    }

    if (method === 'DELETE') {
        return {
            title: 'Menghapus data',
            description: 'Sedang menghapus data dari sistem. Mohon tunggu.',
            icon: 'trash-2',
        };
    }
    if (method === 'POST') {
        return {
            title: 'Menyimpan data',
            description: 'Sedang mengirim dan menyimpan data ke database.',
            icon: 'box',
        };
    }
    if (method === 'PATCH' || method === 'PUT') {
        return {
            title: 'Memperbarui data',
            description: 'Sedang memperbarui data di database. Mohon tunggu.',
            icon: 'box',
        };
    }

    return {
        title: 'Memuat data',
        description: 'Sedang mengambil data terbaru. Mohon tunggu sebentar.',
        icon: 'box',
    };
}

function resolveRequestUrl(input: RequestInfo | URL): string {
    if (typeof input === 'string') {
        if (input.startsWith('http://') || input.startsWith('https://')) {
            try {
                const parsed = new URL(input);
                if (
                    typeof window !== 'undefined' &&
                    parsed.origin === window.location.origin
                ) {
                    return `${parsed.pathname}${parsed.search}`;
                }
            } catch {
                return input;
            }
        }
        return input;
    }
    if (input instanceof URL) {
        if (
            typeof window !== 'undefined' &&
            input.origin === window.location.origin
        ) {
            return `${input.pathname}${input.search}`;
        }
        return input.toString();
    }
    return resolveRequestUrl(input.url);
}

const DEFAULT_COPY: LoadingCopy = {
    title: 'Memuat data',
    description: 'Sedang mengambil data terbaru. Mohon tunggu sebentar.',
    statusLabel: 'Sedang memproses',
    icon: 'box',
};

export function GlobalLoadingProvider({ children }: { children: ReactNode }) {
    const [visible, setVisible] = useState(false);
    const [copy, setCopy] = useState<LoadingCopy>(DEFAULT_COPY);
    const visibleRef = useRef(false);
    const activeCountRef = useRef(0);
    const showTimerRef = useRef<number | null>(null);
    const hideTimerRef = useRef<number | null>(null);
    const shownAtRef = useRef(0);

    const scheduleShow = useCallback((nextCopy: LoadingCopy, delayMs: number) => {
        if (hideTimerRef.current !== null) {
            window.clearTimeout(hideTimerRef.current);
            hideTimerRef.current = null;
        }
        setCopy(nextCopy);
        if (visibleRef.current) return;
        if (delayMs === 0) {
            if (showTimerRef.current !== null) {
                window.clearTimeout(showTimerRef.current);
                showTimerRef.current = null;
            }
            shownAtRef.current = Date.now();
            visibleRef.current = true;
            setVisible(true);
            return;
        }
        if (showTimerRef.current === null) {
            showTimerRef.current = window.setTimeout(() => {
                showTimerRef.current = null;
                if (activeCountRef.current > 0) {
                    shownAtRef.current = Date.now();
                    visibleRef.current = true;
                    setVisible(true);
                }
            }, delayMs);
        }
    }, []);

    const scheduleHide = useCallback(() => {
        if (activeCountRef.current > 0) return;
        if (showTimerRef.current !== null) {
            window.clearTimeout(showTimerRef.current);
            showTimerRef.current = null;
        }
        const elapsed = Date.now() - shownAtRef.current;
        const minVisibleMs = 180;
        if (elapsed < minVisibleMs && shownAtRef.current > 0) {
            hideTimerRef.current = window.setTimeout(() => {
                hideTimerRef.current = null;
                if (activeCountRef.current === 0) {
                    visibleRef.current = false;
                    setVisible(false);
                }
            }, minVisibleMs - elapsed);
        } else {
            visibleRef.current = false;
            setVisible(false);
        }
    }, []);

    const startLoading = useCallback(
        (customCopy?: Partial<LoadingCopy>) => {
            activeCountRef.current += 1;
            const mergedCopy: LoadingCopy = {
                ...DEFAULT_COPY,
                ...customCopy,
            };
            scheduleShow(mergedCopy, 0);

            let stopped = false;
            return () => {
                if (stopped) return;
                stopped = true;
                activeCountRef.current = Math.max(
                    0,
                    activeCountRef.current - 1,
                );
                scheduleHide();
            };
        },
        [scheduleHide, scheduleShow],
    );

    const withLoading = useCallback(
        async <T,>(
            task: Promise<T> | (() => Promise<T>),
            customCopy?: Partial<LoadingCopy>,
        ): Promise<T> => {
            const stop = startLoading(customCopy);
            try {
                return await (typeof task === 'function' ? task() : task);
            } finally {
                stop();
            }
        },
        [startLoading],
    );

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const originalFetch = window.fetch.bind(window);

        const patchedFetch: typeof window.fetch = async (input, init) => {
            const url = resolveRequestUrl(input);
            const method = (
                init?.method ??
                (input instanceof Request ? input.method : 'GET')
            ).toUpperCase();

            if (!shouldTrackRequest(url, method)) {
                return originalFetch(input, init);
            }

            activeCountRef.current += 1;
            const nextCopy = getLoadingCopyForRequest(url, method);
            const isMutation = method !== 'GET';
            scheduleShow(nextCopy, isMutation ? 0 : 120);

            try {
                return await originalFetch(input, init);
            } finally {
                activeCountRef.current = Math.max(
                    0,
                    activeCountRef.current - 1,
                );
                scheduleHide();
            }
        };

        window.fetch = patchedFetch;
        return () => {
            window.fetch = originalFetch;
            if (showTimerRef.current !== null) {
                window.clearTimeout(showTimerRef.current);
            }
            if (hideTimerRef.current !== null) {
                window.clearTimeout(hideTimerRef.current);
            }
        };
    }, [scheduleHide, scheduleShow]);

    const value = useMemo<GlobalLoadingContextValue>(
        () => ({
            isLoading: visible,
            startLoading,
            withLoading,
        }),
        [startLoading, visible, withLoading],
    );

    return (
        <GlobalLoadingContext.Provider value={value}>
            {children}
            <AppLoadingOverlay
                open={visible}
                title={copy.title}
                description={copy.description}
                statusLabel={copy.statusLabel}
                icon={copy.icon}
            />
        </GlobalLoadingContext.Provider>
    );
}

export function useGlobalLoading() {
    return useContext(GlobalLoadingContext);
}
