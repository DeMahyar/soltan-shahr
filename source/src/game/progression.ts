import { remember } from "./album";
import type { Action, GameState } from "./engine";
import { VEHICLES, HOMES, PHONES, OUTFITS, BUSINESSES } from "./data";
import { GOALS, type Goal } from "./events";

export const stages = [
  { at: 3, label: "آموزش، روابط و خرید موتور", icon: "cap" },
  { at: 5, label: "خودرو و خونه‌های بزرگ‌تر", icon: "car" },
  { at: 8, label: "راه‌اندازی کسب‌وکار", icon: "store" },
  { at: 12, label: "بانک، سرمایه‌گذاری و املاک", icon: "chart" },
  { at: 15, label: "مدیر و شعبه‌های تازه", icon: "crown" },
] as const;
export const MAX_LEVEL = 15;
const levelByFeature: Record<string, number> = {
  learn: 3,
  skills: 3,
  people: 3,
  vehicle: 3,
  clothes: 3,
  phone: 3,
  items: 3,
  car: 5,
  lux: 5,
  biz: 8,
  bank: 12,
  estate: 12,
  market: 12,
  management: 15,
};
export const available = (s: GameState, feature: string) => s.level >= (levelByFeature[feature] ?? 1);
export const homeLevel = (i: number) => (i <= 1 ? 1 : 5);
export function requiredLevel(a: Action): number {
  switch (a.t) {
    case "vehicle":
      return VEHICLES.find((v) => v.id === a.id)?.kind === "car" ? 5 : 3;
    case "rent":
      return homeLevel(a.i);
    case "train":
    case "practice":
    case "challenge":
    case "outfit":
    case "item":
    case "phone":
    case "person":
    case "moveIn":
    case "child":
      return 3;
    case "bizBuy":
      return 8;
    case "deposit":
    case "asset":
    case "property":
    case "buyHome":
    case "loan":
      return 12;
    case "bizUp":
    case "bizManager":
      return 15;
    case "mission":
      return a.id === "study" || a.id === "visit" ? 3 : 1;
    default:
      return 1; // Never block selling, collecting or repaying.
  }
}

// No XP for buying/selling, toggling a class or changing jobs repeatedly.
// Career, study and real savings are alternative routes. Spending never takes levels away.
function earnedLevel(s: GameState) {
  const months = Object.values(s.pathMonths).reduce((a, b) => a + b, 0);
  const skills = Object.values(s.skills).reduce((a, b) => a + b, 0);
  const cash = s.money / s.priceIndex;
  const base =
    s.job || s.careerHistory.length || s.totalDays >= 14 || s.daily.count.gig >= 3
      ? 3
      : s.daily.count.care || s.daily.count.gig || s.totalDays >= 5
        ? 2
        : 1;
  const career = months ? 4 + months + Math.min(3, Math.floor(skills / 2)) : 0;
  const independent = cash >= 350 ? 15 : cash >= 145 ? 12 : cash >= 65 ? 8 : cash >= 28 ? 5 : 1;
  const training = skills ? 4 + Math.floor(skills / 3) : 1;
  // Reserve the last unlock for a real management opportunity. A player
  // saving instead of investing can reach it without buying anything.
  const operator = Object.keys(s.businesses).length > 0 || Object.values(s.properties).some((n) => n > 0);
  return Math.max(
    s.level,
    operator ? MAX_LEVEL : independent,
    Math.min(MAX_LEVEL - 1, Math.max(base, career, training)),
  );
}
export function levelHint(s: GameState) {
  if (s.level < 3) return "اولین شغلت رو بگیر تا به سطح ۳ برسی.";
  if (s.level < 5) return "تا اولین تسویهٔ حقوق سر کار بمون تا به سطح ۵ برسی.";
  if (s.level < 12) return "با سابقهٔ کار، یاد گرفتن مهارت و پس‌انداز، سطحت بالاتر می‌ره.";
  if (s.level < MAX_LEVEL) return "برای سطح ۱۵ یه کاسبی راه بنداز، ملک سرمایه‌ای بخر یا پس‌اندازت رو بیشتر کن.";
  return "";
}
const goalLevels: Record<string, number> = {
  lesson: 3,
  clothes: 3,
  skill: 3,
  phone: 3,
  motor: 3,
  diploma: 3,
  wed: 3,
  kid: 3,
  promo: 3,
  rich1: 8,
  peak: 8,
  yard: 5,
  car: 5,
  biz: 8,
  biz3: 8,
  company: 8,
  sultan: 8,
  manager: 15,
  invest: 12,
  apt: 12,
  estate: 12,
  luxury: 5,
  villa: 12,
};
export const visibleGoal = (s: GameState, g: Goal) => s.level >= (goalLevels[g.id] ?? 1);
export const finished = (s: GameState, g: Goal) => s.claimed.includes(g.id) || s.earned.includes(g.id) || g.done(s);

// Called only on a fresh state, never on a failed action or a read-only UI query.
export function recordProgress(s: GameState) {
  s.level = earnedLevel(s);
  for (const g of GOALS) {
    if (visibleGoal(s, g) && !s.claimed.includes(g.id) && !s.earned.includes(g.id) && g.done(s)) {
      s.earned.push(g.id);
      if (["manager", "invest", "rich1", "estate", "wed", "kid", "peak", "sultan"].includes(g.id))
        remember(s, g.id, g.id === "peak" ? (s.job ?? undefined) : undefined);
    }
  }
}

export const goalCosts: Partial<Record<string, number>> = {
  room: HOMES[1].deposit,
  yard: HOMES[2].deposit,
  phone: PHONES[1].price,
  clothes: Math.min(...OUTFITS.filter((o) => o.price > 0).map((o) => o.price)),
  motor: Math.min(...VEHICLES.filter((v) => v.kind === "bike").map((v) => v.price)),
  car: Math.min(...VEHICLES.filter((v) => v.kind === "car").map((v) => v.price)),
  biz: Math.min(...BUSINESSES.map((b) => b.price)),
};
export function goalsFor(s: GameState) {
  const list = GOALS.filter((g) => visibleGoal(s, g));
  const ready = list.find((g) => !s.claimed.includes(g.id) && finished(s, g));
  const todo = list.filter((g) => !finished(s, g));
  const savings = s.money / s.priceIndex;
  // Keep a reserve for living expenses. Suggest a free or nearer milestone before a costly one.
  const priority = [
    "job",
    "gig",
    "lesson",
    "salary",
    "needs",
    "skill",
    "room",
    "clothes",
    "motor",
    "phone",
    "biz",
    "car",
    "promo",
    "diploma",
    "yard",
    "invest",
    "manager",
    "wed",
    "kid",
  ];
  const next =
    priority
      .map((id) => todo.find((g) => g.id === id))
      .find((g) => {
        if (!g) return false;
        switch (g.id) {
          case "job":
            return !s.job && (s.totalDays < 14 || !s.training.length);
          case "gig":
            return s.stats.energy >= 35;
          case "lesson":
            return savings >= 4 && !s.training.length;
          case "salary":
            return !!s.job;
          case "needs":
            return s.totalDays >= 5;
          case "skill":
            return !!s.training.length || savings >= 6;
          case "promo":
            return !!s.job && s.level >= 5;
          case "diploma":
            return s.level >= 5;
          case "invest":
            return savings >= 20;
          case "manager":
            return Object.keys(s.businesses).length > 0;
          case "wed":
            return s.home >= 1;
          case "kid":
            return s.sharedSince !== null;
          default:
            return savings >= (goalCosts[g.id] ?? Infinity) + 4;
        }
      }) ?? todo[0];
  return { list, ready, next };
}
