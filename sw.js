// SNT Service Worker: file badalne par VERSION badhayein (v3 -> v4)
const VERSION = 'v7';
const CACHE = `snt-${VERSION}`;
const CDN_CACHE = 'snt-cdn-v1';
const HOME = 'index.html';
const TIMEOUT = 4000; // slow net par 4 sec baad saved page dikhao

const FILES = [
  HOME, 'admin.html', 'admin_timer.html', 'admin_verify.html', 'admit_card.html', 'admit_verify.html',
  'attendence.html', 'basic.html', 'calendar.html', 'display.html', 'examination.html',
  'id-card.html', 'id-verify.html', 'quiz.html', 'receipt.html', 'result-history.html',
  'v-receipt.html', 'verify.html', 'firebase-config.js', 'questions.json', 'manifest.json',
  'SNT.jpg', 'Logo.jpg', 'Logo (1).jpg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'
];

// Sirf ye static CDN cache honge. Firebase database ko haath nahi lagana.
const CDN_HOSTS = [
  'www.gstatic.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net',
  'cdn.tailwindcss.com', 'fonts.googleapis.com', 'fonts.gstatic.com'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(FILES.map(f => c.add(new Request(f, { cache: 'reload' })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(k => k.startsWith('snt-') && k !== CACHE && k !== CDN_CACHE)
      .map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) e.respondWith(networkFirst(e));
  else if (CDN_HOSTS.includes(url.hostname)) e.respondWith(staleWhileRevalidate(e));
});

// Apni files: pehle net se taaza, net slow/band ho to cache
async function networkFirst(e) {
  const req = e.request;
  const cache = await caches.open(CACHE);
  const network = fetch(req).then(async res => {
    if (res.status === 200) await cache.put(req, res.clone()).catch(() => {});
    return res;
  });
  e.waitUntil(network.catch(() => {}));

  // ?id=... wale links bhi offline khulen
  const saved = () => cache.match(req, { ignoreSearch: true });
  const slow = new Promise(done => setTimeout(done, TIMEOUT)).then(saved);

  try {
    return (await Promise.race([network, slow])) || (await network);
  } catch {
    return (await saved())
      || (req.mode === 'navigate' && await cache.match(HOME))
      || Response.error();
  }
}

// CDN files: cache se turant, peeche se update
async function staleWhileRevalidate(e) {
  const cache = await caches.open(CDN_CACHE);
  const hit = await cache.match(e.request);
  const network = fetch(e.request).then(async res => {
    if (res.ok || res.type === 'opaque') await cache.put(e.request, res.clone()).catch(() => {});
    return res;
  });
  e.waitUntil(network.catch(() => {}));
  return hit || network;
}
