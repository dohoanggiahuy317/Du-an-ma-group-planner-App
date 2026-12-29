// Only immutable app assets. Never cache auth redirects, API responses or user data.
const cacheName = "ma-static-1";
self.addEventListener("install", (e) => e.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (
    u.origin !== location.origin ||
    !u.pathname.startsWith("/assets/") ||
    e.request.method !== "GET"
  )
    return;
  e.respondWith(
    caches.open(cacheName).then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok) await c.put(e.request, r.clone());
      return r;
    }),
  );
});
