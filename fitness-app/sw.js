// Offline support: cache the app shell, serve from cache, refresh in the background.
// Bump VERSION whenever you change app files so phones pick up the update.
const VERSION = 'fitlog-v12';
const FILES = [
  './', './index.html', './styles.css', './manifest.webmanifest',
  './js/app.js', './js/store.js', './js/util.js', './js/data.js', './js/charts.js', './js/calendar.js', './js/workouts.js', './js/timer.js', './js/benchmarks.js', './js/milestones.js', './js/insights.js', './js/fx.js', './js/hyrox.js', './js/schedule.js',
  './js/views/train.js', './js/views/plan.js', './js/views/history.js', './js/views/progress.js', './js/views/alcohol.js', './js/views/settings.js', './js/views/benchmarks.js',
  './icons/icon.svg', './fonts/plus-jakarta-sans.woff2', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const cached = await cache.match(e.request, { ignoreSearch: true });
      const network = fetch(e.request)
        .then((res) => { if (res.ok) cache.put(e.request, res.clone()); return res; })
        .catch(() => cached);
      return cached || network;
    })
  );
});
