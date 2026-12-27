const CACHE = 'pos-flow-static-v2';
const PRECACHE = ['/icon-192.png', '/icon-512.png', '/apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).catch(() => undefined),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

function esEstatico(url) {
  const path = url.pathname;
  if (path.startsWith('/api/')) return false;
  if (path.includes('/voz')) return false;
  if (path.startsWith('/_next/static/')) return true;
  if (path.startsWith('/banks/') || path.startsWith('/bolsillos/')) return true;
  if (path === '/icon-192.png' || path === '/icon-512.png' || path === '/apple-touch-icon.png') return true;
  return /\.(?:js|css|woff2?|ttf|otf|png|jpe?g|gif|svg|webp|ico)$/i.test(path);
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok) {
    const cache = await caches.open(CACHE);
    cache.put(request, res.clone());
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.includes('/voz')) return;
  if (request.mode === 'navigate') return;
  if (!esEstatico(url)) return;

  event.respondWith(cacheFirst(request));
});
