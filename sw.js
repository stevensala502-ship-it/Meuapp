const CACHE_NAME = 'facilitangola-v26';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './config.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];
const OPTIONAL_ASSETS = [
  './logo.png',
  './icon.png',
  './screenshot-mobile.png',
  './screenshot-wide.png',
  './admin.html'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(CORE_ASSETS);
      await Promise.allSettled(
        OPTIONAL_ASSETS.map((url) => cache.add(url).catch(() => null))
      );
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = req.url;

  // Nunca cachear API Supabase / CDNs
  if (url.includes('supabase.co') || url.includes('cdn.jsdelivr.net')) {
    e.respondWith(fetch(req).catch(() => new Response('Offline', { status: 503 })));
    return;
  }

  // Network-first para HTML e JS (evita PWA presa em cache antigo)
  const isHtmlOrJs =
    req.destination === 'document' ||
    req.destination === 'script' ||
    url.endsWith('.html') ||
    url.endsWith('.js') ||
    url.endsWith('/');

  if (req.method === 'GET' && isHtmlOrJs) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match(req).then((c) => c || new Response('Offline', { status: 503 })))
    );
    return;
  }

  // Restante: cache-first com fallback rede
  e.respondWith(
    caches.match(req).then((cached) => {
      return (
        cached ||
        fetch(req)
          .then((res) => {
            if (req.method === 'GET' && res.ok && url.startsWith(self.location.origin)) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
            }
            return res;
          })
          .catch(() => cached || new Response('Offline', { status: 503 }))
      );
    })
  );
});
