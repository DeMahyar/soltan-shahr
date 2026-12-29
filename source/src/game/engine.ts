// Pure, deterministic-friendly game rules. No DOM or React here so it can be simulated headless.
import {
  ACTIONS,
  ASSETS,
  CHILD_COST,
  PEAK_BIZ_BONUS,
  PEAK_JOBS,
  HOUSEMATE_COST,
  TAX_BRACKETS,
  BASE_DECAY,
  BUSINESSES,
  DEGREES,
  FOODS,
  HOBBIES,
  HOMES,
  ITEMS,
  JOBS,
  LOANS,
  OUTFITS,
  PATHS,
  PEOPLE,
  PHONES,
  PROPERTIES,
  SKILLS,
  VEHICLES,
  type DegreeId,
  type Fx,
  type Job,
  type PathId,
  type SkillId,
  type Stat,
  type Stats,
} from "./data";
import {
  freshRecord,
  meetsVehicle,
  updateListings,
  vehicleById,
  type VehicleRecord,
  type VehicleAction,
} from "./garage";
import { trainBody } from "./street";
import { remember, type Memory } from "./album";
import { requiredLevel, recordProgress, visibleGoal, finished } from "./progression";
import { EVENTS, GOALS } from "./events";
import {
  checkNeeds,
  familyAct,
  missionTick,
  monthlyFamily,
  newDaily,
  retire,
  type Daily,
  type FamilyAction,
  type Notice,
} from "./life";

export const SECONDS_PER_DAY = 2;
export const OFFLINE_DAY_MS = 30 * 60 * 1000;
export const OFFLINE_MAX_DAYS = 14;
export const MIN_EVENT_SECONDS = 300;
export const MAX_EVENT_SECONDS = 600;
type Ledger = { income: number; costs: number; wages: number };
export type Statement = Ledger & { net: number; day: number };
const emptyLedger = (): Ledger => ({ income: 0, costs: 0, wages: 0 });
export const MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];
// Use the Persian calendar for Esfand, including leap years.
const faDay = new Intl.DateTimeFormat("en-u-ca-persian-nu-latn", { day: "numeric", timeZone: "UTC" });
const farvardin = (y: number) => {
  const march = Date.UTC(y + 621, 2, 22);
  return march - (Number(faDay.format(march)) - 1) * 86400000;
};
const esfand = new Map<number, number>();
export function monthLength(m: number, year: number) {
  if (m < 11) return m < 6 ? 31 : 30;
  if (!esfand.has(year)) esfand.set(year, (farvardin(year + 1) - farvardin(year)) / 86400000 - 336);
  return esfand.get(year)!;
}
export const daysToPayday = (s: GameState) => monthLength(s.month, s.year) - s.day + 1;
export const nextPayday = (s: GameState) => MONTHS[(s.month + 1) % 12];

export interface Business {
  level: number;
  manager: boolean;
  till: number;
  closedDays: number;
}
export interface LogEntry {
  date: string;
  text: string;
}
export interface GameState {
  firstHome: 0 | 1 | null;
  v: 2;
  conditioning: number;
  reputation: number;
  streetTurn: number;
  garage: Record<string, VehicleRecord>;
  bidSerial: number;
  ledger: Ledger;
  statement: Statement | null;
  offlineCarry: number;
  propertyAccrual: number;
  eventSeconds: number;
  eventCount: number;
  invitations: string[];
  careerHistory: string[];
  name: "کاوه";
  /** consecutive-ish days spent at work with a critical need */
  strikes: number;
  warned: boolean;
  hospital: number;
  hospitalizations: number;
  fired: number;
  banned: Record<string, number>;
  sharedSince: number | null;
  children: number[];
  lastContact: Record<string, number>;
  daily: Daily;
  album: Memory[];
  generation: number;
  peaked: boolean;
  notices: Notice[];
  recovering: boolean;
  money: number;
  day: number;
  month: number;
  year: number;
  totalDays: number;
  stats: Stats;
  job: string | null;
  overtime: boolean;
  raise: number;
  jobMonths: Record<string, number>;
  pathMonths: Record<PathId, number>;
  skills: Record<SkillId, number>;
  degrees: DegreeId[];
  training: { id: string; progress: number }[];
  food: number;
  home: number;
  homeOwned: boolean;
  ownedHomes: number[];
  vehicles: string[];
  outfit: string;
  outfits: string[];
  phone: number;
  items: string[];
  hobbies: string[];
  people: Record<string, number>;
  cooldowns: Record<string, number>;
  businesses: Record<string, Business>;
  deposit: number;
  holdings: Record<string, { units: number; cost: number }>;
  prices: Record<string, number>;
  properties: Record<string, number>;
  loan: { id: string; left: number; installment: number; credit?: number } | null;
  priceIndex: number;
  debtMonths: number;
  bankruptcies: number;
  pendingEvent: string | null;
  lastEvents: string[];
  reaction: { pose: "celebrate" | "happy" | "sad" | "think" | "angry" | "kind" | "proud"; until: number } | null;
  level: number;
  workStartDay: number;
  practiceSerial: number;
  earned: string[];
  claimed: string[];
  log: LogEntry[];
  unread: number;
  tutorial: number;
  seed: number;
  lastSeen: number;
  /** offline days still claimable; refilled only by active play, so clock tricks stay bounded */
  offlineBank?: number;
}

export function newGame(now: number, seed = Math.floor(Math.random() * 1e9)): GameState {
  return {
    v: 2,
    firstHome: null,
    name: "کاوه",
    conditioning: 0,
    reputation: 0,
    streetTurn: 0,
    garage: {},
    bidSerial: 0,
    ledger: emptyLedger(),
    statement: null,
    offlineCarry: 0,
    propertyAccrual: 0,
    eventSeconds: 345,
    eventCount: 0,
    invitations: [],
    careerHistory: [],
    strikes: 0,
    warned: false,
    hospital: 0,
    hospitalizations: 0,
    fired: 0,
    banned: {},
    sharedSince: null,
    children: [],
    lastContact: {},
    daily: newDaily(),
    album: [],
    generation: 1,
    peaked: false,
    notices: [],
    recovering: false,
    money: 4,
    day: 1,
    month: 6,
    year: 1405,
    totalDays: 0,
    stats: { satiety: 70, energy: 80, health: 75, mood: 55, hygiene: 60, social: 55 },
    job: null,
    overtime: false,
    raise: 0,
    jobMonths: {},
    pathMonths: { service: 0, transport: 0, tech: 0, office: 0, expert: 0 },
    skills: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, 0])) as Record<SkillId, number>,
    degrees: [],
    training: [],
    food: 0,
    home: 0,
    homeOwned: false,
    ownedHomes: [],
    vehicles: [],
    outfit: "poor",
    outfits: ["poor"],
    phone: 1,
    items: [],
    hobbies: [],
    people: {},
    cooldowns: {},
    businesses: {},
    deposit: 0,
    holdings: {},
    prices: Object.fromEntries(ASSETS.map((a) => [a.id, a.base])),
    properties: {},
    loan: null,
    priceIndex: 1,
    debtMonths: 0,
    bankruptcies: 0,
    pendingEvent: null,
    lastEvents: [],
    reaction: null,
    level: 1,
    workStartDay: 1,
    practiceSerial: 0,
    earned: [],
    claimed: [],
    log: [{ date: "۱ مهر ۱۴۰۵", text: "خوش اومدی به سلطان شهر! فعلاً توی این خونهٔ کلنگی زندگی می‌کنی." }],
    unread: 1,
    tutorial: 0,
    seed,
    lastSeen: now,
    offlineBank: OFFLINE_MAX_DAYS,
  };
}

