const CACHE_NAME = 'easycena-klimy-v1';
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './app.js',
    './logo-firmy.js',
    './Roboto-Regular-normal.js',
    './site.webmanifest',
    './icon.svg',
    'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
];

// Inštalácia aplikácie do pamäte zariadenia
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
});

// Používanie aplikácie bez internetu
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request).then(response => {
            return response || fetch(event.request);
        })
    );
});