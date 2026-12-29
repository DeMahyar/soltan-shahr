import type { Action, GameState, Result } from "@/game/engine";
export const labels = { music: "موسیقی", sfx: "جلوه‌ها", voice: "گفت‌وگوها" };
export type Channel = keyof typeof labels;
type Preferences = Record<Channel, { level: number; muted: boolean }>;
const key = "soltan-shahr-sound";
export function preferences() {
  const p: Preferences = {
    music: { level: 40, muted: false },
    sfx: { level: 57, muted: false },
    voice: { level: 95, muted: false },
  };
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
    for (const c of Object.keys(p) as Channel[]) {
      const val = saved?.[c];
      p[c].muted = val === false || val?.muted === true;
      if (Number.isFinite(val?.level)) p[c].level = Math.max(0, Math.min(100, val.level));
    }
  } catch {}
  return p;
}
type Track = "music" | "guide" | "effect";
type Cue =
  | "start"
  | "tap"
  | "tab"
  | "open"
  | "close"
  | "purchase"
  | "sale"
  | "salary"
  | "spend"
  | "progress"
  | "reward"
  | "promote"
  | "unlock"
  | "notice"
  | "success"
  | "error"
  | "empty";
const buses = { music: "music", guide: "voice", effect: "sfx" } as const;
type Playing = { source: AudioBufferSourceNode; gain: GainNode; id: string };
type GameMode = "loading" | "splash" | "play" | "corrupt";
class Mixer {
  private ctx?: AudioContext;
  private output?: DynamicsCompressorNode;
  private prefs = preferences();
  private active: Partial<Record<Track, Playing>> = {};
  private versions = { music: 0, guide: 0, effect: 0 };
  private buffers = new Map<string, Promise<AudioBuffer>>();
  private mode: GameMode = "loading";

