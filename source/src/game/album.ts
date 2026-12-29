import { BUSINESSES, HOMES, JOBS, SKILLS, VEHICLES } from "./data";
import { dateText, MONTHS, monthLength, type GameState } from "./engine";

// A snapshot of the event, independent of the current inventory, job or quest claim.
export const memories = {
  job: ["اولین شغل", "بالاخره یکی بهم گفت از فردا بیا سر کار!", "work"],
  salary: ["اولین حقوق", "پیام واریز رو چند بار خوندم. دسترنج خودم بود.", "wallet"],
  room: ["اولین اسباب‌کشی", "کلید رو که چرخوندم، خیالم راحت شد.", "key"],
  lesson: ["اولین مهارت", "یه کاری بلدم که تا دیروز بلد نبودم.", "tools"],
  motor: ["اولین موتور", "تا خونه هی دلم می‌خواست یه دور دیگه بزنم.", "wheel"],
  car: ["اولین ماشین", "این بار خودم پشت فرمون بودم.", "car"],
  biz: ["اولین کاسبی", "امروز اولین بار برای خودم کرکره رو دادم بالا.", "store"],
  apt: ["سند به اسم خودم", "دیگه سر سال نگران تمدید اجاره نیستم.", "home"],
  diploma: ["دیپلم شبانه", "خستگی اون همه شب از تنم در رفت.", "cap"],
  manager: ["اولین مدیر", "از امروز یکی دیگه هم هوای کار رو داره.", "people"],
  invest: ["اولین سرمایه‌گذاری", "یه تیکه از پولم رو برای فردام کنار گذاشتم.", "chart"],
  rich1: ["اولین میلیارد", "نشستم صفرهاشو یکی‌یکی شمردم.", "cash"],
  estate: ["اولین ملک سرمایه‌ای", "یه قدم دیگه برای روزی که کمتر کار کنم.", "pin"],
  wed: ["هم‌خونه با نوید", "دیگه چای رو برای دو نفر دم می‌کنم.", "heart"],
  kid: ["یه صندلی توی کلاس", "خرج درس یه پسر رو قبول کردم. دلم روشنه.", "book"],
  peak: ["اوج کارم", "کاش می‌شد این روز رو به خودِ اون موقع‌م نشون بدم.", "crown"],
  sultan: ["سلطان شهر", "هنوزم وقتی از کوچه‌مون رد می‌شم، یاد روز اول می‌افتم.", "crown"],
} as const;
export type MemoryId = keyof typeof memories;
export type Memory = { id: MemoryId; generation: number; date: string | null; ref?: string; wages?: number };
const known = (id: unknown): id is MemoryId => typeof id === "string" && Object.hasOwn(memories, id);
export function remember(s: GameState, id: string, ref?: string, wages?: number) {
  if (!known(id) || s.album.some((m) => m.id === id && m.generation === s.generation)) return;
  s.album.push({ id, generation: s.generation, date: dateText(s), ...(ref && { ref }), ...(wages && { wages }) });
}
export function souvenir(id: MemoryId, ref?: string) {
  if (!ref) return;
  switch (id) {
    case "job":
    case "peak":
      return JOBS.find((x) => x.id === ref);
    case "room":
    case "apt":
      return HOMES.find((x) => x.id === ref);
    case "motor":
    case "car":
      return VEHICLES.find((x) => x.id === ref && x.kind === (id === "motor" ? "bike" : "car"));
    case "biz":
      return BUSINESSES.find((x) => x.id === ref);
    case "lesson":
      return Object.hasOwn(SKILLS, ref) ? SKILLS[ref as keyof typeof SKILLS] : undefined;
  }
}
function stamp(date: unknown) {
  if (typeof date !== "string" || date.length > 32) return 0;
  const [d, m, y, ...extra] = date.replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 1776)).split(" ");
  const month = MONTHS.indexOf(m);
  if (
    extra.length ||
    !/^\d{4}$/.test(y) ||
    month < 0 ||
    !/^\d{1,2}$/.test(d) ||
    +d < 1 ||
    +d > monthLength(month, +y)
  )
    return 0;
  return +y * 10000 + (month + 1) * 100 + +d;
}
function onDay(s: GameState, day: number) {
  let left = s.totalDays - day;
  if (!Number.isSafeInteger(left) || day < 0 || left < 0 || left > 100000) return null;
  let { year, month, day: d } = s;
  while (left >= d) {
    left -= d;
    if (--month < 0) {
      month = 11;
      year--;
    }
    d = monthLength(month, year);
  }
  return dateText({ ...s, year, month, day: d - left });
}

