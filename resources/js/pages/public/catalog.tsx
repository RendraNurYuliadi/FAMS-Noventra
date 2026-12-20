import { useEffect, useState } from 'react';
import { Head } from '../../lib/next-compat';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import FloatingActions from '../../components/FloatingActions';
import AssetCatalogSection from '../../sections/AssetCatalogSection';
import PublicPageHero from '../../sections/PublicPageHero';
import type { Asset } from '../../data/landing';
import {
    mapLandingAsset,
    type PublicCatalogResponse,
} from '../../lib/landing-catalog';
import {
    managementErrorMessage,
    managementRequest,
} from '../../lib/management-client';

export default function PublicCatalogPage() {
    const [assets, setAssets] = useState<Asset[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        managementRequest<PublicCatalogResponse>('/api/public/assets', {
            cacheDurationMs: 15_000,
        })
            .then((response) => {
                if (!Array.isArray(response.assets)) {
                    throw new Error('Data katalog aset tidak valid.');
                }
                if (active) {
                    setAssets(response.assets.map(mapLandingAsset));
                    setError('');
                }
            })
            .catch((requestError: unknown) => {
                if (active) setError(managementErrorMessage(requestError));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    return (
        <>
            <Head title="Katalog Aset - FAMS" />
            <main className="landing-page min-h-screen overflow-x-clip bg-surface-primary text-text-primary">
                <Navbar />
                <PublicPageHero page="catalog" />
                <AssetCatalogSection
                    assets={assets}
                    isLive={!loading && !error}
                    isLoading={loading}
                    loadError={error}
                />
                <Footer />
                <FloatingActions />
            </main>
        </>
    );
}
