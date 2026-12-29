// Headless economy check: bots play the real engine. Run: npm run sim
import { DEGREES, HOMES, JOBS, PEAK_JOBS, SKILLS, type SkillId } from "../src/game/data";
import { GOALS } from "../src/game/events";
import { act, budget, jobReqs, newGame, price, salaryOf, sellPrice, tickDay, worthOf, marketStep, type Action, type GameState } from "../src/game/engine";

export function step(s: GameState, a: Action) { const r = act(s, a); return r.ok ? r.state : s; }
/** clears whatever pauses the game, then advances one day */
export function day(s: GameState): GameState {
  while (s.notices.length) s = step(s, { t: "dismiss" });
  if (s.pendingEvent) s = step(s, { t: "event", choice: 0 });
  return tickDay(s);
}

export function bot(s: GameState): GameState {
  // A simulated learner passes each beginner challenge once.
  for (const { id } of s.training) if (id in SKILLS && !s.skills[id as SkillId])
    s = step(s, { t:"challenge", id:id as SkillId, serial:s.practiceSerial, level:0, score:50 });
  for (const g of GOALS) if (!s.claimed.includes(g.id) && g.done(s)) s = step(s, { t: "claim", id: g.id });
  if (s.stats.satiety < 40) s = step(s, { t: "act", id: "meal" });
  if (s.stats.hygiene < 40) s = step(s, { t: "act", id: "bath" });
  if (s.stats.energy < 40) s = step(s, { t: "act", id: "nap" });
  if (s.stats.health < 50) s = step(s, { t: "act", id: "doctor" });
  if (s.stats.mood < 35) s = step(s, { t: "act", id: "trip" });
  // careers: earn well, but work towards a peak job first
  const open = JOBS.filter((j) => jobReqs(s, j).every((r) => r.ok) && (s.banned[j.id] ?? 0) <= s.totalDays);
  const peak = open.find((j) => PEAK_JOBS.includes(j.id));
  const best = (!s.peaked && peak) || [...open].sort((a, b) => b.salary - a.salary)[0];
  const cur = JOBS.find((j) => j.id === s.job);
  if (best && best.id !== s.job && (!cur || (!s.peaked && PEAK_JOBS.includes(best.id)) || (!PEAK_JOBS.includes(cur.id) && salaryOf(s, best) > salaryOf(s, cur) * 1.1))) s = step(s, { t: "job", id: best.id });
  s = step(s, { t: "collect" });
  const net = budget(s).net;
  const income = budget(s).totalIn / s.priceIndex;
  const food = income > 500 ? 4 : income > 120 ? 3 : income > 40 ? 2 : income > 18 ? 1 : 0;
  if (food !== s.food) s = step(s, { t: "food", i: food });
  const home = income > 400 ? 5 : income > 170 ? 4 : income > 80 ? 3 : income > 40 ? 2 : income > 18 ? 1 : 0;
  if (home > s.home && s.money > price(s, HOMES[home].deposit) + 10) s = step(s, { t: "rent", i: home });
  if (!s.hobbies.includes("walk")) s = step(s, { t: "hobby", id: "walk" });
  if (s.money > 15 * s.priceIndex && net > 3) {
    const want: [SkillId | keyof typeof DEGREES, number][] = [["sales", 3], ["driving", 2], ["diploma", 1], ["computer", 4], ["programming", 6], ["english", 4], ["management", 8], ["negotiation", 5], ["bachelor", 1], ["medical", 1], ["english", 4], ["mechanics", 3], ["driving", 3], ["investing", 4]];
    for (const [id, lvl] of want) {
      if (s.training.length >= (s.phone >= 2 ? 2 : 1)) break;
      const have = id in DEGREES ? (s.degrees.includes(id as keyof typeof DEGREES) ? 1 : 0) : s.skills[id as SkillId];
      if (have < Math.min(lvl, id in SKILLS ? SKILLS[id as SkillId].max : 1) && !s.training.some((t) => t.id === id)) s = step(s, { t: "train", id });
    }
  }
  const spare = (cost: number) => s.money > price(s, cost) + 10 * s.priceIndex;
  for (const [id, cost] of [["mid", 12], ["office", 22], ["rich", 110]] as const) if (!s.outfits.includes(id) && spare(cost)) s = step(s, { t: "outfit", id });
  if (s.degrees.includes("medical") && !s.peaked) { /* keep the white coat until hired */ }
  else if (s.outfits.includes("rich") && s.outfit !== "rich") s = step(s, { t: "outfit", id: "rich" });
  else if (s.outfits.includes("office") && !s.outfits.includes("rich") && s.outfit !== "office") s = step(s, { t: "outfit", id: "office" });
  if (s.phone < 2 && spare(28)) s = step(s, { t: "phone", level: 2 });
  if (s.phone === 2 && s.money > price(s, 600)) s = step(s, { t: "phone", level: 3 });
  for (const [id, cost] of [["fridge", 45], ["bed", 22], ["books", 6], ["laptop", 55]] as const) if (!s.items.includes(id) && spare(cost)) s = step(s, { t: "item", id });
  if (!s.vehicles.includes("motor") && spare(65)) s = step(s, { t: "vehicle", id: "motor" });
  if (s.money > price(s, 600) && !s.vehicles.includes("pride")) s = step(s, { t: "vehicle", id: "pride" });
  if (s.money > price(s, 2500) && !s.vehicles.includes("sedan")) s = step(s, { t: "vehicle", id: "sedan" });
  if (s.degrees.includes("medical") && !s.peaked && s.job !== "doctor" && (s.outfits.includes("doctor") || spare(30))) s = step(s, { t: "outfit", id: "doctor" });
  // family
  if (s.sharedSince === null) { if ((s.people.brother ?? 0) < 6 && s.home >= 1 && spare(10)) s = step(s, { t: "person", id: "brother" }); s = step(s, { t: "moveIn" }); }
  else { if (s.totalDays - (s.lastContact.brother ?? 0) > 45) s = step(s, { t: "person", id: "brother" }); if (s.money > price(s, 200)) s = step(s, { t: "child" }); }
  // businesses
  for (const id of ["grocery", "cafe", "online", "garage", "restaurant", "transport", "software", "realestate", "factory", "holding"]) {
    if (!s.businesses[id]) s = step(s, { t: "bizBuy", id });
    const b = s.businesses[id];
    if (b && !b.manager) s = step(s, { t: "bizManager", id });
    if (b && b.level < 3 && s.money > price(s, 1500)) s = step(s, { t: "bizUp", id });
  }
  if (s.money > price(s, 3000) && !(s.properties.land > 0)) s = step(s, { t: "property", id: "land" });
  if (s.deposit === 0 && s.money > price(s, 800)) s = step(s, { t: "deposit", amount: price(s, 100) });
  if (s.money > price(s, 9000) && !s.vehicles.includes("sport")) s = step(s, { t: "vehicle", id: "sport" });
  if (!s.ownedHomes.length && s.money > price(s, 6000)) s = step(s, { t: "buyHome", i: 3 });
  if (!s.ownedHomes.some((h) => h >= 6) && s.money > price(s, 20000)) s = step(s, { t: "buyHome", i: 6 });
  return s;
}