export function rand(s: GameState) {
  s.seed = (s.seed * 48271) % 2147483647 || 1;
  return s.seed / 2147483647;
}
const clamp = (n: number) => Math.max(0, Math.min(100, n));
export const addFx = (s: GameState, fx: Fx) => {
  for (const [k, v] of Object.entries(fx)) s.stats[k as Stat] = clamp(s.stats[k as Stat] + (v as number));
};
export const dateText = (s: GameState) =>
  `${s.day.toLocaleString("fa-IR")} ${MONTHS[s.month]} ${s.year.toLocaleString("fa-IR", { useGrouping: false })}`;
export function note(s: GameState, text: string) {
  s.log = [{ date: dateText(s), text }, ...s.log].slice(0, 40);
  s.unread++;
}
export const price = (s: GameState, base: number) => Math.round(base * s.priceIndex * 10) / 10;
export const jobById = (id: string | null) => JOBS.find((j) => j.id === id) ?? null;
export const vehicleLevel = (s: GameState) =>
  Math.max(0, ...s.vehicles.map((id) => VEHICLES.find((v) => v.id === id)?.level ?? 0));
export const age = (s: GameState) => 19 + Math.floor(s.totalDays / 365);

export const CRITICAL = 10;
export const criticalNeeds = (s: GameState) =>
  (["satiety", "energy", "health", "hygiene"] as const).filter((k) => s.stats[k] < CRITICAL);
/** 0.2 – 1.15: how well the character currently works and learns. A need near zero halves it. */
export function performance(s: GameState) {
  const { energy, health, mood, satiety, hygiene } = s.stats;
  let p = 1;
  if (energy < 30) p -= 0.2;
  if (health < 40) p -= 0.2;
  if (mood < 30) p -= 0.15;
  if (satiety < 30) p -= 0.15;
  if (hygiene < 25) p -= 0.1;
  if (energy > 70 && mood > 70 && health > 70) p += 0.15;
  if (criticalNeeds(s).length) p *= 0.5;
  return Math.max(0.2, p);
}
/** permanent bonus carried over from earlier generations */
export const legacyBonus = (s: GameState) => 1 + 0.15 * (s.generation - 1);
export const worthOf = (s: GameState) =>
  s.money +
  s.deposit +
  Object.entries(s.holdings).reduce((a, [k, h]) => a + h.units * s.prices[k], 0) +
  PROPERTIES.reduce((a, p) => a + (s.properties[p.id] ?? 0) * price(s, p.price), 0) +
  s.ownedHomes.reduce((a, i) => a + price(s, HOMES[i].buy), 0) -
  (s.loan?.left ?? 0);
export function taxOn(s: GameState, income: number) {
  const real = income / s.priceIndex;
  let tax = 0;
  TAX_BRACKETS.forEach(([from, rate], i) => {
    const to = TAX_BRACKETS[i + 1]?.[0] ?? Infinity;
    if (real > from) tax += (Math.min(real, to) - from) * rate;
  });
  return tax * s.priceIndex;
}

export function salaryOf(s: GameState, job: Job) {
  const seniority = 1 + Math.min(0.3, (s.jobMonths[job.id] ?? 0) * 0.015);
  return job.salary * s.priceIndex * seniority * (1 + s.raise) * legacyBonus(s);
}

export const bizIncome = (s: GameState, id: string) => {
  const b = s.businesses[id],
    d = BUSINESSES.find((x) => x.id === id)!;
  const mult = 1 + 0.5 * (b.level - 1);
  const skill =
    1 +
    0.02 * (s.skills.management + s.skills.negotiation) +
    (PEAK_JOBS.includes(s.job ?? "") ? PEAK_BIZ_BONUS : 0);
  const salary = b.manager ? (d.revenue - d.opex) * mult * 0.12 : 0;
  return (d.revenue * mult * skill - d.opex * mult - salary) * s.priceIndex;
};
export const bizUpgradeCost = (s: GameState, id: string) =>
  price(s, BUSINESSES.find((x) => x.id === id)!.price * 0.65 * s.businesses[id].level);

export interface Line {
  label: string;
  amount: number;
}
export function budget(s: GameState) {
  const income: Line[] = [],
    expense: Line[] = [];
  const job = jobById(s.job);
  if (job && !s.hospital)
    income.push({ label: job.name, amount: salaryOf(s, job) * performance(s) * (s.overtime ? 1.3 : 1) });
  let managed = 0,
    unmanaged = 0;
  for (const id of Object.keys(s.businesses)) {
    if (s.businesses[id].closedDays > 0) continue;
    if (s.businesses[id].manager) managed += bizIncome(s, id);
    else unmanaged += bizIncome(s, id);
  }
  if (managed) income.push({ label: "کسب‌وکارهای مدیردار", amount: managed });
  const rent = PROPERTIES.reduce((a, p) => a + (s.properties[p.id] ?? 0) * p.rent, 0) * s.priceIndex;
  if (rent) income.push({ label: "اجاره‌ی املاک", amount: rent });
  if (s.deposit) income.push({ label: "سود سپرده", amount: s.deposit * 0.01 });

  const food = FOODS[s.food];
  expense.push({ label: "خوراک", amount: price(s, food.cost) * (s.items.includes("fridge") ? 0.85 : 1) });
  const home = HOMES[s.home];
  expense.push(
    s.homeOwned
      ? { label: "شارژ و نگهداری خانه", amount: price(s, home.buy * 0.0006) }
      : { label: "اجاره‌ی خانه", amount: price(s, home.rent) },
  );
  const upkeep = s.vehicles.reduce((a, id) => a + (VEHICLES.find((v) => v.id === id)?.upkeep ?? 0), 0);
  if (upkeep) expense.push({ label: "بنزین، بیمه و تعمیرات", amount: price(s, upkeep) });
  const hobby = HOBBIES.filter((h) => s.hobbies.includes(h.id)).reduce((a, h) => a + h.cost, 0);
  if (hobby) expense.push({ label: "تفریحات", amount: price(s, hobby) });
  const study = s.training.reduce((a, t) => a + courseCost(s, t.id), 0);
  if (study) expense.push({ label: "شهریه و کلاس", amount: study });
  if (s.loan) expense.push({ label: "قسط وام", amount: instalment(s) });
  if (s.sharedSince !== null)
    expense.push({ label: "خرج خانواده", amount: price(s, HOUSEMATE_COST + CHILD_COST * s.children.length) });
  // one progressive rate on everything earned; the share on uncollected business tills is withheld there
  const gross = income.reduce((a, l) => a + l.amount, 0) + Math.max(0, unmanaged);
  const taxRate = gross > 0 ? taxOn(s, gross) / gross : 0;
  const tax = (gross - Math.max(0, unmanaged)) * taxRate;
  if (tax > 0) expense.push({ label: "مالیات بر درآمد", amount: tax });
  const totalIn = income.reduce((a, l) => a + l.amount, 0),
    totalOut = expense.reduce((a, l) => a + l.amount, 0);
  return {
    income,
    expense,
    totalIn,
    totalOut,
    net: totalIn - totalOut,
    unmanaged: unmanaged > 0 ? unmanaged * (1 - taxRate) : unmanaged,
    taxRate,
  };
}

