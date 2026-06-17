// Smart Exchange Service Worker — v5
// Strategy: network-first for navigations, cache-first for static assets.
// Offline: serve /offline.html for failed navigations.

const CACHE = 'smartx-v5';
const OFFLINE_URL = '/offline.html';

const PRECACHE = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/logo.png',
  '/favicon/favicon.ico',
  '/favicon/favicon.svg',
  '/favicon/favicon-96x96.png',
  '/favicon/apple-touch-icon.png',
  '/favicon/web-app-manifest-192x192.png',
  '/favicon/web-app-manifest-512x512.png',
];

// ── Install: pre-cache the app shell ─────────────────────────────────────────
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

// ── Activate: purge old caches, claim all clients ────────────────────────────
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

// ── Fetch ─────────────────────────────────────────────────────────────────────
self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);

  // Ignore non-GET requests and API calls — never cache those.
  if (request.method !== 'GET' || url.pathname.startsWith('/api')) return;

  // Navigation requests: network-first, offline.html on failure.
  if (request.mode === 'navigate') {
    e.respondWith(
      fetch(request).catch(() =>
        caches.match(OFFLINE_URL).then((r) => r ?? caches.match('/index.html')),
      ),
    );
    return;
  }

  // Static assets: cache-first, populate cache on miss.
  e.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      return fetch(request)
        .then((res) => {
          // Only cache successful same-origin or CORS responses.
          if (res.ok && (url.origin === self.location.origin || res.type === 'cors')) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => {
          // For image requests, return a transparent 1×1 GIF so the page doesn't break.
          if (request.destination === 'image') {
            return new Response(
              'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
              { headers: { 'Content-Type': 'image/gif', 'Content-Length': '43' } },
            );
          }
          return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
        });
    }),
  );
});

// ── Message handler ───────────────────────────────────────────────────────────
self.addEventListener('message', (e) => {
  // Allow the page to force an immediate SW update.
  if (e.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
