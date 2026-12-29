import { useEffect, useRef } from "react";
import { sound } from "@/audio/mixer";
import type { Action } from "@/game/engine";
import { Sprite } from "./Sprite";

const thoughts = [
  "دیشب باز از سقف آب چکید. دیگه خسته شدم از این وضع…",
  "باید یه سر و سامونی به زندگیم بدم. اول از همه، یه کار درست‌وحسابی پیدا کنم.",
];

export function FirstHome({ step, dispatch }: { step: 0 | 1; dispatch: (a: Action) => void }) {
  const lastTap = useRef(-Infinity);
  const advance = () => {
    const now = performance.now();
    if (now - lastTap.current < 480) return;
    lastTap.current = now;
    dispatch({ t: "firstHome", from: step });
  };
  useEffect(() => sound.firstHome(step), [step]);
  return (
    <main className="shell first-home">
      <button type="button" id="home-next" onClick={advance}>
        <span className="first-thought" data-step={step} aria-live="polite">
          <strong>کاوه</strong>
          <span key={step}>{thoughts[step]}</span>
        </span>
        <span className="first-kaveh">
          <Sprite src="/a/hero/poor-sad.webp" className="anim-sway" alt="کاوه توی خونهٔ کلنگی" />
        </span>
        <span className="home-action">
          {step ? "بزن بریم" : "ادامه"}{" "}
          <svg
            width="23"
            height="23"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M20 12H4m7-7-7 7 7 7" />
          </svg>
        </span>
      </button>
    </main>
  );
}
