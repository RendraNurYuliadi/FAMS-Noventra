import type { Metadata } from 'next';
import { Poppins } from 'next/font/google';
import { cookies } from 'next/headers';
import Script from 'next/script';
import '../resources/css/app.css';
import ThemeProvider from '@/components/ThemeProvider';
import { GlobalLoadingProvider } from '@/components/GlobalLoadingProvider';

const poppins = Poppins({
    weight: ['400', '500', '600', '700', '800'],
    subsets: ['latin'],
    display: 'swap',
    variable: '--font-poppins',
});

export const metadata: Metadata = {
    title: 'FAMS - NOVENTRA',
    description: 'Faculty Asset Management System',
};

export default async function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    const savedTheme = (await cookies()).get('fams-theme')?.value;
    const initialTheme = savedTheme === 'dark' ? 'dark' : 'light';
    const themeScope =
        initialTheme === 'dark' ? 'dark' : undefined;

    return (
        <html
            lang="id"
            className={poppins.variable}
            data-fams-theme-scope={themeScope}
            suppressHydrationWarning
        >
            <body data-fams-theme-scope={themeScope}>
                <Script id="fams-theme-init" strategy="beforeInteractive">
                    {`if (window.localStorage.getItem('fams-theme') === 'dark') {
                        document.documentElement.setAttribute('data-fams-theme-scope', 'dark');
                    }`}
                </Script>
                <ThemeProvider initialTheme={initialTheme}>
                    <GlobalLoadingProvider>{children}</GlobalLoadingProvider>
                </ThemeProvider>
            </body>
        </html>
    );
}
