"use client";
/* eslint-disable @next/next/no-img-element */
import { available, stages } from "@/game/progression";
import { useCallback, useEffect, useRef, useState } from "react";
import { sound } from "@/audio/mixer";
import { AudioSettings } from "./AudioSettings";
import { GUIDE_SRC } from "@/game/assets";
import {
  act,
  applyOffline,
  newGame,
  price,
  SECONDS_PER_DAY,
  tickDay,
  OFFLINE_MAX_DAYS,
  OFFLINE_DAY_MS,
  daysToPayday,
  type Action,
  type GameState,
  type OfflineReport,
} from "@/game/engine";
import { dailyProgress } from "@/game/missionProgress";
import { EVENTS } from "@/game/events";
import { missionReward, refreshDaily, todaysMissions } from "@/game/life";
import {
  findLegacy,
  fromLegacy,
  loadSave,
  parseSave,
  readLegacy,
  SAVE_KEY,
  LEGACY_SEEN_KEY,
  wipeSave,
  writeSave,
  type Legacy,
} from "@/game/save";
import voice from "@/game/voice.json";
import { Encounter, type Outcome } from "./Encounter";
import { Arcade } from "./arcade/Arcade";
import { FirstHome } from "./FirstHome";
import { Hud, Scene } from "./scene";
import {
  AssetsPanel,
  BizPanel,
  GoalsPanel,
  LearnPanel,
  LifePanel,
  PhonePanel,
  ProfilePanel,
  ShopPanel,
  WorkPanel,
  type Panel,
  type PanelId,
} from "./panels";
import { download, LegacyNotice, RecoveryScreen } from "./screens";
import { Bar, Btn, fa, Icon, money, Popup, Presence, Rays } from "./ui";

const STATIC = process.env.NEXT_PUBLIC_STATIC === "1";
const ID_KEY = "soltan-shahr-id";
const NAV: [PanelId, string, string][] = [
  ["life", "زندگی", "home"],
  ["work", "مسیر شغلی", "work"],
  ["learn", "رشد و روابط", "cap"],
  ["shop", "خرید", "shop"],
  ["biz", "کسب‌وکار", "store"],
];
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

type VoiceId = keyof typeof voice;
const TUTORIAL: { voice: VoiceId; target?: string; wait?: (s: GameState) => boolean }[] = [
  { voice: "intro_m" },
  { voice: "needs", target: "hud-stats" },
  { voice: "work", target: "nav-work", wait: (s) => !!s.job },
  { voice: "money", target: "hud-money" },
  { voice: "care", target: "nav-life", wait: (s) => (s.cooldowns.meal ?? 0) > 0 },
  { voice: "goal", target: "goal-card" },
  { voice: "path" },
];
const stepVoice = (s: GameState): VoiceId => TUTORIAL[s.tutorial].voice;
const NOTICE_VOICE: Record<string, VoiceId> = {
  warn: "warn",
  fired: "fired",
  hospital: "hospital",
  bankrupt: "bankrupt",
  nowruz: "nowruz",
  gathering: "gathering",
  legacy: "legacy",
};
const feedbackIcon: Record<string, string> = {
  claim: "gift",
  mission: "gift",
  job: "work",
  train: "cap",
  practice: "book",
  challenge: "cap",
  gig: "coin",
  vehicle: "wheel",
  sellVehicle: "cash",
  phone: "phone",
  rent: "key",
  buyHome: "home",
  bizBuy: "store",
  collect: "wallet",
  item: "shop",
  outfit: "shirt",
};
type Toast = { text: string; ok: boolean; k: number; delta?: number; kind?: string };
type Boot =
  | { screen: "loading" }
  | { screen: "corrupt"; raw: string }
  | { screen: "splash"; isNew: boolean }
  | { screen: "play" };

