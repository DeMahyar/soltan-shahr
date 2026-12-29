const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: ["--no-sandbox"],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 320, height: 568 },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: "block",
    });
    const issues = [];
    p.on("pageerror", (e) => issues.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") issues.push(m.text());
    });
    p.setDefaultTimeout(18000);
    const press = async (sel) => p.locator(sel).first().click();
    const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem("soltan-shahr-save")));
    await p.goto(process.env.URL || "http://127.0.0.1:3000");
    await press(".start .btn");
    await p.locator("#home-next").waitFor();
    const cover = async () =>
      p
        .locator("#home-next")
        .evaluate((n) => [
          n.getBoundingClientRect().width,
          getComputedStyle(n).scale,
          n.querySelector("img").getAttribute("src"),
          n.querySelector(".first-thought").offsetTop,
        ]);
    const original = await cover();
    await p.mouse.move(160, 280);
    await p.mouse.down();
    await p.waitForTimeout(120);
    assert.deepEqual(await cover(), original);
    await p.mouse.up();
    await p.locator("#home-next").evaluate((n) => {
      n.click();
      n.click();
    });
    assert.deepEqual(await cover(), original);
    await p.waitForTimeout(530);
    await press("#home-next");
    await p.getByText("رد کردن آموزش", { exact: true }).click();
    await press(".tempo button");
    await press("#nav-work");
    await press("#job-porter");
    await press("#accept-job");
    await press("#nav-life");
    await p.locator(".panel-layer").waitFor({ state: "detached" });
    await p.waitForTimeout(420);
    assert.equal(await p.locator(".goal-text .meter i").evaluate((n) => n.style.transform), "scaleX(1)");
    await press(".reward");
    await p.locator('[data-goal="gig"]').waitFor();
    const matrix = await p
      .locator(".goal-text .meter i")
      .evaluate((n) => new DOMMatrix(getComputedStyle(n).transform).a);
    assert.equal(matrix, 0);
    await press("#nav-learn");
    const skills = await p.locator("[id^=course-]").evaluateAll((nodes) => nodes.map((n) => n.id.slice(7)));
    assert.equal(skills.length, 10);
    let serial = 0;
    for (const id of skills) {
      await press("#course-" + id + " .btn");
      await press("#game-" + id);
      if (id === "english") await p.clock.install();
      await press("#arc-start");
      await p.waitForTimeout(400);
      const layout = await p
        .locator(".arcade .modal")
        .evaluate((n) => [n.scrollHeight - n.clientHeight, n.scrollWidth - n.clientWidth]);
      console.log(id, layout);

      assert.ok(
        layout.every((x) => x <= 1),
        id + " overflow",
      );
      if (id === "english") {
        await press(".arc-columns>div:first-child button");
        const answers = p.locator(".arc-columns>div:last-child button");
        for (let i = 0; i < 3; i++) {
          if (i) await press(".arc-columns>div:first-child button");
          await answers.nth(i).click();
          if (await p.locator(".arc-columns button:disabled").count()) break;
        }
        assert.equal(await p.locator(".arc-columns button:disabled").count(), 2);
      } else await playRound(p, id);
      await p.locator(".arc-reply[data-good=true]").waitFor({ timeout: 4000 });
      await p.clock.fastForward(31000);
      await p.locator("#arc-result").waitFor();
      const score = Number(
        (await p.locator("#arc-result").innerText())
          .split(" ")[0]
          .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)),
      );
      if (score >= 20) serial++;
      await p.waitForFunction(
        (n) => JSON.parse(localStorage.getItem("soltan-shahr-save")).practiceSerial === n,
        serial,
      );
      const state = await saved();
      assert.equal(state.skills[id], score >= 20 ? 1 : 0);
      await press(".arc-intro .btn");
      await p.locator("dialog[open]").waitFor({ state: "detached" });
      if (score >= 20) {
        await press("#tap-" + id);
        assert.equal(await p.locator("#game-" + id).count(), 0);
      } else {
        assert.equal(await p.locator("#tap-" + id).count(), 0);
        await press("#game-" + id);
        await press("#arc-start");
        await press(".arcade .drag-handle");
        await p.locator("dialog[open]").waitFor({ state: "detached" });
      }
      assert.equal((await saved()).practiceSerial, state.practiceSerial);
    }
    assert.deepEqual(issues, []);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
