import type { ReactNode } from 'react';
import Icon from '../Icon';
import type { IconName } from '../Icon';

type Props = {
    children: ReactNode;
    className?: string;
    icon?: IconName;
    hideCornerIcon?: boolean;
};

export default function DashboardImageBanner({
    children,
    className = '',
    icon,
    hideCornerIcon = false,
}: Props) {
    return (
        <section
            className={`relative isolate overflow-hidden border border-orange-200/70 bg-gradient-to-br from-white via-[var(--palette-surface-warm)] to-[var(--palette-surface-warm-end)] text-neutral-900 shadow-[0_6px_24px_var(--palette-primary-500-alpha-06)] ${className}`}
        >
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-28 -right-20 -z-10 size-80 rounded-full bg-primary-300/25 blur-3xl"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-32 left-1/3 -z-10 size-72 rounded-full bg-orange-200/35 blur-3xl"
            />
            {/* Subtle dotted & diagonal micro-textures for depth */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 opacity-[0.14]"
                style={{
                    backgroundImage:
                        'radial-gradient(var(--palette-primary-500) 1px, transparent 1px)',
                    backgroundSize: '18px 18px',
                    maskImage:
                        'radial-gradient(ellipse at 85% 35%, black 15%, transparent 72%)',
                }}
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 opacity-[0.07] text-primary-600"
                style={{
                    backgroundImage:
                        'repeating-linear-gradient(135deg, currentColor 0, currentColor 1px, transparent 1px, transparent 14px)',
                    maskImage:
                        'linear-gradient(135deg, transparent 45%, black 100%)',
                }}
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-14 -bottom-14 -z-10 size-44 rounded-full border border-orange-300/45"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-6 -bottom-6 -z-10 size-28 rounded-full border border-primary-300/40"
            />
            <svg
                aria-hidden="true"
                viewBox="0 0 800 260"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-90"
            >
                <defs>
                    <linearGradient
                        id="famsBannerWaveA"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                    >
                        <stop offset="0%" stopColor="var(--palette-primary-50)" stopOpacity="0" />
                        <stop offset="55%" stopColor="var(--palette-primary-200)" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="var(--palette-primary-400)" stopOpacity="0.32" />
                    </linearGradient>
                    <linearGradient
                        id="famsBannerWaveB"
                        x1="0%"
                        y1="100%"
                        x2="100%"
                        y2="0%"
                    >
                        <stop offset="0%" stopColor="var(--palette-primary-100)" stopOpacity="0" />
                        <stop offset="60%" stopColor="var(--palette-primary-300)" stopOpacity="0.32" />
                        <stop offset="100%" stopColor="var(--palette-primary-500)" stopOpacity="0.22" />
                    </linearGradient>
                </defs>
                <path
                    d="M360,260 C460,180 540,95 800,70 L800,260 Z"
                    fill="url(#famsBannerWaveA)"
                />
                <path
                    d="M470,260 C560,145 655,195 800,105 L800,260 Z"
                    fill="url(#famsBannerWaveB)"
                />
            </svg>
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-primary-300/70 to-transparent"
            />
            {icon && !hideCornerIcon && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-3 right-3 z-0 flex size-10 items-center justify-center rounded-2xl border-2 border-orange-300 bg-white/85 text-primary-500 shadow-xs backdrop-blur-sm md:top-6 md:right-6 md:size-12"
                >
                    <Icon name={icon} className="h-5 w-5 md:h-6 md:w-6" />
                </div>
            )}
            {children}
        </section>
    );
}
