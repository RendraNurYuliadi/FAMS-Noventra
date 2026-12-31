'use client';

import { useEffect, useState } from 'react';

export type HeroTypewriterMessage = {
    prefix: string;
    highlight?: string;
};

export default function HeroTypewriterTitle({
    messages,
    intervalMs = 55,
    cycleMs = 5000,
    minHeightClassName = 'min-h-[3.36em] sm:min-h-[2.24em]',
}: {
    messages: HeroTypewriterMessage[];
    intervalMs?: number;
    cycleMs?: number;
    minHeightClassName?: string;
}) {
    const [messageIndex, setMessageIndex] = useState(0);
    const [visibleCharacters, setVisibleCharacters] = useState(0);

    useEffect(() => {
        if (messages.length === 0) return;

        let typingTimer: number;
        let cycleTimer: number;
        let currentIndex = 0;

        const typeMessage = (index: number) => {
            const current = messages[index];
            const fullLength =
                current.prefix.length + (current.highlight?.length ?? 0);

            setMessageIndex(index);
            setVisibleCharacters(0);

            let characterIndex = 0;
            typingTimer = window.setInterval(() => {
                characterIndex += 1;
                setVisibleCharacters(characterIndex);
                if (characterIndex >= fullLength) {
                    window.clearInterval(typingTimer);
                }
            }, intervalMs);

            cycleTimer = window.setTimeout(() => {
                window.clearInterval(typingTimer);
                currentIndex = (index + 1) % messages.length;
                typeMessage(currentIndex);
            }, cycleMs);
        };

        typeMessage(currentIndex);

        return () => {
            window.clearInterval(typingTimer);
            window.clearTimeout(cycleTimer);
        };
    }, [messages, intervalMs, cycleMs]);

    const current = messages[messageIndex] ?? messages[0];
    if (!current) return null;

    const prefixVisible = current.prefix.slice(
        0,
        Math.min(visibleCharacters, current.prefix.length),
    );
    const highlightVisibleCount = Math.max(
        0,
        visibleCharacters - current.prefix.length,
    );
    const highlightVisible = current.highlight
        ? current.highlight.slice(0, highlightVisibleCount)
        : '';

    return (
        <span className={`block ${minHeightClassName}`}>
            <span aria-hidden="true">
                {prefixVisible}
                {highlightVisible && (
                    <span className="text-primary-500">
                        {highlightVisible}
                    </span>
                )}
            </span>
            <span
                aria-hidden="true"
                className="ml-space-xs inline-block h-[0.85em] translate-y-[0.08em] animate-pulse border-r-2 border-[var(--palette-primary-500)]"
            />
        </span>
    );
}
