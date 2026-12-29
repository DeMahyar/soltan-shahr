// Regression tests for economy, consequences, saves, migration and assets. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { CHILD_SRC, FOOD_IMG, GUIDE_SRC, heroSrc, homeImg, outfitSrc, type Art } from "../src/game/assets";
import {
  SKILLS,
  JOBS,
  PROPERTIES,
  BUSINESSES,
  HOMES,
  ITEMS,
  OUTFITS,
  PHONES,
  VEHICLES,
  BIZ_IMAGE,
  PEOPLE,
} from "../src/game/data";
import { vehicleInfo, vehicleById, meetsVehicle } from "../src/game/garage";
import { characterView } from "../src/game/character";
import { GOALS, EVENTS } from "../src/game/events";
import { goalsFor, available, MAX_LEVEL, stages } from "../src/game/progression";
import { nextJobs, discovered } from "../src/game/careers";
import { strength, trainBody, streetEvents } from "../src/game/street";
import {
  OFFLINE_MAX_DAYS,
  OFFLINE_DAY_MS,
  monthLength,
  expectedPay,
  jobReqs,
  tapsPerLevel,
  act,
  applyOffline,
  newGame,
  performance,
  tickDay,
  budget,
  price,
  SECONDS_PER_DAY,
} from "../src/game/engine";
import { dailyProgress, goalProgress } from "../src/game/missionProgress";
import { MISSIONS, refreshDaily, todaysMissions, canRetire, season } from "../src/game/life";
import {
  BACKUP_KEYS,
  CORRUPT_KEY,
  LEGACY_KEY,
  SAVE_KEY,
  fromLegacy,
  loadSave,
  parseSave,
  writeSave,
  type KV,
} from "../src/game/save";
import voice from "../src/game/voice.json";
import { day, idle, marketOutcomes, neglect, play, step } from "../scripts/sim";