export function play(seed: number, years = 20) {
  let s = newGame(0, seed); s.tutorial = -1;
  const reached: Record<string, number> = {};
  let min = Infinity;
  for (let d = 0; d < 365 * years; d++) {
    s = day(bot(s));
    min = Math.min(min, s.money);
    for (const id of s.claimed) reached[id] ??= d;
    if (reached.sultan !== undefined) break;
  }
  return { s, reached, min };
}
/** takes a porter job and then never does anything else */
export function neglect(seed: number, days = 730) {
  let s = newGame(0, seed); s.tutorial = -1;
  s = step(s, { t: "job", id: "porter" });
  for (let d = 0; d < days; d++) s = day(s);
  return s;
}
export function idle(seed: number, days = 365 * 3) {
  let s = newGame(0, seed); s.tutorial = -1;
  for (let d = 0; d < days; d++) s = day(s);
  return s;
}
/** ten years of monthly prices: final value of one buy-and-hold round trip per asset */
export function marketOutcomes(runs = 400) {
  const out: Record<string, number[]> = { gold: [], fund: [], startup: [] };
  for (let r = 0; r < runs; r++) {
    const s = newGame(0, 1000 + r * 7919);
    const start = { ...s.prices };
    for (let m = 0; m < 120; m++) marketStep(s);
    for (const id of Object.keys(out)) out[id].push(sellPrice(s, id) / (start[id] * 1.02));
  }
  return out;
}

if (require.main === module) {
  for (const seed of [11, 222, 3333]) {
    const { s, reached, min } = play(seed);
    console.log(`seed ${seed}: bankrupt=${s.bankruptcies} hosp=${s.hospitalizations} fired=${s.fired} min=${min.toFixed(1)} money=${s.money.toFixed(0)} worth=${worthOf(s).toFixed(0)} job=${s.job} kids=${s.children.length} end=${(s.totalDays / 365).toFixed(1)}y`);
    console.log(Object.entries(reached).map(([k, d]) => `${k}@${(d / 365).toFixed(1)}y`).join("  "));
  }
  for (const seed of [1, 2, 3]) {
    const n = neglect(seed);
    console.log(`neglect 2y seed ${seed}: money=${n.money.toFixed(1)} job=${n.job} fired=${n.fired} hospital=${n.hospitalizations} bankrupt=${n.bankruptcies}`);
  }
  console.log(`idle 3y: bankruptcies=${idle(5).bankruptcies}`);
  for (const [id, v] of Object.entries(marketOutcomes())) {
    v.sort((a, b) => a - b);
    console.log(`${id} 10y: median x${v[v.length >> 1].toFixed(2)} losing runs ${(100 * v.filter((x) => x < 1).length / v.length).toFixed(0)}%`);
  }
}