export function statRates(s: GameState): Stats {
  const r: Stats = { ...BASE_DECAY };
  const add = (fx: Fx) => {
    for (const [k, v] of Object.entries(fx)) r[k as Stat] += v as number;
  };
  add(FOODS[s.food].fx);
  add(HOMES[s.home].fx);
  for (const id of s.vehicles) add(VEHICLES.find((v) => v.id === id)!.fx);
  for (const i of ITEMS) if (s.items.includes(i.id)) add(i.fx);
  for (const h of HOBBIES) if (s.hobbies.includes(h.id)) add(h.fx);
  for (const p of PEOPLE) {
    const l = s.people[p.id] ?? 0;
    if (l) add({ social: l * 0.6, mood: l * 0.3 });
  }
  const job = jobById(s.job);
  if (job) add({ energy: -job.fatigue * 0.8, mood: job.prestige * 0.4 });
  if (s.sharedSince !== null) add({ mood: 5, social: 5 });
  if (s.children.length) add({ mood: 2 * s.children.length, energy: -1.5 * s.children.length });
  if (s.overtime && job) add({ energy: -8, mood: -3, health: -2 });
  if (s.training.length) add({ energy: -2 * s.training.length });
  if (s.money < 0) add({ mood: -8 });
  // Basic food and housing include a minimal daily routine. The bonus tapers
  // near the safety threshold and never supplies a high performance bonus.
  for (const k of ["hygiene", "satiety"] as const) {
    if (r[k] < 0 && s.stats[k] >= 30) r[k] = Math.max(r[k], Math.min(0, (35 - s.stats[k]) * 0.5));
  }
  if (s.stats.satiety < 20) add({ health: -14 });
  if (s.stats.hygiene < 20) add({ health: -6, social: -5 });
  if (s.stats.energy < 15) add({ health: -12 });
  return r;
}

// ---------- learning ----------
export const isDegree = (id: string): id is DegreeId => id in DEGREES;
export const courseName = (id: string) => (isDegree(id) ? DEGREES[id].name : SKILLS[id as SkillId].name);
export function courseCost(s: GameState, id: string) {
  return price(
    s,
    isDegree(id) ? DEGREES[id].cost : SKILLS[id as SkillId].cost * (1 + s.skills[id as SkillId] * 0.35),
  );
}
export function courseDays(s: GameState, id: string) {
  return Math.round(30 * (isDegree(id) ? DEGREES[id].months : 0.8 + s.skills[id as SkillId] * 0.45));
}
export const learningSpeed = (s: GameState) =>
  performance(s) * legacyBonus(s) * (s.items.includes("books") ? 1.15 : 1) * (s.items.includes("laptop") ? 1.2 : 1);
export const studySlots = (s: GameState) => (s.phone >= 2 ? 2 : 1);

// ---------- requirements ----------
export type Tab = "work" | "learn" | "shop" | "assets" | "biz" | "life";
export interface Req {
  label: string;
  ok: boolean;
  go: [Tab, string];
  course?: SkillId | DegreeId;
}
export function jobReqs(s: GameState, j: Job): Req[] {
  const out: Req[] = [];
  if (j.invitation)
    out.push({ label: "معرفی از بچه‌های محل", ok: s.invitations.includes(j.id), go: ["work", "invitation"] });
  if (j.reputation)
    out.push({
      label: `اعتبار محله ${j.reputation.toLocaleString("fa-IR")} از ۱۰۰ (داری ${s.reputation.toLocaleString("fa-IR")})`,
      ok: s.reputation >= j.reputation,
      go: ["work", "reputation"],
    });
  if (j.degree)
    out.push({
      label: `مدرک: ${DEGREES[j.degree].name}`,
      ok: s.degrees.includes(j.degree),
      go: ["learn", "degree"],
      course: j.degree,
    });
  for (const [k, v] of Object.entries(j.skills ?? {}))
    out.push({
      label: `${SKILLS[k as SkillId].name} سطح ${v.toLocaleString("fa-IR")}`,
      ok: s.skills[k as SkillId] >= v,
      go: ["learn", "skill"],
      course: k as SkillId,
    });
  if (j.exp)
    out.push({
      label: `سابقهٔ ${PATHS[j.path]} ${j.exp.toLocaleString("fa-IR")} ماه (داری ${s.pathMonths[j.path].toLocaleString("fa-IR")})`,
      ok: s.pathMonths[j.path] >= j.exp,
      go: ["work", "jobs"],
    });
  if (j.formality) {
    const have = OUTFITS.find((o) => o.id === s.outfit)!.formality;
    out.push({
      label: ["", "لباس مرتب", "پوشش اداری", "پوشش رسمی و شیک"][j.formality],
      ok: have >= j.formality,
      go: ["shop", "clothes"],
    });
  }
  if (j.outfit)
    out.push({
      label: `پوشیدن ${OUTFITS.find((o) => o.id === j.outfit)!.name}`,
      ok: s.outfit === j.outfit,
      go: ["shop", "clothes"],
    });
  if (j.home)
    out.push({
      label: `خانه سطح ${j.home.toLocaleString("fa-IR")} یا بالاتر · ${HOMES[j.home].name} (اجاره هم قبوله)`,
      ok: s.home >= j.home,
      go: ["shop", "home"],
    });
  if (j.vehicle) {
    const type = j.kind === "bike" ? "موتور" : "خودرو";
    const model = VEHICLES.find((v) => v.level === j.vehicle && (!j.kind || v.kind === j.kind));
    out.push({
      label: `${type} سطح ${j.vehicle.toLocaleString("fa-IR")} یا بالاتر · مثل ${model?.name}`,
      ok: meetsVehicle(j, s.vehicles),
      go: ["assets", "vehicle"],
    });
  }
  if (j.phone) out.push({ label: PHONES[j.phone - 1].name, ok: s.phone >= j.phone, go: ["shop", "phone"] });
  if (j.laptop) out.push({ label: "لپ‌تاپ", ok: s.items.includes("laptop"), go: ["shop", "items"] });
  return out;
}

