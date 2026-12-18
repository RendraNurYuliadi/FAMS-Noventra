'use client';

import {
    createContext,
    useContext,
    useCallback,
    useLayoutEffect,
    useState,
} from 'react';
import type { ReactNode } from 'react';

export type Theme = 'light' | 'dark';

const ThemeContext = createContext<{
    theme: Theme;
    setTheme: (theme: Theme) => void;
} | null>(null);

export default function ThemeProvider({
    children,
    initialTheme,
}: {
    children: ReactNode;
    initialTheme: Theme;
}) {
    const [theme, setThemeState] = useState<Theme>(initialTheme);

    const setTheme = useCallback((nextTheme: Theme) => {
        setThemeState(nextTheme);
        persistThemePreference(nextTheme);
    }, []);

    useLayoutEffect(() => {
        const storedTheme = window.localStorage.getItem('fams-theme');
        const resolvedTheme =
            storedTheme === 'dark' || storedTheme === 'light'
                ? storedTheme
                : initialTheme;

        setThemeState(resolvedTheme);
        persistThemePreference(resolvedTheme);
    }, [initialTheme]);

    useLayoutEffect(() => {
        syncThemeScope(theme);
    }, [theme]);

    return (
        <ThemeContext.Provider value={{ theme, setTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within ThemeProvider');
    }
    return context;
}

function persistThemePreference(theme: Theme) {
    window.localStorage.setItem('fams-theme', theme);

    const secure =
        window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `fams-theme=${theme}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}

function syncThemeScope(theme: Theme) {
    const elements = [document.documentElement, document.body];

    elements.forEach((element) => {
        if (theme === 'dark') {
            element.setAttribute('data-fams-theme-scope', 'dark');
        } else {
            element.removeAttribute('data-fams-theme-scope');
        }
    });
}
