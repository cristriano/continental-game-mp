// Continental PWA service worker — minimal and safe.
// Cache-first ONLY for hashed build assets under /assets/ (immutable per deploy)
// plus the static offline page. Navigations are network-first with an offline
// fallback (D8, Fase 7 — approved simple offline fallback, no cache versioning).
// Everything else (/api/, /socket.io/, icons, manifest) is never intercepted:
// the game is server-driven and must always hit the network.
const CACHE = "continental-static-v1";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  // Pré-cache da página offline (falha silenciosa se estivermos offline na instalação).
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.add(OFFLINE_URL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/socket.io/") || url.pathname.startsWith("/api/")) return;

  // D8: navegações — network-first (cache: "no-store" força rede, para a cache
  // HTTP não servir HTML velho quando estou offline); sem rede ou com erro 5xx
  // do servidor, serve a página offline estática.
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request, { cache: "no-store" })
        .then((res) => {
          if (res.status >= 500) throw new Error("server " + res.status);
          return res;
        })
        .catch(() =>
          caches
            .open(CACHE)
            .then((cache) => cache.match(OFFLINE_URL))
            .then((res) => res || Response.error())
        )
    );
    return;
  }

  if (!url.pathname.startsWith("/assets/")) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(event.request);
      if (hit) return hit;
      const res = await fetch(event.request);
      if (res.ok) cache.put(event.request, res.clone());
      return res;
    })
  );
});
