import { Head } from '../../lib/next-compat';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import FloatingActions from '../../components/FloatingActions';
import AssetFlowSection from '../../sections/AssetFlowSection';
import DesktopDownloadSection from '../../sections/DesktopDownloadSection';
import BorrowingVideoSection from '../../sections/BorrowingVideoSection';
import FacultiesSection from '../../sections/FacultiesSection';
import ApplicationScopeSection from '../../sections/ApplicationScopeSection';
import FeaturesSection from '../../sections/FeaturesSection';
import HowItWorksSection from '../../sections/HowItWorksSection';
import ManualBooksPublicSection from '../../sections/ManualBooksPublicSection';

export default function PublicAboutPage() {
    return (
        <>
            <Head title="Tentang FAMS" />
            <main className="landing-page min-h-screen overflow-x-clip bg-surface-primary text-text-primary">
                <Navbar />
                <AssetFlowSection />
                <DesktopDownloadSection />
                <BorrowingVideoSection />
                <FacultiesSection />
                <ApplicationScopeSection />
                <FeaturesSection />
                <HowItWorksSection />
                <ManualBooksPublicSection />
                <Footer />
                <FloatingActions />
            </main>
        </>
    );
}
