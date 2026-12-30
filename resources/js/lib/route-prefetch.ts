type RouteLoader = () => Promise<unknown>;

const routeLoaders = new Map<string, RouteLoader>();
const prefetchedRoutes = new Set<string>();

export function registerRouteLoader(href: string, loader: RouteLoader) {
    routeLoaders.set(href, loader);
}

export function prefetchRouteChunk(href: string) {
    if (typeof window === 'undefined') return;
    const cleanPath = href.split('?')[0].split('#')[0].replace(/\/$/, '') || '/';
    if (prefetchedRoutes.has(cleanPath)) return;

    const loader =
        routeLoaders.get(cleanPath) ??
        (/^\/aset\/[^/]+$/.test(cleanPath)
            ? routeLoaders.get('/asset-public')
            : undefined);
    if (!loader) return;

    prefetchedRoutes.add(cleanPath);
    void loader().catch(() => {
        prefetchedRoutes.delete(cleanPath);
    });
}
