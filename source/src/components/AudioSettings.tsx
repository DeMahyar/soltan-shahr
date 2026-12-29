"use client";
import { useState } from "react";
import { sound, preferences, labels, type Channel } from "@/audio/mixer";
import { fa } from "./ui";

export function AudioSettings() {
  const [mix, set] = useState(preferences);
  function change(id: Channel, patch: Partial<typeof mix.music>) {
    const next = { ...mix, [id]: { ...mix[id], ...patch } };
    sound.configure(next);
    set(next);
  }
  return (
    <section className="card mix-settings space-y-3 text-sm" aria-label="تنظیمات صدا">
      <b>صدای بازی</b>
      {(Object.keys(labels) as Channel[]).map((id) => {
        const { muted, level } = mix[id];
        return (
          <div key={id} className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={"mix-" + id}>
                {labels[id]} · {fa(level)}٪
              </label>
              <button
                type="button"
                className={"rounded-xl border-2 px-4 py-1 font-bold " + (muted ? "bg-slate-200" : "bg-teal-300")}
                role="switch"
                aria-label={labels[id]}
                aria-checked={!muted}
                onClick={() => change(id, { muted: !muted })}
              >
                {muted ? "خاموش" : "روشن"}
              </button>
            </div>
            <input
              className="w-full accent-violet-700 h-6"
              type="range"
              dir="ltr"
              id={"mix-" + id}
              value={level}
              onChange={(e) => change(id, { level: Number(e.target.value) })}
            />
          </div>
        );
      })}
    </section>
  );
}
