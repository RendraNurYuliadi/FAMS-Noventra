import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    devIndicators: false,
    compress: true,
    experimental: {
        optimizePackageImports: ['lucide-react'],
    },
};

export default nextConfig;
