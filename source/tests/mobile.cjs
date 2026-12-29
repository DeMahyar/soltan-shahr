// Run against a locally served build. All storage belongs to disposable browser contexts.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const origin = process.env.URL || "http://127.0.0.1:3000";
const viewports = [
  [320, 568],
  [360, 800],
  [390, 844],
  [430, 932],
];
const key = "soltan-shahr-save";

async function walkthrough(browser, [width, height], index) {
  const reduced = index % 2 === 0;
  const context = await browser.newContext({
    viewport: { width, height },
    locale: "fa-IR",
    hasTouch: true,
    isMobile: true,
    serviceWorkers: "block",
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  const page = await context.newPage();
  const issues = [];
  const log = (msg) => issues.push(msg);
  page.on("pageerror", (e) => log(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") log(m.text().slice(0, 200));
  });
  page.on("response", (r) => {
    if (r.status() >= 400) log(r.status() + " " + r.url());
  });
  page.on("request", (r) => {
    if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== new URL(origin).origin)
      log("Remote asset " + r.url());
  });
  page.on("dialog", async (d) => {
    log("Unexpected browser dialog " + d.message());
    await d.dismiss();
  });
  page.setDefaultTimeout(7500);
  await page.addInitScript(() => {
    localStorage.setItem("soltan-shahr-sound", JSON.stringify({ voice: true, music: true, sfx: true }));
    if (window.speechSynthesis)
      speechSynthesis.speak = () => {
        throw Error("Speech playback");
      };
  });
  const el = (sel) => page.locator(sel).first();
  const press = async (sel) => el(sel).click();
  const tab = async (label) =>
    page.getByRole("button", { name: label, exact: true }).and(page.locator(".tab")).click();
  const closed = async () => page.locator("dialog[open]").waitFor({ state: "detached" });
  const saved = async () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  const audit = async (label) => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.images]
          .filter((im) => im.getBoundingClientRect().width)
          .map(async (im) => {
            im.loading = "eager";
            await im.decode().catch(() => {});
          }),
      );
    });
    const problems = await page.evaluate(() => {
      const out = [];
      if (document.dir !== "rtl" || !document.fonts.check("900 14px Vazirmatn")) out.push("Font or direction");
      if (document.querySelector("audio,video")) out.push("Embedded audio/video");
      for (const img of document.images) if (img.offsetWidth && !img.naturalWidth) out.push(img.src);
      const screen = document.querySelector(".shell");
      const targets = document.querySelectorAll(
        ".sheet-body,.rail,.tab,.node-copy,.card,.product,.modal,.account,.nav,.goal-text,.phone-grid,.guide,.wallet,.today,.scene,.btn,.vital,.needs-grid",
      );
      for (const n of [screen, ...targets]) {
        if (n.clientWidth && n.scrollWidth > n.clientWidth + 3)
          out.push(n.className + " " + n.scrollWidth + "/" + n.clientWidth);
      }
      for (const n of document.querySelectorAll(".nav button,.tab,.node-copy,.wallet,.today")) {
        if (n.scrollHeight > n.clientHeight + 3)
          out.push("height: " + n.className + " " + n.scrollHeight + "/" + n.clientHeight);
      }
      for (const selector of [".nav", ".hud", ".sheet-head", ".sheet-body", ".modal"]) {
        const n = document.querySelector(selector);
        if (
          n &&
          n.offsetWidth <
            (n.closest(".album")
              ? Math.min(screen.clientWidth * 0.92, innerHeight * 0.66)
              : screen.clientWidth * 0.95)
        )
          out.push("Unexpected width " + selector);
      }
      const hasMotion = document.getAnimations().some((a) => a.playState === "running");
      if (matchMedia("(prefers-reduced-motion: reduce)").matches && hasMotion) out.push("Motion while reduced");
      return out;
    });
    problems.forEach((s) => log(label + " " + s));
  };
  const load = async (patch) => {
    // A one-use fixture is read at the next boot, after pagehide has saved the previous game.
    const base = await saved();
    await page.addInitScript(
      ({ key, marker, data }) => {
        if (sessionStorage.getItem(marker)) return;
        sessionStorage.setItem(marker, "done");
        localStorage.setItem(key, JSON.stringify({ ...data, lastSeen: Date.now() }));
      },
      { key, marker: "fixture-" + JSON.stringify(patch), data: { ...base, ...patch } },
    );
    await page.reload({ waitUntil: "domcontentloaded" });
    await press(".start .btn");
  };
  try {
    await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 35000 });
    await el(".start .btn").waitFor();
    assert.equal(await page.locator("dialog").count(), 0);
    await audit("splash");
    await press(".start .btn");
    await page.evaluate(() => {
      const b = document.querySelector("#home-next");
      window.firstSprite = b.querySelector("img");
      b.click();
      b.click();
      b.click();
    });
    await page.locator('.first-thought[data-step="1"]').waitFor();
    assert.ok(await page.evaluate(() => window.firstSprite === document.querySelector("#home-next img")));
    await page.waitForTimeout(510);
    await press("#home-next");
    await el(".guide").waitFor();
    await audit("guide");
    assert.equal(await page.locator(".nav button").count(), 3);
    assert.equal(await page.locator("#nav-learn,#nav-biz").count(), 0);
    assert.equal((await saved()).level, 1);
    await press(".guide .btn");
    await press(".guide .btn");
    const staticPortrait = await el(".portrait img").getAttribute("src");
    assert.equal(staticPortrait, "/a/face/m.webp");
    assert.equal((await saved()).name, "کاوه");
    assert.equal(await page.locator(".edit").count(), 0);
    await press("#nav-work");
    await press("#job-porter");
    await press("#accept-job");
    await closed();
    assert.equal((await saved()).job, "porter");
    assert.equal(await el(".portrait img").getAttribute("src"), staticPortrait);
    await press(".guide .btn");
    await press("#nav-life");
    await press("#act-meal");
    await press(".guide .btn");
    await press(".guide .btn");
    await el(".tutorial").waitFor({ state: "detached" });
    await press(".tempo button");
    await audit("life");
    assert.equal((await saved()).level, 3);
    assert.equal(await page.locator(".nav button").count(), 4);
    assert.equal(await page.locator(".hud .vital").count(), 3);
    assert.equal(await page.locator(".hud .minor").count(), 0);
    assert.equal(await page.locator("#nav-biz").count(), 0);
    assert.equal((await saved()).tutorial, -1);
    const before = (await saved()).money;
    await press(".reward");
    let state = await saved();
    assert.deepEqual(state.claimed, ["job"]);
    assert.ok(Math.abs(state.money - before - 2) < 1e-6);
    await page.waitForTimeout(375);
    const clear = await page.evaluate(() => {
      const t = document.querySelector(".toast").getBoundingClientRect();
      return [...document.querySelectorAll(".tools button,.season-label,.alerts button,.quest,.hud,.nav")].every(
        (n) => {
          const r = n.getBoundingClientRect();
          return r.left >= t.right || r.right <= t.left || r.top >= t.bottom || r.bottom <= t.top;
        },
      );
    });
    assert.ok(clear, "reward must leave controls and next goal visible");
    await press("#nav-life");
    await press(".album-link");
    await el(".album .binding").waitFor();
    assert.equal(await el(".paper h4").innerText(), "اولین شغل");
    assert.equal(await el(".paper footer span").innerText(), state.album[0].date);
    await audit("life album");
    await press(".album .drag-handle");
    await closed();
    await press(".care .back");
    await press("#gig");
    assert.ok(await el("#gig").isDisabled());
    await press(".tempo button:last-child");
    const day = await el(".today").textContent();
    await page.waitForFunction((d) => document.querySelector(".today").textContent !== d, day);
    await press(".tempo button");
    await press(".power");
    await audit("gym");
    await press("#hobby-club");
    assert.ok((await saved()).hobbies.includes("club"));
    await press(".body-power .btn");
    await el(".market .product").waitFor();
    await press(".market .back");
    await el("#hobby-club").waitFor();
    await press(".back");
    await press(".today");
    await audit("missions");
    await press(".drag-handle");
    await closed();
    await press("#nav-work");
    await el(".career-node.active").waitFor();
    await audit("career");
    await press("#job-cleaner");
    assert.ok(await el("#accept-job").isDisabled());
    await press(".drag-handle");
    await closed();
    assert.equal(await page.locator("#job-repair").count(), 0);
    assert.ok(await page.locator(".destinations .fog").count());
    await press("#job-apprentice");
    await press("#accept-job");
    await closed();
    assert.equal((await saved()).job, "apprentice");
    await press("#job-repair");
    await press(".job-detail .primary");
    await el("#course-mechanics.recommended").waitFor();
    await press(".learn .back");
    await el("dialog.job-detail").waitFor();
    await press(".drag-handle");
    await closed();
    await press(".lesson-link");
    await audit("learning");
    await press(".learn .back");
    await press("#nav-learn");
    await press("#course-english .btn");
    await el("#game-english").waitFor();
    assert.equal(await page.locator("#tap-english").count(), 0);
    assert.equal((await saved()).skills.english, 0);
    await audit("practice");
    await tab("روابط");
    await audit("friends");
    await tab("درس و دانشگاه");
    await audit("degrees");
    await press("#nav-shop");
    assert.equal(await page.getByRole("button", { name: "خودرو", exact: true }).count(), 0);
    await press(".product .trade");
    assert.ok(await el("#confirm-trade").isDisabled());
    await press(".cancel");
    await closed();
    await load({ money: 1000, day: 24, month: 1, vehicles: [], priceIndex: 1 });
    await press(".tempo button");
    await press("#nav-shop");
    await audit("vehicles");
    await press(".product .trade");
    await audit("purchase");
    await el("#confirm-trade").evaluate((n) => {
      n.click();
      n.click();
    });
    await closed();
    await el("[data-vehicle=motor]").waitFor();
    assert.equal(await page.locator(".parked.drive-in").count(), reduced ? 0 : 1);
    await press("#nav-shop");
    await el(".product.owned").waitFor();
    await tab("موتور");
    await audit("motorcycles");
    await tab("پارکینگ");
    await press("#sale-motor");
    await press("#list-vehicle");
    await audit("advertising");
    await press(".bid-actions .btn");
    await closed();
    state = await saved();
    assert.deepEqual(state.vehicles, ["motor"]);
    assert.equal(state.money, 935);
    await page.reload({ waitUntil: "domcontentloaded" });
    await press(".start .btn");
    await press(".tempo button");
    assert.equal((await saved()).money, 935);
    assert.deepEqual((await saved()).vehicles, ["motor"]);
    assert.ok((await saved()).garage.motor.listing);
    await press(".tempo button:last-child");
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem("soltan-shahr-save")).garage.motor.listing.bids.length,
    );
    await press(".tempo button");
    await press("#nav-shop");
    await tab("پارکینگ");
    await press("#sale-motor");
    await audit("buyer");
    await press(".bid .take");
    await el("#accept-bid").evaluate((n) => {
      n.click();
      n.click();
    });
    await closed();
    assert.deepEqual((await saved()).vehicles, []);
    const returned = await saved();
    assert.ok(returned.money > 935 && returned.money < 1000);
    await press("#nav-shop");
    await tab("مسکن");
    await press(".realty:not(.owned) .trade");
    await press("#confirm-trade");
    await closed();
    await el(".facade.room").waitFor();
    assert.equal(await page.locator(".facade.unveil").count(), reduced ? 0 : 1);
    await page.waitForTimeout(reduced ? 30 : 1580);
    assert.equal(await page.locator(".facade.crumble").count(), 0);
    await audit("newHome");
    await press("#nav-shop");
    await el(".sheet-body").evaluate((n) => {
      n.scrollTop = 137;
    });
    await page.waitForTimeout(70);
    await tab("خودرو");
    await audit("cars");
    await tab("همه");
    assert.ok(await el(".sheet-body").evaluate((n) => n.scrollTop > 100));
    for (const label of ["مسکن", "پوشاک", "خوراک", "گوشی", "وسایل"]) {
      await tab(label);
      await audit(label);
    }
    await press("#nav-biz");
    await audit("business");
    for (const label of ["بانک", "بازار", "املاک"]) {
      await tab(label);
      await audit(label);
    }
    await load({ money: 4000, properties: {}, priceIndex: 1 });
    await press(".tempo button");
    await press("#nav-biz");
    await tab("املاک");
    await press(".business .card .btn");
    await el("dialog .btn-orange").evaluate((n) => {
      n.click();
      n.click();
    });
    await closed();
    state = await saved();
    assert.equal(state.properties.land, 1);
    assert.equal(state.money, 3100);
    await press("#nav-life");
    await press("#nav-life");
    for (const label of ["همین الان", "وضعیت", "تفریح", "روابط"]) {
      await tab(label);
      await audit(label);
    }
    await press(".portrait");
    await audit("profile");
    for (const label of ["دخل و خرج", "توانایی‌ها", "تنظیمات"]) {
      await tab(label);
      await audit(label);
    }
    await press(".back");
    await press(".goal-main");
    await audit("goals");
    await press(".back");
    await press(".next-step .phone");
    await audit("phone");
    await press(".phone-grid button");
    await audit("messages");
    await press(".back");
    await press(".back");
    await load({ pendingEvent: "cafeShift", eventSeconds: 350, notices: [], invitations: [] });
    await el(".encounter").waitFor();
    await audit("offer");
    await press(".responses .btn");
    await press(".responses .btn-orange");
    await el("dialog.job-detail").waitFor();
    assert.deepEqual((await saved()).invitations, ["barista"]);
    await audit("invited");
    await press("#accept-job");
    await closed();
    assert.equal((await saved()).job, "barista");
    await load({ pendingEvent: "alley", conditioning: 50, food: 2, notices: [] });
    await el(".encounter").waitFor();
    await audit("alley");
    assert.ok(await el(".cast .anim-guard").isVisible());
    await press(".responses .btn");
    await page.getByText("چی شد؟", { exact: true }).waitFor();
    assert.ok((await saved()).reputation >= 6);
    await audit("alley-win");
    assert.ok(await el(".cast .anim-proud").isVisible());
    await press(".responses .btn");
    await closed();
    await load({
      sharedSince: 10,
      children: [200],
      home: 4,
      month: 8,
      day: 26,
      totalDays: 800,
      job: "engineer",
      businesses: { grocery: { level: 2, till: 7, closedDays: 0, manager: false } },
      training: [{ id: "computer", progress: 0.4 }],
      pendingEvent: "yalda",
      notices: [],
    });
    await el("dialog.event").waitFor();
    await audit("event");
    await press("dialog .btn");
    await closed();
    await press(".tempo button");
    await audit("family");
    await load({
      pendingEvent: null,
      notices: [{ kind: "hospital", title: "بیمارستان", text: "از حال رفتی و ۱۴ روز بستری شدی." }],
    });
    await el("dialog").waitFor();
    await audit("warning");
    await press("dialog .btn");
    await closed();
    await page.addInitScript((k) => {
      for (const n of Object.keys(localStorage)) if (n.startsWith(k)) localStorage.setItem(n, "{bad");
    }, key);
    await page.reload({ waitUntil: "domcontentloaded" });
    await el(".recovery").waitFor();
    await audit("recovery");
    assert.deepEqual([...new Set(issues)], []);
    console.log("OK", width, height, reduced ? "reduced" : "motion");
  } catch (e) {
    console.error(
      width,
      height,
      issues,
      await page
        .locator(".shell")
        .innerText({ timeout: 1500 })
        .then((s) => s.slice(-240))
        .catch(() => ""),
    );
    throw e;
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    for (let i = 0; i < viewports.length; i += 2) {
      const runs = await Promise.allSettled(
        viewports.slice(i, i + 2).map((v, n) => walkthrough(browser, v, i + n)),
      );
      for (const result of runs) if (result.status === "rejected") throw result.reason;
    }
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
