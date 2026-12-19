import { Head } from '../../lib/next-compat';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import FloatingActions from '../../components/FloatingActions';
import ArticlesSection from '../../sections/ArticlesSection';
import PublicPageHero from '../../sections/PublicPageHero';

export default function PublicArticlesPage() {
    return (
        <>
            <Head title="Artikel - FAMS" />
            <main className="landing-page min-h-screen overflow-x-clip bg-surface-primary text-text-primary">
                <Navbar />
                <PublicPageHero page="articles" />
                <ArticlesSection />
                <Footer />
                <FloatingActions />
            </main>
        </>
    );
}
