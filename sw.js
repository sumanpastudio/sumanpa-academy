// Sumanpa Academy app: keeps the site available offline after the first visit.
const CACHE = "sumanpa-v10";
const FILES = ["/", "/index.html", "/manifest.json", "/icon-192.png", "/icon-512.png", "/logo-mask.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Pages: try the internet first so updates show, fall back to the saved copy offline.
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  // Let videos stream straight from the internet (they are large and use partial requests).
  if (new URL(req.url).pathname.startsWith("/videos/") || req.headers.has("range")) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match("/")))
  );
});