/** Side-job pay: a smartphone plus a vehicle turns odd jobs into app rides. */
export const gigPay = (s: GameState) => (s.phone >= 2 && vehicleLevel(s) >= 2 ? 0.3 * vehicleLevel(s) : 0.3);

// ---------- market ----------
/** investing skill narrows the spread; it never creates drift */
export const spreadOf = (s: GameState, id: string) =>
  ASSETS.find((a) => a.id === id)!.spread * (1 - 0.1 * s.skills.investing);
export const buyPrice = (s: GameState, id: string) => s.prices[id] * (1 + spreadOf(s, id));
export const sellPrice = (s: GameState, id: string) => s.prices[id] * (1 - spreadOf(s, id));
/** symmetric random walk in log space with a weak pull back to the base price */
export function marketStep(s: GameState) {
  for (const asset of ASSETS) {
    const a = asset;
    const shock = (rand(s) + rand(s) - 1) * a.vol * 1.6;
    s.prices[a.id] = Math.max(
      a.base * 0.2,
      s.prices[a.id] * Math.exp(shock - 0.02 * Math.log(s.prices[a.id] / a.base)),
    );
  }
}

// ---------- actions ----------
export type Action =
  | { t: "firstHome"; from: 0 | 1 }
  | { t: "job"; id: string | null }
  | { t: "overtime" }
  | { t: "gig" }
  | { t: "practice"; id: SkillId }
  | { t: "challenge"; id: SkillId; serial: number; level: number; score: number }
  | { t: "train"; id: string }
  | { t: "food"; i: number }
  | { t: "rent"; i: number }
  | { t: "buyHome"; i: number }
  | { t: "vehicle"; id: string }
  | VehicleAction
  | { t: "outfit"; id: string }
  | { t: "phone"; level: number }
  | { t: "item"; id: string }
  | { t: "hobby"; id: string }
  | { t: "act"; id: string }
  | { t: "person"; id: string }
  | { t: "bizBuy"; id: string }
  | { t: "bizUp"; id: string }
  | { t: "bizManager"; id: string }
  | { t: "bizSell"; id: string }
  | { t: "collect" }
  | { t: "deposit"; amount: number }
  | { t: "asset"; id: string; amount: number }
  | { t: "sellAsset"; id: string }
  | { t: "property"; id: string }
  | { t: "sellProperty"; id: string }
  | { t: "loan"; id: string }
  | { t: "repay" }
  | FamilyAction
  | { t: "legacy" }
  | { t: "dismiss" }
  | { t: "event"; choice: number }
  | { t: "claim"; id: string }
  | { t: "tutorial"; step: number }
  | { t: "readLog" };

export interface Result {
  state: GameState;
  msg?: string;
  ok: boolean;
}

export function act(prev: GameState, a: Action): Result {
  const level = requiredLevel(a);
  if (prev.level < level)
    return { state: prev, ok: false, msg: "از سطح " + level.toLocaleString("fa-IR") + " باز می‌شه" };
  const result = perform(prev, a);
  if (result.ok && (a.t !== "practice" || result.msg)) recordProgress(result.state);
  return result;
}

