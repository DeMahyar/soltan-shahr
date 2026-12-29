// Character state machine: a single prioritized rule list so reactions never fight each other.
import { heroSrc, outfitSrc, type Art } from "./assets";
import { OUTFITS } from "./data";
import type { GameState } from "./engine";

export type Pose =
  | "idle"
  | "happy"
  | "sad"
  | "tired"
  | "sick"
  | "think"
  | "phone"
  | "celebrate"
  | "angry"
  | "kind"
  | "proud";
export interface CharacterView {
  pose: Pose;
  src: string;
  bubble: string | null;
  anim: string;
  emote: string | null;
}

const RULES: { pose: Pose; bubble: string; when: (s: GameState) => boolean }[] = [
  { pose: "sick", bubble: "روی تخت بیمارستانم…", when: (s) => s.hospital > 0 },
  { pose: "sick", bubble: "حالم خوب نیست… دکتر لازم دارم", when: (s) => s.stats.health < 30 },
  { pose: "tired", bubble: "دارم از خستگی غش می‌کنم", when: (s) => s.stats.energy < 22 },
  { pose: "sad", bubble: "شکمم قار و قور می‌کنه", when: (s) => s.stats.satiety < 25 },
  { pose: "sad", bubble: "بدهی خفه‌ام کرده!", when: (s) => s.money < 0 },
  { pose: "sad", bubble: "دلم گرفته…", when: (s) => s.stats.mood < 30 },
  { pose: "think", bubble: "یه دوش حسابی لازم دارم!", when: (s) => s.stats.hygiene < 22 },
  { pose: "phone", bubble: "یه زنگ به رفقا بزنم", when: (s) => s.stats.social < 20 },
];
const ART: Record<Pose, Art> = {
  angry: "angry",
  kind: "kind",
  proud: "proud",
  idle: "idle",
  happy: "happy",
  celebrate: "celebrate",
  sad: "sad",
  tired: "sad",
  sick: "sad",
  think: "idle",
  phone: "idle",
};
const EMOTE: Partial<Record<Pose, string>> = { tired: "nap", sick: "medkit", think: "idea", phone: "phone" };

export function characterView(s: GameState, acting?: Pose): CharacterView {
  let pose: Pose = "idle";
  let bubble: string | null = null;
  const rule = RULES.find((r) => r.when(s));
  // a low need always shows, even right after good news
  if (acting) pose = acting;
  else if (s.reaction && !rule) pose = s.reaction.pose;
  else if (rule) {
    pose = rule.pose;
    bubble = rule.bubble;
  } else {
    // ambient variety, changes every few game days
    const cycle: Pose[] = [
      "idle",
      "idle",
      s.training.length ? "think" : "idle",
      "phone",
      "idle",
      s.stats.mood > 75 ? "happy" : "idle",
    ];
    pose = cycle[Math.floor(s.totalDays / 4) % cycle.length];
    if (!s.job && pose === "idle") bubble = "باید یه کاری پیدا کنم";
  }
  const outfit = OUTFITS.find((o) => o.id === s.outfit) ?? OUTFITS[0];
  const tier = outfit.family === "solo" ? (outfit.formality >= 2 ? "rich" : "mid") : outfit.family;
  const src =
    outfit.family === "solo" && !acting && !["proud", "angry", "kind", "sad"].includes(pose)
      ? outfitSrc(outfit.id)
      : heroSrc(tier, ART[pose]);
  const anim =
    pose === "angry"
      ? "anim-guard"
      : pose === "kind"
        ? "anim-kind"
        : pose === "proud"
          ? "anim-proud"
          : pose === "celebrate"
            ? "anim-jump"
            : pose === "tired" || pose === "sick"
              ? "anim-sway"
              : "anim-breathe";
  return { pose, src, bubble, anim, emote: EMOTE[pose] ?? null };
}
