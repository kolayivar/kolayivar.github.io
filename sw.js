const CACHE = 'kolayivar-shell-2026-12-24-v10';
const SHELL = ['/', '/bugun/', '/offline.html', '/kv.css?v=10.0.0', '/kv-ui.js?v=10.0.0', '/brand/icons.svg?v=1', '/fonts/schibsted-latin.woff2', '/fonts/schibsted-latin-ext.woff2', '/consent.js?v=2026-11-16', '/app.js?v=2026-11-16', '/manifest.webmanifest', '/app-icon-192.png', '/app-icon-512.png', '/app-icon.svg', '/favicon.svg', '/favicon.ico', '/brand/icon.svg', '/apps/kv-store.js?v=2'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('kolayivar-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  /* Canlı veri dosyaları: her zaman ağdan. Önbellekten verilirse eski değer "şimdi kontrol edildi" gibi görünürdü;
     çevrimdışıyken sayfa bağlantı hatasını ve son güncelleme durumunu kendisi gösterir. İzmir durak listesi canlı değer değildir. */
  if (url.pathname.startsWith('/data/') && url.pathname !== '/data/izmir_stops.json') return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(async () => (await caches.match(request)) || (await caches.match(url.pathname)) || (await caches.match('/offline.html'))));
    return;
  }

  event.respondWith(caches.match(request).then(cached => {
    const update = fetch(request).then(response => {
      if (response.ok) caches.open(CACHE).then(cache => cache.put(request, response.clone()));
      return response;
    }).catch(() => null);
    return cached || update.then(response => response || Response.error());
  }));
});
