const CACHE_NAME = "npl-rangpur3-v7";
const OFFLINE_URL = "/offline";
const PRECACHE_URLS = [
  "/",
  "/offline",
  "/live",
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
  "/admin",
  "/admin/live-scorer",
  "/admin/poster-generator",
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

  // Never intercept API routes or Digital Asset Links so auth & verification stay fresh
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/.well-known/")
  ) {
    return;
  }

  // Network-first for navigation with cached route -> /offline -> / fallback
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

  // Cache-first for static assets
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (
            response.ok &&
            (url.pathname.startsWith("/_next/static") ||
              url.pathname.startsWith("/images") ||
              url.pathname.startsWith("/icons"))
          ) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached);
    })
  );
});
