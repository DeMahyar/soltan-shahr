"use client";
/* eslint-disable @next/next/no-img-element */
import { characterView } from "@/game/character";
import type { GameState } from "@/game/engine";
import type { GameEvent } from "@/game/events";
import { strength } from "@/game/street";
import { Btn, fa, Icon, Popup } from "./ui";
import { Sprite } from "./Sprite";

export type Outcome = { event: GameEvent; text: string; invited: boolean };
export function Encounter({
  s,
  event,
  outcome,
  answer,
  finish,
}: {
  s: GameState;
  event?: GameEvent;
  outcome: Outcome | null;
  answer: (i: number) => void;
  finish: (jobs: boolean) => void;
}) {
  const story = outcome?.event ?? event;
  const strong = story?.id === "alley" || story?.id === "gymTry";
  const acting = outcome
    ? (s.reaction?.pose ?? "idle")
    : story?.id === "alley"
      ? "angry"
      : story?.id === "gymTry"
        ? "proud"
        : story?.id === "witness" || story?.id === "interview"
          ? "think"
          : "kind";
  const art = characterView(s, acting);
  return (
    <Popup title={story?.title ?? ""} show={!!story} kind="encounter">
      {story && (
        <>
          <div className="conversation">
            <div className="street-score">
              <span>
                <Icon n="gym" s={23} />
                قدرت {fa(strength(s))}
              </span>
              <span>
                <Icon n="crown" s={22} />
                اعتبار {fa(s.reputation)}
              </span>
            </div>
            <div className="cast">
              <Sprite src={art.src} className={art.anim} alt={s.name} />
              <img className="local" src={`/a/${story.art}.webp`} alt={story.title} />
            </div>
          </div>
          <div className="responses" key={outcome ? "finish" : "ask"}>
            <h3 className="paint">{outcome ? "چی شد؟" : story.title}</h3>
            <p>{outcome?.text ?? story.text}</p>
            {strong && !outcome && (
              <small>
                قدرت لازم برای بردن {fa(60)} · قدرت تو {fa(strength(s))}
              </small>
            )}
            {outcome ? (
              <>
                {outcome.invited && (
                  <Btn tone="orange" onClick={() => finish(true)}>
                    <Icon n="work" s={25} />
                    پیشنهاد کار رو ببین
                  </Btn>
                )}
                <Btn onClick={() => finish(false)}>برگردیم محله</Btn>
              </>
            ) : (
              story.choices.map((c, i) => (
                <Btn key={c.label} tone={i === 0 ? "orange" : i === 1 ? "green" : "blue"} onClick={() => answer(i)}>
                  {c.label}
                </Btn>
              ))
            )}
          </div>
        </>
      )}
    </Popup>
  );
}
