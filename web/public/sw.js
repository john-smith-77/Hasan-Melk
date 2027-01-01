/*
 * Hasan Malek service worker.
 *
 * Strategy:
 * - Precache the offline fallback page and a few static shell assets.
 * - Navigations: network-first; if the network fails, serve the cached /offline page.
 * - Static assets (/_next/static, /icons, /fonts, manifest, favicon): cache-first with
 *   runtime caching, so repeat visits and the offline page load faster.
 * - Never intercept or cache /api/* or /media/* (always live data).
 * - Never intercept Next.js RSC/prefetch requests (non-navigation fetches).
 */

const CACHE_NAME = "hasan-malek-shell-v1";
const OFFLINE_URL = "/offline";
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/fonts/Vazirmatn-Variable.woff2",
  "/manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.all(
        PRECACHE_URLS.map(async (url) => {
          try {
            await cache.add(new Request(url, { cache: "reload" }));
          } catch (error) {
            // A missing optional asset must not block service worker installation.
            console.warn("[sw] precache skipped:", url, error);
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

function isStaticAsset(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/fonts/") ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/favicon.ico" ||
    pathname === "/icon.png"
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Live data must never be served from (or written to) the cache.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/media/")) return;

  // Page navigations: network-first with offline fallback.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          return response;
        } catch {
          const cache = await caches.open(CACHE_NAME);
          const offline = await cache.match(OFFLINE_URL);
          if (offline) return offline;
          return new Response(
            "<!doctype html><html lang=\"fa\" dir=\"rtl\"><meta charset=\"utf-8\"><title>اتصال اینترنت قطع است</title><body style=\"font-family:Tahoma,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#faf9f6;color:#101c2c\"><div style=\"text-align:center;padding:24px\"><h1>اتصال اینترنت قطع است</h1><p>لطفاً اتصال خود را بررسی کنید و دوباره تلاش کنید.</p></div></body></html>",
            { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
          );
        }
      })(),
    );
    return;
  }

  // Hashed/build static assets and icons/fonts: cache-first.
  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && response.ok && response.type === "basic") {
            cache.put(request, response.clone()).catch(() => {});
          }
          return response;
        } catch {
          return new Response("", { status: 504, statusText: "Offline" });
        }
      })(),
    );
  }
});
