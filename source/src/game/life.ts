// Consequences, family, seasons, daily missions and generations. Pure rules, like engine.ts.
import { CHILD_COST, MAX_CHILDREN, PEOPLE, MOVE_IN_COST } from "./data";
import { addFx, age, criticalNeeds, jobById, newGame, note, price, worthOf, type GameState } from "./engine";

export type NoticeKind = "warn" | "fired" | "hospital" | "bankrupt" | "nowruz" | "gathering" | "legacy" | "info";
export interface Notice {
  kind: NoticeKind;
  title: string;
  text: string;
}
const fa = (n: number) => n.toLocaleString("fa-IR", { maximumFractionDigits: 1 });

// ---------- consequences of neglect ----------
export const WARN_AT = 12;
export const FIRE_AT = 40;
export const HOSPITAL_DAYS = 14;
export const REHIRE_DAYS = 60;

export function admit(s: GameState) {
  const bill = price(s, 12) + Math.max(0, Math.min(s.money * 0.1, price(s, 300)));
  s.money -= bill;
  s.hospital = HOSPITAL_DAYS;
  s.hospitalizations++;
  s.overtime = false;
  s.training = [];
  Object.assign(s.stats, {
    health: 45,
    energy: 60,
    satiety: 60,
    hygiene: 60,
    mood: Math.max(0, s.stats.mood - 10),
  });
  if (s.job) s.strikes += 20;
  s.reaction = { pose: "sad", until: s.totalDays + HOSPITAL_DAYS };
  const text = `از حال رفتی و ${fa(HOSPITAL_DAYS)} روز بستری شدی. صورت‌حساب: ${fa(bill)} میلیون. تا مرخص شی حقوق نمی‌گیری. کلاس‌هات هم لغو شدن.`;
  note(s, text);
  s.notices.push({ kind: "hospital", title: "بیمارستان", text });
}

export function fire(s: GameState) {
  const job = jobById(s.job);
  if (!job) return;
  s.banned[job.id] = s.totalDays + REHIRE_DAYS;
  s.pathMonths[job.path] = Math.floor(s.pathMonths[job.path] * 0.7);
  s.jobMonths[job.id] = 0;
  s.job = null;
  s.overtime = false;
  s.raise = 0;
  s.strikes = 0;
  s.warned = false;
  s.fired++;
  s.reaction = { pose: "sad", until: s.totalDays + 6 };
  const text = `این‌قدر حالت بد بود و غیبت کردی که از کار «${job.name}» اخراج شدی. ۳۰٪ سابقه‌ت تو این مسیر پرید و تا ${fa(REHIRE_DAYS)} روز نمی‌تونی برگردی سر همین کار.`;
  note(s, text);
  s.notices.push({ kind: "fired", title: "اخراج شدی", text });
}

export function checkNeeds(s: GameState) {
  if (!s.hospital && s.stats.health < 3) admit(s);
  const crit = s.hospital ? 0 : criticalNeeds(s).length;
  if (s.job && crit) s.strikes += 1 + 0.5 * (crit - 1);
  else s.strikes = Math.max(0, s.strikes - 0.5);
  if (s.strikes < 4) s.warned = false;
  if (!s.job) return;
  if (s.strikes >= FIRE_AT) fire(s);
  else if (s.strikes >= WARN_AT && !s.warned) {
    s.warned = true;
    const text = "رئیست اخطار داده. می‌گه «با این حال و روز نیا سر کار! اگه به خودت نرسی، مجبورت می‌کنم بری.»";
    note(s, text);
    s.notices.push({ kind: "warn", title: "اخطار کاری", text });
  }
}

