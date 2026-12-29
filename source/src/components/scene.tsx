"use client";
/* eslint-disable @next/next/no-img-element */
import { memo, useMemo, useEffect, useRef, useState } from "react";
import { CHILD_SRC, BROTHER_SRC } from "@/game/assets";
import { characterView } from "@/game/character";

import { climate, weatherStyle, SeasonArt } from "./Weather";
import { World } from "./World";
import { parkedId } from "@/game/garage";
import { STAT_META, type Stat } from "@/game/data";
import {
  age,
  budget,
  expectedPay,
  daysToPayday,
  dateText,
  gigPay,
  jobById,
  MONTHS,
  price,
  SECONDS_PER_DAY,
  statRates,
  type GameState,
} from "@/game/engine";
import { goalsFor, MAX_LEVEL, available } from "@/game/progression";
import { goalProgress } from "@/game/missionProgress";
import type { GOALS } from "@/game/events";
import { strength } from "@/game/street";
import { season } from "@/game/life";
import type { PanelProps } from "./panels";
import { Sprite } from "./Sprite";
import { Bar, Btn, fa, Icon, money, Rays, signed, tomans } from "./ui";

// Counting only changes the text node. Interruption resumes from the visible number.
const Counter = memo(function Counter({ value }: { value: number }) {
  const node = useRef<HTMLElement>(null),
    displayed = useRef(value);
  useEffect(() => {
    const from = displayed.current,
      start = performance.now();
    const update = (v: number) => {
      displayed.current = v;
      if (node.current) node.current.textContent = Math.abs(v) >= 10000 ? money(v) : tomans(v);
    };
    if (from === value || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      update(value);
      return;
    }
    let frame = 0;
    function tick(now: number) {
      const t = Math.max(0, Math.min(1, (now - start) / 330));
      update(t === 1 ? value : from + (value - from) * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  const startValue = useState(value)[0];
  return (
    <strong ref={node} className={value < 0 ? "debt" : ""}>
      {Math.abs(startValue) >= 10000 ? money(startValue) : tomans(startValue)}
    </strong>
  );
});
const PRIMARY: Stat[] = ["health", "energy", "mood"],
  SECONDARY: Stat[] = ["satiety", "hygiene", "social"];
const tones = { health: "#08d5c1", energy: "#ffab19", mood: "#3ee133" };
type Controls = Omit<PanelProps, "close"> & {
  speed: number;
  setSpeed: (n: number) => void;
  hl: (id: string) => string;
};
export const Hud = memo(function Hud({
  s,
  open,
  hl,
  daily,
  ready,
}: {
  s: GameState;
  open: PanelProps["open"];
  hl: Controls["hl"];
  daily: () => void;
  ready: number;
}) {
  const due = expectedPay(s, budget(s));
  const [firstDay] = useState(s.totalDays);
  const avatar = "/a/face/m.webp";
  const low = (k: Stat) => s.stats[k] < 25;
  return (
    <header className="hud">
      <div className="account">
        <button className="portrait" onClick={() => open({ id: "profile", sub: "me" })} aria-label="پروفایل">
          <img src={avatar} alt={s.name} />
        </button>
        <button
          className={`wallet ${hl("hud-money")}`}
          id="hud-money"
          onClick={() => open({ id: "profile", sub: "money" })}
          aria-label={`موجودی ${tomans(s.money)} تومان، دخل و خرج`}
        >
          <span className={Math.abs(s.money) >= 100 ? "large-sum" : ""}>
            <Counter value={s.money} /> تومان
          </span>
          <small className={due < 0 ? "debt" : ""}>
            {fa(daysToPayday(s))} روز دیگه {money(due, true)}
          </small>
          <Icon n="wallet" s={33} />
          {s.totalDays > firstDay && s.statement?.day === s.totalDays && s.statement.net > 0 && (
            <Icon key={s.totalDays} n="coin" c="credit" s={21} />
          )}
        </button>
        <button
          className={`today ${MONTHS[s.month].length >= 7 ? "long-month" : ""}`}
          aria-label={`مأموریت‌های امروز، ${dateText(s)}`}
          onClick={daily}
        >
          <span>
            {fa(s.day)} {MONTHS[s.month]}
            <small>{s.year.toLocaleString("fa-IR", { useGrouping: false })}</small>
          </span>
          <Icon n="calendar" s={33} />
          {ready > 0 && <i className="dot">{fa(ready)}</i>}
        </button>
      </div>
      <button
        id="hud-stats"
        className={`stats ${hl("hud-stats")}`}
        onClick={() => open({ id: "life", sub: "stats" })}
        aria-label="وضعیت و تغییرات ماهانه"
      >
        {PRIMARY.map((k, i) => (
          <span className={`vital ${low(k) ? "danger" : ""}`} key={k}>
            <b>{i === 2 ? "روحیه" : STAT_META[k].name}</b>
            <span>
              <small>{fa(s.stats[k])}٪</small>
              <Bar v={s.stats[k]} h={11} color={low(k) ? "#ff4059" : tones[k as keyof typeof tones]} />
            </span>
            <Icon n={STAT_META[k].icon} s={34} />
          </span>
        ))}
        {s.tutorial === 1 ? (
          SECONDARY.map((k) => (
            <span className={`minor ${low(k) ? "danger" : ""}`} key={k}>
              <Icon n={STAT_META[k].icon} s={16} />
              {STAT_META[k].name} {fa(s.stats[k])}٪
            </span>
          ))
        ) : (
          <span className="player-level" key={s.level}>
            <Icon n="star" s={16} /> سطح {fa(s.level)}
            <Bar v={(100 * s.level) / MAX_LEVEL} color="#ffac12" h={7} />
          </span>
        )}
      </button>
    </header>
  );
});

export function Needs({ s }: { s: GameState }) {
  const rates = statRates(s);
  return (
    <div className="needs-grid">
      {[...PRIMARY, ...SECONDARY].map((k) => (
        <div key={k}>
          <Icon n={STAT_META[k].icon} s={30} />
          <div>
            <b>
              {STAT_META[k].name} {fa(s.stats[k])}٪
            </b>
            <Bar v={s.stats[k]} color={STAT_META[k].color} />
            <small>
              ماهانه <b className={rates[k] < 0 ? "loss" : "gain"}>{signed(rates[k], 1)}</b>
            </small>
          </div>
        </div>
      ))}
    </div>
  );
}

type Goal = (typeof GOALS)[number];
const shortGoal: Record<string, string> = {
  gig: "یه کار روزمزد بگیر",
  lesson: "یه مهارت یاد بگیر",
  salary: "تا روز حقوق کار کن",
  needs: "سه نیاز اصلی بالای ۵۰",
  room: "اتاق اجاره کن",
  motor: "اولین موتورم",
  biz: "کسب‌وکار راه بینداز",
  manager: "مدیر استخدام کن",
  rich1: "یک میلیارد پس‌انداز",
  company: "شرکت تأسیس کن",
  luxury: "کوپه‌ی اسپرت بخر",
  sultan: "هلدینگ و اوج شغلی",
};
const targets: Record<string, string> = {
  job: "work",
  salary: "cash",
  needs: "heart",
  clothes: "shirt",
  room: "home",
  skill: "book",
  phone: "phone",
  motor: "veh/motor",
  promo: "work",
  diploma: "cap",
  yard: "home",
  car: "veh/pride",
  biz: "store",
  manager: "people",
  invest: "chart",
  rich1: "coin",
  apt: "key",
  biz3: "store",
  estate: "home",
  wed: "heart",
  kid: "people",
  peak: "crown",
  company: "laptop",
  luxury: "veh/sport",
  villa: "key",
  sultan: "crown",
};
export function GoalArt({ goal }: { goal: Goal }) {
  const n = targets[goal.id] || goal.icon;
  return n.startsWith("veh/") ? (
    <img src={`/a/${n}.webp`} alt="" className="goal-vehicle" />
  ) : (
    <Icon n={n} s={64} />
  );
}
const urgentActions = [
  ["satiety", "meal", "لقمه"],
  ["energy", "nap", "چرت"],
  ["hygiene", "bath", "حمام"],
  ["health", "doctor", "دکتر"],
] as const;
export const Scene = memo(function Scene({ s, open, dispatch, speed, setSpeed, hl }: Controls) {
  const weather = useMemo(() => climate(s.month, s.day, s.year), [s.month, s.day, s.year]);
  const view = characterView(s),
    job = jobById(s.job),
    now = season(s);
  const { next, ready } = goalsFor(s);
  const goal = ready ?? next;
  const progress = goal ? goalProgress(s, goal) : 100;
  const till = Object.values(s.businesses).reduce((a, x) => a + x.till, 0);
  const lowMood = available(s, "people") && s.stats.mood < 30 && !s.hospital;
  const urgent = urgentActions.filter(([k]) => s.stats[k] < 30 && !s.hospital);

  const family = s.sharedSince !== null || s.children.length > 0;
  const warning = s.hospital
    ? `بستری تا ${fa(s.hospital)} روز دیگه`
    : s.strikes >= 4 && job
      ? `خطر اخراج ${fa(Math.min(99, (s.strikes / 40) * 100))}٪`
      : s.recovering && !job
        ? "یه کار پیدا کن و خرجتو کم کن"
        : !job && s.totalDays > 45
          ? "برای پیدا کردن کار بزن"
          : null;

  return (
    <main className="scene" style={weatherStyle(weather)}>
      <World home={s.home} parked={parkedId(s)} weather={weather} />

      {s.sharedSince !== null && <img src={BROTHER_SRC} alt="داداش و هم‌خونه" className="partner anim-breathe" />}
      {s.children.length > 0 && <img src={CHILD_SRC} alt="شاگرد" className="child anim-breathe" />}
      <button
        className={`hero ${family ? "family" : ""}`}
        aria-label={`${s.name}، ${fa(age(s))} ساله، ${job?.name ?? "بیکار"}`}
        onClick={() => open({ id: "profile", sub: "me" })}
      >
        {(view.bubble || view.emote) && (
          <span className="bubble" key={view.pose}>
            {view.emote && <Icon n={view.emote} s={22} />}
            {view.bubble}
          </span>
        )}
        <Sprite src={view.src} alt="شخصیت بازی" className={view.anim} />
      </button>
      <div className="tools">
        <button
          className="power"
          onClick={() => open({ id: "life", sub: "hobby" })}
          aria-label="قدرت، اعتبار و باشگاه"
        >
          <span>
            <Icon n="gym" s={25} />
            قدرت {fa(strength(s))}
          </span>
          <span>
            <Icon n="crown" s={22} />
            اعتبار {fa(s.reputation)}
          </span>
        </button>
        <div className="tempo">
          <b>سرعت زمان</b>
          <div dir="ltr">
            {[0, 1, 3].map((v) => (
              <button
                key={v}
                onClick={() => setSpeed(v)}
                aria-pressed={speed === v}
                aria-label={v ? `سرعت ${fa(v)} برابر` : "توقف"}
                title={v ? `هر روز ${fa(SECONDS_PER_DAY / v, 1)} ثانیه` : "توقف"}
              >
                <Icon n={!v ? "pause" : v === 1 ? "play" : "fast"} s={17} />
                {v === 3 && <small>۳×</small>}
              </button>
            ))}
          </div>
        </div>
        <div className="quick">
          <button
            id="gig"
            disabled={(s.cooldowns.gig ?? 0) > s.totalDays || !!s.hospital}
            onClick={() => dispatch({ t: "gig" })}
            title={money(price(s, gigPay(s)))}
          >
            <Icon n="coin" s={26} />
            روزمزد
          </button>
          {till > 0.5 && (
            <button onClick={() => dispatch({ t: "collect" })}>
              <Icon n="store" s={26} />
              دخل
            </button>
          )}
          {s.training.length > 0 && (
            <button onClick={() => open({ id: "learn" })}>
              <Icon n="cap" s={26} />
              آموزش
            </button>
          )}
        </div>
        <span className={"season-label s" + Math.floor(s.month / 3)}>
          <SeasonArt month={s.month} />
          {now.label}
        </span>
      </div>
      <div className="alerts">
        {warning && <button onClick={() => open({ id: s.hospital || job ? "life" : "work" })}>{warning}</button>}
        {(!!urgent.length || lowMood) && (
          <div>
            {lowMood && (
              <Btn tone="orange" onClick={() => open({ id: "learn", sub: "people" })}>
                دیدار
              </Btn>
            )}
            {urgent.map(([, id, label]) => (
              <Btn
                key={id}
                tone="red"
                disabled={(s.cooldowns[id] ?? 0) > s.totalDays}
                onClick={() => dispatch({ t: "act", id })}
              >
                {label}
              </Btn>
            ))}
          </div>
        )}
      </div>
      <div className="next-step">
        <button className="phone" aria-label="گوشی" onClick={() => open({ id: "phone" })}>
          <Icon n="phone" s={46} />
          <Rays />
          {s.unread > 0 && <i className="dot">{fa(Math.min(s.unread, 99))}</i>}
        </button>
        <div className={`quest ${hl("goal-card")} ${ready ? "complete" : ""}`} id="goal-card">
          <button onClick={() => open({ id: "goals" })} className="goal-main" aria-label="اهداف">
            <span className="step-label">{goal && progress === 100 ? "هدف کامل شد" : "قدم بعدی"}</span>
            <span className="goal-text" key={"text-" + (goal?.id ?? "end")} data-goal={goal?.id}>
              <b>{goal ? (shortGoal[goal.id] ?? goal.title) : "سلطان شهر شدی!"}</b>
              <span>
                <Bar h={17} v={progress} />
                <small>{fa(progress)}٪</small>
              </span>
            </span>
            <span className="goal-art" key={goal?.id}>
              {goal ? <GoalArt goal={goal} /> : <Icon n="crown" s={64} />}
              <Rays />
            </span>
          </button>
          {ready ? (
            <button
              key={ready.id}
              className="reward"
              aria-label={`جایزهٔ ${ready.title}`}
              onClick={() => dispatch({ t: "claim", id: ready.id })}
            >
              <Icon n="gift" s={28} />
              جایزه
            </button>
          ) : (
            <Icon n={goal?.id === "motor" || goal?.id === "car" ? "key" : "gift"} s={35} c="gift" />
          )}
        </div>
      </div>
    </main>
  );
});
