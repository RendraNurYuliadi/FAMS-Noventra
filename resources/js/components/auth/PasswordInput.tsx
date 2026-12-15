import { useState } from 'react';
import Icon from '../Icon';

interface PasswordInputProps {
    label: string;
    name: string;
    placeholder?: string;
    autoComplete?: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    error?: string;
    required?: boolean;
}

export default function PasswordInput({
    label,
    name,
    placeholder,
    autoComplete,
    value,
    onChange,
    error,
    required,
}: PasswordInputProps) {
    const [showPassword, setShowPassword] = useState(false);

    return (
        <div className="space-y-1.5">
            <label
                htmlFor={name}
                className="block text-[11px] font-semibold tracking-wider text-neutral-600"
            >
                {label}
            </label>

            {/* Password input with eye icon inside */}
            <div className="relative">
                <input
                    id={name}
                    name={name}
                    type={showPassword ? 'text' : 'password'}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    value={value}
                    onChange={onChange}
                    required={required}
                    className={`h-11 w-full rounded-xl border bg-neutral-50/70 py-2.5 pr-12 pl-4 text-sm text-neutral-900 transition-all outline-none placeholder:text-neutral-400 focus:border-primary-400 focus:bg-white focus:ring-2 focus:ring-primary-100 ${
                        error
                            ? 'border-red-300 bg-red-50/30 focus:border-red-500 focus:ring-red-500/10'
                            : 'border-neutral-200'
                    }`}
                />

                <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                        showPassword
                            ? 'Sembunyikan password'
                            : 'Tampilkan password'
                    }
                    title={
                        showPassword
                            ? 'Sembunyikan password'
                            : 'Tampilkan password'
                    }
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-neutral-400 transition-colors hover:text-primary-600 focus:outline-none"
                >
                    <Icon name={showPassword ? 'eye-off' : 'eye'} size={18} />
                </button>
            </div>

            {error && <p className="text-xs text-red-600">{error}</p>}
        </div>
    );
}