class Mem implements KV {
  map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  key(i: number) {
    return [...this.map.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, v);
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
}

test("economy: a sensible player reaches the final title in 7–12 game years with sane wealth", () => {
  for (const seed of [11, 222, 3333]) {
    const { s, reached } = play(seed);
    const years = reached.sultan / 365;
    assert.ok(years > 7 && years < 12, `seed ${seed}: ${years}`);
    assert.ok(s.money + s.deposit < 60_000, `seed ${seed}: cash ${s.money}`);
    assert.equal(s.bankruptcies, 0);
    assert.ok(s.peaked, "needs a peak career");
  }
});

test("needs: two years of neglect means firing and hospital, not savings", () => {
  for (const seed of [1, 2, 3]) {
    const s = neglect(seed);
    assert.ok(s.money < 20, `money ${s.money}`);
    assert.ok(s.fired >= 1);
    assert.ok(s.hospitalizations >= 1);
  }
});

test("needs: a starving worker performs at half or less", () => {
  const s = newGame(0, 1);
  s.stats = { satiety: 0, energy: 0, health: 10, mood: 20, hygiene: 0, social: 0 };
  assert.ok(performance(s) <= 0.25);
});

test("idle play never soft-locks: a job is still available after repeated bankruptcies", () => {
  let s = idle(5);
  assert.ok(s.bankruptcies >= 1);
  s.stats = { satiety: 50, energy: 50, health: 50, mood: 50, hygiene: 50, social: 50 };
  s.hospital = 0;
  s.banned = {};
  s = step(s, { t: "job", id: "porter" });
  assert.equal(s.job, "porter");
});

test("market: no built-in upward drift and trades pay a spread", () => {
  for (const [id, v] of Object.entries(marketOutcomes())) {
    v.sort((a, b) => a - b);
    const median = v[v.length >> 1],
      losing = v.filter((x) => x < 1).length / v.length;
    assert.ok(median > 0.75 && median < 1.15, `${id} median ${median}`);
    assert.ok(losing > 0.35, `${id} losing ${losing}`);
  }
  let s = newGame(0, 1);
  s.level = 12;
  s.money = 100;
  s = step(step(s, { t: "asset", id: "gold", amount: 100 }), { t: "sellAsset", id: "gold" });
  assert.ok(s.money < 100);
});

test("offline: clock tricks stay bounded and rollback gives nothing", () => {
  const s = newGame(1_000_000_000, 1);
  s.job = "porter";
  assert.equal(applyOffline(s, 0).state.money, s.money);
  let t = s,
    days = 0,
    now = s.lastSeen;
  for (let i = 0; i < 20; i++) {
    now += 86_400_000;
    const r = applyOffline(t, now);
    t = r.state;
    days += r.report?.days ?? 0;
  }
  assert.equal(days, OFFLINE_MAX_DAYS);
});

test("speed: a day lasts 2s at 1× (≈0.67s at 3×)", () => assert.equal(SECONDS_PER_DAY, 2));

test("family: household, school sponsorship, then the next generation", () => {
  let s = newGame(0, 1);
  s.tutorial = -1;
  s.level = 5;
  s.money = 5000;
  s.home = 2;
  s.people.brother = 6;
  s = step(s, { t: "moveIn" });
  assert.notEqual(s.sharedSince, null);
  s.totalDays += 300;
  s = step(s, { t: "child" });
  assert.equal(s.children.length, 1);
  assert.ok(budget(s).expense.some((l) => l.label === "خرج خانواده"));
  s.totalDays += 365 * 5;
  s.money = 5000;
  assert.ok(canRetire(s));
  s = step(s, { t: "legacy" });
  assert.equal(s.generation, 2);
  assert.equal(s.sharedSince, null);
});

test("daily missions: reward once, and turning the clock back does not reset them", () => {
  let s = refreshDaily(newGame(0, 1), "2026-12-27");
  s.daily.count = { care: 3, gig: 3, visit: 1, study: 1, days: 60 };
  s.stats = { satiety: 80, energy: 80, health: 80, mood: 80, hygiene: 80, social: 80 };
  const m = todaysMissions("2026-12-27");
  assert.equal(new Set(m.map((x) => x.id)).size, 3);
  const before = s.money;
  s = step(s, { t: "mission", id: m[0].id });
  assert.ok(s.money > before);
  assert.equal(act(s, { t: "mission", id: m[0].id }).ok, false);
  assert.equal(refreshDaily(s, "2026-12-01"), s);
});

test("seasons: cultural dates share the active-play cooldown", () => {
  const s = newGame(0, 2);
  s.tutorial = -1;
  s.month = 8;
  s.day = 29;
  const y = tickDay(s);
  assert.equal(season(y)?.id, "yalda");
  assert.equal(y.pendingEvent, null);
  assert.equal(tickDay({ ...s, eventSeconds: 1 }).pendingEvent, "yalda");
  assert.equal(season({ ...s, month: 0, day: 1 })?.id, "nowruz");
});

test("save: rotating backups and recovery from a corrupted main save", () => {
  const store = new Mem();
  let s = newGame(0, 1);
  for (let i = 1; i <= 5; i++) {
    s = { ...s, money: i };
    writeSave(store, s, true);
  }
  assert.deepEqual(
    BACKUP_KEYS.map((k) => parseSave(store.getItem(k)!)!.money),
    [4, 3, 2],
  );
  store.setItem(SAVE_KEY, "{broken");
  const r = loadSave(store);
  assert.equal(r.status, "recovered");
  assert.equal(r.status === "recovered" && r.state.money, 4);
  assert.equal(store.getItem(CORRUPT_KEY), "{broken");
  writeSave(store, s, true);
  assert.equal(parseSave(store.getItem(BACKUP_KEYS[0])!)!.money, 4, "broken data never enters backups");
});

test("save: when everything is broken nothing is silently replaced", () => {
  const store = new Mem();
  store.setItem(SAVE_KEY, "garbage");
  assert.equal(loadSave(store).status, "corrupt");
  assert.equal(store.getItem(CORRUPT_KEY), "garbage");
});

test("migration: a v1 save from the previous build keeps its progress", () => {
  const v1 = JSON.parse(JSON.stringify(newGame(0, 7))) as Record<string, unknown>;
  for (const k of [
    "name",
    "gender",
    "skin",
    "hair",
    "strikes",
    "warned",
    "hospital",
    "hospitalizations",
    "fired",
    "banned",
    "sharedSince",
    "children",
    "lastContact",
    "daily",
    "generation",
    "peaked",
    "notices",
    "recovering",
  ])
    delete v1[k];
  Object.assign(v1, { v: 1, money: 321, job: "senior", totalDays: 900, people: { rahim: 3 } });
  const s = parseSave(JSON.stringify(v1))!;
  assert.equal(s.v, 2);
  assert.equal(s.money, 321);
  assert.equal(s.job, "senior");
  assert.equal(s.people.naser, 3);
  assert.equal(s.notices.length, 1);
  assert.doesNotThrow(() => tickDay({ ...s, notices: [] }));
});

test("sound preferences from an older build are never mistaken for player progress", () => {
  const store = new Mem();
  store.setItem("soltan-shahr-sound", JSON.stringify({ music: true, sfx: true, voice: true }));
  assert.deepEqual(loadSave(store), { status: "new", legacy: null });
  const player = newGame(Date.now(), 7);
  writeSave(store, player, true);
  const loaded = loadSave(store);
  assert.ok("state" in loaded);
  assert.equal(loaded.state.money, player.money);
});

test("migration: an unknown old (0.3-style) save is reported, kept and only its identity carried over", () => {
  const store = new Mem();
  const old = JSON.stringify({ version: "0.3", player: { name: "رضا", money: 9_000_000, day: 40 } });
  store.setItem(SAVE_KEY, old);
  const r = loadSave(store);
  assert.ok(r.status === "new" && r.legacy);
  assert.equal(store.getItem(LEGACY_KEY), old);
  const s = fromLegacy(r.legacy!, 0);
  assert.equal(s.name, "کاوه");
  assert.equal(s.money, price(s, 30));
  writeSave(store, s);
  assert.equal(store.getItem(LEGACY_KEY), old);
});

test("assets: every referenced image and dialogue line exists", () => {
  const paths = new Set<string>([
    "/a/launch.webp",
    "/a/face/m.webp",

    "/a/icon-192.png",
    "/a/icon-512.png",
    GUIDE_SRC,
    CHILD_SRC,
  ]);
  {
    for (const t of ["poor", "mid", "rich"] as const)
      for (const a of ["idle", "happy", "sad", "celebrate", "angry", "kind", "proud"] as Art[])
        paths.add(heroSrc(t, a));
    for (const o of OUTFITS) if (o.family === "solo") paths.add(outfitSrc(o.id));
  }
  HOMES.forEach((h, i) => {
    paths.add(homeImg(i));
    paths.add(`/a/building/${h.id}.webp`);
  });
  for (const name of ["asphalt", "horizon", "garden/tree", "garden/hedge", "garden/flowers"])
    paths.add("/a/" + name + ".webp");
  for (const v of VEHICLES) paths.add(`/a/veh/${v.id}.webp`);
  for (const i of [...FOOD_IMG, ...PHONES.map((p) => p.id), ...ITEMS.map((i) => i.id)])
    paths.add(`/a/item/${i}.webp`);
  for (const b of BUSINESSES) paths.add(`/a/biz/${BIZ_IMAGE[b.id] ?? b.id}.webp`);
  for (const e of EVENTS) paths.add(`/a/${e.art}.webp`);
  for (const j of JOBS) paths.add(`/a/job/${j.id}.webp`);
  for (const p of PROPERTIES) paths.add(`/a/estate/${p.id}.webp`);
  for (const line of Object.values(voice)) assert.match(line.text, /[آ-ی]/);
  for (const name of ["street", "skyline", "showroom"]) paths.add(`/a/${name}.webp`);
  for (const person of PEOPLE) if (person.id === "dad") paths.add("/a/people/dad.webp");
  for (const icon of [
    "bank",
    "bell",
    "bolt",
    "book",
    "calendar",
    "cap",
    "car",
    "cash",
    "chart",
    "coin",
    "crown",
    "drop",
    "gear",
    "gift",
    "gym2",
    "heart",
    "home",
    "key",
    "lock",
    "nap",
    "people",
    "phone",
    "pin",
    "shirt",
    "shop",
    "smile",
    "store",
    "ticket",
    "tools",
    "wallet",
    "wheel",
    "work",
  ])
    paths.add(`/a/icon/${icon}.webp`);
  paths.add("/a/paint.svg");
  paths.add("/a/item/meal.webp");
  paths.add("/fonts/Vazirmatn.woff2");
  const missing = [...paths].filter((p) => !existsSync(`${process.cwd()}/public${p}`));
  assert.deepEqual(missing, []);
  assert.match(readFileSync(`${process.cwd()}/public/manifest.webmanifest`, "utf8"), /icon-512/);
});

test("practice: passive time and taps share one progress bar, including after reload", () => {
  const initial = newGame(0, 7);
  initial.level = 3;
  const tap = { t: "practice", id: "english" } as const;
  assert.equal(act(initial, tap).ok, false);
  const enrolled = act(initial, { t: "train", id: "english" }).state;
  assert.equal(act(enrolled, tap).ok, false);
  assert.equal(tickDay(enrolled).training[0].progress, 0);
  assert.equal(applyOffline(enrolled, 14 * OFFLINE_DAY_MS).state.training[0].progress, 0);
  const passed = step(enrolled, { t: "challenge", id: "english", serial: 0, level: 0, score: 20 });
  let s = tickDay(passed);
  const passive = s.training[0].progress;
  assert.ok(passive > 0);
  assert.equal(act({ ...s, hospital: 1 }, tap).ok, false);
  const afterTap = act(s, tap).state;
  assert.equal(s.training[0].progress, passive);
  assert.equal(afterTap.training[0].progress, passive + 1 / tapsPerLevel(1));
  s = parseSave(JSON.stringify(afterTap))!;
  for (let i = 1; i < Math.ceil((1 - passive) * tapsPerLevel(1)); i++) s = act(s, tap).state;
  assert.equal(s.skills.english, 2);
  assert.equal(s.training[0].progress, 0);
  const balance = s.money;
  for (let level = 2; level < SKILLS.english.max; level++) {
    assert.ok(tapsPerLevel(level) > tapsPerLevel(level - 1));
    for (let i = 1; i < tapsPerLevel(level); i++) s = act(s, tap).state;
    assert.equal(s.skills.english, level);
    s = act(s, tap).state;
    assert.equal(s.skills.english, level + 1);
  }
  assert.equal(s.training.length, 0);
  assert.equal(act(s, tap).ok, false);
  assert.equal(s.money, balance);
});

test("career: every ordinary job can be found, with only the next step visible", () => {
  const seen = new Set(["porter"]);
  for (const id of seen)
    for (const job of nextJobs(id)) {
      assert.ok(job && !job.invitation);
      seen.add(job.id);
    }
  assert.deepEqual(seen, new Set(JOBS.filter((j) => !j.invitation).map((j) => j.id)));
  const s = act(newGame(0, 5), { t: "job", id: "porter" }).state;
  assert.deepEqual(
    JOBS.filter((j) => discovered(s, j)).map((j) => j.id),
    ["porter", "cleaner", "warehouse", "apprentice"],
  );
  const changed = act(s, { t: "job", id: "apprentice" }).state;
  assert.ok(discovered(changed, JOBS.find((j) => j.id === "repair")!));
  const old = JSON.parse(JSON.stringify(changed));
  for (const k of [
    "reputation",
    "conditioning",
    "invitations",
    "eventSeconds",
    "streetTurn",
    "garage",
    "ledger",
    "offlineCarry",
    "careerHistory",
  ])
    delete old[k];
  old.jobMonths.porter = 6;
  const migrated = parseSave(JSON.stringify(old))!;
  assert.deepEqual(migrated.careerHistory, ["porter", "apprentice"]);
  assert.deepEqual(migrated.invitations, []);
  assert.equal(migrated.conditioning, 0);
  assert.equal(migrated.reputation, 0);
  assert.ok(migrated.eventSeconds >= 300);
});

test("street: a choice can open a job, an event cannot be paid twice", () => {
  let s = newGame(0, 42);
  s.tutorial = -1;
  s.eventSeconds = 1;
  s = tickDay(s);
  assert.equal(s.pendingEvent, "cafeShift");
  assert.equal(tickDay(s), s);
  const apply = { t: "job", id: "barista" } as const;
  assert.equal(act(s, apply).ok, false);
  const declined = act(s, { t: "event", choice: 2 }).state;
  assert.deepEqual(declined.invitations, []);
  assert.equal(act(declined, apply).ok, false);
  const result = act(s, { t: "event", choice: 0 }).state;
  const saved = parseSave(JSON.stringify(result))!;
  assert.equal(saved.money, s.money + 1);
  assert.equal(saved.reputation, 3);
  assert.deepEqual(saved.invitations, ["barista"]);
  assert.equal(act(saved, { t: "event", choice: 0 }).state, saved);
  assert.equal(act(saved, apply).ok, true);
  const offers = new Set<string>();
  for (const story of streetEvents) {
    for (const [choice] of story.choices.entries()) {
      const qualified = { ...newGame(0, 9), pendingEvent: story.id, conditioning: 50 };
      qualified.skills.mechanics = 1;
      for (const id of act(qualified, { t: "event", choice }).state.invitations) offers.add(id);
    }
  }
  assert.deepEqual(offers, new Set(JOBS.filter((j) => j.invitation).map((j) => j.id)));
});

test("street: training and food change the outcome of the same confrontation", () => {
  const poor = newGame(0, 4);
  const trained = act(poor, { t: "hobby", id: "club" }).state;
  const fed = act(trained, { t: "food", i: 2 }).state;
  for (let d = 0; d < 18; d++) {
    trainBody(trained);
    trainBody(fed);
  }
  assert.ok(strength(trained) > strength(poor));
  assert.ok(strength(trained) < 60 && strength(fed) >= 60);
  const clash = (s: typeof fed) => act({ ...s, pendingEvent: "alley" }, { t: "event", choice: 0 }).state;
  assert.ok(clash(trained).stats.health < trained.stats.health);
  assert.equal(clash(fed).stats.health, fed.stats.health);
  assert.equal(clash(fed).reputation, 6);
  assert.equal(parseSave(JSON.stringify(fed))!.conditioning, fed.conditioning);
});

test("payroll: one exact settlement on the first of each Persian month including leap Esfand", () => {
  for (const [year, month, days] of [
    [1405, 0, 31],
    [1405, 6, 30],
    [1405, 11, 29],
    [1403, 11, 30],
  ]) {
    assert.equal(monthLength(month, year), days);
    let s = newGame(0, 123);
    Object.assign(s, { year, month, day: 1, job: "porter" });
    const old = s.money;
    for (let d = 0; d < days; d++) {
      assert.equal(s.money, old);
      assert.equal(s.statement, null);
      s = tickDay(s);
    }
    assert.equal(s.day, 1);
    assert.equal(s.month, (month + 1) % 12);
    assert.equal(s.statement?.wages, 11);
    assert.equal(s.statement?.costs, 4);
    assert.equal(s.money, old + 7);
    assert.equal(tickDay(parseSave(JSON.stringify(s))!).money, s.money);
  }
});

test("payroll: changing jobs and expenses mid-month never reprices earlier days", () => {
  let s = newGame(0, 1);
  for (let i = 0; i < 15; i++) s = tickDay(s);
  s = step(s, { t: "job", id: "porter" });
  s = step(s, { t: "food", i: 1 });
  assert.equal(expectedPay(s), 0.5);
  for (let i = 0; i < 15; i++) s = tickDay(s);
  assert.equal(s.money, 4.5);
  assert.equal(s.statement?.wages, 5.5);
  assert.equal(s.statement?.costs, 5);
});

test("offline: no instant rewards, carry partial days, pay debit and credit just once", () => {
  let s = newGame(5000, 44);
  s.job = "porter";
  let r = applyOffline(s, 35000);
  assert.equal(r.report, null);
  assert.equal(r.state.money, s.money);
  s = applyOffline(r.state, 5000 + OFFLINE_DAY_MS).state;
  assert.equal(s.totalDays, 1);
  assert.equal(s.offlineCarry, 0);
  assert.equal(s.money, 4);
  for (let i = 0; i < 27; i++) s = tickDay(s);
  const due = s.lastSeen + 2 * OFFLINE_DAY_MS;
  const paid = applyOffline(s, due);
  assert.equal(paid.state.day, 1);
  assert.equal(paid.state.money, 11);
  assert.equal(paid.report?.money, 7);
  assert.deepEqual(paid.state.statement, tickDay(tickDay(s)).statement);
  assert.equal(applyOffline(parseSave(JSON.stringify(paid.state))!, due).report, null);
  const debit = newGame(0, 7);
  debit.loan = { id: "small", installment: 2, left: 10 };
  for (let i = 0; i < 29; i++) Object.assign(debit, tickDay(debit));
  const owing = applyOffline(debit, OFFLINE_DAY_MS);
  assert.equal(owing.report?.money, -6);
  assert.equal(owing.state.money, -2);
  assert.equal(owing.state.debtMonths, 1);
  assert.equal(owing.state.loan?.left, 8);
});

test("finance: mixed income, progressive tax, unpaid tills, hospital and offline share one calculation", () => {
  let s = newGame(0, 6);
  s.job = "director";
  s.deposit = 500;
  s.properties = { flat: 2 };
  s.businesses = {
    grocery: { level: 2, till: 0, manager: true, closedDays: 0 },
    cafe: { level: 2, till: 0, manager: false, closedDays: 0 },
  };
  s.hospital = 3;
  const b = budget(s);
  assert.ok(b.taxRate > 0);
  let expected = 0;
  for (let i = 0; i < 29; i++) {
    expected += budget(s).net / 30;
    s = tickDay(s);
  }
  expected += budget(s).net / 30;
  const offline = applyOffline(s, OFFLINE_DAY_MS).state;
  const online = tickDay(s);
  assert.ok(Math.abs(online.money - 4 - expected) < 0.000002);
  assert.equal(offline.money, online.money);
  assert.equal(online.statement?.wages, 288);
  assert.equal(offline.businesses.cafe.till, online.businesses.cafe.till);
});

test("clock: foreground events are spaced by 5–10 minutes at either speed, absence never consumes cooldown", () => {
  for (const speed of [1, 3]) {
    let s = newGame(0, 8);
    s.tutorial = -1;
    let elapsed = 0;
    let count = 0;
    const recent: string[] = [];
    while (count < 5) {
      s.money = 1000;
      s.stats = { satiety: 66, health: 66, energy: 66, mood: 66, hygiene: 66, social: 66 };
      const dt = 2 / speed;
      elapsed += dt;
      s = tickDay(s, dt);
      assert.ok(elapsed <= 600.00001);
      if (!s.pendingEvent) continue;
      assert.ok(elapsed >= 299.999);
      assert.ok(!recent.includes(s.pendingEvent));
      recent.push(s.pendingEvent);
      count++;
      elapsed = 0;
      s = step(s, { t: "event", choice: 0 });
      const away = applyOffline(s, s.lastSeen + OFFLINE_DAY_MS * 3).state;
      assert.equal(away.eventSeconds, s.eventSeconds);
      s = away;
    }
  }
});

test("garage: ads persist, customers differ, age and damage decrease value, stale offers cannot pay", () => {
  let s = newGame(0, 100);
  s.level = 5;
  s.money = 3000;
  s = step(s, { t: "vehicle", id: "sedan" });
  const v = vehicleById("sedan")!;
  const fresh = vehicleInfo(s, v);
  assert.equal(fresh.condition, 100);
  s = step(s, { t: "advertise", id: "sedan" });
  assert.equal(act(s, { t: "sellVehicle", id: "sedan", token: 1 }).ok, false);
  for (let i = 0; i < 14; i++) s = tickDay(s);
  s = parseSave(JSON.stringify(s))!;
  const bids = s.garage.sedan.listing!.bids;
  assert.equal(bids.length, 3);
  assert.equal(new Set(bids.map((b) => b.buyer)).size, 3);
  assert.equal(new Set(bids.map((b) => b.amount)).size, 3);
  assert.ok(bids.every((b) => b.amount < v.price));
  assert.ok(vehicleInfo({ ...s, totalDays: 365 }, v).value < fresh.value);
  const hit = step({ ...s, pendingEvent: "crash" }, { t: "event", choice: 1 });
  assert.ok(vehicleInfo(hit, v).condition < fresh.condition);
  assert.equal(hit.garage.sedan.listing!.bids.length, 0);
  s = step(s, { t: "rejectBid", id: "sedan", token: bids[0].token });
  assert.equal(act(s, { t: "sellVehicle", id: "sedan", token: bids[0].token }).ok, false);
  const accept = { t: "sellVehicle", id: "sedan", token: bids[2].token } as const;
  const sold = step(s, accept);
  assert.equal(sold.money, s.money + bids[2].amount);
  assert.deepEqual(sold.vehicles, []);
  assert.equal(act(sold, accept).ok, false);
  assert.equal(act(step(sold, { t: "vehicle", id: "sedan" }), accept).ok, false);
});

test("career: a costly bike cannot substitute for a sedan and the housing gate is explicit", () => {
  const j = JOBS.find((j) => j.id === "architect")!;
  const s = newGame(0, 1);
  s.vehicles = ["touring"];
  assert.ok(!meetsVehicle(j, s.vehicles));
  assert.ok(jobReqs(s, j).some((r) => r.go[1] === "home" && !r.ok));
  s.home = 2;
  s.vehicles = ["sedan"];
  assert.ok(
    jobReqs(s, j)
      .filter((r) => ["home", "vehicle"].includes(r.go[1]))
      .every((r) => r.ok),
  );
  assert.ok(meetsVehicle(JOBS.find((j) => j.id === "courier")!, ["moped"]));
  assert.equal(act({ ...s, home: 1 }, { t: "job", id: j.id }).ok, false);
});

test("reactions: winning, helping and losing have distinct poses", () => {
  const s = newGame(0, 9);
  const win = step({ ...s, conditioning: 50, pendingEvent: "alley" }, { t: "event", choice: 0 });
  const help = step({ ...s, pendingEvent: "broken" }, { t: "event", choice: 1 });
  const lose = step({ ...s, pendingEvent: "alley" }, { t: "event", choice: 0 });
  assert.deepEqual(
    [win, help, lose].map((x) => characterView(x).pose),
    ["proud", "kind", "sad"],
  );
});

test("previous customized saves retain progress with the fixed protagonist", () => {
  const save = {
    ...newGame(0, 13),
    name: "old",
    gender: "f",
    hair: 3,
    skin: 2,
    people: { mom: 5, maryam: 7 },
    lastContact: { maryam: 12 },
    sharedSince: undefined,
    married: 10,
    money: 89,
    outfit: "rich",
    children: [400],
    totalDays: 600,
  };
  const player = parseSave(JSON.stringify(save))!;
  assert.equal(player.name, "کاوه");
  assert.deepEqual(player.people, { uncle: 5, brother: 7 });
  assert.equal(player.lastContact.brother, 12);
  assert.equal(player.sharedSince, 10);
  assert.equal(player.outfit, "rich");
  assert.equal(player.money, 89);
  assert.deepEqual(player.children, [400]);
  for (const id of ["gender", "hair", "skin", "married"]) assert.ok(!(id in player));
  assert.deepEqual(parseSave(JSON.stringify(player)), player);
});

test("first home resumes once and old story saves retain progress without any scenes", () => {
  const s = newGame(0, 13);
  s.firstHome = 0;
  const next = act(s, { t: "firstHome", from: 0 }).state;
  const saved = parseSave(JSON.stringify(next))!;
  assert.equal(saved.firstHome, 1);
  assert.equal(act(saved, { t: "firstHome", from: 0 }).ok, false);
  assert.equal(applyOffline(saved, 100000000).state.totalDays, 0);
  const end = act(saved, { t: "firstHome", from: 1 }).state;
  assert.equal(end.firstHome, null);
  assert.equal(end.tutorial, 0);
  assert.equal(end.money, s.money);
  const old = parseSave(
    JSON.stringify({ ...s, firstHome: undefined, money: 72, story: { intro: 0, log: [], active: null } }),
  )!;
  assert.equal(old.firstHome, null);
  assert.equal(old.money, 72);
  assert.ok(!("story" in old));
});

test("onboarding: direct actions, phone, career and store share the same unlocks", () => {
  const initial = newGame(0, 42);
  assert.equal(goalsFor(initial).next?.id, "job");
  assert.ok(!goalsFor(initial).list.some((g) => g.id === "invest" || g.id === "car"));
  for (const [at, key, a] of [
    [3, "learn", { t: "train", id: "english" }],
    [3, "vehicle", { t: "vehicle", id: "moped" }],
    [3, "people", { t: "person", id: "uncle" }],
    [5, "car", { t: "vehicle", id: "classic" }],
    [5, "car", { t: "rent", i: 2 }],
    [8, "biz", { t: "bizBuy", id: "grocery" }],
    [12, "bank", { t: "deposit", amount: 10 }],
    [12, "estate", { t: "buyHome", i: 2 }],
    [15, "management", { t: "bizManager", id: "grocery" }],
    [15, "management", { t: "bizUp", id: "grocery" }],
  ] as const) {
    const before = { ...initial, money: 5000, level: at - 1 };
    if (at === 15)
      before.businesses = {
        grocery: step({ ...before, level: 15 }, { t: "bizBuy", id: "grocery" }).businesses.grocery,
      };
    assert.equal(available(before, key), false);
    const denied = act(before, a);
    assert.equal(denied.ok, false, key);
    assert.equal(denied.state, before);
    const after = { ...before, level: at };
    assert.equal(available(after, key), true);
    const accepted = act(after, a);
    assert.ok(accepted.ok, key + " " + accepted.msg);
  }
});

test("goals: optional, earned even when skipped, survive spending and pay only once", () => {
  let s = step(newGame(0, 2), { t: "job", id: "porter" });
  assert.equal(s.level, 3);
  assert.equal(goalsFor(s).ready?.id, "job");
  assert.equal(goalsFor(s).next?.id, "gig");
  s = step(s, { t: "job", id: null });
  s = step(s, { t: "gig" });
  s = parseSave(JSON.stringify(s))!;
  assert.deepEqual(s.earned, ["job", "gig"]);
  const cash = s.money;
  s = step(s, { t: "claim", id: "job" });
  assert.equal(s.money, cash + 2);
  assert.equal(act(s, { t: "claim", id: "job" }).ok, false);
  assert.equal(act(s, { t: "claim", id: "bad-id" }).ok, false);
  assert.equal(s.level, 3);
  assert.equal(goalsFor(s).ready?.id, "gig");
  const old = JSON.parse(JSON.stringify(s));
  delete old.earned;
  delete old.level;
  const migrated = parseSave(JSON.stringify(old))!;
  assert.equal(migrated.level, MAX_LEVEL);
  assert.equal(migrated.money, s.money);
  assert.equal(act(migrated, { t: "claim", id: "job" }).ok, false);
  assert.equal(parseSave(JSON.stringify(newGame(0, 1)))!.level, 1);
});

test("progress: first payroll works offline, skill taps cannot farm levels, spending is permanent progress", () => {
  let s = step(newGame(0, 4), { t: "job", id: "porter" });
  for (let i = 0; i < 20; i++) s = step(s, { t: "train", id: "english" });
  assert.equal(s.level, 3);
  for (let i = 0; i < 29; i++) s = day(s);
  assert.equal(s.level, 3);
  const offline = applyOffline(s, OFFLINE_DAY_MS);
  assert.equal(offline.state.level, 5);
  assert.equal(offline.report?.previousLevel, 3);
  assert.equal(offline.state.money, day(s).money);
  assert.equal(offline.state.earned.filter((id) => id === "salary").length, 1);
  const rich = parseSave(JSON.stringify({ ...s, money: 70 }))!;
  assert.equal(rich.level, 8);
  const spent = step(rich, { t: "vehicle", id: "motor" });
  assert.ok(spent.money < 10);
  assert.equal(parseSave(JSON.stringify(spent))!.level, 8);
});

test("first ten minutes: several small wins, no forced goal claims, no money explosion or hidden need spiral", () => {
  for (const seed of [1, 5, 97, 131]) {
    let s = newGame(0, seed);
    s.tutorial = -1;
    s = step(s, { t: "job", id: "porter" });
    s = step(s, { t: "gig" });
    s = step(s, { t: "train", id: "english" });
    s = step(s, { t: "challenge", id: "english", serial: 0, level: 0, score: 45 });
    let rewards = 0;
    for (let i = 0; i < 600 / SECONDS_PER_DAY; i++) {
      const { ready, next } = goalsFor(s);
      assert.ok(next);
      if (ready && seed !== 1) {
        const cash = s.money;
        s = step(s, { t: "claim", id: ready.id });
        rewards += s.money - cash;
      }
      if (s.stats.energy < 40) s = step(s, { t: "act", id: "nap" });
      if (s.stats.mood < 40) s = step(s, { t: "person", id: "uncle" });
      const prev = s.level;
      s = day(s);
      assert.ok(s.level >= prev);
      if (i === 30) assert.ok(s.claimed.length + s.earned.length >= 5);
    }
    assert.ok(s.money > 0 && s.money < 120, String(s.money));
    assert.ok(rewards < 14);
    assert.ok(s.stats.satiety >= 30 && s.stats.hygiene >= 30);
    assert.equal(s.bankruptcies, 0);
    assert.ok(s.level >= stages[3].at && s.level < MAX_LEVEL);
    assert.equal(s.claimed.length === 0, seed === 1);
  }
});

test("management: a first shop, investment property or enough savings unlock the last tier", () => {
  const s = { ...newGame(0, 7), level: 14, money: 250 };
  const owner = step(s, { t: "bizBuy", id: "grocery" });
  assert.equal(owner.level, MAX_LEVEL);
  assert.ok(act(owner, { t: "bizManager", id: "grocery" }).ok);
  assert.equal(step(owner, { t: "bizSell", id: "grocery" }).level, MAX_LEVEL);
  assert.equal(step({ ...s, money: 950 }, { t: "property", id: "land" }).level, MAX_LEVEL);
  assert.equal(parseSave(JSON.stringify({ ...s, money: 350 }))!.level, MAX_LEVEL);
});

test("mission bars use only their own timing and completed state", () => {
  let s = { ...newGame(0, 359), level: 15, day: 21, month: 6 };
  const progress = (id: string) => goalProgress(s, GOALS.find((g) => g.id === id)!);
  s = step(s, { t: "job", id: "porter" });
  assert.equal(progress("job"), 100);
  assert.equal(progress("salary"), 0);
  s = step(s, { t: "claim", id: "job" });
  assert.equal(progress("gig"), 0);
  for (let i = 0; i < 5; i++) s = day(s);
  assert.equal(progress("salary"), 50);
  s = parseSave(JSON.stringify(s))!;
  assert.equal(progress("salary"), 50);
  for (let i = 0; i < 5; i++) s = day(s);
  assert.equal(progress("salary"), 100);
  s.money = 900;
  s.skills.english = 1;
  for (const id of ["room", "rich1", "car", "motor", "skill", "needs"]) assert.equal(progress(id), 0, id);
  s.training = [{ id: "diploma", progress: 0.35 }];
  assert.equal(progress("diploma"), 35);
  s.daily.count.care = 2;
  s.daily.count.days = 15;
  const m = (id: string) => dailyProgress(s, MISSIONS.find((m) => m.id === id)!);
  assert.equal(m("care"), 0);
  assert.equal(m("days"), 25);
  s.daily.count.care = 3;
  assert.equal(m("care"), 100);
  s.daily.claimed.push("fit");
  s.stats.health = 0;
  assert.equal(m("fit"), 100);
});
test("all skill rounds credit only their active class once, even across a reload", () => {
  for (const id of Object.keys(SKILLS) as (keyof typeof SKILLS)[]) {
    const initial = step(newGame(0, 3), { t: "job", id: "porter" });
    const a = { t: "challenge", id, level: 0, serial: 0, score: 75 } as const;
    assert.equal(act(initial, a).ok, false);
    const s = step(initial, { t: "train", id });
    for (const score of [0, 101, -1, 1.1, NaN]) assert.equal(act(s, { ...a, score }).ok, false);
    const first = step(s, a);
    assert.equal(first.practiceSerial, 1);
    assert.equal(act(s, { ...a, score: 19 }).ok, false);
    assert.equal(act(s, { t: "practice", id }).ok, false);
    assert.equal(first.skills[id], 1);
    assert.equal(tickDay(s).training[0].progress, 0);
    assert.ok(tickDay(first).training[0].progress > 0);
    assert.equal(s.training[0].progress, 0);
    assert.equal(first.money, s.money);
    assert.equal(first.seed, s.seed);
    assert.equal(first.totalDays, s.totalDays);
    const restored = parseSave(JSON.stringify(first))!;
    assert.equal(act(restored, a).ok, false);
    const promoted = restored;
    assert.equal(promoted.skills[id], 1);
    assert.equal(promoted.training[0].progress, 0);
    assert.equal(act(promoted, { ...a, serial: 2 }).ok, false);
    assert.equal(act(promoted, { ...a, serial: 1, level: 1 }).ok, false);
    const old = JSON.parse(JSON.stringify(s));
    delete old.practiceSerial;
    delete old.workStartDay;
    const migrated = parseSave(JSON.stringify(old))!;
    assert.equal(migrated.practiceSerial, 0);
    assert.equal(migrated.workStartDay, 1);
    assert.deepEqual(migrated.training, s.training);
  }
});

test("album: successful actions only, stable order on the same day and across claims", () => {
  let s = newGame(0, 4);
  assert.deepEqual(s.album, []);
  assert.equal(act(s, { t: "vehicle", id: "pride" }).ok, false);
  assert.equal(s.album.length, 0);
  s = step(s, { t: "job", id: "porter" });
  s = step(s, { t: "claim", id: "job" });
  s = step(s, { t: "job", id: "apprentice" });
  assert.deepEqual(s.album, [{ id: "job", ref: "porter", generation: 1, date: "۱ مهر ۱۴۰۵" }]);
  s = { ...s, level: 15, money: 920 };
  s = step(s, { t: "vehicle", id: "motor" });
  s = step(s, { t: "vehicle", id: "pride" });
  s = step(s, { t: "bizBuy", id: "grocery" });
  s = step({ ...s, money: 1700 }, { t: "buyHome", i: 2 });
  assert.deepEqual(
    s.album.map((m) => m.ref),
    ["porter", "motor", "pride", "grocery", "yard"],
  );
  const restored = parseSave(
    JSON.stringify({ ...s, vehicles: [], album: [...s.album, null, s.album[0], { id: "bogus" }] }),
  )!;
  assert.deepEqual(restored.album, s.album);
  const next = step({ ...restored, claimed: ["sultan"] }, { t: "legacy" });
  assert.deepEqual(next.album, s.album);
  assert.equal(step(next, { t: "job", id: "porter" }).album.at(-1)?.generation, 2);
});
test("album: offline payroll records the actual pay date once, never an unpaid month", () => {
  const s = step({ ...newGame(0, 42), day: 30, totalDays: 29 }, { t: "job", id: "porter" });
  const paid = applyOffline(s, OFFLINE_DAY_MS * 3).state;
  const salary = paid.album.filter((x) => x.id === "salary");
  assert.deepEqual(salary, [{ generation: 1, id: "salary", date: "۱ آبان ۱۴۰۵", wages: paid.statement!.wages }]);
  assert.deepEqual(applyOffline(parseSave(JSON.stringify(paid))!, OFFLINE_DAY_MS * 3).state.album, paid.album);
  assert.equal(
    tickDay({ ...s, hospital: 5 }).album.some((x) => x.id === "salary"),
    false,
  );
});
test("album: recover old dated evidence across Nowruz without inventing lost dates", () => {
  const s = {
    ...newGame(0, 2),
    level: 15,
    month: 0,
    year: 1406,
    day: 2,
    totalDays: 183,
    vehicles: ["motor"],
    claimed: ["biz", "job", "motor"],
  };
  const first = monthLength(11, 1405).toLocaleString("fa-IR");
  const old = {
    ...s,
    album: undefined,
    log: [{ date: "۱ فروردین ۱۴۰۶", text: "افتتاح سوپرمارکت محله" }],
    garage: { motor: { bought: 181 } },
  };
  const restored = parseSave(JSON.stringify(old))!;
  assert.deepEqual(
    restored.album.map((m) => [m.id, m.date]),
    [
      ["job", null],
      ["motor", first + " اسفند ۱۴۰۵"],
      ["biz", "۱ فروردین ۱۴۰۶"],
    ],
  );
  assert.deepEqual(parseSave(JSON.stringify(restored))!.album, restored.album);
  assert.equal(
    parseSave(JSON.stringify({ ...old, garage: undefined }))!.album.find((x) => x.id === "motor")!.date,
    null,
  );
});
test("the four calendar seasons cover every month, including their final weeks", () => {
  const s = newGame(0);
  for (let month = 0; month < 12; month++) {
    assert.equal(
      season({ ...s, month, day: 21 }).id,
      ["spring", "summer", "autumn", "winter"][Math.floor(month / 3)],
    );
  }
});
