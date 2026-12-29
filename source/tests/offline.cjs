// Use a production build on localhost to exercise the real service worker.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const fs = require("node:fs");
const run = async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    const c = await browser.newContext({
      locale: "fa-IR",
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 844 },
      serviceWorkers: "allow",
    });
    const p = await c.newPage(),
      errors = [];
    p.setDefaultTimeout(15000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.goto(process.env.URL || "http://127.0.0.1:3000/");
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    const files = [...fs.readFileSync("public/sw.js", "utf8").matchAll(/"(\/(a|fonts)\/[^"]*)"/g)].map((m) => m[1]);
    const n = await p.evaluate(async () => {
      const cacheName = (await caches.keys()).find((k) => k.startsWith("soltan-"));
      return (await (await caches.open(cacheName)).keys()).length;
    });
    console.log("Cached", n, "local files, verifying", files.length);
    assert.ok(n > files.length);
    await p.locator(".start .btn").click();
    await p.locator("#home-next").click();
    await p.waitForTimeout(510);
    await p.locator("#home-next").click();
    await p.locator(".guide button:not(.btn)").click();
    await c.setOffline(true);
    await p.reload({ waitUntil: "domcontentloaded" });
    await p.locator(".start .btn").click();
    await p.locator(".tempo button").first().click();
    assert.equal(await p.locator("#story").count(), 0);
    await p.locator("#nav-work").click();
    await p.locator("#job-porter").click();
    await p.locator("#accept-job").click();
    await p.locator("dialog").waitFor({ state: "detached" });
    await p.locator("#nav-shop").click();
    await p.locator(".product-art img").first().waitFor();
    const status = await p.evaluate(async (list) => {
      await document.fonts.ready;
      const player = JSON.parse(localStorage.getItem("soltan-shahr-save"));
      const broken = [];
      const decoder = new OfflineAudioContext(2, 1, 32000);
      for (let i = 0; i < list.length; i += 6)
        await Promise.all(
          list.slice(i, i + 6).map(async (url) => {
            try {
              if (/\.(webp|svg|png)$/.test(url)) {
                const img = new Image();
                img.src = url;
                await img.decode();
                if (!img.naturalWidth) broken.push(url);
              } else if (url.endsWith(".mp3")) {
                const audio = await decoder.decodeAudioData(await (await fetch(url)).arrayBuffer());
                if (audio.duration < 0.04 || !audio.getChannelData(0).some((x) => Math.abs(x) > 0.01))
                  broken.push(url);
              } else if (!(await fetch(url)).ok) broken.push(url);
            } catch {
              broken.push(url);
            }
          }),
        );
      return {
        job: player.job,
        name: player.name,
        offline: !navigator.onLine,
        fonts: document.fonts.check("900 14px Vazirmatn"),
        broken,
      };
    }, files);
    console.log(JSON.stringify(status), errors);
    assert.deepEqual(status, { job: "porter", name: "کاوه", offline: true, fonts: true, broken: [] });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
};
run().catch((e) => {
  console.error(e);
  process.exit(1);
});