function perform(prev: GameState, a: Action): Result {
  if (a.t === "practice") return prev.skills[a.id] > 0 ? practice(prev, a.id) : { state: prev, ok: false };
  const s: GameState = structuredClone(prev);
  const fail = (msg: string): Result => ({ state: prev, msg, ok: false });
  const done = (msg?: string): Result => ({ state: s, msg, ok: true });
  const pay = (amount: number) => {
    if (s.money < amount) return false;
    s.money -= amount;
    return true;
  };
  const cheer = (pose: "celebrate" | "happy" = "celebrate") => {
    s.reaction = { pose, until: s.totalDays + 3 };
  };
  const noMoney = "پولت کافی نیست";

  switch (a.t) {
    case "challenge": {
      if (
        a.serial !== prev.practiceSerial ||
        a.level !== 0 ||
        prev.skills[a.id] !== 0 ||
        !Number.isInteger(a.score) ||
        a.score < PASS_SCORE ||
        a.score > 100
      )
        return { state: prev, ok: false };
      const r = practice(prev, a.id, 1);
      if (r.ok) r.state.practiceSerial++;
      return r;
    }
    case "firstHome":
      if (s.firstHome === null || s.firstHome !== a.from) return { state: prev, ok: false };
      s.firstHome = a.from === 0 ? 1 : null;
      return done();
    case "job": {
      if (a.id === null) {
        s.job = null;
        s.overtime = false;
        return done("از کارت اومدی بیرون");
      }
      const j = jobById(a.id);
      if (!j || jobReqs(s, j).some((r) => !r.ok)) return fail("هنوز همهٔ شرط‌ها رو نداری");
      if (s.hospital) return fail("اول باید از بیمارستان مرخص شی");
      if ((s.banned[j.id] ?? 0) > s.totalDays)
        return fail(
          `تازه از این کار اخراج شدی. ${(s.banned[j.id] - s.totalDays).toLocaleString("fa-IR")} روز دیگه`,
        );
      if (s.stats.health < 15 || s.stats.hygiene < 10 || s.stats.energy < 10)
        return fail("با این حال و روز کسی استخدامت نمی‌کنه. اول به خودت برس");
      if (!s.careerHistory.includes(j.id)) s.careerHistory.push(j.id);
      if (!s.job) s.workStartDay = s.day;
      s.job = j.id;
      s.raise = 0;
      s.strikes = 0;
      s.warned = false;
      s.recovering = false;
      cheer();
      remember(s, "job", j.id);
      note(s, `استخدام شدی: ${j.name}`);
      return done(`تبریک! از امروز ${j.name} هستی`);
    }
    case "overtime":
      s.overtime = !s.overtime;
      return done(s.overtime ? "اضافه‌کاری: درآمد بیشتر، خستگی بیشتر" : "شیفت عادی");
    case "gig": {
      if ((s.cooldowns.gig ?? -1) > s.totalDays) return fail("امروز کار روزمزد انجام دادی");
      if (s.hospital) return fail("بستری هستی!");
      if (s.stats.energy < CRITICAL || s.stats.health < CRITICAL) return fail("نای کار کردن نداری. استراحت کن");
      const pay1 = price(s, gigPay(s));
      s.money += pay1;
      s.daily.count.gig++;
      addFx(s, { energy: -3 });
      s.cooldowns.gig = s.totalDays + 1;
      return done(`+${pay1.toLocaleString("fa-IR")} میلیون از کار روزمزد`);
    }
    case "train": {
      const i = s.training.findIndex((t) => t.id === a.id);
      if (i >= 0) {
        s.training.splice(i, 1);
        return done("کلاس متوقف شد");
      }
      if (isDegree(a.id)) {
        const d = DEGREES[a.id];
        if (s.degrees.includes(a.id)) return fail("این مدرک رو داری");
        if (d.need && !s.degrees.includes(d.need)) return fail(`اول ${DEGREES[d.need].name}`);
        if (s.skills.english < d.english)
          return fail(`زبان انگلیسی سطح ${d.english.toLocaleString("fa-IR")} لازمه`);
      } else if (s.skills[a.id as SkillId] >= SKILLS[a.id as SkillId].max) return fail("به بالاترین سطح رسیدی");
      if (s.training.length >= studySlots(s)) s.training.shift();
      s.training.push({ id: a.id, progress: 0 });
      s.daily.count.study++;
      return done(`کلاس ${courseName(a.id)} شروع شد`);
    }
    case "food":
      s.food = a.i;
      return done(`برنامه‌ی غذایی: ${FOODS[a.i].name}`);
    case "rent": {
      const h = HOMES[a.i];
      if (s.ownedHomes.includes(a.i)) {
        s.home = a.i;
        s.homeOwned = true;
        return done("به خانه‌ی خودت برگشتی");
      }
      if (!h.rent) return fail("این خونه فقط فروشیه");
      const refund = s.homeOwned ? 0 : price(s, HOMES[s.home].deposit * 0.8);
      if (!pay(price(s, h.deposit) - refund)) return fail("پول ودیعه‌ات کافی نیست");
      s.home = a.i;
      s.homeOwned = false;
      cheer("happy");
      remember(s, "room", h.id);
      note(s, `اسباب‌کشی به ${h.name}`);
      return done(`خانه‌ی نو مبارک: ${h.name}`);
    }
    case "buyHome": {
      const h = HOMES[a.i];
      if (!h.buy || s.ownedHomes.includes(a.i)) return fail("خریدنی نیست");
      const refund = s.homeOwned ? 0 : price(s, HOMES[s.home].deposit * 0.8);
      if (!pay(price(s, h.buy) - refund)) return fail(noMoney);
      s.ownedHomes.push(a.i);
      s.home = a.i;
      s.homeOwned = true;
      cheer();
      remember(s, "apt", h.id);
      note(s, `صاحب‌خانه شدی: ${h.name}`);
      return done(`سند ${h.name} به نام تو!`);
    }
    case "vehicle": {
      const v = vehicleById(a.id);
      if (!v || s.vehicles.includes(v.id)) return fail("این وسیله رو داری");
      if (!pay(price(s, v.price))) return fail(noMoney);
      s.vehicles.push(v.id);
      s.garage[v.id] = freshRecord(s);
      cheer();
      if (v.kind !== "cycle") remember(s, v.kind === "bike" ? "motor" : "car", v.id);
      note(s, `خرید ${v.name}`);
      return done(`مبارک باشه! ${v.name}`);
    }
    case "advertise":
    case "withdraw":
    case "sellVehicle":
    case "rejectBid": {
      const v = vehicleById(a.id);
      if (!v || !s.vehicles.includes(a.id)) return fail("این وسیله مال تو نیست");
      const rec = (s.garage[a.id] ??= freshRecord(s));
      if (a.t === "advertise") {
        if (rec.listing) return fail("آگهی فعاله");
        rec.listing = { bids: [], due: s.totalDays + 2 };
        return done("آگهی ثبت شد. دو روز دیگه بیا پیشنهادها رو ببین");
      }
      if (!rec.listing) return fail("آگهی فعال نداری");
      if (a.t === "withdraw") {
        rec.listing = null;
        return done("آگهی رو برداشتی");
      }
      const bid = rec.listing.bids.find((b) => b.token === a.token);
      if (!bid) return fail("این پیشنهاد دیگه اعتبار نداره");
      if (a.t === "rejectBid") {
        rec.listing.bids = rec.listing.bids.filter((b) => b.token !== a.token);
        return done("پیشنهاد رد شد. آگهی هنوز فعاله");
      }
      s.vehicles = s.vehicles.filter((id) => id !== a.id);
      delete s.garage[a.id];
      s.money += bid.amount;
      const j = jobById(s.job);
      if (j?.vehicle && !meetsVehicle(j, s.vehicles)) {
        s.job = null;
        s.raise = 0;
        s.overtime = false;
        note(s, "وسیلهٔ لازم برای کارت رو فروختی و از کار اومدی بیرون");
      }
      note(s, `${v.name} رو ${bid.amount.toLocaleString("fa-IR")} میلیون تومان فروختی`);
      cheer("happy");
      return done("پول فروش اومد تو حسابت");
    }
    case "outfit": {
      const o = OUTFITS.find((x) => x.id === a.id)!;
      if (!s.outfits.includes(o.id)) {
        if (!pay(price(s, o.price))) return fail(noMoney);
        s.outfits.push(o.id);
        cheer("happy");
      }
      s.outfit = o.id;
      return done(`پوشیدی: ${o.name}`);
    }
    case "phone": {
      const p = PHONES[a.level - 1];
      if (s.phone >= a.level) return fail("گوشی بهتری داری");
      if (!pay(price(s, p.price))) return fail(noMoney);
      s.phone = a.level;
      cheer();
      note(s, `گوشی تازه: ${p.name}`);
      return done("امکانات تازه‌ی گوشی باز شد");
    }
    case "item": {
      const it = ITEMS.find((x) => x.id === a.id)!;
      if (s.items.includes(it.id)) return fail("داری‌اش");
      if (!pay(price(s, it.price))) return fail(noMoney);
      s.items.push(it.id);
      cheer("happy");
      return done(`خریدی: ${it.name}`);
    }
    case "hobby":
      s.hobbies = s.hobbies.includes(a.id) ? s.hobbies.filter((h) => h !== a.id) : [...s.hobbies, a.id].slice(-3);
      return done();
    case "act": {
      const x = ACTIONS.find((y) => y.id === a.id)!;
      if ((s.cooldowns[x.id] ?? 0) > s.totalDays) return fail("کمی بعد دوباره امتحان کن");
      if (!pay(price(s, x.cost))) return fail(noMoney);
      addFx(s, x.fx);
      s.daily.count.care++;
      s.cooldowns[x.id] = s.totalDays + x.days;
      return done(`${x.name} ✓`);
    }
    case "person": {
      const p = PEOPLE.find((y) => y.id === a.id)!;
      if (s.home < p.need) return fail("اول یه خونهٔ بهتر جور کن");
      if (p.id === "colleague" && !s.job) return fail("همکاری نداری. اول شاغل شو");
      if ((s.cooldowns[p.id] ?? 0) > s.totalDays) return fail("همین چند وقت پیش همدیگه رو دیدین");
      if (!pay(price(s, p.cost))) return fail(noMoney);
      s.people[p.id] = Math.min(10, (s.people[p.id] ?? 0) + 1);
      addFx(s, { social: 18, mood: 7 });
      s.cooldowns[p.id] = s.totalDays + 15;
      s.lastContact[p.id] = s.totalDays;
      s.daily.count.visit++;
      cheer("happy");
      if (p.id === "colleague") s.strikes = Math.max(0, s.strikes - 8);
      return done(`رابطه با ${p.name} صمیمی‌تر شد`);
    }
    case "bizBuy": {
      const b = BUSINESSES.find((x) => x.id === a.id)!;
      if (s.businesses[b.id]) return fail("داری‌اش");
      const lack = Object.entries(b.skills).find(([k, v]) => s.skills[k as SkillId] < (v as number));
      if (lack)
        return fail(
          `مهارت ${SKILLS[lack[0] as SkillId].name} سطح ${Number(lack[1]).toLocaleString("fa-IR")} لازمه`,
        );
      if (b.id === "holding" && Object.keys(s.businesses).length < 5) return fail("هلدینگ به ۵ کسب‌وکار نیاز دارد");
      if (!pay(price(s, b.price))) return fail(noMoney);
      s.businesses[b.id] = { level: 1, manager: false, till: 0, closedDays: 0 };
      cheer();
      remember(s, "biz", b.id);
      note(s, `افتتاح ${b.name}`);
      return done(`${b.name} افتتاح شد!`);
    }
    case "bizUp": {
      const b = s.businesses[a.id];
      if (!b || b.level >= 5) return fail("بیشترین توسعه");
      if (!pay(bizUpgradeCost(s, a.id))) return fail(noMoney);
      b.level++;
      cheer("happy");
      return done("شعبه‌ی تازه باز شد");
    }
    case "bizManager": {
      const b = s.businesses[a.id],
        d = BUSINESSES.find((x) => x.id === a.id)!;
      if (!b || b.manager) return fail("مدیر داری");
      if (!pay(price(s, d.price * 0.08))) return fail(noMoney);
      b.manager = true;
      s.money += b.till;
      b.till = 0;
      return done("مدیر گرفتی! سود از این به بعد اول ماه میاد تو حسابت");
    }
    case "bizSell": {
      const b = s.businesses[a.id],
        d = BUSINESSES.find((x) => x.id === a.id)!;
      if (!b) return fail("نداری");
      s.money += price(s, d.price * (0.6 + 0.3 * (b.level - 1))) + b.till;
      delete s.businesses[a.id];
      return done("کسب‌وکار واگذار شد");
    }
    case "collect": {
      const sum = Object.values(s.businesses).reduce((x, b) => x + b.till, 0);
      if (sum <= 0) return fail("دخل خالیه");
      s.money += sum;
      for (const b of Object.values(s.businesses)) b.till = 0;
      return done(`دخل‌ها جمع شد`);
    }
    case "deposit": {
      if (a.amount > 0) {
        if (!pay(a.amount)) return fail(noMoney);
        s.deposit += a.amount;
        return done("سپرده‌گذاری شد");
      }
      s.money += s.deposit;
      s.deposit = 0;
      return done("سپرده برداشت شد");
    }
    case "asset": {
      if (a.amount <= 0 || !pay(a.amount)) return fail(noMoney);
      const h = s.holdings[a.id] ?? { units: 0, cost: 0 };
      h.units += a.amount / buyPrice(s, a.id);
      h.cost += a.amount;
      s.holdings[a.id] = h;
      return done("خرید انجام شد");
    }
    case "sellAsset": {
      const h = s.holdings[a.id];
      if (!h) return fail("نداری");
      s.money += h.units * sellPrice(s, a.id);
      delete s.holdings[a.id];
      return done("فروختی");
    }
    case "property": {
      const p = PROPERTIES.find((x) => x.id === a.id)!;
      if (!pay(price(s, p.price))) return fail(noMoney);
      s.properties[p.id] = (s.properties[p.id] ?? 0) + 1;
      cheer();
      return done(`خرید ${p.name}`);
    }
    case "sellProperty": {
      const p = PROPERTIES.find((x) => x.id === a.id)!;
      if (!s.properties[p.id]) return fail("نداری");
      s.properties[p.id]--;
      s.money += price(s, p.price * 0.93);
      return done("ملک فروخته شد");
    }
    case "loan": {
      const l = LOANS.find((x) => x.id === a.id)!;
      if (s.loan) return fail("اول وام قبلیتو تسویه کن");
      if (!s.job || Object.values(s.pathMonths).reduce((x, y) => x + y, 0) < l.needExp)
        return fail("هنوز سابقه یا ضامن کافی نداری");
      const amount = price(s, l.amount),
        total = amount * (1 + l.rate);
      s.money += amount;
      s.loan = { id: l.id, left: total, installment: total / l.months };
      return done("وام واریز شد");
    }
    case "repay": {
      if (!s.loan || !pay(s.loan.left)) return fail(noMoney);
      s.loan = null;
      return done("وام تسویه شد");
    }
    case "event": {
      const ev = EVENTS.find((e) => e.id === s.pendingEvent);
      if (!ev?.choices[a.choice]) return fail("");
      s.reaction = null;
      const msg = ev.choices[a.choice].run(s);
      const missed =
        (!s.reaction && a.choice === 0 && ["gymTry", "broken", "raise"].includes(ev.id)) ||
        (ev.id === "partner" && s.money < prev.money);
      const lost =
        missed ||
        s.stats.health < prev.stats.health ||
        s.stats.mood < prev.stats.mood ||
        s.reputation < prev.reputation ||
        (prev.job && !s.job);
      const pose = lost
        ? "sad"
        : ev.id === "found" && a.choice === 0
          ? "kind"
          : s.money > prev.money || s.raise > prev.raise
            ? "proud"
            : "happy";
      s.reaction ??= { pose, until: s.totalDays + 4 };
      s.pendingEvent = null;
      note(s, `${ev.title}: ${msg}`);
      return done(msg);
    }
    case "claim": {
      const g = GOALS.find((x) => x.id === a.id);
      if (!g || !visibleGoal(s, g) || s.claimed.includes(g.id) || !finished(s, g)) return fail("هنوز کامل نشده");
      s.claimed.push(g.id);
      s.earned = s.earned.filter((id) => id !== g.id);
      s.money += price(s, g.reward);
      cheer();
      return done(`هدف کامل شد · ${g.title}`);
    }
    case "tutorial":
      s.tutorial = a.step;
      return done();
    case "readLog":
      s.unread = 0;
      return done();
    case "dismiss":
      s.notices.shift();
      return done();
    case "moveIn":
    case "child":
    case "mission": {
      const r = familyAct(s, a);
      return r.ok ? done(r.msg) : fail(r.msg);
    }
    case "legacy": {
      const next = retire(s);
      return next
        ? { state: next, ok: true, msg: "نسل تازه، شروع تازه!" }
        : fail("هنوز وقت سپردن راه به نسل بعد نرسیده");
    }
  }
}

