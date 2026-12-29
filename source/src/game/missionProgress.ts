import { monthLength, type GameState } from "./engine";
import type { Goal } from "./events";
import type { Mission } from "./life";
import { finished } from "./progression";

const partial = (ratio: number) => Math.max(0, Math.min(99, Math.floor(ratio * 100)));

export function goalProgress(s: GameState, g: Goal) {
  if (finished(s, g)) return 100;
  // Salary settles on the next first of the month, including short Esfand.
  if (g.id === "salary" && s.job) {
    return partial((s.day - s.workStartDay) / Math.max(1, monthLength(s.month, s.year) - s.workStartDay + 1));
  }
  if (g.id === "diploma") return partial(s.training.find((t) => t.id === "diploma")?.progress ?? 0);
  return 0;
}
export function dailyProgress(s: GameState, m: Mission) {
  if (s.daily.claimed.includes(m.id) || m.progress(s) >= m.goal) return 100;
  return m.id === "days" ? partial(m.progress(s) / m.goal) : 0;
}
