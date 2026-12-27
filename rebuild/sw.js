// Offline support: pre-cache every game asset, cache build chunks on first use.
const CACHE = "soltan-d89e9c06";
const ASSETS = ["/a/biz/cafe.webp", "/a/biz/factory.webp", "/a/biz/garage.webp", "/a/biz/grocery.webp", "/a/biz/online.webp", "/a/biz/realestate.webp", "/a/biz/restaurant.webp", "/a/biz/software.webp", "/a/biz/transport.webp", "/a/hero/mid-celebrate.webp", "/a/hero/mid-happy.webp", "/a/hero/mid-idle.webp", "/a/hero/mid-phone.webp", "/a/hero/mid-sad.webp", "/a/hero/mid-sick.webp", "/a/hero/mid-think.webp", "/a/hero/mid-tired.webp", "/a/hero/poor-celebrate.webp", "/a/hero/poor-happy.webp", "/a/hero/poor-idle.webp", "/a/hero/poor-phone.webp", "/a/hero/poor-sad.webp", "/a/hero/poor-sick.webp", "/a/hero/poor-think.webp", "/a/hero/poor-tired.webp", "/a/hero/rich-celebrate.webp", "/a/hero/rich-happy.webp", "/a/hero/rich-idle.webp", "/a/hero/rich-phone.webp", "/a/hero/rich-sad.webp", "/a/hero/rich-sick.webp", "/a/hero/rich-think.webp", "/a/hero/rich-tired.webp", "/a/home/apartment.webp", "/a/home/luxury.webp", "/a/home/modern.webp", "/a/home/penthouse.webp", "/a/home/room.webp", "/a/home/shed.webp", "/a/home/villa.webp", "/a/home/yard.webp", "/a/icon-192.png", "/a/icon-512.png", "/a/item/ash.webp", "/a/item/bed.webp", "/a/item/books.webp", "/a/item/bread.webp", "/a/item/feast.webp", "/a/item/fridge.webp", "/a/item/ghormeh.webp", "/a/item/gym.webp", "/a/item/kebab.webp", "/a/item/laptop.webp", "/a/item/medkit.webp", "/a/item/phone1.webp", "/a/item/phone2.webp", "/a/item/phone3.webp", "/a/item/tv.webp", "/a/outfit/bomber.webp", "/a/outfit/courier.webp", "/a/outfit/doctor.webp", "/a/outfit/guide.webp", "/a/outfit/luxury.webp", "/a/outfit/office.webp", "/a/outfit/sport.webp", "/a/outfit/work.webp", "/a/splash.webp", "/a/veh/bicycle.webp", "/a/veh/motor.webp", "/a/veh/pride.webp", "/a/veh/sedan.webp", "/a/veh/sport.webp", "/a/veh/suv.webp"];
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
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  const put = (res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return res; };
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request).then(put).catch(() => caches.match("/")));
  else e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then(put)));
});
