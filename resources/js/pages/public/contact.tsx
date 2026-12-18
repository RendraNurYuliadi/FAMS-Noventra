import { Head } from '../../lib/next-compat';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import FloatingActions from '../../components/FloatingActions';
import ContactSection from '../../sections/ContactSection';

export default function PublicContactPage() {
    return (
        <>
            <Head title="Kontak - FAMS" />
            <main className="landing-page min-h-screen overflow-x-clip bg-surface-primary text-text-primary">
                <Navbar />
                <ContactSection />
                <Footer />
                <FloatingActions />
            </main>
        </>
    );
}
