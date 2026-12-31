import { useState } from 'react';
import StatusBadge from './StatusBadge';
import { getStatusLabel } from '../../lib/status-colors';

export type StatusStackItem = {
    status: string;
    label: string;
};

export function getStatusStackItems(
    statuses: { status: string; quantity: number }[],
    fallbackStatus: string,
): StatusStackItem[] {
    if (statuses.length > 1) {
        return statuses.map(({ status, quantity }) => ({
            status,
            label: `${getStatusLabel(status)} (${quantity})`,
        }));
    }

    const status = statuses[0]?.status ?? fallbackStatus;
    return [{ status, label: getStatusLabel(status) }];
}

export default function StatusBadgeStack({
    items,
    className = '',
    badgeClassName = 'max-w-full px-2 py-1 text-[10px]',
    singleBadgeClassName,
    iconOnlyOnMobile = false,
    interactive = true,
}: {
    items: StatusStackItem[];
    className?: string;
    badgeClassName?: string;
    singleBadgeClassName?: string;
    iconOnlyOnMobile?: boolean;
    interactive?: boolean;
}) {
    const [isHovered, setIsHovered] = useState(false);
    const [manualExpanded, setManualExpanded] = useState<boolean | null>(null);
    const isExpanded = manualExpanded ?? isHovered;

    if (items.length === 0) return null;

    const renderBadge = (
        item: StatusStackItem,
        className = badgeClassName,
        mobileIconOnly = false,
    ) => (
        <StatusBadge
            key={`${item.status}-${item.label}`}
            status={item.status}
            className={className}
            iconOnlyOnMobile={mobileIconOnly}
        >
            {item.label}
        </StatusBadge>
    );

    if (items.length === 1) {
        return renderBadge(
            items[0],
            singleBadgeClassName ?? badgeClassName,
            iconOnlyOnMobile,
        );
    }

    const toggleExpanded = () => {
        setManualExpanded((current) => !(current ?? isHovered));
    };

    return (
        <div
            className={`flex max-w-full flex-col items-end gap-1 ${className}`}
            onPointerEnter={(event) => {
                if (event.pointerType !== 'mouse') return;
                setIsHovered(true);
                setManualExpanded(null);
            }}
            onPointerLeave={(event) => {
                if (event.pointerType !== 'mouse') return;
                setIsHovered(false);
                setManualExpanded(null);
            }}
        >
            <div className="flex max-w-full items-center justify-end gap-1">
                {renderBadge(items[0])}
                {interactive ? (
                    <button
                        type="button"
                        aria-label={
                            isExpanded
                                ? 'Sembunyikan status lainnya'
                                : `Tampilkan ${items.length - 1} status lainnya`
                        }
                        aria-expanded={isExpanded}
                        onClick={toggleExpanded}
                        className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg border border-orange-300 bg-orange-50 p-0 text-[10px] font-semibold text-orange-700 shadow-sm transition hover:bg-orange-100 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none"
                    >
                        {isExpanded
                            ? `-${items.length - 1}`
                            : `+${items.length - 1}`}
                    </button>
                ) : (
                    <span
                        aria-label={`${items.length - 1} status lainnya`}
                        className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg border border-orange-300 bg-orange-50 p-0 text-[10px] font-semibold text-orange-700 shadow-sm"
                    >
                        +{items.length - 1}
                    </span>
                )}
            </div>
            {isExpanded && items.slice(1).map((item) => renderBadge(item))}
        </div>
    );
}
