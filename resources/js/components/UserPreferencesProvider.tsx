'use client';

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import type { DataViewMode } from './dashboard/DataViewToggle';
import { useTheme, type Theme } from './ThemeProvider';
import { usePage } from '../lib/next-compat';
import {
    getDefaultMenuViewMode,
    sanitizeMenuViewModes,
    type UserDisplayPreferences,
} from '../lib/user-preferences';

type UserPreferencesContextValue = {
    menuViewModes: Record<string, DataViewMode>;
    loading: boolean;
    saving: boolean;
    getMenuViewMode: (menuKey: string) => DataViewMode;
    setMenuViewMode: (menuKey: string, mode: DataViewMode) => Promise<void>;
    resetMenuViewModes: () => Promise<void>;
    setAccountTheme: (nextTheme: Theme) => Promise<void>;
};

const UserPreferencesContext =
    createContext<UserPreferencesContextValue | null>(null);

function storageKey(userId: string) {
    return `fams-user-prefs:${userId}`;
}

function readCachedPreferences(userId: string): UserDisplayPreferences | null {
    if (typeof window === 'undefined' || !userId) return null;
    try {
        const raw = window.localStorage.getItem(storageKey(userId));
        if (!raw) return null;
        const parsed = JSON.parse(raw) as UserDisplayPreferences;
        if (!parsed || typeof parsed !== 'object') return null;
        return {
            theme:
                parsed.theme === 'dark' || parsed.theme === 'light'
                    ? parsed.theme
                    : undefined,
            menuViewModes: sanitizeMenuViewModes(parsed.menuViewModes),
        };
    } catch {
        return null;
    }
}

function writeCachedPreferences(userId: string, prefs: UserDisplayPreferences) {
    if (typeof window === 'undefined' || !userId) return;
    try {
        window.localStorage.setItem(storageKey(userId), JSON.stringify(prefs));
    } catch {
        // Ignore storage quota errors
    }
}

export function UserPreferencesProvider({
    children,
}: {
    children: ReactNode;
}) {
    const { props } = usePage<{
        auth: { user: { id?: string; role?: string } | null };
    }>();
    const userId = props.auth.user?.id ?? '';
    const { theme, setTheme } = useTheme();

    const [menuViewModes, setMenuViewModes] = useState<
        Record<string, DataViewMode>
    >({});
    const [loading, setLoading] = useState(Boolean(userId));
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!userId) {
            setMenuViewModes({});
            setLoading(false);
            return;
        }

        const cached = readCachedPreferences(userId);
        if (cached) {
            setMenuViewModes(cached.menuViewModes ?? {});
            if (cached.theme) setTheme(cached.theme);
        }

        let active = true;
        fetch('/api/user/preferences', { cache: 'no-store' })
            .then(async (response) => {
                if (!response.ok) return null;
                return (await response.json()) as {
                    preferences?: UserDisplayPreferences;
                };
            })
            .then((result) => {
                if (!active || !result?.preferences) return;
                const nextViews = sanitizeMenuViewModes(
                    result.preferences.menuViewModes,
                );
                setMenuViewModes(nextViews);
                if (
                    result.preferences.theme === 'dark' ||
                    result.preferences.theme === 'light'
                ) {
                    setTheme(result.preferences.theme);
                }
                writeCachedPreferences(userId, {
                    theme: result.preferences.theme,
                    menuViewModes: nextViews,
                });
            })
            .catch(() => {
                // Keep cached or default preferences on transient network error
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [userId, setTheme]);

    const persistPatch = useCallback(
        async (
            payload: {
                theme?: Theme;
                menuViewModes?: Record<string, DataViewMode>;
                resetMenuViewModes?: boolean;
            },
            optimisticViews: Record<string, DataViewMode>,
            optimisticTheme: Theme,
        ) => {
            if (!userId) return;
            setSaving(true);
            writeCachedPreferences(userId, {
                theme: optimisticTheme,
                menuViewModes: optimisticViews,
            });
            try {
                await fetch('/api/user/preferences', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                });
            } finally {
                setSaving(false);
            }
        },
        [userId],
    );

    const getMenuViewMode = useCallback(
        (menuKey: string): DataViewMode => {
            const cleanKey =
                menuKey.split('?')[0].replace(/\/$/, '') || '/dashboard';
            return (
                menuViewModes[cleanKey] ?? getDefaultMenuViewMode(cleanKey)
            );
        },
        [menuViewModes],
    );

    const setMenuViewMode = useCallback(
        async (menuKey: string, mode: DataViewMode) => {
            const cleanKey =
                menuKey.split('?')[0].replace(/\/$/, '') || '/dashboard';
            const nextViews = { ...menuViewModes, [cleanKey]: mode };
            setMenuViewModes(nextViews);
            await persistPatch(
                { menuViewModes: { [cleanKey]: mode } },
                nextViews,
                theme,
            );
        },
        [menuViewModes, persistPatch, theme],
    );

    const resetMenuViewModes = useCallback(async () => {
        setMenuViewModes({});
        await persistPatch({ resetMenuViewModes: true }, {}, theme);
    }, [persistPatch, theme]);

    const setAccountTheme = useCallback(
        async (nextTheme: Theme) => {
            setTheme(nextTheme);
            await persistPatch(
                { theme: nextTheme },
                menuViewModes,
                nextTheme,
            );
        },
        [menuViewModes, persistPatch, setTheme],
    );

    const value = useMemo<UserPreferencesContextValue>(
        () => ({
            menuViewModes,
            loading,
            saving,
            getMenuViewMode,
            setMenuViewMode,
            resetMenuViewModes,
            setAccountTheme,
        }),
        [
            menuViewModes,
            loading,
            saving,
            getMenuViewMode,
            setMenuViewMode,
            resetMenuViewModes,
            setAccountTheme,
        ],
    );

    return (
        <UserPreferencesContext.Provider value={value}>
            {children}
        </UserPreferencesContext.Provider>
    );
}

export function useUserPreferences() {
    const context = useContext(UserPreferencesContext);
    if (!context) {
        return {
            menuViewModes: {} as Record<string, DataViewMode>,
            loading: false,
            saving: false,
            getMenuViewMode: getDefaultMenuViewMode,
            setMenuViewMode: async () => {},
            resetMenuViewModes: async () => {},
            setAccountTheme: async () => {},
        };
    }
    return context;
}

export function useUserViewMode(
    menuKey: string,
): [DataViewMode, (mode: DataViewMode) => void] {
    const { getMenuViewMode, setMenuViewMode } = useUserPreferences();
    const mode = getMenuViewMode(menuKey);
    const updateMode = useCallback(
        (nextMode: DataViewMode) => {
            void setMenuViewMode(menuKey, nextMode);
        },
        [menuKey, setMenuViewMode],
    );
    return [mode, updateMode];
}
