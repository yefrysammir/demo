const CACHE_NAME = 'fifa2026-v1';
const urlsToCache = [
  '/index.html',
  '/pages/home.html',
  '/pages/channels.html',
  '/pages/movies.html',
  '/pages/donate.html',
  '/css/styles.css',
  '/js/main.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(urlsToCache)));
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