export default function Game() {
  const [boot, setBoot] = useState<Boot>({ screen: "loading" });
  const [s, setS] = useState<GameState | null>(null);
  const [legacy, setLegacy] = useState<Legacy | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const closePanel = useCallback(() => setPanel(null), []);
  const [speed, setSpeed] = useState(1);
  const [toast, setToast] = useState<Toast | null>(null);
  const [offline, setOffline] = useState<OfflineReport | null>(null);
  const [missions, setMissions] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [reset, setReset] = useState(false);
  const [restore, setRestore] = useState(false);
  const [cloud, setCloud] = useState("");
  const [restoreText, setRestoreText] = useState("");
  const ref = useRef<GameState | null>(null);
  const rotatedAt = useRef(0);
  const wiped = useRef(false);

  const commit = useCallback((next: GameState) => {
    ref.current = next;
    setS(next);
  }, []);
  const persist = useCallback(() => {
    if (!ref.current || wiped.current) return;
    const rotate = Date.now() - rotatedAt.current > 60_000;
    try {
      if (writeSave(localStorage, ref.current, rotate) && rotate) rotatedAt.current = Date.now();
    } catch {
      /* storage blocked */
    }
  }, []);
  const say = (text: string, ok = true) => setToast({ text, ok, k: Date.now() });

  const resume = useCallback(
    (base: GameState) => {
      const r = applyOffline(base, Date.now());
      commit(refreshDaily(r.state, today()));
      persist();
      if (r.report) {
        setPanel((p) => (p?.challenge ? { ...p, challenge: undefined } : p));
        setOffline(r.report);
      }
    },
    [commit, persist],
  );

  // boot: everything is local, so the game works without any server
  useEffect(() => {
    const id = setTimeout(() => {
      let loaded;
      try {
        loaded = loadSave(localStorage);
      } catch {
        loaded = { status: "new" as const, legacy: null };
      }
      if (loaded.status === "corrupt") return setBoot({ screen: "corrupt", raw: loaded.raw });
      if (loaded.status === "new") {
        setLegacy(loaded.legacy);
        return setBoot({ screen: "splash", isNew: true });
      }
      let state = loaded.state;
      if (loaded.status === "recovered")
        state = {
          ...state,
          notices: [
            {
              kind: "info",
              title: "ذخیره بازیابی شد",
              text: "ذخیرهٔ بازی خراب شده بود. آخرین نسخهٔ سالم رو برات برگردوندیم و قبلی رو هم نگه داشتیم.",
            },
            ...state.notices,
          ],
        };
      resume(state);
      setBoot({ screen: "splash", isNew: false });
    }, 0);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => clearTimeout(id);
  }, [resume]);

  const playing = boot.screen === "play";
  const introducing = s?.firstHome != null;
  const tut =
    playing && !introducing && s && s.tutorial >= 0 && s.tutorial < TUTORIAL.length ? TUTORIAL[s.tutorial] : null;
  const notice = playing ? s?.notices[0] : undefined;
  useEffect(() => sound.mount(), []);
  const mode = boot.screen;
  const arcadeId = panel?.challenge?.id;
  useEffect(() => sound.arcade(arcadeId), [arcadeId]);
  useEffect(() => {
    sound.screen(mode);
  }, [mode]);
  const lastPanel = useRef<PanelId | undefined>(undefined);
  useEffect(() => {
    if (panel?.id !== lastPanel.current) sound.fx(panel?.id ? "open" : "close");
    lastPanel.current = panel?.id;
  }, [panel?.id]);
  const notification = notice?.title ?? s?.pendingEvent;
  useEffect(() => {
    if (playing && notification) sound.fx("notice");
  }, [playing, notification]);
  const paused =
    !playing ||
    introducing ||
    !!panel?.album ||
    !!panel?.challenge ||
    !!offline ||
    !!s?.pendingEvent ||
    !!outcome ||
    !!notice ||
    missions ||
    reset ||
    restore ||
    (!!tut && !tut.wait) ||
    speed === 0;

  // accumulate real time so the day length matches the speed label even if timers are throttled or jittery
  useEffect(() => {
    if (paused) return;
    let last = performance.now(),
      acc = 0;
    const dayMs = (SECONDS_PER_DAY * 1000) / speed;
    const resetClock = () => {
      last = performance.now();
    };
    document.addEventListener("visibilitychange", resetClock);
    const t = setInterval(() => {
      const now = performance.now();
      acc = Math.min(acc + (now - last), dayMs * 3);
      last = now;
      if (document.hidden || !ref.current) {
        acc = 0;
        return;
      }
      while (acc >= dayMs) {
        acc -= dayMs;
        const prev = ref.current,
          next = tickDay(prev, dayMs / 1000);
        commit({ ...next, lastSeen: Math.max(prev.lastSeen, Date.now()) });
        if (
          next.training !== prev.training &&
          (next.degrees.length > prev.degrees.length ||
            Object.keys(next.skills).some(
              (k) => next.skills[k as keyof typeof next.skills] > prev.skills[k as keyof typeof prev.skills],
            ))
        ) {
          sound.fx("progress");
          setToast({ text: next.log[0].text, ok: true, kind: "train", k: Date.now() });
        }
        if (next.statement?.day === next.totalDays) {
          const monthly = next.statement;
          sound.fx(monthly.wages || monthly.net > 0 ? "salary" : "spend");
          setToast({
            text: monthly.wages ? "حقوق و خرج ماه تسویه شد" : "حساب ماه بسته شد",
            ok: monthly.net >= 0,
            delta: monthly.net,
            kind: "payday",
            k: Date.now(),
          });
          persist();
        }
        if (next.pendingEvent || next.notices.length) {
          persist();
          break;
        }
      }
    }, 100);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", resetClock);
    };
  }, [paused, speed, commit, persist]);

  useEffect(() => {
    // Stamp the actual exit, even if game time was paused. A hidden tab must
    // neither consume active ticks nor repeatedly reset its offline starting point.
    let away = document.hidden;
    const saveNow = () => {
      if (ref.current) ref.current = { ...ref.current, lastSeen: Math.max(Date.now(), ref.current.lastSeen) };
      persist();
    };
    const t = setInterval(() => {
      if (away || document.hidden || !ref.current) return;
      const d = refreshDaily(ref.current, today());
      if (d !== ref.current) commit(d);
      saveNow();
    }, 2000);
    const leave = () => {
      if (!away) saveNow();
      away = true;
    };
    const back = () => {
      if (away && ref.current && !document.hidden) resume(ref.current);
      away = document.hidden;
    };
    const vis = () => (document.hidden ? leave() : back());
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", back);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", vis);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("pageshow", back);
    };
  }, [persist, resume, commit]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const dispatch = useCallback(
    (a: Action) => {
      if (!ref.current) return;
      const r = act(ref.current, a);
      sound.result(a, ref.current, r);
      if (r.ok) {
        // advance "waiting" tutorial steps once the player has done the thing
        const step = TUTORIAL[r.state.tutorial];
        if (step?.wait?.(r.state)) {
          r.state.tutorial++;
          setPanel(null);
        }
        const delta = r.state.money - ref.current.money;
        const story =
          a.t === "event" ? EVENTS.find((e) => e.id === ref.current?.pendingEvent && e.visitor) : undefined;
        if (story)
          setOutcome({
            event: story,
            text: r.msg ?? "",
            invited: r.state.invitations.length > ref.current.invitations.length,
          });
        commit(r.state);
        if (a.t === "vehicle" || a.t === "rent" || a.t === "buyHome" || a.t === "sellVehicle") setPanel(null);
        // Keep taps off the synchronous storage path. Autosave and pagehide cover unfinished levels.
        if (a.t !== "practice" || r.msg) persist();
        if (!story && (r.msg || delta))
          setToast({ text: r.msg || "انجام شد", ok: true, delta, kind: a.t, k: Date.now() });
      } else if (r.msg) say(r.msg, false);
      if (a.t === "tutorial") setPanel(null);
      if (a.t === "legacy" && r.ok) setPanel(null);
    },
    [commit, persist],
  );

  const begin = (state: GameState) => {
    rotatedAt.current = Date.now();
    commit(refreshDaily(state, today()));
    persist();
    setLegacy(null);
    setBoot({ screen: "play" });
  };
  function arrive() {
    const state = newGame(Date.now());
    state.firstHome = 0;
    begin(state);
  }
  const adopt = (raw: string) => {
    const state = parseSave(raw);
    if (state) {
      resume(state);
      persist();
      setPanel(null);
      say("بازی بازیابی شد");
      return true;
    }
    const old = readLegacy("imported", raw);
    if (old) {
      setLegacy(old);
      setBoot({ screen: "splash", isNew: true });
      return true;
    }
    say("این متن ذخیره‌ی معتبری نیست", false);
    return false;
  };

  const playerId = () => {
    let id = localStorage.getItem(ID_KEY);
    if (!id) {
      id = crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem(ID_KEY, id);
    }
    return id;
  };
  async function backup() {
    try {
      const id = playerId();
      const res = await fetch("/api/save", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, data: ref.current }),
      });
      if (!res.ok) throw new Error();
      setCloud(id);
      say("پشتیبان ذخیره شد");
    } catch {
      say("پشتیبان آنلاین در دسترس نیست. از «دانلود پشتیبان» استفاده کن", false);
    }
  }
  async function restoreCloud() {
    try {
      const res = await fetch(`/api/save?id=${encodeURIComponent(restoreText.trim())}`);
      if (!res.ok) throw new Error();
      const { data } = await res.json();
      if (adopt(JSON.stringify(data))) localStorage.setItem(ID_KEY, restoreText.trim());
    } catch {
      say("پشتیبانی با این کد پیدا نشد", false);
    }
  }

  if (boot.screen === "loading")
    return (
      <div className="shell loading splash">
        <img className="backdrop" alt="سلطان شهر" src="/a/launch.webp" fetchPriority="high" />
        <div className="loading-label" role="status">
          داریم محله رو می‌چینیم…
          <span />
        </div>
      </div>
    );
  if (boot.screen === "corrupt")
    return (
      <RecoveryScreen
        raw={boot.raw}
        restore={(t) => {
          const state = parseSave(t)!;
          wipeSave(localStorage);
          begin(state);
        }}
        startNew={() => arrive()}
      />
    );
  if (boot.screen === "splash")
    return (
      <div className="shell splash">
        <img src="/a/launch.webp" alt="سلطان شهر" className="backdrop" fetchPriority="high" />
        <h1 className="sr-only">سلطان شهر</h1>
        <div className="start">
          <Btn tone="orange" onClick={() => (boot.isNew ? arrive() : setBoot({ screen: "play" }))}>
            {boot.isNew ? "شروع زندگی" : "ادامه‌ی بازی"}
            <Icon n="back" c="forward" s={27} />
          </Btn>
          <p>{boot.isNew ? "از یه خونهٔ کلنگی شروع کن، سلطان شهر شو!" : s?.name + "، خوش برگشتی!"}</p>
        </div>
        {legacy && (
          <LegacyNotice
            legacy={legacy}
            accept={() => {
              localStorage.setItem(LEGACY_SEEN_KEY, "1");
              begin(fromLegacy(legacy, Date.now()));
            }}
            skip={() => {
              localStorage.setItem(LEGACY_SEEN_KEY, "1");
              setLegacy(null);
            }}
          />
        )}
      </div>
    );

  if (!s) return null;
  if (s.firstHome !== null) return <FirstHome step={s.firstHome} dispatch={dispatch} />;
  return (
    <Play
      s={s}
      speed={speed}
      setSpeed={setSpeed}
      panel={panel}
      setPanel={setPanel}
      dispatch={dispatch}
      close={closePanel}
      tut={tut}
      offline={offline}
      closeOffline={() => setOffline(null)}
      toast={toast}
      outcome={outcome}
      clearOutcome={() => setOutcome(null)}
      missions={missions}
      setMissions={setMissions}
      settings={
        <div className="space-y-3">
          <AudioSettings />
          <div className="card space-y-2 text-sm">
            <b>ذخیره و پشتیبان</b>
            <p className="text-xs text-slate-500">
              بازیت روی همین دستگاه ذخیره می‌شه. سه تا نسخهٔ پشتیبان هم برات نگه می‌داریم.
            </p>
            <div className="flex gap-2">
              <Btn
                tone="blue"
                className="flex-1 text-xs"
                onClick={() => download("soltan-shahr-save.json", JSON.stringify(ref.current), say)}
              >
                دانلود پشتیبان
              </Btn>
              <Btn
                tone="blue"
                className="flex-1 text-xs"
                onClick={() => {
                  if (!navigator.clipboard) return say("اینجا نمی‌شه خودکار کپی کرد", false);
                  navigator.clipboard.writeText(JSON.stringify(ref.current)).then(
                    () => say("متن پشتیبان کپی شد"),
                    () => say("کپی نشد", false),
                  );
                }}
              >
                کپی متن
              </Btn>
            </div>
            {!STATIC && (
              <Btn className="w-full" onClick={backup}>
                ساخت پشتیبان آنلاین (اختیاری)
              </Btn>
            )}
            {cloud && (
              <div className="hint break-all">
                کد پشتیبان تو:{" "}
                <bdi dir="ltr" className="select-all font-mono">
                  {cloud}
                </bdi>
              </div>
            )}
            <input
              dir="ltr"
              value={restoreText}
              onChange={(e) => setRestoreText(e.target.value)}
              placeholder={STATIC ? "متن پشتیبان" : "متن یا کد پشتیبان"}
              className="w-full select-text rounded-xl border border-slate-300 bg-white p-2"
            />
            <Btn tone="orange" className="w-full" disabled={!restoreText.trim()} onClick={() => setRestore(true)}>
              بازیابی
            </Btn>
            <Popup show={restore} title="بازیابی پیشرفت" onClose={() => setRestore(false)}>
              <p>این ذخیره جای بازی الانتو می‌گیره. ادامه می‌دی؟</p>
              <Btn
                tone="orange"
                onClick={() => {
                  setRestore(false);
                  if (restoreText.trim().startsWith("{") || STATIC) adopt(restoreText);
                  else void restoreCloud();
                }}
              >
                بازیابی ذخیره
              </Btn>
              <Btn tone="gray" onClick={() => setRestore(false)}>
                انصراف
              </Btn>
            </Popup>
            {findLegacy(localStorage) && (
              <Btn
                tone="gray"
                className="w-full text-xs"
                onClick={() => download("soltan-shahr-old-save.json", findLegacy(localStorage)!.raw, say)}
              >
                دانلود داده‌ی نسخه‌ی قدیمی
              </Btn>
            )}
            <Btn tone="red" className="w-full" onClick={() => setReset(true)}>
              شروع دوباره از صفر
            </Btn>
            <Popup show={reset} title="شروع دوباره" onClose={() => setReset(false)}>
              <p>بازی و همهٔ پشتیبان‌های این دستگاه پاک می‌شن. از اول شروع می‌کنی؟</p>
              <Btn
                tone="red"
                onClick={() => {
                  wiped.current = true;
                  wipeSave(localStorage);
                  localStorage.removeItem(SAVE_KEY);
                  location.reload();
                }}
              >
                پاک کردن پیشرفت
              </Btn>
              <Btn tone="gray" onClick={() => setReset(false)}>
                انصراف
              </Btn>
            </Popup>
          </div>
        </div>
      }
    />
  );
}

