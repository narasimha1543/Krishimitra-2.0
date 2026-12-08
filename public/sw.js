/*
 * KrishiMitra AI service worker.
 *
 * Strategy:
 * - App shell (HTML) and static assets: network-first with cache fallback so
 *   farmers on flaky rural connections still get the app after first load.
 * - Open-Meteo forecasts: stale-while-revalidate with a 30-minute TTL —
 *   weather is cached content by design (matches useLiveWeather's TTL).
 * - Supabase and server-function RPCs are never cached (user data must be
 *   fresh, and POSTs are not cacheable anyway).
 */
const VERSION = "v1";
const SHELL_CACHE = `krishimitra.shell.${VERSION}`;
const WX_CACHE = `krishimitra.weather.${VERSION}`;
const WX_TTL_MS = 30 * 60 * 1000;

const SHELL_ASSETS = ["/", "/manifest.webmanifest", "/favicon.ico"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => !key.endsWith(VERSION)).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

function isWeatherUrl(url) {
  return url.hostname === "api.open-meteo.com" || url.hostname === "geocoding-api.open-meteo.com";
}

async function networkFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    // Offline navigation fallback: the precached app shell.
    if (request.mode === "navigate") {
      const shell = await cache.match("/");
      if (shell) return shell;
    }
    throw new Error("offline and not cached");
  }
}

async function weatherStaleWhileRevalidate(request) {
  const cache = await caches.open(WX_CACHE);
  const cached = await cache.match(request);
  const cachedAt = cached ? Number(cached.headers.get("sw-fetched-at") ?? 0) : 0;
  const fresh = Date.now() - cachedAt < WX_TTL_MS;

  const network = fetch(request)
    .then((response) => {
      if (response.ok) {
        const copy = response.clone();
        copy.headers.set("sw-fetched-at", String(Date.now()));
        cache.put(request, copy);
      }
      return response;
    })
    .catch(() => cached);

  if (cached && fresh) return cached;
  return network;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never cache authenticated/user data or server-function RPCs.
  if (url.hostname.endsWith("supabase.co") || url.pathname.startsWith("/_server")) {
    return;
  }

  if (isWeatherUrl(url)) {
    event.respondWith(weatherStaleWhileRevalidate(request));
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(request));
  }
});
