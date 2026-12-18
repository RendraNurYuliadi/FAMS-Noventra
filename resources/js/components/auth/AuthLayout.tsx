import type { ReactNode } from 'react';
import AuthLogo from './AuthLogo';
import FloatingActions from '../FloatingActions';

type AuthLayoutProps = {
    children: ReactNode;
    title: string;
    description: string;
    footer?: ReactNode;
};

export default function AuthLayout({
    children,
    title,
    description,
    footer,
}: AuthLayoutProps) {
    return (
        <main className="flex min-h-screen items-center justify-center bg-[var(--palette-surface-subtle)] px-4 py-10 text-neutral-900">
            <div className="w-full max-w-[440px]">
                <div className="mb-8">
                    <AuthLogo />
                </div>

                <div className="rounded-2xl border border-neutral-200/85 bg-white p-6 shadow-[0_12px_40px_var(--palette-slate-900-alpha-05)] sm:p-9">
                    <div className="mb-7">
                        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
                            {title}
                        </h1>
                        <p className="mt-2 text-sm leading-6 text-neutral-500">
                            {description}
                        </p>
                    </div>

                    {children}

                    {footer && (
                        <div className="mt-7 border-t border-neutral-100 pt-6 text-center text-sm text-neutral-500">
                            {footer}
                        </div>
                    )}
                </div>

                <p className="mt-7 text-center text-xs text-neutral-400">
                    © {new Date().getFullYear()} FAMS. Hak cipta dilindungi.
                </p>
            </div>
            <FloatingActions />
        </main>
    );
}
