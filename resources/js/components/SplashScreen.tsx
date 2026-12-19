import { useEffect, useState } from 'react';
import Icon from './Icon';

const letters = [
    { letter: 'F', icon: 'box', color: 'orange', piece: 'f' },
    { letter: 'A', icon: 'layers', color: 'white', piece: 'a' },
    { letter: 'M', icon: 'clipboard-check', color: 'peach', piece: 'm' },
    { letter: 'S', icon: 'calendar', color: 'dark', piece: 's' },
] as const;

export default function SplashScreen() {
    const [isExiting, setIsExiting] = useState(false);
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);

        const exitTimer = window.setTimeout(() => {
            setIsExiting(true);
        }, 5000);
        const removeTimer = window.setTimeout(() => {
            setIsMounted(false);
        }, 5350);

        return () => {
            window.clearTimeout(exitTimer);
            window.clearTimeout(removeTimer);
        };
    }, []);

    if (!isMounted) return null;

    return (
        <div
            className={`auth-splash-screen fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[var(--palette-surface-subtle)] transition-opacity duration-300 ${
                isExiting ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
            aria-label="FAMS"
            role="img"
        >
            <div
                className="pointer-events-none absolute inset-0"
                aria-hidden="true"
                style={{
                    backgroundImage:
                        'radial-gradient(var(--palette-primary-500-alpha-22) 1px, transparent 1px)',
                    backgroundSize: '28px 28px',
                }}
            />

            <div className="fams-assembly-scene" aria-hidden="true">
                {letters.map(({ letter, icon, color, piece }) => (
                    <div
                        key={letter}
                        className={`fams-letter-piece fams-letter-piece--${piece}`}
                    >
                        <div
                            className={`fams-letter-tile fams-letter-tile--${color}`}
                        >
                            <span className="fams-letter-icon">
                                <Icon name={icon} size={30} />
                            </span>
                            <span className="fams-letter-glyph">{letter}</span>
                        </div>
                    </div>
                ))}
            </div>

            <style>{`
                .fams-assembly-scene {
                    --piece-width: clamp(54px, 17vw, 100px);
                    --piece-gap: clamp(5px, 1.5vw, 14px);
                    position: relative;
                    display: flex;
                    width: min(560px, calc(100vw - 32px));
                    height: 240px;
                    align-items: center;
                    justify-content: center;
                    gap: var(--piece-gap);
                    perspective: 1100px;
                    transform-style: preserve-3d;
                    isolation: isolate;
                }

                .fams-letter-piece {
                    position: relative;
                    z-index: 1;
                    width: var(--piece-width);
                    aspect-ratio: 0.9;
                    flex: 0 0 var(--piece-width);
                    opacity: 0;
                    transform-style: preserve-3d;
                    will-change: transform, opacity;
                    animation: fams-letter-land 4.72s var(--piece-delay) cubic-bezier(0.18, 0.84, 0.24, 1) both;
                }

                .fams-letter-piece--f {
                    --piece-delay: 0s;
                    --from-x: -38vw;
                    --from-y: -34vh;
                    --merge-x: clamp(92px, 30vw, 171px);
                    --start-rotation: -52deg;
                    z-index: 2;
                }

                .fams-letter-piece--a {
                    --piece-delay: 0.08s;
                    --from-x: -15vw;
                    --from-y: -42vh;
                    --merge-x: clamp(30px, 10vw, 57px);
                    --start-rotation: 34deg;
                    z-index: 3;
                }

                .fams-letter-piece--m {
                    --piece-delay: 0.16s;
                    --from-x: 15vw;
                    --from-y: -38vh;
                    --merge-x: clamp(-57px, -10vw, -30px);
                    --start-rotation: -28deg;
                    z-index: 4;
                }

                .fams-letter-piece--s {
                    --piece-delay: 0.24s;
                    --from-x: 38vw;
                    --from-y: 34vh;
                    --merge-x: clamp(-171px, -30vw, -92px);
                    --start-rotation: 48deg;
                    z-index: 5;
                }

                .fams-letter-tile {
                    position: absolute;
                    inset: 0;
                    display: grid;
                    place-items: center;
                    border: 1px solid rgb(255 255 255 / 54%);
                    border-radius: clamp(15px, 3vw, 25px);
                    transform: translateZ(12px) rotateX(-8deg) rotateY(-7deg);
                    transform-style: preserve-3d;
                    box-shadow:
                        inset 0 1px 0 rgb(255 255 255 / 64%),
                        0 12px 25px rgb(23 23 23 / 13%);
                }

                .fams-letter-tile::before,
                .fams-letter-tile::after {
                    position: absolute;
                    inset: 0;
                    z-index: -1;
                    border-radius: inherit;
                    content: '';
                }

                .fams-letter-tile::before {
                    transform: translate3d(0, 9px, -8px);
                }

                .fams-letter-tile::after {
                    transform: translate3d(0, 18px, -18px);
                    box-shadow: 0 17px 25px rgb(23 23 23 / 14%);
                }

                .fams-letter-tile--orange {
                    color: white;
                    background: linear-gradient(145deg, #fb923c, #f97316 62%, #ea580c);
                }

                .fams-letter-tile--orange::before {
                    background: #ea580c;
                }

                .fams-letter-tile--orange::after {
                    background: #9a3412;
                }

                .fams-letter-tile--white {
                    color: #ea580c;
                    background: linear-gradient(145deg, #fff, #f5f5f5);
                }

                .fams-letter-tile--white::before {
                    background: #d4d4d8;
                }

                .fams-letter-tile--white::after {
                    background: #a1a1aa;
                }

                .fams-letter-tile--peach {
                    color: #9a3412;
                    background: linear-gradient(145deg, #fff1e5, #f4c7a8);
                }

                .fams-letter-tile--peach::before {
                    background: #e8ad87;
                }

                .fams-letter-tile--peach::after {
                    background: #bf7654;
                }

                .fams-letter-tile--dark {
                    color: white;
                    background: linear-gradient(145deg, #404040, #171717 70%, #0a0a0a);
                }

                .fams-letter-tile--dark::before {
                    background: #303030;
                }

                .fams-letter-tile--dark::after {
                    background: #0a0a0a;
                }

                .fams-letter-icon,
                .fams-letter-glyph {
                    position: absolute;
                    display: grid;
                    place-items: center;
                    transition: none;
                }

                .fams-letter-icon {
                    opacity: 1;
                    transform: translateZ(1px) scale(1);
                    animation: fams-icon-vanish 4.72s var(--piece-delay) both;
                }

                .fams-letter-glyph {
                    font-family: var(--font-display, inherit);
                    font-size: clamp(34px, 8vw, 64px);
                    font-weight: 900;
                    line-height: 1;
                    opacity: 0;
                    text-shadow: 0 2px 0 rgb(255 255 255 / 25%);
                    transform: translateZ(2px) scale(0.4) rotateY(-90deg);
                    animation: fams-letter-reveal 4.72s var(--piece-delay) both;
                }

                @keyframes fams-letter-land {
                    0% {
                        opacity: 0;
                        transform: translate3d(var(--from-x), var(--from-y), 220px) rotateX(58deg) rotateY(-35deg) rotateZ(var(--start-rotation)) scale(0.48);
                    }
                    13% {
                        opacity: 1;
                        transform: translate3d(var(--from-x), calc(var(--from-y) - 48px), 250px) rotateX(32deg) rotateY(28deg) rotateZ(0deg) scale(0.72);
                    }
                    31% {
                        opacity: 1;
                        transform: translate3d(var(--merge-x), -128px, 180px) rotateX(340deg) rotateY(170deg) rotateZ(var(--start-rotation)) scale(1.12);
                    }
                    45% {
                        transform: translate3d(var(--merge-x), 24px, 50px) rotateX(-12deg) rotateY(0) rotateZ(0) scale(0.92);
                    }
                    53% {
                        transform: translate3d(var(--merge-x), -26px, 95px) rotateX(8deg) rotateY(0) rotateZ(-4deg) scale(1.07);
                    }
                    61% {
                        transform: translate3d(var(--merge-x), 8px, 24px) rotateX(-3deg) rotateY(0) rotateZ(2deg) scale(0.98);
                    }
                    72% {
                        transform: translate3d(0, 0, 0) rotateX(0) rotateY(0) rotateZ(0) scale(1);
                    }
                    79%, 100% {
                        opacity: 1;
                        transform: translate3d(0, 0, 0) rotateX(0) rotateY(0) rotateZ(0) scale(1);
                    }
                }

                @keyframes fams-icon-vanish {
                    0%, 62% {
                        opacity: 1;
                        transform: translateZ(1px) scale(1);
                    }
                    72%, 100% {
                        opacity: 0;
                        transform: translateZ(1px) scale(0.35);
                    }
                }

                @keyframes fams-letter-reveal {
                    0%, 64% {
                        opacity: 0;
                        transform: translateZ(2px) scale(0.4) rotateY(-90deg);
                    }
                    76% {
                        opacity: 1;
                        transform: translateZ(2px) scale(1.18) rotateY(12deg);
                    }
                    84%, 100% {
                        opacity: 1;
                        transform: translateZ(2px) scale(1) rotateY(0);
                    }
                }

                @media (prefers-reduced-motion: reduce) {
                    .fams-letter-piece {
                        animation-name: fams-letter-reduced;
                        animation-duration: 4.72s;
                    }

                    @keyframes fams-letter-reduced {
                        0%, 58% {
                            opacity: 0;
                            transform: translateY(12px) scale(0.94);
                        }
                        76%, 100% {
                            opacity: 1;
                            transform: translateY(0) scale(1);
                        }
                    }
                }

                @media (max-width: 480px) {
                    .fams-assembly-scene {
                        height: 180px;
                    }
                }
            `}</style>
        </div>
    );
}
