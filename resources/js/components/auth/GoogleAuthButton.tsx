export default function GoogleAuthButton({
    label,
}: {
    label: string;
}) {
    return (
        <a
            href="/api/auth/google"
            className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-neutral-300 bg-white px-5 text-sm font-semibold text-neutral-700 shadow-sm transition hover:border-neutral-400 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
        >
            <svg
                aria-hidden="true"
                viewBox="0 0 48 48"
                className="h-5 w-5"
            >
                <path
                    fill="#4285F4"
                    d="M43.6 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.1c-.5 2.7-2 5-4.2 6.5v5.3h6.8c4-3.7 5.9-9.1 5.9-15.8Z"
                />
                <path
                    fill="#34A853"
                    d="M24 44c5.4 0 9.9-1.8 13.2-4.8l-6.4-5c-1.8 1.2-4.1 2-6.8 2-5.2 0-9.6-3.5-11.2-8.3H6.2v5.2C9.5 39.5 16.2 44 24 44Z"
                />
                <path
                    fill="#FBBC05"
                    d="M12.8 27.9a12 12 0 0 1 0-7.7V15H6.2a20 20 0 0 0 0 18.8l6.6-5.9Z"
                />
                <path
                    fill="#EA4335"
                    d="M24 12.2c2.9 0 5.5 1 7.5 2.9l5.6-5.6C33.8 6.3 29.3 4 24 4 16.2 4 9.5 8.5 6.2 15l6.6 5.2c1.6-4.8 6-8 11.2-8Z"
                />
            </svg>
            {label}
        </a>
    );
}
