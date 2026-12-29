// Save format, validation, rotating backups and migration. Works on any Storage-like object so it is testable.
import { restoreAlbum } from "./album";
import { MAX_LEVEL, recordProgress } from "./progression";
import { EVENTS, GOALS } from "./events";
import { freshRecord, vehicleById, buyers, type Bid } from "./garage";
import { ASSETS, HOMES, JOBS, OUTFITS } from "./data";
import { OFFLINE_DAY_MS, OFFLINE_MAX_DAYS, newGame, note, type GameState } from "./engine";

export interface KV {
  readonly length: number;
  key(i: number): string | null;
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}
export const SAVE_KEY = "soltan-shahr-save";
export const BACKUP_KEYS = [1, 2, 3].map((n) => `${SAVE_KEY}.b${n}`);
export const CORRUPT_KEY = `${SAVE_KEY}.corrupt`;
export const LEGACY_KEY = `${SAVE_KEY}.legacy`;
export const LEGACY_SEEN_KEY = `${SAVE_KEY}.legacy-seen`;

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => !!x && typeof x === "object" && !Array.isArray(x);
const num = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const json = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
};

/** Returns a complete v2 state from a v1 (previous rebuild) or v2 save, or null if it cannot be trusted. */
export function parseSave(raw: string): GameState | null {
  const d = json(raw);
  if (!isObj(d) || (d.v !== 1 && d.v !== 2)) return null;
  if (!num(d.money) || !num(d.totalDays) || !num(d.day) || !num(d.month) || !num(d.year)) return null;
  if (!isObj(d.stats) || !isObj(d.skills) || !Array.isArray(d.degrees) || !isObj(d.pathMonths)) return null;
  const base = newGame(num(d.lastSeen) ? d.lastSeen : 0, num(d.seed) ? d.seed : 1);
  if (!Object.keys(base.stats).every((k) => num((d.stats as Obj)[k]))) return null;
  // shallow defaults: fields with the wrong type fall back to a new-game value
  const out = { ...base } as unknown as Obj;
  for (const [k, def] of Object.entries(base)) {
    const v = d[k];
    if (v === undefined) continue;
    if (def === null) out[k] = v;
    else if (Array.isArray(def)) {
      if (Array.isArray(v)) out[k] = v;
    } else if (isObj(def)) {
      if (isObj(v)) out[k] = { ...def, ...v };
    } else if (typeof v === typeof def && (typeof v !== "number" || Number.isFinite(v))) out[k] = v;
  }
  const s = out as unknown as GameState;
  s.v = 2;
  if (!Number.isSafeInteger(s.practiceSerial) || s.practiceSerial < 0) s.practiceSerial = 0;
  if (!Number.isInteger(s.workStartDay) || s.workStartDay < 1 || s.workStartDay > 31) s.workStartDay = 1;
  s.name = "کاوه";
  // Preserve the household milestone and contact history from earlier profiles.
  if (!("sharedSince" in d) && num(d.married)) s.sharedSince = d.married;
  if (!num(s.sharedSince)) s.sharedSince = null;
  for (const contacts of [s.people, s.cooldowns, s.lastContact]) {
    for (const [old, current] of [
      ["mom", "uncle"],
      ["maryam", "brother"],
    ]) {
      if (num(contacts[old])) contacts[current] = Math.max(contacts[old], contacts[current] ?? 0);
      delete contacts[old];
    }
  }
  if (s.pendingEvent === "mom") s.pendingEvent = "uncle";
  if (s.pendingEvent === "wedding") s.pendingEvent = "gathering";
  if ("gender" in d || "married" in d) {
    const obsolete =
      /عروسی|خواستگاری|ازدواج|مریم|مامان|مادر|دختر|سارا|خانم|نورسیده|فرزند|همسر|به دنیا اومد|اسم و ظاهر/;
    s.log = s.log.filter((e) => typeof e?.text === "string" && !obsolete.test(e.text));
    s.notices = s.notices.filter((e) => e && String(e.kind) !== "wedding" && !obsolete.test(e.title + e.text));
  }
  s.firstHome =
    s.tutorial === 0 && s.totalDays === 0 && s.home === 0 && (d.firstHome === 0 || d.firstHome === 1)
      ? d.firstHome
      : null;
  if (s.job && !JOBS.some((j) => j.id === s.job)) s.job = null;
  const known = (id: unknown): id is string => typeof id === "string" && JOBS.some((j) => j.id === id);
  s.careerHistory = Array.from(
    new Set(
      [...s.careerHistory, ...Object.keys(s.jobMonths).filter((id) => s.jobMonths[id] > 0), s.job].filter(known),
    ),
  );
  s.invitations = Array.from(
    new Set(
      [...s.invitations, ...s.careerHistory].filter(
        (id) => known(id) && JOBS.some((j) => j.id === id && j.invitation),
      ),
    ),
  );
  s.streetTurn = Math.max(0, Math.floor(s.streetTurn));
  s.reputation = Math.max(0, Math.min(100, s.reputation));
  s.conditioning = Math.max(0, Math.min(50, s.conditioning));
  if (s.pendingEvent && !EVENTS.some((e) => e.id === s.pendingEvent)) s.pendingEvent = null;
  s.eventSeconds = Math.max(0, Math.min(600, s.eventSeconds));
  s.offlineBank = Math.max(0, Math.min(OFFLINE_MAX_DAYS, s.offlineBank ?? OFFLINE_MAX_DAYS));
  s.offlineCarry = Math.max(0, Math.min(OFFLINE_DAY_MS - 1, s.offlineCarry));
  for (const k of ["income", "costs", "wages"] as const) if (!num(s.ledger[k]) || s.ledger[k] < 0) s.ledger[k] = 0;
  if (
    s.statement &&
    (!isObj(s.statement) ||
      !["wages", "income", "costs", "net", "day"].every((k) => num((s.statement as unknown as Obj)[k])))
  )
    s.statement = null;
  // Old saves already paid each previous day in cash. Do not accrue those days a second time.
  if (!isObj(d.ledger) && s.loan) {
    const paid = (s.loan.installment * (s.day - 1)) / 30;
    s.loan.left = Math.max(0, s.loan.left - paid);
    s.loan.credit = paid;
  }
  s.vehicles = [...new Set(s.vehicles.filter((id) => !!vehicleById(id)))];
  s.garage = {};
  for (const id of s.vehicles) {
    const rec = (s.garage[id] = freshRecord(s));
    const old = isObj(d.garage) ? d.garage[id] : null;
    if (!isObj(old)) continue;
    if (num(old.bought)) rec.bought = Math.max(0, Math.min(old.bought, s.totalDays));
    if (num(old.damage)) rec.damage = Math.max(0, Math.min(75, old.damage));
    const l = old.listing;
    if (!isObj(l) || !num(l.due) || !Array.isArray(l.bids)) continue;
    const bids: Bid[] = l.bids
      .filter(
        (b) =>
          isObj(b) &&
          num(b.token) &&
          num(b.buyer) &&
          buyers[b.buyer] &&
          num(b.day) &&
          num(b.amount) &&
          b.amount > 0 &&
          b.amount < vehicleById(id)!.price * s.priceIndex,
      )
      .slice(-3);
    s.bidSerial = Math.max(s.bidSerial, ...bids.map((b) => b.token));
    rec.listing = { bids, due: l.due };
  }
  if (!HOMES[s.home]) s.home = 0;
  if (!OUTFITS.some((o) => o.id === s.outfit)) s.outfit = "poor";
  for (const a of ASSETS) if (!num(s.prices[a.id]) || s.prices[a.id] <= 0) s.prices[a.id] = a.base;
  if (d.v === 1) {
    if (num(s.people.rahim)) {
      s.people.naser = s.people.rahim;
      delete s.people.rahim;
    }
    for (const id of Object.keys(s.people)) s.lastContact[id] = s.totalDays;
    if (s.totalDays > 30) s.tutorial = -1;
    note(s, "پیشرفتت به نسخه‌ی ۰٫۴ منتقل شد.");
    s.notices = [
      {
        kind: "info",
        title: "نسخه‌ی تازه",
        text: "پیشرفتت کامل منتقل شد. از این به بعد بی‌توجهی به نیازها اخطار، اخراج و بیمارستان دارد.",
      },
    ];
  }
  // Players from before staged access keep every menu, even if they sold their assets.
  s.level = num(d.level) ? Math.min(MAX_LEVEL, Math.max(1, Math.floor(d.level))) : MAX_LEVEL;
  s.claimed = [...new Set(s.claimed.filter((id) => typeof id === "string"))];
  s.earned = [...new Set(s.earned.filter((id) => !s.claimed.includes(id) && GOALS.some((g) => g.id === id)))];
  s.album = [];
  recordProgress(s);
  restoreAlbum(s, d.album, d.garage);
  return s;
}