// ---------- time ----------
function advanceDate(s: GameState): { month: boolean; year: boolean } {
  s.totalDays++;
  s.day++;
  if (s.day <= monthLength(s.month, s.year)) return { month: false, year: false };
  s.day = 1;
  s.month++;
  if (s.month < 12) return { month: true, year: false };
  s.month = 0;
  s.year++;
  return { month: true, year: true };
}

// A tap contributes to the same level as passive study. Higher levels take more repetitions.
export const tapsPerLevel = (level: number) => 24 + 12 * level + 6 * level * level;
export const PASS_SCORE = 20;
function practice(prev: GameState, id: SkillId, boost?: number): Result {
  const t = prev.training.find((entry) => entry.id === id);
  if (
    !t ||
    !Object.hasOwn(SKILLS, id) ||
    prev.skills[id] >= SKILLS[id].max ||
    prev.pendingEvent ||
    prev.notices.length ||
    prev.hospital
  )
    return { state: prev, ok: false };
  const progress = t.progress + (boost ?? 1 / tapsPerLevel(prev.skills[id]));
  // Copy only the active track for the common fast-tapping case.
  if (progress < 1 - 1e-9)
    return { ok: true, state: { ...prev, training: prev.training.map((x) => (x === t ? { id, progress } : x)) } };
  const s = structuredClone(prev);
  finishCourse(s, id);
  return { state: s, ok: true, msg: s.log[0].text };
}
function finishCourse(s: GameState, id: string) {
  s.training = s.training.filter((x) => x.id !== id);
  if (isDegree(id)) {
    if (!s.degrees.includes(id)) s.degrees.push(id);
    if (id === "diploma") remember(s, "diploma");
    note(s, `مدرک ${DEGREES[id].name} رو گرفتی!`);
  } else {
    const k = id as SkillId;
    if (s.skills[k] >= SKILLS[k].max) return;
    s.skills[k]++;
    if (s.skills[k] === 1) remember(s, "lesson", k);
    note(s, `آفرین! ${SKILLS[k].name} رو رسوندی به سطح ${s.skills[k].toLocaleString("fa-IR")}`);
    if (s.skills[k] < SKILLS[k].max && s.money > 0) s.training.push({ id: k, progress: 0 });
  }
  s.reaction = { pose: "happy", until: s.totalDays + 3 };
}
function study(s: GameState, days: number) {
  for (const t of [...s.training]) {
    if (!isDegree(t.id) && s.skills[t.id as SkillId] === 0) continue;
    t.progress += (days * learningSpeed(s)) / courseDays(s, t.id);
    if (t.progress >= 1 - 1e-9) finishCourse(s, t.id);
  }
}

