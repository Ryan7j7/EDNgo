/* EDN Go : fonctionnement hors ligne.
   - pages et code de l'app (index.html, app.js) : réseau d'abord, copie de secours si pas de réseau ;
   - bibliothèques (React, Tailwind, polices) et icônes : copie locale d'abord ;
   - API (/api/…) et images externes : jamais mises en cache ici. */
const CACHE = "edngo-v1";
const BASE = ["/", "/index.html", "/manifest.json", "/icones/icone-192.png", "/icones/apple-touch-icon.png"];
const BIBLIOS = /^https:\/\/(unpkg\.com|cdn\.tailwindcss\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin && url.pathname.startsWith("/api/")) return;
  if (BIBLIOS.test(req.url) || (url.origin === location.origin && url.pathname.startsWith("/icones/"))) {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((rep) => {
      if (rep && (rep.ok || rep.type === "opaque")) { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(req, copie)); }
      return rep;
    })));
    return;
  }
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then((rep) => {
      if (rep && rep.ok) { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(req, copie)); }
      return rep;
    }).catch(() => caches.match(req, { ignoreSearch: url.pathname === "/app.js" ? false : true })
      .then((r) => r || caches.match(url.pathname === "/" ? "/index.html" : req, { ignoreSearch: true }))
      .then((r) => r || caches.match("/index.html"))));
  }
});
