'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import FallbackImage from '../FallbackImage';
import Icon from '../Icon';

type FilePreview = {
    url: string;
    name?: string;
};

type ImageUrlInputListProps = {
    value: string[];
    max: number;
    onChange: (value: string[]) => void;
    label?: string;
    title?: string;
    description?: string;
    fileCount?: number;
    fileMultiple?: boolean;
    fileAccept?: string;
    files?: File[];
    filePreviews?: FilePreview[];
    onRemoveFile?: (index: number) => void;
    onFilesSelected?: (files: FileList) => void;
    hideInlinePreviews?: boolean;
};

type UploadTab = 'file' | 'url';

function isValidPreviewUrl(value: string) {
    const trimmed = value.trim();
    return /^https?:\/\/.+/i.test(trimmed) || trimmed.startsWith('/') || trimmed.startsWith('blob:');
}

export default function ImageUrlInputList({
    value,
    max,
    onChange,
    label = 'Upload Gambar',
    title = 'Upload Gambar',
    description = 'Pilih unggah via file atau tautan URL gambar.',
    fileCount = 0,
    fileMultiple = true,
    fileAccept = 'image/*',
    files,
    filePreviews = [],
    onRemoveFile,
    onFilesSelected,
    hideInlinePreviews = false,
}: ImageUrlInputListProps) {
    const [open, setOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<UploadTab>('file');
    const [mounted, setMounted] = useState(false);
    const [draftUrls, setDraftUrls] = useState<string[]>(() =>
        value.length > 0 ? value : [''],
    );
    const [generatedFilePreviews, setGeneratedFilePreviews] = useState<
        FilePreview[]
    >([]);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const resolvedFilePreviews =
        filePreviews.length > 0 ? filePreviews : generatedFilePreviews;
    const fields = draftUrls.length > 0 ? draftUrls : [''];
    const filledUrls = draftUrls
        .map((url, index) => ({ url: url.trim(), index }))
        .filter((item) => item.url.length > 0);
    const effectiveFileCount = Math.max(fileCount, resolvedFilePreviews.length);

    useEffect(() => {
        if (!files?.length) {
            setGeneratedFilePreviews([]);
            return;
        }
        const next = files.map((file) => ({
            url: URL.createObjectURL(file),
            name: file.name,
        }));
        setGeneratedFilePreviews(next);
        return () => {
            next.forEach((item) => URL.revokeObjectURL(item.url));
        };
    }, [files]);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (open) {
            setDraftUrls((current) => {
                const currentNonEmpty = current
                    .map((item) => item.trim())
                    .filter(Boolean);
                const incomingNonEmpty = value
                    .map((item) => item.trim())
                    .filter(Boolean);
                if (
                    currentNonEmpty.length === incomingNonEmpty.length &&
                    currentNonEmpty.every((item, i) => item === incomingNonEmpty[i])
                ) {
                    return current.length > 0 ? current : [''];
                }
                return value.length > 0 ? value : [''];
            });
        } else {
            setDraftUrls(value.length > 0 ? value : ['']);
        }
    }, [open, value]);

    useEffect(() => {
        if (!open) return;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [open]);

    function update(index: number, event: ChangeEvent<HTMLInputElement>) {
        const next = [...fields];
        next[index] = event.target.value;
        setDraftUrls(next);
        onChange(next);
    }

    function add() {
        if (fields.length < max) {
            const next = [...fields, ''];
            setDraftUrls(next);
        }
    }

    function remove(index: number) {
        const next = fields.filter((_, fieldIndex) => fieldIndex !== index);
        const normalized = next.length > 0 ? next : [''];
        setDraftUrls(normalized);
        onChange(next);
    }

    function handleTriggerFilePicker() {
        if (onFilesSelected && fileInputRef.current) {
            fileInputRef.current.click();
            return;
        }
        const scope =
            wrapperRef.current?.closest(
                'div.space-y-2, div.space-y-3, div.space-y-4, div.space-y-5, section, form',
            ) ?? document;
        const siblingInput = scope.querySelector<HTMLInputElement>(
            'input[type="file"]:not([data-image-modal-file])',
        );
        if (siblingInput) {
            siblingInput.click();
            setOpen(false);
        } else if (fileInputRef.current) {
            fileInputRef.current.click();
        }
    }

    const totalAdded = effectiveFileCount + filledUrls.length;
    const showInlineGrid =
        !hideInlinePreviews &&
        (resolvedFilePreviews.length > 0 || filledUrls.length > 0);

    return (
        <div ref={wrapperRef} className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 shadow-2xs transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
                >
                    <Icon name="image-plus" size={16} className="text-primary-500" />
                    <span>{label}</span>
                    {totalAdded > 0 && (
                        <span className="rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-bold text-primary-700">
                            {totalAdded}
                        </span>
                    )}
                </button>
                <p className="text-[11px] text-neutral-500">
                    Prioritas tampil: <strong>1. File gambar</strong>,{' '}
                    <strong>2. URL gambar</strong> (maks. {max} URL).
                </p>
            </div>

            {/* Unified live preview grid: File first, then URL */}
            {showInlineGrid && (
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                    {resolvedFilePreviews.map((file, index) => (
                        <div
                            key={`file-${index}-${file.name ?? ''}`}
                            className="group relative aspect-square overflow-hidden rounded-xl border border-orange-200 bg-neutral-50"
                        >
                            <FallbackImage
                                src={file.url}
                                fallback="asset"
                                alt={file.name || `File gambar ${index + 1}`}
                                className="h-full w-full object-cover"
                            />
                            <span className="absolute bottom-1.5 left-1.5 rounded-md bg-primary-500 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-sm">
                                File
                            </span>
                            {onRemoveFile && (
                                <button
                                    type="button"
                                    onClick={() => onRemoveFile(index)}
                                    aria-label={`Hapus file gambar ${index + 1}`}
                                    className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-white/95 text-red-600 shadow transition hover:bg-red-600 hover:text-white"
                                >
                                    <Icon name="x" size={12} />
                                </button>
                            )}
                        </div>
                    ))}
                    {filledUrls.map(({ url, index }) => (
                        <div
                            key={`url-${index}`}
                            className="group relative aspect-square overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50"
                        >
                            <FallbackImage
                                src={url}
                                fallback="asset"
                                alt={`URL gambar ${index + 1}`}
                                className="h-full w-full object-cover"
                            />
                            <span className="absolute bottom-1.5 left-1.5 rounded-md bg-neutral-900/80 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-sm">
                                URL
                            </span>
                            <button
                                type="button"
                                onClick={() => remove(index)}
                                aria-label={`Hapus URL gambar ${index + 1}`}
                                className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-white/95 text-red-600 shadow transition hover:bg-red-600 hover:text-white"
                            >
                                <Icon name="x" size={12} />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {open &&
                mounted &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[140] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setOpen(false);
                            }
                        }}
                    >
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-label="Upload gambar"
                            className="w-full max-w-lg overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
                        >
                            <header className="flex items-center justify-between gap-3 border-b border-neutral-100 px-5 py-4">
                                <div>
                                    <h3 className="text-base font-bold text-neutral-900">
                                        {title}
                                    </h3>
                                    <p className="mt-0.5 text-xs text-neutral-500">
                                        {description}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    aria-label="Tutup dialog upload gambar"
                                    className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                                >
                                    <Icon name="x" size={18} />
                                </button>
                            </header>

                            <div className="border-b border-neutral-100 px-5 py-3">
                                <div className="grid grid-cols-2 gap-2 rounded-xl bg-neutral-100 p-1">
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('file')}
                                        className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                            activeTab === 'file'
                                                ? 'bg-primary-500 text-white shadow-xs'
                                                : 'text-neutral-600 hover:text-neutral-900'
                                        }`}
                                    >
                                        <Icon name="upload" size={14} />
                                        Via File
                                        {effectiveFileCount > 0 && (
                                            <span className="rounded-full bg-white/20 px-1.5 text-[10px]">
                                                {effectiveFileCount}
                                            </span>
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('url')}
                                        className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                            activeTab === 'url'
                                                ? 'bg-primary-500 text-white shadow-xs'
                                                : 'text-neutral-600 hover:text-neutral-900'
                                        }`}
                                    >
                                        <Icon name="external" size={14} />
                                        Via URL
                                        {filledUrls.length > 0 && (
                                            <span className="rounded-full bg-white/20 px-1.5 text-[10px]">
                                                {filledUrls.length}
                                            </span>
                                        )}
                                    </button>
                                </div>
                            </div>

                            <div className="max-h-[60vh] overflow-y-auto p-5">
                                {activeTab === 'file' ? (
                                    <div className="space-y-4">
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            data-image-modal-file="true"
                                            accept={fileAccept}
                                            multiple={fileMultiple}
                                            className="hidden"
                                            onChange={(event) => {
                                                if (
                                                    event.target.files?.length &&
                                                    onFilesSelected
                                                ) {
                                                    onFilesSelected(
                                                        event.target.files,
                                                    );
                                                }
                                                event.target.value = '';
                                            }}
                                        />
                                        <button
                                            type="button"
                                            onClick={handleTriggerFilePicker}
                                            className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-orange-200 bg-orange-50/40 px-4 py-8 text-center transition hover:border-primary-400 hover:bg-orange-50"
                                        >
                                            <span className="flex size-12 items-center justify-center rounded-xl bg-primary-100 text-primary-600">
                                                <Icon
                                                    name="upload-cloud"
                                                    size={24}
                                                />
                                            </span>
                                            <span className="text-sm font-semibold text-neutral-900">
                                                Pilih file gambar dari perangkat
                                            </span>
                                            <span className="text-xs text-neutral-500">
                                                {fileMultiple
                                                    ? 'Dapat memilih lebih dari satu file.'
                                                    : 'Pilih satu file gambar.'}
                                            </span>
                                        </button>

                                        {resolvedFilePreviews.length > 0 && (
                                            <div className="grid grid-cols-4 gap-2">
                                                {resolvedFilePreviews.map((file, index) => (
                                                    <div
                                                        key={`modal-file-${index}`}
                                                        className="relative aspect-square overflow-hidden rounded-xl border border-orange-200 bg-neutral-50"
                                                    >
                                                        <FallbackImage
                                                            src={file.url}
                                                            fallback="asset"
                                                            alt={file.name || `File ${index + 1}`}
                                                            className="h-full w-full object-cover"
                                                        />
                                                        {onRemoveFile && (
                                                            <button
                                                                type="button"
                                                                onClick={() => onRemoveFile(index)}
                                                                aria-label={`Hapus file ${index + 1}`}
                                                                className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-white/95 text-red-600 shadow"
                                                            >
                                                                <Icon name="x" size={11} />
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <p className="text-xs text-neutral-500">
                                            Masukkan tautan gambar HTTPS. Anda
                                            dapat menambahkan hingga {max} URL.
                                        </p>
                                        {fields.map((url, index) => (
                                            <div
                                                key={index}
                                                className="flex items-center gap-2"
                                            >
                                                <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50">
                                                    {isValidPreviewUrl(url) ? (
                                                        <FallbackImage
                                                            src={url.trim()}
                                                            fallback="asset"
                                                            alt={`Pratinjau URL ${index + 1}`}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        <Icon
                                                            name="image"
                                                            size={16}
                                                            className="text-neutral-400"
                                                        />
                                                    )}
                                                </div>
                                                <input
                                                    type="url"
                                                    value={url}
                                                    onChange={(event) =>
                                                        update(index, event)
                                                    }
                                                    placeholder="https://..."
                                                    autoComplete="url"
                                                    className="min-w-0 flex-1 rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-primary-500"
                                                />
                                                {fields.length > 1 || url.trim().length > 0 ? (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            remove(index)
                                                        }
                                                        className="shrink-0 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                                                    >
                                                        Hapus
                                                    </button>
                                                ) : null}
                                            </div>
                                        ))}
                                        {fields.length < max && (
                                            <button
                                                type="button"
                                                onClick={add}
                                                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50"
                                            >
                                                <Icon name="plus" size={14} />
                                                Tambah URL
                                            </button>
                                        )}
                                    </div>
                                )}

                                <p className="mt-4 rounded-xl border border-neutral-100 bg-neutral-50 px-3 py-2.5 text-xs text-neutral-600">
                                    <strong>Catatan urutan tampil:</strong> file
                                    gambar akan ditampilkan lebih dulu, lalu
                                    diikuti URL gambar. Keduanya tetap dapat
                                    tampil di sistem.
                                </p>
                            </div>

                            <footer className="flex justify-end border-t border-neutral-100 px-5 py-3.5">
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    className="rounded-xl bg-primary-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-primary-600"
                                >
                                    Selesai
                                </button>
                            </footer>
                        </section>
                    </div>,
                    document.body,
                )}
        </div>
    );
}
