const CACHE = 'rsc-v12';
const CORE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png?v=2',
  '/icon-512.png?v=2',
  '/apple-touch-icon.png?v=2',
  '/favicon-32.png?v=2'
];
const STATIC_CDN_HOSTS = new Set([
  'cdn.tailwindcss.com',
  'cdnjs.cloudflare.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'cdn.jsdelivr.net',
  'unpkg.com'
]);

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {}))))
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function fetchWithTimeout(req, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    fetch(req).then(res => {
      clearTimeout(timer);
      resolve(res);
    }).catch(err => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Cache static UI CDNs (Tailwind, FontAwesome, Fonts, Supabase JS) for offline/low-network use
  if (url.origin !== location.origin) {
    if (!STATIC_CDN_HOSTS.has(url.hostname)) return; // Supabase DB/Auth, Firebase & APIs seedha network par
    e.respondWith(
      caches.match(req).then(hit => {
        const net = fetchWithTimeout(req, 4000).then(res => {
          if (res && (res.ok || res.type === 'opaque')) {
            const c = res.clone();
            caches.open(CACHE).then(x => x.put(req, c));
          }
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    );
    return;
  }

  if (url.pathname.startsWith('/.well-known/')) return;
  if (url.pathname === '/firebase-messaging-sw.js') return;
  if (url.pathname.endsWith('.apk')) return;
  if (url.pathname.startsWith('/ota/')) return;

  // Page navigation: Network-first so GitHub updates appear on 1st open, offline fallback to cache
  if (req.mode === 'navigate') {
    e.respondWith(
      fetchWithTimeout(new Request(req.url, { cache: 'no-store' }), 3500)
        .then(res => {
          if (res && res.ok) {
            const c = res.clone();
            caches.open(CACHE).then(x => x.put('/index.html', c));
          }
          return res;
        })
        .catch(() => caches.match('/index.html').then(hit => hit || caches.match('/')))
    );
    return;
  }

  // Other same-origin assets: cache-first with background refresh
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && res.ok) {
          const c = res.clone();
          caches.open(CACHE).then(x => x.put(req, c));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});