interface PlayProps {
  outcome: Outcome | null;
  clearOutcome: () => void;
  s: GameState;
  speed: number;
  setSpeed: (n: number) => void;
  panel: Panel | null;
  setPanel: (p: Panel | null) => void;
  dispatch: (a: Action) => void;
  close: () => void;
  tut: (typeof TUTORIAL)[number] | null;
  offline: OfflineReport | null;
  closeOffline: () => void;
  toast: Toast | null;
  missions: boolean;
  setMissions: (v: boolean) => void;
  settings: React.ReactNode;
}

function Play({
  outcome,
  clearOutcome,
  s,
  speed,
  setSpeed,
  panel,
  setPanel,
  dispatch,
  close,
  tut,
  offline,
  closeOffline,
  toast,
  missions,
  setMissions,
  settings,
}: PlayProps) {
  const event = EVENTS.find((e) => e.id === s.pendingEvent),
    notice = s.notices[0];
  const bidCount = Object.values(s.garage).reduce((sum, r) => sum + (r.listing?.bids.length ?? 0), 0);
  const daily = todaysMissions(s.daily.date).filter(
    (m) => available(s, "learn") || !["visit", "study"].includes(m.id),
  );
  const nav = NAV.filter(([id]) => available(s, id));
  const [seen, setSeen] = useState(offline?.previousLevel ?? s.level);
  const unlock =
    !tut &&
    !s.notices.length &&
    !event &&
    !missions &&
    !offline &&
    !outcome &&
    stages.find((x) => x.at > seen && x.at <= s.level);
  useEffect(() => {
    if (!unlock) return;
    const timer = setTimeout(() => setSeen(unlock.at), 2500);
    return () => clearTimeout(timer);
  }, [unlock]);
  const ready = daily.filter((m) => !s.daily.claimed.includes(m.id) && m.progress(s) >= m.goal).length;
  const hl = useCallback((id: string) => (tut?.target === id ? "highlight" : ""), [tut]);
  const showDaily = useCallback(() => setMissions(true), [setMissions]);
  const back = useCallback(() => setPanel(panel?.returnTo ?? null), [setPanel, panel]);
  const props = { s, dispatch, open: setPanel, close: back };
  const active = panel?.id === "assets" ? "shop" : (panel?.id ?? "life");
  const selected = Math.max(
    0,
    nav.findIndex(([id]) => id === active),
  );
  const shown = !!tut && !offline && !notice && !event && !missions && !(tut.wait && panel);
  const guideId = shown && !panel ? tut?.voice : undefined;
  useEffect(() => {
    if (guideId) return sound.guide(guideId);
  }, [guideId]);
  const next = () => dispatch({ t: "tutorial", step: s.tutorial + 1 < TUTORIAL.length ? s.tutorial + 1 : -1 });
  const destination = (id: PanelId) => {
    if (id === "life" && panel && panel.id !== "life") return close();
    if (panel?.id === id || (active === id && id !== "life")) return close();
    setPanel({ id });
  };
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape" && !document.querySelector("dialog[open]") && !tut) back();
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [back, tut]);
  return (
    <div className="shell play">
      <Hud s={s} ready={ready} open={setPanel} daily={showDaily} hl={hl} />
      <div className="stage">
        <div className="scene-wrap" inert={!!panel}>
          <Scene s={s} dispatch={dispatch} open={setPanel} hl={hl} speed={speed} setSpeed={setSpeed} />
        </div>
        <Presence className="panel-layer">
          {panel && (
            <div key={panel.id + (panel.sub ?? "")} className="panel-content">
              {panel.id === "work" && <WorkPanel key={panel.focusJob} {...props} focusJob={panel.focusJob} />}
              {panel.id === "learn" && (
                <LearnPanel
                  onChallenge={(id) =>
                    setPanel({
                      ...panel,
                      challenge: {
                        id,
                        level: s.skills[id],
                        serial: s.practiceSerial,
                        progress: s.training.find((t) => t.id === id)?.progress ?? 0,
                        seed: Math.floor(Math.random() * 1e8),
                      },
                    })
                  }
                  {...props}
                  sub={panel.sub}
                  course={panel.course}
                />
              )}
              {panel.id === "shop" && <ShopPanel {...props} sub={panel.sub} />}
              {panel.id === "assets" && <AssetsPanel {...props} sub={panel.sub} />}
              {panel.id === "biz" && <BizPanel {...props} sub={panel.sub} />}
              {panel.id === "life" && (
                <LifePanel
                  {...props}
                  sub={panel.sub}
                  album={panel.album}
                  showAlbum={(album) => setPanel({ ...panel, album })}
                />
              )}
              {panel.id === "goals" && <GoalsPanel {...props} />}
              {panel.id === "phone" && <PhonePanel {...props} />}
              {panel.id === "profile" && <ProfilePanel {...props} sub={panel.sub} settings={settings} />}
            </div>
          )}
        </Presence>
        <Presence>
          {!shown && toast && (
            <div className={"feedback" + (panel ? " in-panel" : "")} key={toast.k} role="status">
              {toast.ok &&
                ["claim", "job", "mission", "train", "practice", "phone", "bizBuy"].includes(toast.kind || "") && (
                  <div className="confetti" aria-hidden>
                    {Array.from({ length: 14 }, (_, i) => (
                      <i key={i} style={{ left: `${(i * 31) % 98}%`, animationDelay: `${(i % 5) * 0.06}s` }} />
                    ))}
                  </div>
                )}
              <div className={`toast ${toast.ok ? "ok" : "failed"}`}>
                <span className="toast-icon">
                  <Icon
                    n={
                      toast.kind === "payday"
                        ? "wallet"
                        : !toast.ok
                          ? "x"
                          : (feedbackIcon[toast.kind ?? ""] ?? "check")
                    }
                    s={26}
                  />
                </span>
                <span>
                  {toast.text}
                  {!!toast.delta && (
                    <strong className={toast.delta < 0 ? "spent" : ""}>
                      <Icon n="coin" s={16} />
                      {money(toast.delta, true)} تومان
                    </strong>
                  )}
                </span>
              </div>
            </div>
          )}
        </Presence>
      </div>
      <nav
        style={{ gridTemplateColumns: `repeat(${nav.length},minmax(0,1fr))` }}
        className={`nav ${active === "shop" ? "shopping" : ""}`}
        aria-label="بخش‌های بازی"
      >
        <span
          className="chosen"
          style={{ width: `${100 / nav.length}%`, transform: `translateX(-${selected * 100}%)` }}
        />
        {nav.map(([id, label, icon], i) => (
          <button
            id={`nav-${id}`}
            key={id}
            onClick={() => destination(id)}
            aria-pressed={i === selected}
            className={hl(`nav-${id}`)}
          >
            <Icon n={icon} s={50} />
            <span>{label}</span>
            {id === "shop" && bidCount > 0 && (
              <b className="bid-dot" aria-label="پیشنهاد خرید">
                {fa(bidCount)}
              </b>
            )}
            {selected === i && <Rays />}
          </button>
        ))}
      </nav>
      <Presence>
        {shown && tut && (
          <div className={`tutorial ${tut.wait ? "waiting" : ""} ${tut.target === "goal-card" ? "up" : ""}`}>
            <div className="guide">
              <img src={GUIDE_SRC} alt="عمو ناصر" />
              <div>
                <b>عمو ناصر</b>
                <small>
                  {fa(s.tutorial + 1)} از {fa(TUTORIAL.length)}
                </small>
                <p key={s.tutorial}>{voice[stepVoice(s)].text}</p>
                <div className="flex items-center justify-between gap-2">
                  {!tut.wait || tut.wait(s) ? (
                    <Btn tone="orange" onClick={next}>
                      {s.tutorial === TUTORIAL.length - 1 ? "بزن بریم" : "بعدی"}
                    </Btn>
                  ) : (
                    <Btn onClick={() => setPanel({ id: s.tutorial === 2 ? "work" : "life" })}>
                      {s.tutorial === 2 ? "مسیر شغلی" : "زندگی"}
                    </Btn>
                  )}
                  <button onClick={() => dispatch({ t: "tutorial", step: -1 })}>رد کردن آموزش</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Presence>
      <Popup show={!!notice && !offline} title={notice?.title ?? ""}>
        {notice && (
          <>
            {notice.kind !== "info" && <img src={GUIDE_SRC} alt="عمو ناصر" className="guide-art" />}
            <p>{notice.text}</p>
            {NOTICE_VOICE[notice.kind] && <p className="hint">{voice[NOTICE_VOICE[notice.kind]].text}</p>}
            <Btn tone="gold" onClick={() => dispatch({ t: "dismiss" })}>
              فهمیدم
            </Btn>
          </>
        )}
      </Popup>
      <Encounter
        s={s}
        event={!offline && !notice && event?.visitor ? event : undefined}
        outcome={outcome}
        answer={(choice) => dispatch({ t: "event", choice })}
        finish={(jobs) => {
          clearOutcome();
          if (jobs) setPanel({ id: "work", focusJob: s.invitations.at(-1) });
        }}
      />
      <Popup show={!!event && !event.visitor && !offline && !notice} title={event?.title ?? ""} kind="event">
        {event && (
          <>
            <div className="event-art">
              <img src={`/a/${event.art}.webp`} alt="" className={/^(home|biz)/.test(event.art) ? "cover" : ""} />
            </div>
            <p>{event.text}</p>
            {event.id === "yalda" && <p className="hint">{voice[event.id as VoiceId].text}</p>}
            {event.choices.map((c, i) => (
              <Btn key={c.label} tone={i ? "blue" : "orange"} onClick={() => dispatch({ t: "event", choice: i })}>
                {c.label}
              </Btn>
            ))}
          </>
        )}
      </Popup>
      <Arcade
        challenge={panel?.challenge}
        dispatch={dispatch}
        close={() => {
          if (panel) setPanel({ ...panel, challenge: undefined });
        }}
      />
      <Popup show={missions} onClose={() => setMissions(false)} title="مأموریت‌های امروز">
        {daily.map((m) => {
          const got = s.daily.claimed.includes(m.id),
            p = Math.min(m.goal, m.progress(s));
          return (
            <div key={s.daily.date + m.id} className={`card space-y-2 ${got ? "owned" : ""}`}>
              <div className="flex items-center justify-between gap-2 text-right">
                <Icon n={got ? "crown" : "gift"} s={37} />
                <div className="flex-1">
                  <b className="text-sm">{m.title}</b>
                  <div className="gain text-xs">جایزه {money(missionReward(s, m))} تومان</div>
                </div>
                <Btn tone="gold" disabled={got || p < m.goal} onClick={() => dispatch({ t: "mission", id: m.id })}>
                  {got ? "گرفتی" : p >= m.goal ? "بگیر" : `${fa(p)} از ${fa(m.goal)}`}
                </Btn>
              </div>
              <Bar v={dailyProgress(s, m)} />
            </div>
          );
        })}
        <p className="hint">
          {daily.length === 3
            ? "هر سه‌تا رو تموم کنی، جایزهٔ سومی دو برابر می‌شه. فردا هم کارای تازه داری."
            : "با پیشرفتت مأموریت‌های بیشتری می‌گیری."}
        </p>
        <Btn tone="blue" onClick={() => setMissions(false)}>
          بستن
        </Btn>
      </Popup>
      <Popup show={!!offline} title="خوش برگشتی!">
        {offline && (
          <>
            <img src={GUIDE_SRC} alt="" className="guide-art" />
            <p>تا برگردی {fa(offline.days)} روز تو بازی گذشت.</p>
            {offline.statement ? (
              <div className="card payoff">
                <b>تسویهٔ اول ماه</b>
                <span>کل دریافتی {money(offline.statement.income)} تومان</span>
                <span>سهم حقوق {money(offline.statement.wages)} تومان</span>
                <span>هزینه‌ها {money(offline.statement.costs)} تومان</span>
                <strong className={offline.money < 0 ? "loss" : "gain"}>
                  تغییر موجودی {money(offline.money, true)} تومان
                </strong>
              </div>
            ) : (
              <b>هنوز پولی جابه‌جا نشده. {fa(daysToPayday(s))} روز تا تسویه مونده.</b>
            )}
            {offline.lessons > 0 && <p>{fa(offline.lessons)} سطح تازه هم یاد گرفتی.</p>}
            <p className="hint">
              هر {fa(OFFLINE_DAY_MS / 60000)} دقیقه بیرون بازی، یه روز می‌گذره. سقفش {fa(OFFLINE_MAX_DAYS)} روزه و
              با بازی کردن دوباره پر می‌شه.
            </p>
            <Btn tone="orange" onClick={closeOffline}>
              دمت گرم
            </Btn>
          </>
        )}
      </Popup>
      {unlock && (
        <div role="status" key={unlock.at} className="stage-unlock">
          <Icon n={unlock.icon} s={42} />
          <span>
            <b>سطح {fa(unlock.at)} باز شد!</b>
            {unlock.label}
          </span>
          <Rays />
        </div>
      )}
    </div>
  );
}
