// IronLog service worker
// Online: always fetch the newest version (and refresh the saved copy).
// Offline: fall back to the saved copy, so the app still opens at the gym.
const CACHE = 'ironlog-v4';
const FILES = [
  './',
  './ironlog.html',
  './manifest.json',
  './icon.png'
];

// Install: save the app files
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(cache =>
      // Save each file separately so one missing file (e.g. './' when there's no index.html) can't block install
      Promise.all(FILES.map(f => cache.add(f).catch(() => {})))
    )
  );
  self.skipWaiting();
});

// Activate: clear old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: network first, saved copy when offline
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;   // leave YouTube/NSCA links alone

  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(e.request, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(e.request, { ignoreSearch: true })
          .then(cached => cached || caches.match('./ironlog.html'))
      )
  );
});
