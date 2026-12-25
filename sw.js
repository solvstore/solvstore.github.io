// Minimal service worker: the shop installs and opens offline with a friendly
// page. Pages and assets are cached as they are used; Supabase calls are never
// intercepted so orders and stock always come from the server.
const CACHE = 'solv-v2';
const OFFLINE = '/offline.html';
const SHELL = ['/', OFFLINE, '/manifest.webmanifest', '/photos/app-icon-192.png'];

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
    if (url.pathname.indexOf('/assets/') === 0 || url.pathname.indexOf('/photos/') === 0) {
        event.respondWith(
            caches.match(request).then((hit) => hit || fetch(request).then((response) => {
                const copy = response.clone();
                caches.open(CACHE).then((cache) => cache.put(request, copy));
                return response;
            }).catch(() => hit))
        );
        return;
    }
    // Pages are network-first: a cached shell must never outlive a fix.
    event.respondWith(
        fetch(request)
            .then((response) => {
                const copy = response.clone();
                caches.open(CACHE).then((cache) => cache.put(request, copy));
                return response;
            })
            .catch(() => caches.match(request).then((hit) => hit || caches.match(OFFLINE)))
    );
});
