import type { InputHTMLAttributes } from 'react';

type AuthInputProps = InputHTMLAttributes<HTMLInputElement> & {
    label: string;
    error?: string;
};

export default function AuthInput({
    label,
    error,
    className = '',
    id,
    ...props
}: AuthInputProps) {
    const inputId = id ?? props.name;

    return (
        <div className="space-y-1.5">
            <label
                htmlFor={inputId}
                className="block text-[11px] font-semibold tracking-wider text-neutral-600"
            >
                {label}
            </label>

            <input
                id={inputId}
                className={`h-11 w-full rounded-xl border bg-neutral-50/70 px-4 text-sm text-neutral-900 transition outline-none placeholder:text-neutral-400 focus:border-primary-400 focus:bg-white focus:ring-2 focus:ring-primary-100 ${
                    error
                        ? 'border-red-300 bg-red-50/30 focus:border-red-500 focus:ring-red-500/10'
                        : 'border-neutral-200'
                } ${className}`}
                {...props}
            />

            {error && <p className="text-xs text-red-600">{error}</p>}
        </div>
    );
}
