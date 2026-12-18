import DashboardImageBanner from './DashboardImageBanner';
import Icon from '../Icon';
import type { IconName } from '../Icon';
import { usePage } from '@/lib/next-compat';
import { dashboardMenuIconForPath } from '../config/dashboard-menu';

type Props = {
    eyebrow?: string;
    eyebrowAsLabel?: boolean;
    title: string;
    description: string;
    icon?: IconName;
};

export default function DashboardPageBanner({
    eyebrow,
    eyebrowAsLabel = false,
    title,
    description,
    icon,
}: Props) {
    const { url } = usePage();
    const sidebarIcon = dashboardMenuIconForPath(url) ?? icon;

    return (
        <DashboardImageBanner
            icon={sidebarIcon}
            className="rounded-2xl"
        >
            <div className="relative z-10 p-4 sm:p-7">
                <div className="max-w-3xl">
                    <div className="mb-3 inline-flex max-w-[calc(100%-3rem)] items-center gap-2 rounded-full border border-orange-200/80 bg-white/85 px-2.5 py-1 shadow-2xs backdrop-blur-sm md:max-w-none">
                        <span className="size-1.5 rounded-full bg-primary-500" />
                        <span className="min-w-0 text-[7px] font-semibold uppercase tracking-[0.14em] text-neutral-600 sm:text-[8px] md:text-[9px] md:tracking-[0.18em]">
                            Faculty Asset Management System
                        </span>
                    </div>
                    {eyebrow &&
                        (icon && !eyebrowAsLabel ? (
                            <span className="inline-flex items-center gap-2 rounded-full border border-orange-200/80 bg-white/85 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-primary-700 md:text-[10px] md:tracking-[0.16em]">
                                <Icon
                                    name={sidebarIcon ?? icon}
                                    size={14}
                                    className="text-primary-500"
                                />
                                {eyebrow}
                            </span>
                        ) : (
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-600">
                                {eyebrow}
                            </p>
                        ))}
                    <h1
                        className={`banner-title-typewriter ${icon && eyebrow ? 'mt-4' : 'mt-3'} text-lg font-bold tracking-tight text-neutral-900 sm:text-xl md:text-3xl`}
                        style={{
                            animationDuration: `${title.length * 35}ms`,
                            animationTimingFunction: `steps(${title.length}, end)`,
                        }}
                    >
                        {title}
                    </h1>
                    <p
                        className={`${icon ? 'mt-3' : 'mt-2'} max-w-2xl text-xs leading-5 text-neutral-600 md:text-sm md:leading-6`}
                    >
                        {description}
                    </p>
                </div>
            </div>
        </DashboardImageBanner>
    );
}