function recover(s: GameState, garage: unknown) {
  const found: Memory[] = [];
  function add(id: MemoryId, date: string | null = null, ref?: string, wages?: number) {
    found.push({ id, date, ref, generation: s.generation, wages });
  }
  // Old logs are newest first and limited to 40 entries. Never use the import date.
  for (const entry of s.log.slice(0, 40).reverse()) {
    if (!entry || !stamp(entry.date)) continue;
    const { date, text } = entry;
    const job = JOBS.find((j) => text === "استخدام شدی: " + j.name);
    if (job && (!s.careerHistory.length || job.id === s.careerHistory[0])) add("job", date, job.id);
    for (const h of HOMES) {
      if (text === "صاحب‌خانه شدی: " + h.name) add("apt", date, h.id);
      if (text === "اسباب‌کشی به " + h.name) add("room", date, h.id);
    }
    const v = VEHICLES.find((x) => text === "خرید " + x.name);
    if (v && v.kind !== "cycle") add(v.kind === "bike" ? "motor" : "car", date, v.id);
    const b = BUSINESSES.find((x) => text === "افتتاح " + x.name);
    if (b) add("biz", date, b.id);
    if (text === "مدرک دیپلم (شبانه) رو گرفتی!") add("diploma", date);
    for (const [id, k] of Object.entries(SKILLS))
      if (text === "آفرین! " + k.name + " رو رسوندی به سطح ۱") add("lesson", date, id);
  }
  for (const id of s.vehicles) {
    const v = VEHICLES.find((x) => x.id === id);
    const old = (garage as Record<string, { bought?: number }> | undefined)?.[id];
    if (v && v.kind !== "cycle")
      add(v.kind === "bike" ? "motor" : "car", typeof old?.bought === "number" ? onDay(s, old.bought) : null, id);
  }
  if (s.sharedSince !== null) add("wed", onDay(s, s.sharedSince));
  if (s.children.length) add("kid", onDay(s, s.children[0]));
  if (s.careerHistory.length) add("job", null, s.careerHistory[0]);
  if (s.ownedHomes.length) add("apt", null, HOMES[s.ownedHomes[0]]?.id);
  if (Object.keys(s.businesses).length) add("biz", null, Object.keys(s.businesses)[0]);
  if (s.statement && s.statement.wages > 0) {
    const first = Object.values(s.pathMonths).reduce((a, b) => a + b, 0) === 1;
    add("salary", first ? onDay(s, s.statement.day) : null, undefined, first ? s.statement.wages : undefined);
  }
  if (s.home > 0 && !s.homeOwned) add("room", null, HOMES[s.home].id);
  for (const id of [...s.claimed, ...s.earned]) {
    if (known(id) && id !== "room" && !(s.generation > 1 && (id === "lesson" || id === "diploma"))) add(id);
  }
  return found.sort((a, b) => (stamp(a.date) || Infinity) - (stamp(b.date) || Infinity));
}
export function restoreAlbum(s: GameState, raw: unknown, garage: unknown) {
  const entries = Array.isArray(raw) ? raw : recover(s, garage);
  const seen = new Set<string>();
  s.album = [];
  for (const m of entries) {
    if (
      !m ||
      !known(m.id) ||
      !Number.isSafeInteger(m.generation) ||
      m.generation < 1 ||
      m.generation > s.generation
    )
      continue;
    const key = m.generation + "-" + m.id;
    if (seen.has(key)) continue;
    seen.add(key);
    s.album.push({
      id: m.id,
      generation: m.generation,
      date: stamp(m.date) ? m.date : null,
      ...(typeof m.ref === "string" && souvenir(m.id, m.ref) && { ref: m.ref }),
      ...(m.id === "salary" && Number.isFinite(m.wages) && m.wages > 0 && { wages: m.wages }),
    });
  }
  s.album.sort((a, b) => a.generation - b.generation || stamp(a.date) - stamp(b.date));
}
