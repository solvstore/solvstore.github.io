// Service worker: the shop installs and opens offline, and pages always come
// from the network first so a cached shell can never outlive a fix.
const CACHE = 'solv-v3';
const OFFLINE = '/offline.html';
const SHELL = ['/offline.html', '/manifest.webmanifest', '/photos/app-icon-192.png'];

self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    // Pages: straight to the network, bypassing the HTTP cache as well, and the
    // cache is only ever an offline fallback.
    if (request.mode === 'navigate' || (request.headers.get('accept') || '').indexOf('text/html') >= 0) {
        event.respondWith(
            fetch(request, { cache: 'no-store' })
                .then((response) => {
                    const copy = response.clone();
                    caches.open(CACHE).then((cache) => cache.put(request, copy));
                    return response;
                })
                .catch(() => caches.match(request).then((hit) => hit || caches.match(OFFLINE)))
        );
        return;
    }

    // Photos and hashed assets: cache first, they never change under a name.
    event.respondWith(
        caches.match(request).then((hit) => hit || fetch(request).then((response) => {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
            return response;
        }))
    );
});
