
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, usePage } from '@/lib/next-compat';
import Icon from '../Icon';
import type { DashboardMenuItem } from '../../types/dashboard';

type SidebarMenuProps = {
    item: DashboardMenuItem;
    badgeCounts?: Record<string, number>;
    collapsed?: boolean;
    onNavigate?: () => void;
};

export default function SidebarMenu({
    item,
    badgeCounts = {},
    collapsed = false,
    onNavigate,
}: SidebarMenuProps) {
    const { url } = usePage();
    const currentPath = url.split('?')[0];

    const hasChildren = Boolean(item.children?.length);

    const isActive = (href: string) =>
        currentPath === href ||
        (href !== '/dashboard' && currentPath.startsWith(`${href}/`));

    const isChildActive = item.children?.some((child) =>
        isActive(child.href),
    );
    const badgeCount = item.children?.length
        ? item.children.reduce(
              (total, child) => total + (badgeCounts[child.href] ?? 0),
              0,
          )
        : (badgeCounts[item.href] ?? 0);
    const badgeLabel = badgeCount > 99 ? '99+' : badgeCount.toLocaleString('id-ID');

    const [isOpen, setIsOpen] = useState(Boolean(isChildActive));
    const [popoverOpen, setPopoverOpen] = useState(false);
    const [popoverPos, setPopoverPos] = useState({ top: 16, left: 96 });
    const triggerRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (isChildActive) {
            setIsOpen(true);
        }
    }, [isChildActive]);

    useEffect(() => {
        if (!collapsed) setPopoverOpen(false);
    }, [collapsed]);

    useEffect(() => {
        if (!popoverOpen) return;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setPopoverOpen(false);
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [popoverOpen]);

    const openCollapsedPopover = () => {
        const rect = triggerRef.current?.getBoundingClientRect();
        if (rect) {
            const estimatedHeight = (item.children?.length ?? 2) * 44 + 68;
            const maxTop = Math.max(16, window.innerHeight - estimatedHeight - 16);
            setPopoverPos({
                top: Math.min(Math.max(16, rect.top - 8), maxTop),
                left: rect.right + 14,
            });
        }
        setPopoverOpen((current) => !current);
    };

    const active =
        currentPath === item.href ||
        (hasChildren &&
            item.href !== '/dashboard' &&
            currentPath.startsWith(`${item.href}/`));

    if (!hasChildren) {
        return (
            <Link
                href={item.href}
                onClick={onNavigate}
                title={collapsed ? item.title : undefined}
                className={`dashboard-sidebar-menu-item group flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                    active
                        ? 'border border-primary-600 bg-primary-50 font-semibold text-primary-600'
                        : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                } ${collapsed ? 'justify-center px-2' : ''} ${
                    badgeCount > 0 && collapsed ? 'relative' : ''
                }`}
            >
                <Icon
                    name={item.icon}
                    className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                        active
                            ? 'text-primary-500'
                            : 'text-neutral-400 group-hover:text-neutral-600'
                    }`}
                />

                {!collapsed && (
                    <span className="dashboard-sidebar-menu-label min-w-0 flex-1 truncate">
                        {item.title}
                    </span>
                )}
                {badgeCount > 0 && (
                    <span
                        aria-label={`${badgeCount} pengingat`}
                        className={`flex min-w-5 items-center justify-center rounded-full bg-primary-500 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white ${
                            collapsed
                                ? 'absolute -top-1 -right-1 ring-2 ring-white'
                                : 'ml-auto'
                        }`}
                    >
                        {badgeLabel}
                    </span>
                )}
            </Link>
        );
    }

    return (
        <div className="space-y-1">
            <button
                ref={triggerRef}
                type="button"
                title={collapsed ? item.title : undefined}
                aria-expanded={collapsed ? popoverOpen : isOpen}
                aria-haspopup={collapsed ? 'dialog' : undefined}
                onClick={() => {
                    if (collapsed) {
                        openCollapsedPopover();
                    } else {
                        setIsOpen(!isOpen);
                    }
                }}
                className={`dashboard-sidebar-menu-item group relative flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors ${
                    isChildActive || (collapsed && popoverOpen)
                        ? 'bg-primary-50 font-semibold text-primary-600'
                        : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                } ${collapsed ? 'justify-center px-2' : ''}`}
            >
                <Icon
                    name={item.icon}
                    className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                        isChildActive
                            ? 'text-primary-500'
                            : 'text-neutral-400 group-hover:text-neutral-600'
                    }`}
                />

                {!collapsed && (
                    <>
                        <span className="dashboard-sidebar-menu-label min-w-0 flex-1 truncate">
                            {item.title}
                        </span>

                        <Icon
                            name="chevron-right"
                            className={`h-4 w-4 shrink-0 text-neutral-400 transition-transform ${
                                isOpen ? 'rotate-90 text-neutral-600' : ''
                            }`}
                        />

                        {badgeCount > 0 && (
                            <span
                                aria-label={`${badgeCount} pengingat`}
                                className="ml-auto flex min-w-5 items-center justify-center rounded-full bg-primary-500 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white"
                            >
                                {badgeLabel}
                            </span>
                        )}
                    </>
                )}
                {badgeCount > 0 && collapsed && (
                    <span
                        aria-label={`${badgeCount} pengingat`}
                        className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-primary-500 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white ring-2 ring-white"
                    >
                        {badgeLabel}
                    </span>
                )}
            </button>

            {!collapsed && isOpen && (
                <div className="dashboard-sidebar-submenu dashboard-submenu-enter ml-[21px] space-y-1 border-l border-neutral-200 pl-3">
                    {item.children?.map((child) => {
                        const childActive = currentPath === child.href;

                        return (
                            <Link
                                key={child.href}
                                href={child.href}
                                onClick={onNavigate}
                                className={`dashboard-sidebar-submenu-item group flex min-h-9 items-center gap-2 rounded-xl px-3 py-2 text-[13px] transition-colors ${
                                    childActive
                                        ? 'border border-primary-600 bg-primary-50 font-semibold text-primary-600'
                                        : 'text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900'
                                }`}
                            >
                                <Icon
                                    name={child.icon}
                                    className={`h-4 w-4 shrink-0 ${
                                        childActive
                                            ? 'text-primary-500'
                                            : 'text-neutral-400 group-hover:text-neutral-600'
                                    }`}
                                />
                                <span className="dashboard-sidebar-submenu-label min-w-0 flex-1 truncate">
                                    {child.title}
                                </span>
                                {badgeCounts[child.href] > 0 && (
                                    <span
                                        aria-label={`${badgeCounts[child.href]} pengingat`}
                                        className="flex min-w-5 items-center justify-center rounded-full bg-primary-500 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white"
                                    >
                                        {badgeCounts[child.href] > 99
                                            ? '99+'
                                            : badgeCounts[
                                                  child.href
                                              ].toLocaleString('id-ID')}
                                    </span>
                                )}
                            </Link>
                        );
                    })}
                </div>
            )}
            {collapsed &&
                popoverOpen &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[120]"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setPopoverOpen(false);
                            }
                        }}
                    >
                        <div
                            role="dialog"
                            aria-label={item.title}
                            style={{
                                top: `${popoverPos.top}px`,
                                left: `${popoverPos.left}px`,
                            }}
                            className="fixed z-[121] w-60 overflow-hidden rounded-2xl border border-neutral-200 bg-white p-2 shadow-[0_18px_50px_var(--palette-slate-900-alpha-16)]"
                        >
                            <div className="mb-1 flex items-center justify-between gap-2 border-b border-neutral-100 px-3 py-2">
                                <span className="flex min-w-0 items-center gap-2 text-xs font-bold text-neutral-900">
                                    <Icon
                                        name={item.icon}
                                        className="h-4 w-4 shrink-0 text-primary-500"
                                    />
                                    <span className="truncate">{item.title}</span>
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setPopoverOpen(false)}
                                    aria-label={`Tutup menu ${item.title}`}
                                    className="flex size-6 shrink-0 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
                                >
                                    <Icon name="x" size={14} />
                                </button>
                            </div>
                            <div className="space-y-1">
                                {item.children?.map((child) => {
                                    const childActive = currentPath === child.href;
                                    return (
                                        <Link
                                            key={child.href}
                                            href={child.href}
                                            onClick={() => {
                                                setPopoverOpen(false);
                                                onNavigate?.();
                                            }}
                                            className={`group flex min-h-9 items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition-colors ${
                                                childActive
                                                    ? 'border border-primary-600 bg-primary-50 font-semibold text-primary-600'
                                                    : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                                            }`}
                                        >
                                            <Icon
                                                name={child.icon}
                                                className={`h-4 w-4 shrink-0 ${
                                                    childActive
                                                        ? 'text-primary-500'
                                                        : 'text-neutral-400 group-hover:text-neutral-600'
                                                }`}
                                            />
                                            <span className="min-w-0 flex-1 truncate">
                                                {child.title}
                                            </span>
                                            {badgeCounts[child.href] > 0 && (
                                                <span className="flex min-w-5 items-center justify-center rounded-full bg-primary-500 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white">
                                                    {badgeCounts[child.href] > 99
                                                        ? '99+'
                                                        : badgeCounts[
                                                              child.href
                                                          ].toLocaleString('id-ID')}
                                                </span>
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    </div>,
                    document.body,
                )}
        </div>
    );
}
