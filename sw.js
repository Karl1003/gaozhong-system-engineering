/* 旧根作用域 PWA 一次性注销垫片：浏览器检查 /sw.js 时接管并注销旧根 Service Worker，清理根作用域旧缓存，仅保留 /workbench/ 子站缓存。保留一至两个版本后删除。 */
const LEGACY_SHELL_PREFIX = 'szt-shell-';
const LEGACY_META_CACHE = 'szt-meta';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const origin = self.location.origin;
    const names = await caches.keys();
    for (const name of names) {
      try {
        if (name === LEGACY_META_CACHE) {
          const meta = await caches.open(name);
          const keys = await meta.keys();
          await Promise.all(keys.filter((req) => {
            const url = new URL(req.url);
            return url.origin === origin && !url.pathname.startsWith('/workbench/');
          }).map((req) => meta.delete(req)));
          continue;
        }
        if (!name.startsWith(LEGACY_SHELL_PREFIX)) continue;
        const cache = await caches.open(name);
        const keys = await cache.keys();
        const legacy = keys.some((req) => {
          const url = new URL(req.url);
          return url.origin === origin && !url.pathname.startsWith('/workbench/');
        });
        if (legacy) await caches.delete(name);
      } catch (e) {}
    }
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clients) {
      try { client.navigate(client.url); } catch (e) {}
    }
  })());
});

self.addEventListener('fetch', () => {});