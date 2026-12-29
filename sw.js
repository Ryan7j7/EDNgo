/* EDN Go : fonctionnement hors ligne.
   - pages et code de l'app (index.html, app.js) : réseau d'abord, copie de secours si pas de réseau ;
   - bibliothèques (React, Tailwind, polices) et icônes : copie locale d'abord ;
   - apps (/apps/…) : leur page passe par le réseau d'abord ; leurs fichiers portent leur version dans
     l'adresse (?v=…), donc la copie locale est toujours la bonne et sert en premier ;
   - API (/api/…) et images externes : jamais mises en cache ici. */
const CACHE = "edngo-v1";
const CACHE_APPS = "edngo-apps";
const BASE = ["/", "/index.html", "/manifest.json", "/icones/icone-192.png", "/icones/apple-touch-icon.png"];
const BIBLIOS = /^https:\/\/(unpkg\.com|cdn\.tailwindcss\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k !== CACHE && k !== CACHE_APPS).map((k) => caches.delete(k))))
    // les apps ont leur propre réserve : on retire les copies qu'une ancienne version a pu ranger ici
    .then(() => caches.open(CACHE)).then((c) => c.keys().then((l) => Promise.all(l.filter((k) => new URL(k.url).pathname.startsWith("/apps/")).map((k) => c.delete(k)))))
    .then(() => self.clients.claim()));
});

/* fichier d'une app : copie locale, sinon réseau, puis la copie remplace l'ancienne version */
async function fichierApp(e, url) {
  const c = await caches.open(CACHE_APPS);
  const deja = await c.match(e.request, { ignoreVary: true });
  if (deja) return deja;
  const rep = await fetch(e.request);
  if (rep.status === 200) {
    const copie = rep.clone();
    e.waitUntil(c.keys()
      .then((l) => Promise.all(l.filter((k) => new URL(k.url).pathname === url.pathname && k.url !== e.request.url).map((k) => c.delete(k))))
      .then(() => c.put(e.request, copie)).catch(() => {}));
  }
  return rep;
}
/* page d'une app : une seule copie, sans les paramètres */
async function pageApp(e, url) {
  const cle = url.pathname.replace(/\/$/, "/index.html");
  try {
    const rep = await fetch(e.request);
    if (rep.ok) { const copie = rep.clone(); e.waitUntil(caches.open(CACHE_APPS).then((c) => c.put(cle, copie)).catch(() => {})); }
    return rep;
  } catch (err) {
    const deja = await caches.match(cle, { ignoreVary: true });
    return deja || new Response('<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#070c16;color:#dbe4f1;font:17px/1.5 system-ui,sans-serif;text-align:center"><p style="max-width:300px;padding:24px">Pas de connexion. Ouvre cette app une première fois avec internet : ensuite, elle marchera aussi hors ligne.</p></body></html>',
      { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin && url.pathname.startsWith("/api/")) return;
  if (url.origin === location.origin && url.pathname.startsWith("/apps/")) {
    e.respondWith(url.searchParams.has("v") ? fichierApp(e, url) : pageApp(e, url));
    return;
  }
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
