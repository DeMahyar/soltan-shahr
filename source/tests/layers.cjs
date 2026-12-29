// Exercise the production Scene and CSS on a local build, using disposable states.
// Geography, vehicle and actor are separate stacking contexts. Validate each
// vehicle and each actor against each home/season, then check their pairwise bounds.
const { chromium } = require("playwright");
const { buildSync } = require("esbuild");
const assert = require("node:assert/strict");
const origin = process.env.URL || "http://127.0.0.1:3000";
const code = buildSync({
  stdin: {
    loader: "tsx",
    resolveDir: process.cwd(),
    contents: `
    import {createRoot} from "react-dom/client";
    import {flushSync} from "react-dom";
    import {Scene} from "./src/components/scene";
    import {newGame} from "./src/game/engine";
    import {HOMES,VEHICLES,OUTFITS} from "./src/game/data";
    import {climate} from "./src/components/Weather";
    const root=createRoot(document.querySelector("#root"));
    const base={...newGame(0,42),tutorial:-1,level:15,job:"porter"};
    const actors=OUTFITS.flatMap(o=>(o.family==="solo"?["idle"]:["happy","sad","idle","kind","celebrate","proud","angry"]).map(pose=>({outfit:o.id,reaction:{pose,until:10}})));
    actors.push({...actors[0],sharedSince:0,children:[1]});
    const vehicles=[null,...VEHICLES.map(v=>v.id)];
    const rainy=Array.from({length:31},(_,i)=>i+1).find(d=>climate(1,d,base.year).shower>.65);
    const dates=[[1,rainy],[4,15],[7,20],[10,20],[0,6]];
    window.verifiedArt=new Set();
    window.matrix={vehicles,actors,dates,homes:HOMES.map(h=>h.id)};
    window.draw=(home,season,i,reuse=false)=>{
      const [month,day]=dates[season];
      const v=vehicles[i%vehicles.length];
      const s={...base,home,month,day,vehicles:v?[v]:[],...actors[i%actors.length]};
      flushSync(()=>root.render(<Scene key={reuse?"run":home+"-"+season+"-"+i} s={s} hl={()=>""} speed={0} open={()=>{}} dispatch={()=>{}} setSpeed={()=>{}}/>));
    };
  `,
  },
  bundle: true,
  jsx: "automatic",
  write: false,
  define: { "process.env.NODE_ENV": '"production"' },
}).outputFiles[0].text;
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: ["--no-sandbox"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    const issues = [];
    p.on("pageerror", (e) => issues.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) issues.push(r.url());
    });
    const response = await p.request.get(origin);
    const styles = (await response.text()).match(/<link[^>]*rel="stylesheet"[^>]*>/g);
    assert.ok(styles?.length);
    await p.route("**/layer-test", (r) =>
      r.fulfill({
        contentType: "text/html",
        body:
          '<!doctype html><html dir="rtl" lang="fa"><head>' +
          styles.join("") +
          '</head><body><div class="shell play"><div class="stage" id="root"></div></div></body></html>',
      }),
    );
    await p.goto(origin + "/layer-test");
    await p.addScriptTag({ content: code });
    const info = await p.evaluate(() => window.matrix);
    const captures = process.env.LAYER_SHOTS;
    let checked = 0;
    for (let h = 0; h < info.homes.length; h++) {
      for (let f = 0; f < info.dates.length; f++) {
        checked += await p.evaluate(
          async ([h, f]) => {
            const { actors, vehicles, homes } = window.matrix;
            const check = (v, msg) => {
              if (!v) throw Error(homes[h] + " " + f + ": " + msg);
            };
            const get = (sel) => document.querySelector(sel);
            const z = (sel) => Number(getComputedStyle(get(sel)).zIndex);
            const bottom = (sel) => {
              const s = get(".scene").getBoundingClientRect();
              return (get(sel).getBoundingClientRect().bottom - s.y) / s.height;
            };
            const feet = [],
              wheels = [];
            for (let i = 0; i < actors.length; i++) {
              window.draw(h, f, i);
              const box = get(".shell");
              box.style.height = ["406px", "598px", "640px", "708px"][i % 4];
              box.style.width = ["320px", "360px", "390px", "430px"][i % 4];
              const fresh = [...document.images].filter((im) => !window.verifiedArt.has(im.src));
              if (fresh.length)
                await Promise.all(
                  fresh.map(async (im) => {
                    await im.decode();
                    window.verifiedArt.add(im.src);
                    if (!im.closest(".parked,.hero")) return;
                    const canvas = document.createElement("canvas");
                    canvas.width = im.naturalWidth;
                    canvas.height = im.naturalHeight;
                    const ctx = canvas.getContext("2d");
                    ctx.drawImage(im, 0, 0);
                    const pixels = ctx.getImageData(0, canvas.height - 6, canvas.width, 6).data;
                    check(
                      pixels.some((v, j) => j % 4 === 3 && v > 45),
                      im.src + " transparent baseline",
                    );
                  }),
                );
              const home = get(".facade");
              check(
                home.dataset.home === homes[h] &&
                  getComputedStyle(home.querySelector(".roof-frost")).maskImage.includes("/" + homes[h] + ".webp"),
                "mask",
              );
              check(get(".scene").scrollWidth <= get(".scene").clientWidth + 2, "horizontal overflow");
              for (const side of [".left-block", ".right-block"]) {
                const b = get(side).getBoundingClientRect();
                const city = get(".scene").getBoundingClientRect();
                const edge =
                  side === ".left-block" ? (b.right - city.left) / city.width : (city.right - b.left) / city.width;
                check(Math.abs(bottom(side) - 0.49) < 0.004 && edge > 0 && edge < 0.15, "neighbor plane");
              }
              check(Math.abs(bottom(".facade") - 0.5) < 0.004, "foundation");
              check(
                get(".pavement .ground-cover") && z(".pavement") < z(".lot") && z(".lot") < z(".street-air"),
                "ground",
              );
              check(
                get([".puddles", ".heat-haze", ".ground-leaves", ".ground-snow", ".ground-snow"][f]),
                "weather",
              );
              check(
                get(".neighborhood").compareDocumentPosition(get(".hero")) & Node.DOCUMENT_POSITION_FOLLOWING,
                "actor order",
              );
              const car = get(".parked");
              if (car) {
                check(
                  car.dataset.vehicle === vehicles[i % vehicles.length] && z(".parked") > z(".street-air"),
                  "car",
                );
                const shadow = getComputedStyle(car, "::before");
                const center =
                  parseFloat(shadow.left) + parseFloat(shadow.marginLeft) + parseFloat(shadow.width) / 2;
                check(Math.abs(center - car.clientWidth / 2) < 1, "shadow displaced");
                wheels.push(bottom(".parked img"));
              } else check(!vehicles[i % vehicles.length], "missing car");
              for (const actor of document.querySelectorAll(".hero img:not(.icon),.partner,.child")) {
                const s = get(".scene").getBoundingClientRect();
                feet.push((actor.getBoundingClientRect().bottom - s.y) / s.height);
              }
            }
            for (const wheel of wheels)
              for (const foot of feet)
                check(
                  wheel > 0.56 && wheel < 0.72 && foot > 0.755 && foot < 0.838 && foot - wheel > 0.08,
                  "foot or wheel on wrong plane",
                );
            return actors.length * vehicles.length;
          },
          [h, f],
        );
        if (captures && (f === 3 || h === 0)) {
          await p.evaluate(([h, f]) => window.draw(h, f, h + 1), [h, f]);
          await p.waitForTimeout(210);
          await p.locator(".scene").screenshot({ path: captures + "/fac" + h + "-" + f + ".png" });
        }
      }
    }
    await p.evaluate(() => window.draw(0, 3, 2, true));
    for (let i = 1; i <= 8; i++) {
      await p.evaluate((i) => window.draw(i % 8, 3, i + 3, true), i);
      await p.waitForSelector(".crumble .fragment", { timeout: 3000 });
      assert.equal(await p.locator(".fragment .roof-frost").count(), 4);
      assert.equal(await p.locator(".unveil .roof-frost").count(), 1);
      await p.waitForSelector(".drive-out", { timeout: 2000 });
      assert.ok(
        await p.evaluate(() =>
          [...document.querySelectorAll(".parked")].every(
            (e) => +getComputedStyle(e).zIndex > +getComputedStyle(document.querySelector(".street-air")).zIndex,
          ),
        ),
      );
      await p.waitForTimeout(1600);
      assert.equal(await p.locator(".fragment,.drive-out,.unveil").count(), 0);
    }
    assert.deepEqual(issues, []);
    console.log(checked, "combinations checked by independent layer bounds; 8 animated home/vehicle swaps passed");
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
