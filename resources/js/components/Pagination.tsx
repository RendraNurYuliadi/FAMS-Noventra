import Icon from './Icon';

type Props = {
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
    loop?: boolean;
};

export default function Pagination({
    page,
    totalPages,
    onChange,
    loop = false,
}: Props) {
    if (totalPages <= 1) return null;

    const windowStart = Math.floor((page - 1) / 10) * 10 + 1;
    const windowEnd = Math.min(totalPages, windowStart + 9);
    const pages = Array.from(
        { length: windowEnd - windowStart + 1 },
        (_, index) => windowStart + index,
    );

    return (
        <nav
            aria-label="Navigasi halaman"
            className="flex items-center justify-center gap-1.5"
        >
            <button
                type="button"
                disabled={!loop && page === 1}
                onClick={() => onChange(page === 1 ? totalPages : page - 1)}
                aria-label="Halaman sebelumnya"
                className="flex size-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
                <Icon name="chevron-left" size={16} />
            </button>

            {pages.map((number) => (
                <button
                    key={number}
                    type="button"
                    aria-current={page === number ? 'page' : undefined}
                    onClick={() => onChange(number)}
                    className={`flex size-9 items-center justify-center rounded-lg border text-xs font-semibold transition ${
                        page === number
                            ? 'border-primary-500 bg-primary-500 text-white shadow-xs shadow-primary-500/25'
                            : 'border-neutral-200 bg-white text-neutral-600 hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700'
                    }`}
                >
                    {number}
                </button>
            ))}

            <button
                type="button"
                disabled={!loop && page === totalPages}
                onClick={() => onChange(page === totalPages ? 1 : page + 1)}
                aria-label="Halaman berikutnya"
                className="flex size-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
                <Icon name="chevron-right" size={16} />
            </button>
        </nav>
    );
}
