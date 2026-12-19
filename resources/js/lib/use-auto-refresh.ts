import { useEffect, useRef } from 'react';

/**
 * Automatically triggers `onRefresh` on a background interval (when tab is visible)
 * and when the user returns to the tab, keeping dashboard data up to date without manual refresh.
 */
export function useAutoRefresh(
    onRefresh: () => void | Promise<void>,
    intervalMs = 5_000,
    enabled = true,
) {
    const callbackRef = useRef(onRefresh);
    callbackRef.current = onRefresh;

    useEffect(() => {
        if (!enabled) return;

        let running = false;
        const trigger = async () => {
            if (running || document.visibilityState !== 'visible') return;
            running = true;
            try {
                await callbackRef.current();
            } finally {
                running = false;
            }
        };

        const timer = window.setInterval(() => {
            void trigger();
        }, intervalMs);

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') {
                void trigger();
            }
        };
        const handleDataChanged = () => {
            void trigger();
        };

        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('focus', handleVisibility);
        window.addEventListener('fams:data-changed', handleDataChanged);

        return () => {
            window.clearInterval(timer);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleVisibility);
            window.removeEventListener('fams:data-changed', handleDataChanged);
        };
    }, [intervalMs, enabled]);
}
