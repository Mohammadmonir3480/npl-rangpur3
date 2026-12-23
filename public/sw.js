const CACHE_NAME = "npl-rangpur3-v8";
const OFFLINE_URL = "/offline";
const LIVE_ROUTES = ["/live", "/admin", "/admin/live-scorer"];
const PRECACHE_URLS = [
  "/",
  "/offline",
  "/matches",
  "/table",
  "/stats",
  "/players",
  "/players/compare",
  "/tournament",
  "/tournament/compare",
  "/tournament/awards",
  "/teams",
  "/archive",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-512-maskable.png",
  "/images/npl-trophy.png",
  "/images/nourish-logo.png",
  "/images/npl-banner.webp",
  "/images/npl-poster.jpg",
  "/images/stadium-hero.jpg",
  "/images/teams/strikers.png",
  "/images/teams/super-kings.png",
  "/images/teams/thunderbolt.png",
  "/images/teams/royals.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 1. Explicitly bypass ALL API routes, Digital Asset Links, Next data/RSC live payloads
  const isRscOrData =
    url.pathname.startsWith("/_next/data/") ||
    url.searchParams.has("_rsc") ||
    request.headers.get("RSC") === "1" ||
    request.headers.get("Next-Router-State-Tree") !== null;

  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/.well-known/") ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/sw.js" ||
    isRscOrData
  ) {
    return;
  }

  const isLiveOrAdminRoute = LIVE_ROUTES.some(
    (route) => url.pathname === route || url.pathname.startsWith(`${route}/`)
  );

  // 2. Network-only for /live and /admin navigation when online (falls back to /offline so stale live scores never pose as current)
  if (request.mode === "navigate" && isLiveOrAdminRoute) {
    event.respondWith(
      fetch(request, { cache: "no-store" }).catch(() =>
        caches.match(OFFLINE_URL).then((res) => res || caches.match("/"))
      )
    );
    return;
  }

  // 3. Network-first for standard pages -> cached route -> /offline -> /
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((res) => res || caches.match(OFFLINE_URL) || caches.match("/"))
        )
    );
    return;
  }

  // 4. Cache-first strictly for immutable static assets
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/images/") ||
    url.pathname.startsWith("/icons/")
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response.ok) {
              const clone = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
            }
            return response;
          })
          .catch(() => cached);
      })
    );
  }
});
