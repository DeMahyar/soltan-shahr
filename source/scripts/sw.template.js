// Offline support: pre-cache every game asset, cache build chunks on first use.
const CACHE = "__CACHE__";
const ASSETS = __ASSETS__;
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(["/", "/manifest.webmanifest", ...ASSETS]);
    const html = await (await c.match("/")).text();
    const chunks = [...new Set(html.match(/\/_next\/static\/[^"'\\ )]+/g) || [])];
    await Promise.all(chunks.map((u) => c.add(u).catch(() => {})));
    // fonts referenced from the built stylesheet
    for (const css of chunks.filter((u) => u.endsWith(".css"))) {
      const text = await (await fetch(css)).text();
      const fonts = [...text.matchAll(/url\(([^)]+\.woff2)[^)]*\)/g)].map((m) => new URL(m[1].replace(/["']/g, ""), new URL(css, self.location.origin)).pathname);
      await Promise.all(fonts.map((u) => c.add(u).catch(() => {})));
    }
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("soltan-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  const put = (res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return res; };
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request).then(put).catch(() => caches.match("/")));
  else e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then(put)));
});