// ---------- family ----------
export type FamilyAction = { t: "moveIn" } | { t: "child" } | { t: "mission"; id: string };
export const personName = (id: string) => PEOPLE.find((p) => p.id === id)!.name;
export function moveInBlock(s: GameState): string | null {
  if (s.sharedSince !== null) return "با نوید هم‌خونه‌ای";
  if ((s.people.brother ?? 0) < 6) return `صمیمیت با نوید باید حداقل ۶ باشه`;
  if (s.home < 1) return "حداقل یه اتاق اجاره کن";
  if (s.money < price(s, MOVE_IN_COST)) return `هنوز پول اسباب‌کشی جور نشده`;
  return null;
}
export function childBlock(s: GameState): string | null {
  if (s.sharedSince === null) return "اول با نوید هم‌خونه شو";
  if (s.children.length >= MAX_CHILDREN) return "ظرفیتتون پره";
  if (s.totalDays - Math.max(s.sharedSince, s.children.at(-1) ?? 0) < 270) return "یه کم صبر کنین، حداقل ۹ ماه";
  if (s.home < 2) return "یه خونهٔ حیاط‌دار یا بزرگ‌تر لازم داری";
  if (s.money < price(s, 10)) return `هنوز پول ثبت‌نام جور نشده`;
  return null;
}

export function familyAct(s: GameState, a: FamilyAction): { ok: boolean; msg: string } {
  if (a.t === "mission") return claimMission(s, a.id);
  const block = a.t === "moveIn" ? moveInBlock(s) : childBlock(s);
  if (block) return { ok: false, msg: block };
  if (a.t === "moveIn") {
    s.money -= price(s, MOVE_IN_COST);
    s.sharedSince = s.totalDays;
    s.lastContact.brother = s.totalDays;
    addFx(s, { mood: 40, social: 40 });
    const text = `داداشت نوید اومد پیشت! از این به بعد هر ماه خرج خونه دارین و حال جفتتون بهتره.`;
    note(s, text);
    s.notices.push({ kind: "gathering", title: "مبارک باشه!", text });
    return { ok: true, msg: "نوید هم‌خونه‌ت شد!" };
  }
  s.money -= price(s, 10);
  s.children.push(s.totalDays);
  addFx(s, { mood: 30, social: 20 });
  const text = `یه پسر از محله می‌تونه برگرده مدرسه. خرج هر شاگرد ماهی ${fa(price(s, CHILD_COST))} میلیونه.`;
  note(s, text);
  s.notices.push({ kind: "gathering", title: "اولین روز مدرسه!", text });
  return { ok: true, msg: "ثبت‌نامش کردی" };
}

/** Relationships cool off when neglected for three months; a housemate notices sooner. */
export function monthlyFamily(s: GameState) {
  for (const id of Object.keys(s.people)) {
    if (s.people[id] > 0 && s.totalDays - (s.lastContact[id] ?? s.totalDays) > 90) {
      s.people[id]--;
      s.lastContact[id] = s.totalDays;
    }
    s.lastContact[id] ??= s.totalDays;
  }
  if (s.sharedSince !== null && s.totalDays - (s.lastContact.brother ?? 0) > 60) {
    addFx(s, { mood: -15, social: -10 });
    note(s, `نوید دلش برات تنگ شده. خیلی وقته با هم وقت نگذروندین.`);
  }
}

