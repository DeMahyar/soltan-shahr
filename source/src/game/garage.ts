import { VEHICLES, type Job } from "./data";
import type { GameState } from "./engine";

export type Vehicle = (typeof VEHICLES)[number];
export type Bid = { token: number; buyer: number; amount: number; day: number };
export type VehicleRecord = { bought: number; damage: number; listing: null | { due: number; bids: Bid[] } };
export type VehicleAction =
  | { t: "advertise"; id: string }
  | { t: "withdraw"; id: string }
  | { t: "rejectBid" | "sellVehicle"; id: string; token: number };
export const buyers = [
  ["نوید", "واسه رفت‌وآمد خودم می‌خوامش.", "student"],
  ["آقای راد", "اگه سر قیمت کنار بیایم، نقدی می‌خرم.", "attorney"],
  ["آرین", "همین مدل رو می‌خواستم. امروز معامله کنیم؟", "reporter"],
  ["حمید", "همین الان می‌تونم بیام پای معامله.", "cafe"],
  ["سامان", "یه کم بیشتر می‌دم، بذارش واسه من!", "director"],
  ["کامران", "با این قیمت برای من می‌صرفه.", "chef"],
] as const;
export const vehicleById = (id: string) => VEHICLES.find((v) => v.id === id);
export const freshRecord = (s: GameState): VehicleRecord => ({ bought: s.totalDays, damage: 0, listing: null });
export const parkedId = (s: GameState) => s.vehicles.at(-1);
export function meetsVehicle(j: Job, ids: string[]) {
  if (!j.vehicle) return true;
  return ids.some((id) => {
    const v = vehicleById(id);
    return v && v.level >= j.vehicle! && (!j.kind || j.kind === v.kind);
  });
}
export function vehicleInfo(s: GameState, v: Vehicle) {
  const rec = s.garage[v.id] ?? freshRecord(s);
  const age = Math.max(0, s.totalDays - rec.bought);
  const condition = Math.max(25, 100 - Math.floor(age / (v.kind === "car" ? 26 : 18)) - rec.damage);
  const factor = Math.max(0.48, 1 - age / 4800);
  const value = v.price * s.priceIndex * factor * (0.38 + (0.62 * condition) / 100);
  return { age, condition, value, listing: rec.listing };
}
export function damageVehicle(s: GameState, kind: Vehicle["kind"], damage: number) {
  const id = [...s.vehicles].reverse().find((id) => vehicleById(id)?.kind === kind);
  if (!id) return;
  const r = (s.garage[id] ??= freshRecord(s));
  r.damage = Math.min(75, r.damage + damage);
  if (r.listing) {
    r.listing.bids = [];
    r.listing.due = s.totalDays + 2;
  }
}
// Offers remain fixed once made. A unique serial rejects stale taps, even after repurchase.
export function updateListings(s: GameState, random: () => number) {
  for (const id of s.vehicles) {
    const l = s.garage[id]?.listing,
      v = vehicleById(id);
    if (!l || !v || s.totalDays < l.due) continue;
    const available = buyers.map((_, i) => i).filter((i) => !l.bids.some((b) => b.buyer === i));
    const buyer = available[Math.floor(random() * available.length)];
    const fraction = [0.71, 0.78, 0.85, 0.75, 0.91, 0.68][buyer] + random() * 0.025;
    const amount = Math.round(vehicleInfo(s, v).value * fraction * 100) / 100;
    l.bids.push({ token: ++s.bidSerial, amount, buyer, day: s.totalDays });
    if (l.bids.length > 3) l.bids.shift();
    l.due = s.totalDays + 3 + Math.floor(random() * 4);
  }
}