  private cue: "theme" | "focus" | "drive" = "theme";
  arcade(skill?: string) {
    const cue = !skill ? "theme" : skill === "driving" ? "drive" : "focus";
    if (this.cue === cue) return;
    this.cue = cue;
    this.sync();
  }
  private musicOffset = 0;
  private musicOrigin = 0;
  private lastFx = -Infinity;
  private priority = 0;
  private mutedPage = false;
  private target(t: Track) {
    const p = this.prefs[buses[t]];
    const talking = this.active.guide && !this.prefs.voice.muted && this.prefs.voice.level > 0;
    const trim = {
      music: talking ? 0.19 : 0.48,
      guide: 0.92,
      effect: 0.6,
    };
    return p.muted ? 0 : (p.level / 100) * trim[t];
  }
  private fade(player: Playing, level: number, time: number) {
    const now = player.source.context.currentTime,
      v = player.gain.gain;
    v.cancelScheduledValues(now);
    v.setValueAtTime(v.value, now);
    v.linearRampToValueAtTime(level, now + time);
  }
  private update(t: Track, seconds = 0.045) {
    const a = this.active[t];
    if (a) this.fade(a, this.target(t), seconds);
  }
  configure(p: Preferences) {
    this.prefs = p;
    try {
      localStorage.setItem(key, JSON.stringify(p));
    } catch {}
    for (const t of Object.keys(this.versions) as Track[]) this.update(t);
  }
  private load(id: string) {
    const ctx = this.ctx!;
    let pending = this.buffers.get(id);
    if (!pending) {
      pending = fetch("/a/audio/" + id + ".mp3")
        .then((res) => {
          if (!res.ok) throw Error(id);
          return res.arrayBuffer();
        })
        .then((b) => ctx.decodeAudioData(b));
      this.buffers.set(id, pending);
      pending.catch(() => {
        if (this.buffers.get(id) === pending) this.buffers.delete(id);
      });
      // Retain small frequently used cues but only a few decoded dialogue clips.
      const prefix = id.split("/")[0];
      const group = [...this.buffers.keys()].filter((k) => k.startsWith(prefix + "/"));
      if (group.length > (prefix === "fx" ? 20 : 4)) this.buffers.delete(group[0]);
    }
    return pending;
  }
  private stop(t: Track, seconds = 0.04) {
    this.versions[t]++;
    const old = this.active[t];
    if (!old) return;
    delete this.active[t];
    const now = old.source.context.currentTime;
    if (t === "music" && old.id === "theme")
      this.musicOffset = (now - this.musicOrigin + seconds) % old.source.buffer!.duration;
    this.fade(old, 0, seconds);
    old.source.stop(now + seconds + 0.005);

    if (t === "guide") this.update("music", 0.5);
  }
  private async play(t: Track, id: string, fade: number, delay = 0) {
    const ctx = this.ctx;
    if (!ctx || this.mutedPage) return;
    const loop = t === "music";
    if (loop && this.active[t]?.id === id) return;
    this.stop(t, loop ? 0.42 : t === "effect" ? 0.012 : 0.035);
    const n = this.versions[t],
      requested = performance.now();
    try {
      const data = await this.load(id);
      if (n !== this.versions[t] || this.mutedPage || this.ctx !== ctx) return;
      if (t === "effect" && performance.now() - requested > 250) return;
      const source = ctx.createBufferSource(),
        gain = ctx.createGain();
      source.buffer = data;
      source.loop = loop;
      gain.gain.value = 0;
      source.connect(gain).connect(this.output!);
      this.active[t] = { id, source, gain };
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        if (this.active[t]?.source === source) {
          delete this.active[t];

          if (t === "guide") this.update("music", 0.55);
        }
      };
      const start = ctx.currentTime + Math.max(0, delay - (performance.now() - requested) / 1000);
      const offset = loop && id === "theme" ? this.musicOffset : 0;
      if (t === "music") this.musicOrigin = start - offset;

      if (t === "guide") this.update("music", 0.16);
      source.start(start, offset);
      this.update(t, fade);
    } catch {
      /* An unavailable clip must never interrupt a choice or a save. */
    }
  }
  private sync() {
    if (this.mode === "play") void this.play("music", this.cue, this.cue === "theme" ? 0.85 : 0.48);
    else this.stop("music", 0.38);
  }
  screen(mode: GameMode) {
    this.mode = mode;
    this.sync();
  }
  firstHome(step: 0 | 1) {
    // Share the dialogue channel so a new bubble supersedes any pending clip.
    void this.play("guide", "kaveh/" + step, 0.018, step === 0 ? 0.4 : 0.12);
    return () => this.stop("guide");
  }
  guide(id: string) {
    void this.play("guide", "guide/" + id, 0.018, 0.22);
    return () => this.stop("guide");
  }
  fx(cue: Cue) {
    const now = performance.now(),
      priority = cue === "start" ? 4 : ["tap", "tab"].includes(cue) ? 1 : ["open", "close"].includes(cue) ? 2 : 3;
    if (
      !this.ctx ||
      !this.target("effect") ||
      this.mutedPage ||
      now - this.lastFx < (this.priority > priority ? 300 : priority === this.priority ? 85 : 0)
    )
      return;
    this.lastFx = now;
    this.priority = priority;
    void this.play("effect", "fx/" + cue, 0.004);
  }
  result(a: Action, prev: GameState, r: Result) {
    const s = r.state;
    if (!r.ok) return this.fx(/پولت|موجودی|پول کافی|کسری/.test(r.msg ?? "") ? "empty" : "error");
    if (a.t === "firstHome" || a.t === "dismiss" || a.t === "tutorial" || a.t === "readLog") return;
    if (a.t === "practice") return this.fx(s.skills[a.id] > prev.skills[a.id] ? "progress" : "tap");
    if (a.t === "claim" || a.t === "legacy") return this.fx("reward");
    if ((a.t === "job" && a.id) || a.t === "bizUp") return this.fx("promote");
    if (s.raise > prev.raise) return this.fx("promote");
    if (s.invitations.length > prev.invitations.length || a.t === "phone") return this.fx("unlock");
    if (a.t === "outfit" && s.money === prev.money) return this.fx("success");
    if (["vehicle", "food", "outfit", "buyHome", "item", "bizBuy", "property", "asset"].includes(a.t))
      return this.fx("purchase");
    if (["sellVehicle", "bizSell", "sellProperty", "sellAsset"].includes(a.t)) return this.fx("sale");
    if (s.money < prev.money) return this.fx("spend");
    if (r.msg || s.money > prev.money) this.fx("success");
  }
  private resume = () => {
    if (document.hidden) return;
    try {
      if (!this.ctx) {
        const ctx = new AudioContext();
        this.ctx = ctx;
        this.prefs = preferences();
        const out = ctx.createDynamicsCompressor();
        out.threshold.value = -9;
        out.ratio.value = 5;
        out.attack.value = 0.004;
        out.release.value = 0.15;
        out.connect(ctx.destination);
        this.output = out;
        this.sync();
      }
      if (this.ctx.state !== "running") void this.ctx.resume().catch(() => {});
    } catch {}
  };
  private click = (e: MouseEvent) => {
    this.resume();
    const b = e.target instanceof Element ? e.target.closest("button") : null;
    if (!b || b.closest(".mix-settings,.first-home")) return;
    if (b.closest(".start")) this.fx("start");
    else if (b.matches(".tab")) this.fx("tab");
    else if (b.matches(".back,.cancel")) this.fx("close");
    else this.fx("tap");
  };
  private hide = () => {
    this.mutedPage = true;
    this.stop("effect");
    void this.ctx?.suspend().catch(() => {});
  };
  private show = () => {
    if (!document.hidden) {
      this.mutedPage = false;
      if (this.ctx) this.resume();
      this.sync();
    }
  };
  private visibility = () => (document.hidden ? this.hide() : this.show());
  mount() {
    document.addEventListener("pointerdown", this.resume, true);
    document.addEventListener("keydown", this.resume, true);
    document.addEventListener("click", this.click, true);
    document.addEventListener("visibilitychange", this.visibility);
    window.addEventListener("pagehide", this.hide);
    window.addEventListener("pageshow", this.show);
    return () => {
      document.removeEventListener("pointerdown", this.resume, true);
      document.removeEventListener("keydown", this.resume, true);
      document.removeEventListener("click", this.click, true);
      document.removeEventListener("visibilitychange", this.visibility);
      window.removeEventListener("pagehide", this.hide);
      window.removeEventListener("pageshow", this.show);
      for (const t of Object.keys(this.versions) as Track[]) this.stop(t);
      void this.ctx?.close().catch(() => {});
      this.ctx = undefined;
      this.buffers.clear();
    };
  }
}
export const sound = new Mixer();
