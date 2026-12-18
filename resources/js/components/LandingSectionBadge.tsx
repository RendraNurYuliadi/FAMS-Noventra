export default function LandingSectionBadge({
    className = '',
    label = 'Sistem Pengelolaan Aset Fakultas',
}: {
    className?: string;
    label?: string;
}) {
    return (
        <span
            className={`inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-4 py-2 text-xs font-medium text-neutral-700 shadow-sm ${className}`}
        >
            <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full bg-[var(--palette-primary-500)]"
            />
            {label}
        </span>
    );
}
