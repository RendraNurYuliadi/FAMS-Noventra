import Icon from '../Icon';

export type DataViewMode = 'table' | 'card';

export default function DataViewToggle({
    value,
    onChange,
    className = 'justify-end border-b border-gray-100 px-4 py-3',
}: {
    value: DataViewMode;
    onChange: (mode: DataViewMode) => void;
    className?: string;
}) {
    return (
        <div
            role="group"
            aria-label="Pilih tampilan data"
            className={`flex gap-1 ${className}`}
        >
            {(['table', 'card'] as const).map((mode) => (
                <button
                    key={mode}
                    type="button"
                    aria-pressed={value === mode}
                    onClick={() => onChange(mode)}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                        value === mode
                            ? 'bg-primary-500 text-white shadow-xs shadow-primary-500/20'
                            : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800'
                    }`}
                >
                    <Icon
                        name={mode === 'table' ? 'list-checks' : 'layers'}
                        size={14}
                    />
                    {mode === 'table' ? 'Tampilan Tabel' : 'Tampilan Kartu'}
                </button>
            ))}
        </div>
    );
}
