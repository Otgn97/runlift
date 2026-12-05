const CACHE_NAME = 'runlift-v6';
const ASSETS = [
  './',
  './index.html',
  './styles/index.css',
  './src/app.js',
  './src/lib/storage.js',
  './src/lib/running.js',
  './src/lib/analytics.js',
  './src/lib/coach.js',
  './src/modules/exercises.js',
  './manifest.webmanifest'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Let browser natively handle HTTP Range streaming for looping <video> elements
  if (
    event.request.headers.has('range') ||
    event.request.destination === 'video' ||
    /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(event.request.url)
  ) {
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
