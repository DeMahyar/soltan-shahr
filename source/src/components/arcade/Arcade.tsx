"use client";
import { useLayoutEffect, useEffect, useRef, useState, useCallback, type ComponentType } from "react";
import { SKILLS, type SkillId } from "@/game/data";
import { PASS_SCORE, type Action } from "@/game/engine";
import { Btn, Bar, fa, Icon, lessons, Popup } from "../ui";
import { type Props, duration } from "./shared";
import { English, Computer, Programming, Accounting } from "./Puzzles";
import { Sales, Negotiation, Investing, Management } from "./Business";
import { Driving, Mechanics } from "./Garage";

export type Challenge = { id: SkillId; level: number; seed: number; serial: number; progress: number };
const games: Record<SkillId, [ComponentType<Props>, string, string]> = {
  english: [English, "جفت واژه‌ها", "یه کلمه رو بزن، بعد معنی‌ش رو تو ستون دیگه پیدا کن."],
  computer: [Computer, "اتصال شبکه", "با هر ضربه یه تکه کابل می‌چرخه. از سمت چپ به راست یه مسیر پیوسته بساز."],
  programming: [Programming, "ربات پستچی", "با فلش‌ها مسیر ربات رو تا بسته بنویس، بعد اجرا کن. از دیوار رد نشو."],
  accounting: [
    Accounting,
    "صندوق محله",
    "باقی پول مشتری رو با اسکناس‌ها بشمار. برای پس گرفتن آخرین اسکناس، برگشت رو بزن.",
  ],
  driving: [Driving, "مسیر بی‌خطر", "روی خطی که می‌خوای بری بزن. از مانع‌ها رد شو و سکه‌ها رو بگیر."],
  mechanics: [
    Mechanics,
    "تعمیرگاه کاوه",
    "از روی نشونه‌ها قطعهٔ خراب رو پیدا کن، ابزار بردار و تو محدودهٔ سبز تعمیر کن.",
  ],
  management: [
    Management,
    "شیفت شلوغ",
    "هر سفارش رو به کارمند آزاد بسپار. متخصص همون بخش سریع‌تر کار می‌کنه. حواست به مهلت تحویل باشه.",
  ],
  sales: [Sales, "پشت پیشخوان", "اول نیاز مشتری رو بشناس، بعد بهش پیشنهاد بده. جواب‌ها روی اعتمادش اثر دارن."],
  negotiation: [
    Negotiation,
    "چونه‌زنی",
    "قیمت و شرایط فروش رو تنظیم کن. سود بیشتر امتیاز داره، ولی خریدار سقف بودجه داره.",
  ],
  investing: [
    Investing,
    "سبد متعادل",
    "ژتون‌ها رو طوری بین سه گزینه پخش کن که به سود هدف برسی و از حد ریسک نگذری. این پول تمرینیه.",
  ],
};
type Controls = { dispatch: (a: Action) => void; close: () => void };
export function Arcade({ challenge, dispatch, close }: Controls & { challenge?: Challenge }) {
  // The popup keeps its exiting children mounted for the reverse transition.
  // Revoke the round immediately so a late timeout cannot submit on close.
  const active = useRef<Challenge | undefined>(undefined);
  useLayoutEffect(() => {
    active.current = challenge;
    return () => {
      active.current = undefined;
    };
  }, [challenge]);
  const submit = useCallback(
    (a: Action) => {
      if (challenge && challenge === active.current) dispatch(a);
    },
    [challenge, dispatch],
  );
  return (
    <Popup show={!!challenge} kind="arcade" title={challenge ? games[challenge.id][1] : ""} onClose={close}>
      {challenge && <Session info={challenge} dispatch={submit} close={close} />}
    </Popup>
  );
}
function Session({ info, dispatch, close }: Controls & { info: Challenge }) {
  const { id, level, serial, seed } = info;
  const [Game, , hint] = games[id];
  const [started, start] = useState(false);
  const [ms, setMs] = useState(0);
  const [result, setResult] = useState({ score: 0, delta: 0, turn: 0, label: "" });
  const settled = useRef(false);
  const award = useCallback((delta: number, label = "") => {
    if (settled.current) return;
    setResult((old) => ({
      score: Math.min(100, Math.max(0, old.score + delta)),
      delta,
      turn: old.turn + 1,
      label,
    }));
  }, []);
  const { score } = result;
  const done = ms >= duration || (score === 100 && ms >= 15000);
  useEffect(() => {
    if (!started || done) return;
    let elapsed = 0,
      last = performance.now(),
      visible = !document.hidden;
    function tick() {
      const now = performance.now();
      if (visible) {
        elapsed += now - last;
        setMs(Math.min(elapsed, duration));
      }
      visible = !document.hidden;
      last = now;
    }
    const moving = id === "driving" || id === "mechanics";
    const timer = setInterval(tick, moving ? 60 : id === "management" ? 150 : 500);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [started, done, id]);
  useEffect(() => {
    if (!done || settled.current) return;
    settled.current = true;
    if (score >= PASS_SCORE) dispatch({ t: "challenge", id, level, serial, score });
  }, [done, dispatch, id, level, serial, score]);
  const passed = score >= PASS_SCORE;
  const before = !started;
  if (before || done)
    return (
      <div className="arc-intro">
        <div className="arc-medal">
          <Icon n={before ? lessons[id] : score >= 75 ? "crown" : lessons[id]} s={68} />
        </div>
        <b>
          {SKILLS[id].name} · سطح {fa(level + 1)}
        </b>
        {before ? (
          <>
            <p>{hint}</p>
            <small>تو ۳۰ ثانیه حداقل {fa(PASS_SCORE)} امتیاز بگیر. زمان محله متوقفه.</small>
            <Btn tone="orange" onClick={() => start(true)} id="arc-start">
              شروع بازی
            </Btn>
          </>
        ) : (
          <>
            <strong id="arc-result">{fa(score)} از ۱۰۰</strong>
            <Bar v={passed ? 100 : (score / PASS_SCORE) * 100} h={14} />
            <p>
              {passed
                ? "آفرین! سطح اول رو گرفتی."
                : "برای قبولی " + fa(PASS_SCORE) + " امتیاز لازمه. دوباره امتحان کن!"}
            </p>
            <Btn onClick={close}>برگشت به کلاس</Btn>
          </>
        )}
      </div>
    );
  return (
    <div className="arc-session" data-game={id}>
      <div className="arc-head">
        <Icon n={lessons[id]} s={29} />
        <b>{fa(Math.ceil((duration - ms) / 1000))} ثانیه</b>
        <Bar v={100 - (ms / duration) * 100} h={11} color={ms > 24000 ? "#ff8b38" : "#10ddce"} />
        <b>{fa(score)} امتیاز</b>
      </div>
      <Game level={level} ms={ms} award={award} seed={seed} />
      <div className="arc-reply" key={result.turn} role="status" data-good={result.delta > 0}>
        {result.turn > 0 && (
          <>
            <bdi>
              {result.delta > 0 ? "+" : ""}
              {fa(result.delta)}
            </bdi>{" "}
            {result.label || (result.delta > 0 ? "آفرین!" : "دوباره امتحان کن")}
          </>
        )}
      </div>
    </div>
  );
}
