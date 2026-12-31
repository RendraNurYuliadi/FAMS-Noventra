import { useState, type FormEvent } from 'react';
import SectionHeading from '../components/SectionHeading';
import Icon from '../components/Icon';
import ImageUrlInputList from '../components/dashboard/ImageUrlInputList';
import {
    managementErrorMessage,
    managementRequest,
} from '../lib/management-client';
import { contactCategories } from '../types/landing-content';

const contacts = [
    {
        icon: 'building' as const,
        title: 'Pengelola FAMS',
        detail: 'Informasi pengelolaan aset fakultas',
    },
    {
        icon: 'mail' as const,
        title: 'Email',
        detail: 'Alamat email resmi belum ditetapkan',
    },
    {
        icon: 'map-pin' as const,
        title: 'Lokasi',
        detail: 'Fakultas / institusi terkait',
    },
];

const initialForm = {
    name: '',
    email: '',
    category: 'Informasi Umum',
    subject: '',
    message: '',
};

export default function ContactSection() {
    const [form, setForm] = useState(initialForm);
    const [imageFiles, setImageFiles] = useState<File[]>([]);
    const [imageUrls, setImageUrls] = useState<string[]>([]);
    const [submitted, setSubmitted] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSubmitting(true);
        setSubmitError('');
        try {
            const payload = new FormData();
            payload.append('name', form.name);
            payload.append('email', form.email);
            payload.append('category', form.category);
            payload.append('subject', form.subject);
            payload.append('message', form.message);
            imageFiles.forEach((file) => payload.append('images', file));
            imageUrls
                .map((url) => url.trim())
                .filter(Boolean)
                .forEach((url) => payload.append('imageUrls', url));

            await managementRequest<{ id: string }>('/api/contact', {
                method: 'POST',
                body: payload,
            });
            setSubmitted(true);
        } catch (error: unknown) {
            setSubmitError(managementErrorMessage(error));
        } finally {
            setSubmitting(false);
        }
    };

    const handleChange = (field: keyof typeof initialForm, value: string) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));
        setSubmitError('');

        if (submitted) {
            setSubmitted(false);
        }
    };

    const handleReset = () => {
        setForm(initialForm);
        setImageFiles([]);
        setImageUrls([]);
        setSubmitted(false);
        setSubmitError('');
    };

    return (
        <section
            id="kontak"
            className="landing-section relative isolate overflow-hidden bg-white px-space-lg py-space-section sm:py-space-section-lg lg:px-space-2xl"
        >
            {/* Background Decoration */}
            <div className="pointer-events-none absolute top-20 -left-32 -z-10 h-80 w-80 rounded-full bg-orange-200/40 blur-3xl" />
            <div className="pointer-events-none absolute right-0 -bottom-32 -z-10 h-96 w-96 rounded-full bg-[var(--palette-primary-500)]/10 blur-3xl" />

            <div className="relative mx-auto max-w-7xl">
                {/* Section Heading */}
                <div className="mb-12 max-w-2xl">
                    <SectionHeading
                        title="Kirim pertanyaan atau masukan."
                        description="Gunakan kanal informasi FAMS untuk menanyakan prosedur peminjaman, ketersediaan fasilitas, atau menyampaikan pertanyaan dan masukan kepada pengelola."
                        centered={false}
                        landingBadge
                        badgeLabel="Kontak"
                    />
                </div>

                <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-10">
                    {/* LEFT: CONTACT INFORMATION */}
                    <div className="relative isolate overflow-hidden rounded-3xl border border-orange-200/80 bg-gradient-to-br from-white via-[var(--palette-surface-warm)] to-[var(--palette-surface-warm-end)] p-space-xl text-neutral-900 shadow-[0_12px_36px_var(--palette-primary-500-alpha-08)] sm:p-space-2xl">
                        {/* Decorative Elements */}
                        <div className="pointer-events-none absolute -top-20 -right-20 -z-10 h-64 w-64 rounded-full border border-orange-200/60" />
                        <div className="pointer-events-none absolute -top-10 -right-10 -z-10 h-44 w-44 rounded-full border border-primary-300/40" />
                        <div className="pointer-events-none absolute -bottom-24 -left-20 -z-10 h-64 w-64 rounded-full bg-orange-200/40 blur-3xl" />

                        <div>
                            <span className="inline-flex items-center gap-2 rounded-full border border-orange-200/80 bg-white/90 px-3 py-2 text-micro font-semibold tracking-[0.16em] text-primary-600 shadow-2xs">
                                <span className="h-1.5 w-1.5 rounded-full bg-primary-500" />
                                CONTACT INFORMATION
                            </span>

                            <h3 className="mt-7 text-heading font-bold text-neutral-900">
                                Informasi Kontak
                            </h3>

                            <p className="mt-3 max-w-sm text-body leading-7 text-neutral-600">
                                Informasi mengenai pengelolaan dan layanan
                                fasilitas fakultas melalui sistem FAMS.
                            </p>
                        </div>

                        {/* Contact List */}
                        <div className="mt-10 space-y-7">
                            {contacts.map((contact, index) => (
                                <div
                                    key={contact.title}
                                    className="flex items-start gap-4"
                                >
                                    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-orange-200/80 bg-white text-primary-600 shadow-2xs">
                                        <Icon name={contact.icon} size={20} />
                                    </span>

                                    <div className="min-w-0 pt-1">
                                        <h4 className="text-body font-semibold text-neutral-900">
                                            {contact.title}
                                        </h4>

                                        <p className="mt-1 text-body leading-6 text-neutral-600">
                                            {contact.detail}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Bottom Accent */}
                        <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-[var(--palette-primary-600)] via-[var(--palette-primary-500)] to-orange-300" />
                    </div>

                    {/* RIGHT: QUESTION FORM */}
                    <div className="rounded-3xl border border-orange-100 bg-white p-5 shadow-lg shadow-orange-950/[0.04] sm:p-8 lg:p-9">
                        {/* Form Header */}
                        <div className="mb-8 flex items-start gap-4">
                            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[var(--palette-surface-warm-soft)] text-[var(--palette-primary-600)]">
                                <Icon name="message" size={22} />
                            </div>

                            <div>
                                <h3 className="text-heading font-bold tracking-tight text-[var(--palette-text-primary)]">
                                    Ask a Question
                                </h3>

                                <p className="mt-2 text-body leading-7 text-gray-500">
                                    Sampaikan pertanyaan, kendala, atau masukan
                                    terkait pengelolaan aset melalui formulir
                                    berikut.
                                </p>
                            </div>
                        </div>

                        {submitted ? (
                            /* SUCCESS STATE */
                            <div className="rounded-2xl border border-green-200 bg-green-50/70 p-7 text-center sm:p-10">
                                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-green-600 text-white">
                                    <Icon name="check" size={26} />
                                </div>

                                <h4 className="mt-5 text-subheading font-bold text-[var(--palette-text-primary)]">
                                    Formulir berhasil disubmit!
                                </h4>

                                <p className="mx-auto mt-2 max-w-sm text-body leading-7 text-gray-600">
                                    Terima kasih. Pesan Anda sudah masuk ke
                                    pengelola FAMS dan dapat dipantau melalui
                                    menu Pesan Kontak.
                                </p>

                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="mt-7 inline-flex items-center gap-2 rounded-full bg-[var(--palette-primary-500)] px-6 py-3 text-body font-semibold text-white transition hover:bg-[var(--palette-primary-600)]"
                                >
                                    Kirim pertanyaan lainnya
                                    <Icon name="arrow-right" size={16} />
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-5">
                                {/* Name and Email */}
                                <div className="grid gap-5 sm:grid-cols-2">
                                    <div>
                                        <label
                                            htmlFor="contact-name"
                                            className="mb-2 block text-body font-semibold text-gray-800"
                                        >
                                            Nama Lengkap
                                            <span className="ml-1 text-[var(--palette-primary-600)]">
                                                *
                                            </span>
                                        </label>

                                        <input
                                            id="contact-name"
                                            type="text"
                                            required
                                            minLength={3}
                                            maxLength={100}
                                            autoComplete="name"
                                            placeholder="Masukkan nama lengkap"
                                            value={form.name}
                                            onChange={(e) =>
                                                handleChange(
                                                    'name',
                                                    e.target.value,
                                                )
                                            }
                                            className="w-full rounded-xl border border-gray-200 bg-[var(--palette-surface-warm-muted-alt)] px-4 py-3 text-body text-gray-900 transition outline-none placeholder:text-gray-400 focus:border-[var(--palette-primary-500)] focus:ring-2 focus:ring-[var(--palette-primary-500)]/15"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="contact-email"
                                            className="mb-2 block text-body font-semibold text-gray-800"
                                        >
                                            Alamat Email
                                            <span className="ml-1 text-[var(--palette-primary-600)]">
                                                *
                                            </span>
                                        </label>

                                        <input
                                            id="contact-email"
                                            type="email"
                                            required
                                            maxLength={150}
                                            autoComplete="email"
                                            placeholder="nama@email.com"
                                            value={form.email}
                                            onChange={(e) =>
                                                handleChange(
                                                    'email',
                                                    e.target.value,
                                                )
                                            }
                                            className="w-full rounded-xl border border-gray-200 bg-[var(--palette-surface-warm-muted-alt)] px-4 py-3 text-body text-gray-900 transition outline-none placeholder:text-gray-400 focus:border-[var(--palette-primary-500)] focus:ring-2 focus:ring-[var(--palette-primary-500)]/15"
                                        />
                                    </div>
                                </div>

                                {/* Category */}
                                <div>
                                    <label
                                        htmlFor="contact-category"
                                        className="mb-2 block text-body font-semibold text-gray-800"
                                    >
                                        Kategori Pertanyaan
                                        <span className="ml-1 text-[var(--palette-primary-600)]">
                                            *
                                        </span>
                                    </label>

                                    <select
                                        id="contact-category"
                                        required
                                        value={form.category}
                                        onChange={(e) =>
                                            handleChange(
                                                'category',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-gray-200 bg-[var(--palette-surface-warm-muted-alt)] px-4 py-3 text-body text-gray-800 transition outline-none focus:border-[var(--palette-primary-500)] focus:ring-2 focus:ring-[var(--palette-primary-500)]/15"
                                    >
                                        {contactCategories.map((category) => (
                                            <option
                                                key={category}
                                                value={category}
                                            >
                                                {category}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Subject */}
                                <div>
                                    <label
                                        htmlFor="contact-subject"
                                        className="mb-2 block text-body font-semibold text-gray-800"
                                    >
                                        Subjek Pertanyaan
                                        <span className="ml-1 text-[var(--palette-primary-600)]">
                                            *
                                        </span>
                                    </label>

                                    <input
                                        id="contact-subject"
                                        type="text"
                                        required
                                        minLength={3}
                                        maxLength={150}
                                        placeholder="Contoh: Informasi peminjaman proyektor"
                                        value={form.subject}
                                        onChange={(e) =>
                                            handleChange(
                                                'subject',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-gray-200 bg-[var(--palette-surface-warm-muted-alt)] px-4 py-3 text-body text-gray-900 transition outline-none placeholder:text-gray-400 focus:border-[var(--palette-primary-500)] focus:ring-2 focus:ring-[var(--palette-primary-500)]/15"
                                    />
                                </div>

                                {/* Message */}
                                <div>
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                        <label
                                            htmlFor="contact-message"
                                            className="block text-body font-semibold text-gray-800"
                                        >
                                            Pertanyaan atau Pesan
                                            <span className="ml-1 text-[var(--palette-primary-600)]">
                                                *
                                            </span>
                                        </label>

                                        <span className="text-caption text-gray-400 tabular-nums">
                                            {form.message.length}/1000
                                        </span>
                                    </div>

                                    <textarea
                                        id="contact-message"
                                        required
                                        minLength={10}
                                        maxLength={1000}
                                        rows={5}
                                        placeholder="Tuliskan pertanyaan atau pesan yang ingin disampaikan..."
                                        value={form.message}
                                        onChange={(e) =>
                                            handleChange(
                                                'message',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full resize-y rounded-xl border border-gray-200 bg-[var(--palette-surface-warm-muted-alt)] px-4 py-3 text-body leading-7 text-gray-900 transition outline-none placeholder:text-gray-400 focus:border-[var(--palette-primary-500)] focus:ring-2 focus:ring-[var(--palette-primary-500)]/15"
                                    />
                                </div>

                                {/* Optional Image Upload */}
                                <div>
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                        <span className="block text-body font-semibold text-gray-800">
                                            Lampiran Gambar{' '}
                                            <span className="text-caption font-normal text-gray-400">
                                                (Opsional)
                                            </span>
                                        </span>
                                        <span className="text-caption text-gray-400">
                                            Maks. 5 gambar
                                        </span>
                                    </div>
                                    <ImageUrlInputList
                                        label="Upload Gambar"
                                        value={imageUrls}
                                        max={5}
                                        onChange={setImageUrls}
                                        files={imageFiles}
                                        onFilesSelected={(fileList) => {
                                            const incoming = Array.from(fileList);
                                            setImageFiles((current) =>
                                                [...current, ...incoming].slice(0, 5),
                                            );
                                        }}
                                        onRemoveFile={(index) =>
                                            setImageFiles((current) =>
                                                current.filter((_, i) => i !== index),
                                            )
                                        }
                                    />
                                </div>

                                {/* Submit */}
                                {submitError && (
                                    <p
                                        role="alert"
                                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                                    >
                                        {submitError}
                                    </p>
                                )}
                                <div className="flex flex-col gap-4 border-t border-orange-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                                    <p className="text-caption leading-5 text-gray-400">
                                        <span className="text-[var(--palette-primary-600)]">
                                            *
                                        </span>{' '}
                                        Wajib diisi.
                                    </p>

                                    <div className="flex flex-col-reverse gap-3 sm:flex-row">
                                        <button
                                            type="button"
                                            onClick={handleReset}
                                            className="inline-flex items-center justify-center gap-2 rounded-full border border-gray-200 bg-white px-6 py-3 text-body font-semibold text-gray-600 transition hover:border-gray-400 hover:bg-gray-50"
                                        >
                                            <Icon name="rotate-ccw" size={16} />
                                            Reset
                                        </button>

                                        <button
                                            type="submit"
                                            disabled={submitting}
                                            className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--palette-primary-500)] px-7 py-3 text-body font-semibold text-white transition hover:bg-[var(--palette-primary-600)] disabled:cursor-wait disabled:opacity-60"
                                        >
                                            {submitting
                                                ? 'Mengirim...'
                                                : 'Kirim Pertanyaan'}
                                            <Icon name="arrow-right" size={16} />
                                        </button>
                                    </div>
                                </div>
                            </form>
                        )}
                    </div>
                </div>

                {/* Footer Note */}
                <div className="mt-10 border-t border-orange-200/70 pt-6">
                    <p className="text-caption leading-6 text-gray-500">
                        Pesan yang dikirim akan diterima oleh pengelola melalui
                        menu Pesan Kontak.
                    </p>
                </div>
            </div>
        </section>
    );
}
