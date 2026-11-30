const scope = self.registration.scope;
const prefix = 'counter-check-in:' + scope + ':';
const cacheName = prefix + '__RELEASE__';
const assets = __ASSETS__.map(path => new URL(path, scope).href);
const documentUrl = new URL('index.html', scope).href;

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(cacheName);
        await cache.addAll(assets.map(url => new Request(url, {cache: 'reload'})));
    })());
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        for (const name of await caches.keys()) {
            if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
        }
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    const path = url.origin + url.pathname;
    const visitorNavigation = request.mode === 'navigate'
        && (path === scope || path === documentUrl)
        && [null, 'visitor'].includes(url.searchParams.get('view'));

    // Only the generic visitor shell and version-matched assets belong in this cache.
    // Queue reads and booking submissions must always reach the server.
    if (visitorNavigation || (request.mode !== 'navigate' && assets.includes(url.href))) {
        event.respondWith((async () => {
            const cache = await caches.open(cacheName);
            return await cache.match(visitorNavigation ? documentUrl : url.href) || fetch(request);
        })());
    }
});
