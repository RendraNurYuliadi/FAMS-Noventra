import { useState, type FormEvent } from 'react';
import Icon from '../components/Icon';
import {
    managementErrorMessage,
    managementRequest,
} from '../lib/management-client';
import { showMutationFeedback } from '../lib/mutation-feedback';
import LandingSectionBadge from '../components/LandingSectionBadge';

export default function EmailSubscriptionSection() {
    const [email, setEmail] = useState('');
    const [consent, setConsent] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    async function subscribe(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSubmitting(true);
        setMessage('');
        setError('');
        try {
            const result = await managementRequest<{ message: string }>(
                '/api/subscriptions',
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, consent }),
                },
            );
            setMessage(result.message);
            setEmail('');
            setConsent(false);
            showMutationFeedback('success', result.message);
        } catch (requestError: unknown) {
            const errorMessage = managementErrorMessage(requestError);
            setError(errorMessage);
            showMutationFeedback('error', errorMessage);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section
            id="email-subscription"
            className="rounded-2xl border border-orange-100 bg-[var(--palette-surface-subtle)] p-5 sm:p-6"
        >
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-sm">
                    <LandingSectionBadge
                        label="Pembaruan FAMS"
                        className="mb-3"
                    />
                    <h2 className="text-base font-bold text-neutral-900">
                        Ikuti pembaruan FAMS
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-neutral-600">
                        Daftarkan email untuk menerima informasi terbaru.
                    </p>
                </div>

                <form
                    onSubmit={subscribe}
                    className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] lg:w-[min(100%,36rem)]"
                >
                    <label className="sr-only" htmlFor="subscription-email">
                        Alamat email
                    </label>
                    <input
                        id="subscription-email"
                        required
                        type="email"
                        autoComplete="email"
                        maxLength={254}
                        value={email}
                        onChange={(event) => {
                            setEmail(event.target.value);
                            setError('');
                            setMessage('');
                        }}
                        placeholder="nama@email.com"
                        className="h-11 min-w-0 rounded-xl border border-neutral-200 bg-white px-4 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
                    />
                    <button
                        type="submit"
                        disabled={submitting || !consent}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-semibold text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {submitting ? 'Mendaftarkan...' : 'Berlangganan'}
                        <Icon name="arrow-right" size={15} />
                    </button>
                    <label className="flex items-start gap-2 text-[11px] leading-4 text-neutral-500 sm:col-span-2">
                        <input
                            required
                            type="checkbox"
                            checked={consent}
                            onChange={(event) =>
                                setConsent(event.target.checked)
                            }
                            className="mt-0.5 size-3.5 accent-orange-600"
                        />
                        Saya bersedia menerima informasi dan pembaruan FAMS
                        melalui email.
                    </label>
                </form>
            </div>

            {(message || error) && (
                <p
                    role={error ? 'alert' : 'status'}
                    className={`mt-3 text-xs ${error ? 'text-red-700' : 'text-emerald-700'}`}
                >
                    {error || message}
                </p>
            )}
        </section>
    );
}
