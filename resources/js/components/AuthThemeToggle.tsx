'use client';

import Icon from './Icon';
import { useTheme } from './ThemeProvider';

export default function AuthThemeToggle({
    className = '',
}: {
    className?: string;
}) {
    const { theme, setTheme } = useTheme();
    const isDark = theme === 'dark';

    return (
        <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            aria-label={
                isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'
            }
            title={isDark ? 'Mode terang' : 'Mode gelap'}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 shadow-xs transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 ${className}`}
        >
            <Icon name={isDark ? 'sun' : 'moon'} size={17} />
        </button>
    );
}
