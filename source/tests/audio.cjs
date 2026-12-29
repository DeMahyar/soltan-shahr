const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const url = process.env.URL || "http://127.0.0.1:3000";
async function main() {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    const p = await b.newPage({ viewport: { width: 360, height: 800 }, serviceWorkers: "block", locale: "fa-IR" });
    p.setDefaultTimeout(12500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await p.addInitScript(() => {
      // Observe real decoded sources, including when a scheduled clip gets cancelled.
      const playing = (window.playing = new Map());
      const proto = AudioBufferSourceNode.prototype,
        start = proto.start,
        connect = proto.connect;
      const levels = new WeakMap();
      proto.connect = function (node, ...args) {
        levels.set(this, node);
        return connect.call(this, node, ...args);
      };
      proto.start = function (...args) {
        const kind = this.loop
          ? this.buffer.duration > 30
            ? "music"
            : "amb"
          : this.buffer.duration > 2
            ? "speech"
            : "effect";
        playing.set(this, {
          duration: this.buffer.duration,
          kind,
          gain: levels.get(this).gain,
          offset: args[1] ?? 0,
        });
        this.addEventListener("ended", () => playing.delete(this));
        return start.apply(this, args);
      };
      window.tracks = () =>
        [...playing.values()].map(({ kind, gain, offset, duration }) => ({
          duration,
          kind,
          level: gain.value,
          offset,
        }));
    });
    const click = (s) => p.locator(s).first().click();
    const wait = (kind, n) =>
      p.waitForFunction(([k, n]) => window.tracks().filter((x) => x.kind === k).length === n, [kind, n]);
    const value = (k) => p.evaluate((k) => window.tracks().find((x) => x.kind === k)?.level, k);
    const heard = [];
    p.on("response", (r) => {
      if (r.url().includes("/audio/kaveh/")) heard.push(r.url().split("/").pop());
    });
    await p.goto(url);
    await click(".start .btn");
    await wait("speech", 1);
    await p.waitForTimeout(500);
    assert.ok((await value("speech")) > 0.5);
    await click("#home-next");
    await p.waitForTimeout(420);
    await wait("speech", 1);
    assert.deepEqual(heard, ["0.mp3", "1.mp3"]);
    await p.reload();
    await click(".start .btn");
    await p.locator(".first-home [data-step='1']").waitFor();
    await wait("speech", 1);
    assert.equal(heard.at(-1), "1.mp3");
    const guide = p.waitForResponse((r) => r.url().endsWith("/guide/intro_m.mp3"));
    await click("#home-next");
    await guide;
    await wait("music", 1);
    await wait("speech", 1);
    await p.waitForTimeout(360);
    assert.ok((await value("speech")) > 0.5);
    assert.ok((await value("music")) < 0.1);
    for (const id of ["needs", "work"]) {
      const loaded = p.waitForResponse((r) => r.url().endsWith("/guide/" + id + ".mp3"));
      await click(".guide .btn");
      await loaded;
      await p.waitForTimeout(300);
      await wait("speech", 1);
    }
    await click(".guide button:not(.btn)");
    await wait("speech", 0);
    await wait("amb", 0);
    await wait("music", 1);
    await click(".portrait");
    await p.locator(".tab").filter({ hasText: "تنظیمات" }).click();
    const toggles = p.locator(".mix-settings [role=switch]");
    assert.equal(await toggles.count(), 3);
    await toggles.nth(0).click();
    await p.waitForTimeout(140);
    assert.equal(await value("music"), 0);
    await p.locator("#mix-voice").fill("32");
    await toggles.nth(1).click();
    await click(".back");
    await p.waitForTimeout(400);
    await click("#nav-shop");
    await p.waitForTimeout(75);
    await wait("effect", 0);
    await p.reload();
    await click(".start .btn");
    await wait("music", 1);
    await p.waitForTimeout(150);
    assert.equal(await value("music"), 0);
    await click(".portrait");
    await p.locator(".tab").filter({ hasText: "تنظیمات" }).click();
    assert.equal(await p.locator("#mix-voice").inputValue(), "32");
    assert.equal(await toggles.nth(1).getAttribute("aria-checked"), "false");
    await toggles.nth(0).click();
    await p.waitForTimeout(180);
    assert.ok((await value("music")) > 0);
    await click(".back");
    await click("#nav-work");
    await click("#job-porter");
    await click("#accept-job");
    await click("#nav-learn");
    let offset = 0;
    for (const [id, length] of [
      ["english", 32.5],
      ["driving", 30],
    ]) {
      await click("#course-" + id + " .btn");
      await click("#game-" + id);
      await p.waitForFunction((d) => window.tracks().some((t) => Math.abs(t.duration - d) < 0.1), length);
      await p.waitForTimeout(600);
      assert.equal(await p.evaluate(() => window.tracks().filter((t) => t.duration > 20).length), 1);
      await click(".arcade .drag-handle");
      await p.waitForFunction(() => window.tracks().some((t) => t.duration > 90));
      await p.waitForTimeout(600);
      const current = await p.evaluate(() => window.tracks().find((t) => t.duration > 90));
      assert.ok(current.offset > offset && current.level > 0);
      offset = current.offset;
    }
    assert.deepEqual(errors, []);
    console.log("Audio: decoded speech, interruption, guide, gameplay loop and saved channel controls OK");
  } finally {
    await b.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