function bankrupt(s: GameState) {
  s.bankruptcies++;
  s.businesses = {};
  s.holdings = {};
  s.deposit = 0;
  s.properties = {};
  s.vehicles = [];
  s.garage = {};
  s.propertyAccrual = 0;
  s.loan = null;
  s.recovering = true;
  s.ownedHomes = [];
  s.homeOwned = false;
  s.home = Math.min(s.home, 1);
  s.food = 0;
  s.hobbies = [];
  s.training = [];
  s.money = price(s, 8);
  s.debtMonths = 0;
  s.overtime = false;
  const j = jobById(s.job);
  if (j?.vehicle) s.job = null;
  note(s, "ورشکست شدی! دارایی‌هاتو فروختی ولی مهارت‌ و مدرک‌هات سر جاشه. از نو شروع کن.");
  s.notices.push({
    kind: "bankrupt",
    title: "ورشکستگی",
    text: "دارایی‌هاتو فروختی و ۸ میلیون به قیمت روز برات مونده. اول به خودت برس و کار بگیر. فعلاً خرج غذا و خونه رو کم کن و «روزمزد» بزن که حسابت منفی نشه.",
  });
}

function endOfMonth(s: GameState) {
  const job = jobById(s.job);
  if (job) {
    s.jobMonths[job.id] = (s.jobMonths[job.id] ?? 0) + 1;
    s.pathMonths[job.path]++;
  }
  marketStep(s);
  monthlyFamily(s);
  if (s.job && PEAK_JOBS.includes(s.job) && (s.jobMonths[s.job] ?? 0) >= 6) s.peaked = true;
  if (s.loan) {
    s.loan.left -= instalment(s);
    s.loan.credit = 0;
    if (s.loan.left <= 1e-8) {
      s.loan = null;
      note(s, "آخرین قسط وام پرداخت شد");
    }
  }
  if (s.money < 0) {
    s.debtMonths++;
    note(s, "حسابت منفیه! اگه سه ماه پشت سر هم بدهکار بمونی، ورشکست می‌شی.");
    if (s.debtMonths >= 3) bankrupt(s);
  } else s.debtMonths = 0;
}

// Accrue each rate only on the days for which it applies. Cash moves once, on day 1.
// Loan instalments are fixed due-date obligations, never part of the daily accrual.
const roundCash = (millions: number) => Math.round(millions * 1e6) / 1e6;
const instalment = (s: GameState) =>
  s.loan ? Math.min(s.loan.left, Math.max(0, s.loan.installment - (s.loan.credit ?? 0))) : 0;