// ---------- seasons ----------
export interface Season {
  id: "nowruz" | "yalda" | "winter" | "summer" | "autumn" | "spring";
  label: string;
  icon: string;
}
export function season(s: GameState): Season {
  if (s.month === 0 && s.day <= 13) return { id: "nowruz", label: "عید نوروز", icon: "flower" };
  if (s.month === 8 && s.day >= 24) return { id: "yalda", label: "شب یلدا", icon: "melon" };
  if (s.month >= 9) return { id: "winter", label: "زمستان", icon: "snow" };
  if (s.month >= 6) return { id: "autumn", label: "پاییز", icon: "leaf" };
  if (s.month >= 3) return { id: "summer", label: "تابستان", icon: "sun" };
  return { id: "spring", label: "بهار", icon: "flower" };
}
// ---------- daily missions (real calendar day) ----------
export interface Daily {
  date: string;
  count: { care: number; gig: number; visit: number; study: number; days: number };
  claimed: string[];
}
export const newDaily = (date = ""): Daily => ({
  date,
  count: { care: 0, gig: 0, visit: 0, study: 0, days: 0 },
  claimed: [],
});
export interface Mission {
  id: string;
  title: string;
  reward: number;
  goal: number;
  progress: (s: GameState) => number;
}
export const MISSIONS: Mission[] = [
  { id: "care", title: "۳ بار به نیازهایت برس", reward: 2, goal: 3, progress: (s) => s.daily.count.care },
  { id: "gig", title: "۳ بار کار روزمزد انجام بده", reward: 2.5, goal: 3, progress: (s) => s.daily.count.gig },
  { id: "visit", title: "با یک نفر وقت بگذران", reward: 2, goal: 1, progress: (s) => s.daily.count.visit },
  { id: "study", title: "یک کلاس شروع کن", reward: 2, goal: 1, progress: (s) => s.daily.count.study },
  { id: "days", title: "۶۰ روز زندگی رو جلو ببر", reward: 3, goal: 60, progress: (s) => s.daily.count.days },
  {
    id: "fit",
    title: "نیازهای اصلی رو هم‌زمان بالای ۶۰ ببر",
    reward: 3,
    goal: 3,
    progress: (s) => (["mood", "energy", "health"] as const).filter((k) => s.stats[k] >= 60).length,
  },
];
export function todaysMissions(date: string) {
  let h = 0;
  for (const c of date) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return [0, 1, 2].map((i) => MISSIONS[(h + i * (1 + (h % 2) * 4)) % MISSIONS.length]);
}
/** Starts a new set only when the device date moves forward, so turning the clock back grants nothing. */
export function refreshDaily(s: GameState, date: string): GameState {
  return date > s.daily.date ? { ...s, daily: newDaily(date) } : s;
}
/** reward grows with the player's career so it stays worth claiming */
export const missionReward = (s: GameState, m: Mission) =>
  price(s, m.reward * (1 + Math.floor((jobById(s.job)?.salary ?? 0) / 25)));
function claimMission(s: GameState, id: string) {
  const m = todaysMissions(s.daily.date).find((x) => x.id === id);
  if (!m || s.daily.claimed.includes(id) || m.progress(s) < m.goal) return { ok: false, msg: "هنوز کامل نشده" };
  const reward = missionReward(s, m);
  s.daily.claimed.push(id);
  s.money += reward;
  if (s.daily.claimed.length === 3) {
    s.money += reward;
    addFx(s, { mood: 15 });
    return { ok: true, msg: `هر سه مأموریت امروز! جایزه‌ی ${fa(reward * 2)} میلیون` };
  }
  return { ok: true, msg: `جایزه‌ی مأموریت: ${fa(reward)} میلیون` };
}
export function missionTick(s: GameState) {
  s.daily.count.days++;
}

// ---------- generations ----------
export function canRetire(s: GameState) {
  return (
    s.claimed.includes("sultan") ||
    (s.children.length > 0 && s.totalDays >= 365 * 5 && worthOf(s) / s.priceIndex >= 800)
  );
}
export function retire(s: GameState): GameState | null {
  if (!canRetire(s)) return null;
  const next = newGame(s.lastSeen, s.seed);
  next.album = [...s.album];
  next.level = s.level;
  next.generation = s.generation + 1;
  next.money = 4 + 25 * s.generation;
  next.degrees = ["diploma"];
  for (const k of Object.keys(next.skills) as (keyof GameState["skills"])[])
    next.skills[k] = Math.floor(s.skills[k] / 3);
  next.tutorial = -1;
  next.daily = s.daily;
  const text = `پس از ${fa(age(s))} سالگی راه رو به نسل ${fa(next.generation)} سپردی. حقوق و یادگیری ${fa((next.generation - 1) * 15)}٪ بیشتره.`;
  note(next, text);
  next.notices.push({ kind: "legacy", title: "نسل بعد", text });
  return next;
}
