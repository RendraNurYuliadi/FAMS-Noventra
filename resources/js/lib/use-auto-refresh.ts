import { useEffect, useRef } from 'react';

/**
 * Automatically triggers `onRefresh` on a background interval (when tab is visible)
 * and when the user returns to the tab, keeping dashboard data up to date without manual refresh.
 */
export function useAutoRefresh(
    onRefresh: () => void | Promise<void>,
    intervalMs = 30_000,
    enabled = true,
) {
    const callbackRef = useRef(onRefresh);
    callbackRef.current = onRefresh;

    useEffect(() => {
        if (!enabled) return;

        let running = false;
        let lastPassiveTriggerAt = 0;
        const trigger = async (passive = false) => {
            if (running || document.visibilityState !== 'visible') return;
            const now = Date.now();
            if (passive && now - lastPassiveTriggerAt < 1_500) return;
            lastPassiveTriggerAt = now;
            running = true;
            try {
                await callbackRef.current();
            } finally {
                running = false;
            }
        };

        const timer = window.setInterval(() => {
            void trigger(true);
        }, intervalMs);

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') {
                void trigger(true);
            }
        };
        const handleDataChanged = () => {
            void trigger(false);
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
