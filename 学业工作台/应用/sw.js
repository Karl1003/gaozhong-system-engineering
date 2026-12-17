const SCOPE = self.registration.scope;
const CORE = ['./', './index.html', './manifest.webmanifest', './VERSION'].map((p) => new URL(p, SCOPE).href);
let CACHE_NAME = 'szt-shell-v1';

async function resolveCacheName() {
  try {
    const res = await fetch(new URL('VERSION', SCOPE).href, { cache: 'no-store' });
    if (res.ok) {
      const v = (await res.text()).trim().replace(/[^0-9A-Za-z._-]/g, '_');
      if (v) return 'szt-shell-' + v;
    }
  } catch (e) {}
  return CACHE_NAME;
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    CACHE_NAME = await resolveCacheName();
    const cache = await caches.open(CACHE_NAME);
    const indexUrl = new URL('./index.html', SCOPE).href;
    const urls = new Set(CORE);
    try {
      const res = await fetch(indexUrl, { cache: 'no-store' });
      if (res.ok) {
        const html = await res.text();
        await cache.put(indexUrl, new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
        for (const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
          const raw = m[1];
          if (/^(?:data:|https?:|mailto:|tel:|javascript:)/i.test(raw)) continue;
          try { urls.add(new URL(raw, indexUrl).href); } catch (e) {}
        }
      }
    } catch (e) {}
    await Promise.allSettled([...urls].map(async (u) => {
      try {
        const r = await fetch(u, { cache: 'reload' });
        if (r && r.ok) await cache.put(u, r.clone());
      } catch (e) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('szt-shell-') && k !== CACHE_NAME).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function trimCache(cache, max = 420) {
  const keys = await cache.keys();
  if (keys.length <= max) return;
  await Promise.all(keys.slice(0, keys.length - max).map((k) => cache.delete(k)));
}

async function putCache(req, res) {
  if (!res || !res.ok || res.type === 'opaque') return;
  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(req, res.clone());
    await trimCache(cache);
  } catch (e) {}
}

async function networkFirst(req, indexUrl) {
  try {
    const res = await fetch(req);
    if (res && res.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(indexUrl, res.clone());
    }
    return res;
  } catch (e) {
    const cache = await caches.open(CACHE_NAME);
    return (await cache.match(req)) || (await cache.match(indexUrl)) || (await cache.match(new URL('./index.html', SCOPE).href)) || Response.error();
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(req);
  const network = fetch(req).then((res) => { putCache(req, res); return res; }).catch(() => null);
  if (cached) return cached;
  const res = await network;
  return res || Response.error();
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;
  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req, new URL('./index.html', SCOPE).href));
    return;
  }
  event.respondWith(staleWhileRevalidate(req));
});