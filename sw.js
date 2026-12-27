// SNT Service Worker: naya version daalne par v2 ko v3 karein
const CACHE = 'snt-v2';
const PAGES = [
  'Index.html', 'admin.html', 'admin_timer.html', 'admit_card.html', 'admit_verify.html',
  'attendence.html', 'basic.html', 'calendar.html', 'display.html', 'examination.html',
  'id-card.html', 'id-verify.html', 'quiz.html', 'receipt.html', 'result-history.html',
  'v-receipt.html', 'verify.html', 'firebase-config.js', 'manifest.json', 'SNT.jpg'
];

// Ek file fail ho to bhi baaki cache hon
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(PAGES.map(p => c.add(new Request(p, { cache: 'reload' })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('snt-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network pehle (taaza file), net band ho to cache
self.addEventListener('fetch', e => {
  const req = e.request;
  // Firebase, CDN aur POST ko haath nahi lagana
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(req);
      if (res.ok) e.waitUntil(cache.put(req, res.clone()));
      return res;
    } catch {
      // ?id=... wale links bhi offline khulen
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const home = await cache.match('Index.html');
        if (home) return home;
      }
      return Response.error();
    }
  })());
});