async function playRound(p, id) {
  const buttons = (sel) => p.locator(sel);
  const click = async (sel, i = 0) => buttons(sel).nth(i).click();
  const numbers = (s) =>
    s
      .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
      .match(/\d+/g)
      .map(Number);
  const values = async (sel) => numbers(await buttons(sel).innerText());
  switch (id) {
    case "computer": {
      const path = await p.locator(".wiring").evaluate((grid) => {
        const tiles = Array.from(grid.children);
        const n = tiles.length / 3,
          finish = tiles.findIndex((b) => b.querySelector("b"));
        const masks = tiles.map((t) =>
          Array.from(t.querySelectorAll("path")).reduce(
            (m, v) => m | (1 << (Number(v.getAttribute("transform").match(/\d+/)[0]) / 90)),
            0,
          ),
        );
        function find(i, from, seen) {
          if (!masks[i] || seen.some(([at]) => at === i)) return;
          let m = masks[i];
          for (let r = 0; r < 4; r++, m = ((m << 1) & 15) | (m >> 3)) {
            if (!(m & from)) continue;
            const moves = [...seen, [i, r]],
              out = m ^ from;
            if (out === 2 && i === finish) return moves;
            if ((out === 8 && i % n === 0) || (out === 2 && i % n === n - 1)) continue;
            const d = [1, 2, 4, 8].indexOf(out);
            const ok = find(i + [-n, 1, n, -1][d], [4, 8, 1, 2][d], moves);
            if (ok) return ok;
          }
        }
        return find(
          tiles.findIndex((b) => b.querySelector("i")),
          8,
          [],
        );
      });
      assert.ok(path);
      for (const [i, r] of path) {
        for (let j = 0; j < r; j++) {
          if (await buttons(".wiring b[data-on=true]").count()) return;
          await click(".wiring button", i);
        }
      }
      break;
    }
    case "programming": {
      const dirs = await p.locator(".bot-map").evaluate((g) => {
        function walk(i) {
          if (!g.children[i] || g.children[i].classList.contains("wall")) return;
          if (i === 2) return [];
          for (const d of [0, 1]) {
            if (d === 1 && i % 3 === 2) continue;
            const path = walk(i + (d === 0 ? -3 : 1));
            if (path) return [d, ...path];
          }
        }
        return walk(6);
      });
      for (const i of dirs) await click(".arc-row[dir=ltr] button", i);
      await click(".mint");
      break;
    }
    case "accounting": {
      const [due, paid] = await values(".till-slip");
      let change = paid - due;
      for (const [i, v] of [100, 50, 20, 10, 5, 1].entries()) {
        while (change >= v) {
          await click(".banknotes button", i);
          change -= v;
        }
      }
      await click(".mint");
      break;
    }
    case "driving": {
      await p.locator(".traffic .icon").evaluate((n) => {
        const lane = Array.from(n.parentElement.parentElement.children).indexOf(n.parentElement);
        document.querySelectorAll(".arc-road button")[lane].click();
      });
      break;
    }
    case "mechanics": {
      const text = await buttons(".customer p").innerText();
      const match = [
        ["استارت", "باتری"],
        ["فرمون", "لاستیک"],
        ["آمپر", "رادیاتور"],
        ["کولر", "تسمه"],
        ["جرقه", "شمع"],
        ["نور چراغ", "سیم چراغ"],
      ].find(([q]) => text.includes(q));
      await p.getByRole("button", { name: match[1], exact: true }).click();
      break;
    }
    case "management":
      await click(".worker");
      break;
    case "sales":
      await buttons(".arc-list button")
        .filter({ hasText: /شارژر|چند ساعت|روزانه|نرم‌افزار|روی چی|بیشتر وقتش|جای پارکت/ })
        .click();
      break;
    case "negotiation":
      await buttons(".offer-slider input").press("Home");
      await click(".mint");
      break;
    case "investing": {
      const [n, , goal, , limit] = await values(".portfolio");
      const assets = (await buttons(".allocation small").allInnerTexts()).map(numbers);
      for (let a = 0; a <= n; a++)
        for (let b = 0; b <= n - a; b++) {
          const counts = [a, b, n - a - b];
          const total = (k) => counts.reduce((s, v, i) => s + v * assets[i][k], 0);
          if (total(0) >= goal && total(1) <= limit) {
            for (const [i, num] of counts.entries())
              for (let j = 0; j < num; j++) await click(".allocation button:first-of-type", i);
            await click(".mint");
            return;
          }
        }
      throw Error("unsolvable allocation");
    }
    default:
      throw Error(id);
  }
}