export function expectedPay(s: GameState, b = budget(s)) {
  const remaining = daysToPayday(s) / monthLength(s.month, s.year);
  return roundCash(
    s.ledger.income -
      s.ledger.costs +
      (b.net + instalment(s)) * remaining -
      instalment(s) +
      (s.month === 11 ? s.propertyAccrual + annualRate(s) * remaining : 0),
  );
}
function annualRate(s: GameState) {
  return PROPERTIES.reduce(
    (sum, p) => sum + ((s.properties[p.id] ?? 0) * p.price * p.growth * s.priceIndex) / 12,
    0,
  );
}
function accrue(s: GameState) {
  const b = budget(s),
    length = monthLength(s.month, s.year);
  const l = s.ledger;
  l.income += b.totalIn / length;
  l.costs += (b.totalOut - instalment(s)) / length;
  if (s.job && !s.hospital) l.wages += b.income[0].amount / length;
  s.propertyAccrual += annualRate(s) / length;
  for (const [id, biz] of Object.entries(s.businesses)) {
    if (biz.closedDays > 0) {
      biz.closedDays--;
      continue;
    }
    if (!biz.manager) {
      const net = bizIncome(s, id) * (1 - b.taxRate);
      biz.till += Math.max(0, Math.min(net / length, net * 3 - biz.till));
    }
  }
}
function settle(s: GameState, newYear: boolean) {
  if (s.statement?.day === s.totalDays) return;
  const income = roundCash(s.ledger.income + (newYear ? s.propertyAccrual : 0));
  const costs = roundCash(s.ledger.costs + instalment(s));
  const wages = roundCash(s.ledger.wages);
  const net = roundCash(income - costs);
  if (wages > 0) remember(s, "salary", undefined, wages);
  s.statement = { income, costs, wages, net, day: s.totalDays };
  s.money = roundCash(s.money + net);
  s.ledger = emptyLedger();
  const amount = (n: number) => Math.round(n * 1e6).toLocaleString("fa-IR");
  note(s, `تسویهٔ ماه قبل · دریافتی ${amount(income)}، هزینه ${amount(costs)} تومان`);
  endOfMonth(s);
  if (newYear) {
    s.propertyAccrual = 0;
    s.priceIndex *= 1.12;
    note(s, "نوروزت مبارک! قیمت‌ها و حقوق‌ها امسال ۱۲٪ بیشتر شدن.");
  }
}

// Only running foreground time counts. Fast-forwarding changes the length of a day, not the event interval.
function schedule(s: GameState, seconds: number) {
  if (s.tutorial >= 0 || s.hospital || s.notices.length || s.pendingEvent) return;
  s.eventSeconds -= seconds;
  if (s.eventSeconds > 1e-7) return;
  const candidates = EVENTS.filter((e) => e.when(s));
  let available = candidates.filter((e) => !s.lastEvents.includes(e.id));
  // A small pool late in the game must not permanently suppress future visits.
  if (!available.length) available = candidates.filter((e) => !s.lastEvents.slice(0, 3).includes(e.id));
  const streets = available.filter((e) => e.visitor);
  const everyday = available.filter((e) => !e.visitor);
  const holiday = everyday.find((e) => ["yalda", "chaharshanbe", "sizdah"].includes(e.id));
  const street = streets.find((e) => EVENTS.indexOf(e) >= s.streetTurn) ?? streets[0];
  const regular = everyday[Math.floor(rand(s) * everyday.length)];
  const chosen = holiday ?? (s.eventCount % 3 === 2 ? regular : street) ?? regular ?? street;
  if (!chosen) return;
  if (chosen.visitor) s.streetTurn = EVENTS.indexOf(chosen) + 1;
  s.pendingEvent = chosen.id;
  s.eventCount++;
  s.lastEvents = [chosen.id, ...s.lastEvents].slice(0, 6);
  s.eventSeconds = MIN_EVENT_SECONDS + Math.floor(rand(s) * (MAX_EVENT_SECONDS - MIN_EVENT_SECONDS - 1));
}

function progressDay(s: GameState, offline: boolean, activeSeconds: number) {
  accrue(s);
  if (s.hospital > 0) s.hospital--;
  else {
    if (!offline) {
      const rates = statRates(s);
      for (const k of Object.keys(rates) as Stat[]) s.stats[k] = clamp(s.stats[k] + rates[k] / 30);
    }
    trainBody(s);
    study(s, 1);
  }
  const t = advanceDate(s);
  if (t.month) settle(s, t.year);

  updateListings(s, () => rand(s));
  if (s.reaction && s.reaction.until < s.totalDays) s.reaction = null;
  if (!offline) {
    checkNeeds(s);
    missionTick(s);
    schedule(s, activeSeconds);
  }
  recordProgress(s);
}
export function tickDay(prev: GameState, activeSeconds = SECONDS_PER_DAY): GameState {
  if (prev.pendingEvent || prev.notices.length) return prev;
  const s: GameState = structuredClone(prev);
  s.offlineBank = Math.min(OFFLINE_MAX_DAYS, (s.offlineBank ?? OFFLINE_MAX_DAYS) + 1);
  progressDay(s, false, activeSeconds);
  return s;
}

export interface OfflineReport {
  previousLevel: number;
  days: number;
  money: number;
  lessons: number;
  statement: Statement | null;
}
export function applyOffline(prev: GameState, now: number): { state: GameState; report: OfflineReport | null } {
  if (!Number.isFinite(now) || now <= prev.lastSeen) return { state: prev, report: null };
  const s: GameState = structuredClone(prev);
  s.lastSeen = now;
  if (s.firstHome !== null || s.pendingEvent || s.notices.length) return { state: s, report: null };
  const bank = Math.min(OFFLINE_MAX_DAYS, Math.max(0, Math.floor(s.offlineBank ?? OFFLINE_MAX_DAYS)));
  const elapsed = Math.min(bank * OFFLINE_DAY_MS, now - prev.lastSeen + s.offlineCarry);
  const days = Math.floor(elapsed / OFFLINE_DAY_MS);
  s.offlineCarry = elapsed % OFFLINE_DAY_MS;
  s.offlineBank = bank - days;
  if (!days) return { state: s, report: null };
  const levels = () => Object.values(s.skills).reduce((a, b) => a + b, 0) + s.degrees.length;
  const l0 = levels();
  for (let i = 0; i < days; i++) progressDay(s, true, 0);
  return {
    state: s,
    report: {
      previousLevel: prev.level,
      days,
      money: roundCash(s.money - prev.money),
      lessons: levels() - l0,
      statement: s.statement && s.statement.day > prev.totalDays ? s.statement : null,
    },
  };
}
