import { JOBS, type Job } from "./data";
import type { GameState } from "./engine";

// A branch can converge with another one. Past jobs stay reachable even after a layoff.
export const routes: Record<string, string[]> = {
  porter: ["cleaner", "warehouse", "apprentice"],
  cleaner: ["shopboy", "restaurant", "nurse"],
  warehouse: ["courier", "clerk", "shopboy"],
  apprentice: ["repair", "technician", "designer"],
  shopboy: ["restaurant", "seller", "clerk"],
  restaurant: ["seller", "nurse", "clerk"],
  seller: ["marketer", "accountant", "designer"],
  marketer: ["salesmgr", "designer", "clerk"],
  salesmgr: ["pm", "director", "lawyer"],
  courier: ["taxi", "fleet", "technician"],
  taxi: ["fleet", "pilot", "clerk"],
  fleet: ["pilot", "pm", "engineer"],
  repair: ["mechanic", "technician", "junior"],
  mechanic: ["engineer", "technician", "fleet"],
  technician: ["junior", "designer", "engineer"],
  junior: ["senior", "engineer", "pm"],
  senior: ["pm", "architect", "director"],
  clerk: ["accountant", "designer", "nurse"],
  designer: ["junior", "architect", "pm"],
  accountant: ["pm", "lawyer", "salesmgr"],
  pm: ["director", "architect", "lawyer"],
  nurse: ["doctor", "engineer", "lawyer"],
  engineer: ["architect", "doctor", "pm"],
  pilot: ["director"],
  lawyer: ["director"],
  architect: ["director"],
  barista: ["restaurant", "seller", "marketer"],
  chef: ["salesmgr", "marketer", "clerk"],
  trainer: ["nurse", "marketer", "clerk"],
  reporter: ["marketer", "designer", "lawyer"],
  filmmaker: ["designer", "pm", "architect"],
  phonefix: ["technician", "repair", "junior"],
};
export function nextJobs(id: string | null) {
  return (id ? (routes[id] ?? []) : ["porter"]).map((k) => JOBS.find((j) => j.id === k)!);
}
export function historyOf(s: GameState) {
  return [
    ...new Set([
      ...Object.keys(s.jobMonths).filter((id) => s.jobMonths[id] > 0),
      ...s.careerHistory,
      ...(s.job ? [s.job] : []),
    ]),
  ].filter((id) => JOBS.some((j) => j.id === id));
}
export function discovered(s: GameState, j: Job) {
  if (
    j.id === "porter" ||
    j.id === s.job ||
    s.invitations.includes(j.id) ||
    s.careerHistory.includes(j.id) ||
    s.jobMonths[j.id]
  )
    return true;
  if (j.invitation) return false;
  return nextJobs(s.job).includes(j);
}
