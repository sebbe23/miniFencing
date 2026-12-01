/* Service worker Mini Fencing — cache-first con precache versionato.
   Per pubblicare un aggiornamento: incrementare CACHE. */
const CACHE = 'minifencing-v18';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/main.js',
  './js/balance.js',
  './js/rng.js',
  './js/events.js',
  './js/track.js',
  './js/meta.js',
  './js/weekly.js',
  './js/achievements.js',
  './js/shop.js',
  './js/mutators.js',
  './js/daily.js',
  './js/endless.js',
  './js/season.js',
  './js/i18n/index.js',
  './js/i18n/it.js',
  './js/i18n/en.js',
  './js/data.js',
  './js/archetypes.js',
  './js/state.js',
  './js/combat.js',
  './js/ai.js',
  './js/aimodel.js',
  './js/sprites.js',
  './js/pixel.js',
  './js/arena.js',
  './js/scenes.js',
  './js/ui.js',
  './js/training.js',
  './js/save.js',
  './js/perks.js',
  './js/audio.js',
  './js/tutorial.js',
  './js/career.js',
  './js/sparring.js',
  './js/school.js',
  './js/customize.js',
  './js/themes.js',
  './js/icons.js',
  './assets/fonts/VT323-Regular.ttf',
  './assets/fonts/OFL.txt',
  './assets/fonts/Silkscreen-Regular.ttf',
  './assets/fonts/Silkscreen-Bold.ttf',
  './assets/fonts/OFL-Silkscreen.txt',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit =>
      hit || fetch(e.request).then(res => {
        if (res.ok && new URL(e.request.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      })
    ).catch(() => caches.match('./index.html'))
  );
});