// ---------- older, incompatible saves (0.3 and earlier) ----------
export interface Legacy {
  key: string;
  raw: string;
}
export function readLegacy(key: string, raw: string): Legacy | null {
  const d = json(raw);
  if (!isObj(d) || d.v === 1 || d.v === 2) return null;
  const named = /soltan|sultan|shahr|سلطان/i.test(key);
  const inner = [d, d.state, d.player, d.data].filter(isObj);
  const looksLikeGame = inner.some(
    (o) => ("money" in o || "cash" in o) && ["day", "job", "skills", "age", "stats"].some((k) => k in o),
  );
  if (!looksLikeGame && !(named && Object.keys(d).length > 2)) return null;
  return { key, raw };
}
export function findLegacy(store: KV): Legacy | null {
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i);
    if (!key || key === "soltan-shahr-sound" || (key.startsWith(SAVE_KEY) && key !== LEGACY_KEY)) continue;
    const hit = readLegacy(key, store.getItem(key) ?? "");
    if (hit) return hit;
  }
  return null;
}
/** The old format is unknown, so keep a welcome-back grant. The old data is never touched. */
export function fromLegacy(_l: Legacy, now: number): GameState {
  const s = newGame(now);
  s.level = MAX_LEVEL;
  s.money = 30;
  note(s, "خوش برگشتی! هدیه‌ی بازیکن قدیمی: ۳۰ میلیون.");
  return s;
}

