// Single source of truth for every image path, so tests can check that all of them exist.

export type Art = "idle" | "happy" | "sad" | "celebrate" | "angry" | "kind" | "proud";
export const heroSrc = (tier: "poor" | "mid" | "rich", art: Art) => `/a/hero/${tier}-${art}.webp`;
export const outfitSrc = (id: string) => `/a/outfit/${id}.webp`;
export const GUIDE_SRC = "/a/outfit/guide.webp";
export const CHILD_SRC = "/a/outfit/child.webp";
export const HOME_IDS = ["shed", "room", "yard", "apartment", "modern", "luxury", "penthouse", "villa"];
export const homeImg = (i: number) => `/a/home/${HOME_IDS[i]}.webp`;
export const FOOD_IMG = ["bread", "ash", "ghormeh", "kebab", "feast"];
export const BROTHER_SRC = "/a/street/student.webp";
