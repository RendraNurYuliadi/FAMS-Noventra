import type { ReactNode } from 'react';
import Icon from '../Icon';
import {
    getStatusColorClass,
    getStatusIconName,
    getStatusLabel,
} from '../../lib/status-colors';

type StatusBadgeProps = {
    status: string;
    children?: ReactNode;
    className?: string;
    iconOnlyOnMobile?: boolean;
};

export default function StatusBadge({
    status,
    children,
    className = '',
    iconOnlyOnMobile = false,
}: StatusBadgeProps) {
    const rawBase = status.replace(/\s*\(\d+\)$/, '');
    const baseStatus =
        rawBase === 'Dalam Pemeliharaan' ? 'Maintenance' : rawBase;
    const label = children ?? (rawBase === status ? getStatusLabel(baseStatus) : status);

    return (
        <span
            title={typeof label === 'string' ? label : getStatusLabel(baseStatus)}
            aria-label={typeof label === 'string' ? label : getStatusLabel(baseStatus)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium ring-1 ${getStatusColorClass(baseStatus)} ${className}`}
        >
            <Icon name={getStatusIconName(baseStatus)} size={14} />
            <span
                className={`status-badge-label ${iconOnlyOnMobile ? 'sr-only md:not-sr-only' : ''}`}
            >
                {label}
            </span>
        </span>
    );
}
