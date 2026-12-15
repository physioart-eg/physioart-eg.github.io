/* Women Health Fitness Academy service worker. Generated at build time:
   version and file list are filled in by the vite plugin in vite.config.ts. */
const VERSION = '6928040d4d';
const SHELL = `wh-shell-${VERSION}`;
const IMAGES = 'wh-images-v1';
const DATA = 'wh-data-v1';
// Videos are cached ONLY when the member taps "save for offline" (never automatically).
const VIDEOS = 'wh-videos-v1';
const PRECACHE = ["./","index.html","manifest.webmanifest","icons/icon-192.png","icons/icon.svg","brand/women-health-wordmark.svg","brand/women-health-logo.svg","assets/index-DjYt95TN.js","assets/BrowsePage-DC8FBjhZ.js","assets/CategoryPage-xPB_wHQn.js","assets/ChipRow-DD42MvCb.js","assets/ExercisePage-B3S5rEQq.js","assets/FavoritesPage-BlKyt9Rp.js","assets/HelpPage-uoqqP4NC.js","assets/HistoryPage-Dh9ddJu6.js","assets/PageHeader-DP5tC1wN.js","assets/SearchPage-CbAUuWaC.js","assets/SectionPage-BjnziR1t.js","assets/arabic-BFdMxVO6.js","assets/guides-mwQBZ_-A.js","assets/loader-circle-DClriM3P.js","assets/index-Cj2H-vLW.css","assets/poppins-latin-400-normal-cpxAROuN.woff2","assets/poppins-latin-500-normal-C8OXljZJ.woff2","assets/poppins-latin-600-normal-zEkxB9Mr.woff2","assets/zain-arabic-400-normal-EP6sGw1D.woff2","assets/zain-arabic-700-normal-DMq90BUR.woff2","assets/zain-arabic-900-normal-D-WKEE-a.woff2","assets/zain-latin-400-normal-BnyQR4H5.woff2","assets/zain-latin-700-normal-_CqcNhgr.woff2","assets/zain-latin-900-normal-Dom649mF.woff2"];
const MAX_IMAGES = 300;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('wh-shell-') && k !== SHELL).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

const scopeUrl = new URL(self.registration.scope);
const indexUrl = new URL('index.html', scopeUrl).href;

function isAcademyRead(req, url) {
  if (!/\/rest\/v1\/academy_/.test(url.pathname)) return false;
  // Only public (signed-out) reads; never keep an admin's data on the device.
  const auth = req.headers.get('authorization');
  const key = req.headers.get('apikey');
  return !auth || (key && auth === `Bearer ${key}`);
}

async function trimImages() {
  const c = await caches.open(IMAGES);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - MAX_IMAGES; i++) await c.delete(keys[i]);
}

async function networkFirst(req, cacheName, fallbackUrl) {
  try {
    const res = await fetch(req);
    if (res.ok) {
      const c = await caches.open(cacheName);
      await c.put(fallbackUrl ?? req, res.clone());
    }
    return res;
  } catch (e) {
    const hit = await caches.match(fallbackUrl ?? req);
    if (hit) return hit;
    throw e;
  }
}

async function staleWhileRevalidate(req) {
  const c = await caches.open(IMAGES);
  const hit = await c.match(req);
  const fresh = fetch(req)
    .then(async (res) => {
      if (res.ok || res.type === 'opaque') {
        await c.put(req, res.clone());
        void trimImages();
      }
      return res;
    })
    .catch(() => hit);
  return hit ?? fresh;
}

/** Serves a saved video, including the byte ranges phones ask for while playing. */
async function savedVideo(req) {
  const c = await caches.open(VIDEOS);
  const hit = await c.match(req.url, { ignoreSearch: true });
  if (!hit) return null;
  const range = req.headers.get('range');
  if (!range) return hit;
  const blob = await hit.blob();
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const start = m && m[1] ? Number(m[1]) : 0;
  const end = m && m[2] ? Math.min(Number(m[2]), blob.size - 1) : blob.size - 1;
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': hit.headers.get('Content-Type') || 'video/mp4',
      'Content-Range': `bytes ${start}-${end}/${blob.size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (/\.mp4($|\?)/.test(url.pathname)) {
    event.respondWith(savedVideo(req).then((r) => r ?? fetch(req)));
    return;
  }
  if (req.mode === 'navigate' && url.href.startsWith(scopeUrl.href)) {
    // Offline fallback: the app shell (hash routes keep the page itself).
    event.respondWith(networkFirst(req, SHELL, indexUrl));
    return;
  }
  if (url.origin === self.location.origin && url.href.startsWith(scopeUrl.href)) {
    if (/\.(jpe?g|png|webp|svg)$/.test(url.pathname) && !url.pathname.includes('/assets/')) {
      event.respondWith(staleWhileRevalidate(req));
      return;
    }
    event.respondWith(caches.match(req).then((hit) => hit ?? fetch(req)));
    return;
  }
  if (/\/storage\/v1\/object\/public\/academy-media\/.+\.(jpe?g|png|webp|svg)$/.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(req));
    return;
  }
  if (isAcademyRead(req, url)) {
    event.respondWith(networkFirst(req, DATA));
  }
});