// ---------- load / store ----------
export type Loaded =
  | { status: "new"; legacy: Legacy | null }
  | { status: "ok"; state: GameState }
  | { status: "recovered"; state: GameState }
  | { status: "corrupt"; raw: string };

export function loadSave(store: KV): Loaded {
  const main = store.getItem(SAVE_KEY);
  const state = main ? parseSave(main) : null;
  if (state) return { status: "ok", state };
  if (main) {
    const old = readLegacy(SAVE_KEY, main);
    // keep the unreadable data before anything can overwrite it
    safeSet(store, old ? LEGACY_KEY : CORRUPT_KEY, main);
    if (old) return { status: "new", legacy: old };
  }
  for (const k of BACKUP_KEYS) {
    const raw = store.getItem(k);
    const s = raw ? parseSave(raw) : null;
    if (s) return { status: "recovered", state: s };
  }
  if (main) return { status: "corrupt", raw: main };
  return { status: "new", legacy: store.getItem(LEGACY_SEEN_KEY) ? null : findLegacy(store) };
}
function safeSet(store: KV, k: string, v: string) {
  try {
    store.setItem(k, v);
    return true;
  } catch {
    return false;
  }
}
/** With rotate, the previous good save moves into the backup chain first. A broken main never enters it. */
export function writeSave(store: KV, s: GameState, rotate = false) {
  if (rotate) {
    const prev = store.getItem(SAVE_KEY);
    if (prev && parseSave(prev)) {
      for (let i = BACKUP_KEYS.length - 1; i > 0; i--) {
        const older = store.getItem(BACKUP_KEYS[i - 1]);
        if (older) safeSet(store, BACKUP_KEYS[i], older);
      }
      safeSet(store, BACKUP_KEYS[0], prev);
    }
  }
  return safeSet(store, SAVE_KEY, JSON.stringify(s));
}
export function wipeSave(store: KV) {
  for (const k of [SAVE_KEY, ...BACKUP_KEYS, CORRUPT_KEY]) store.removeItem(k);
  safeSet(store, LEGACY_SEEN_KEY, "1");
}
