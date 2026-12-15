import { useEffect, useState } from 'react';
import Icon from './Icon';

const WHATSAPP_NUMBER = ''; // Isi dengan nomor resmi, format 62xxxxxxxxxx

export default function FloatingActions() {
    const [showTop, setShowTop] = useState(false);

    useEffect(() => {
        const handleScroll = () => setShowTop(window.scrollY > 400);

        window.addEventListener('scroll', handleScroll, { passive: true });
        handleScroll();

        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const whatsappUrl = WHATSAPP_NUMBER
        ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Halo, saya ingin bertanya mengenai FAMS.')}`
        : '#kontak';

    return (
        <>
            <a
                href={whatsappUrl}
                target={WHATSAPP_NUMBER ? '_blank' : undefined}
                rel={WHATSAPP_NUMBER ? 'noreferrer' : undefined}
                aria-label="Hubungi pengelola melalui WhatsApp"
                title={
                    WHATSAPP_NUMBER
                        ? 'Chat WhatsApp'
                        : 'Atur nomor WhatsApp di FloatingActions.tsx'
                }
                className="fixed right-3 bottom-3 z-40 flex h-12 w-12 items-center justify-center rounded-pill bg-primary-500 text-white shadow-lg shadow-primary-500/30 transition hover:scale-105 hover:bg-primary-600 sm:right-7 sm:bottom-7 sm:h-14 sm:w-14"
            >
                <Icon name="message" size={24} />
            </a>

            {showTop && (
                <button
                    type="button"
                    onClick={() =>
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                    }
                    aria-label="Kembali ke bagian Hero"
                    title="Kembali ke atas"
                    className="fixed bottom-3 left-3 z-40 flex h-11 w-11 items-center justify-center rounded-pill border border-neutral-200 bg-white text-neutral-700 shadow-lg transition hover:-translate-y-1 hover:border-primary-300 hover:text-primary-600 sm:bottom-7 sm:left-7 sm:h-12 sm:w-12"
                >
                    <Icon name="arrow-up" size={21} />
                </button>
            )}
        </>
    );
}
