"use client";
/* eslint-disable @next/next/no-img-element */
import { available, homeLevel } from "@/game/progression";
import { useLayoutEffect, useState } from "react";
import { JOBS, type Job, type SkillId, SKILLS } from "@/game/data";
import { jobById, jobReqs, performance, salaryOf, type GameState, type Req } from "@/game/engine";
import { Bar, Btn, fa, Icon, Popup, Rays, Sheet, tomans, money, lessons } from "./ui";
import { discovered, nextJobs, historyOf } from "@/game/careers";
import type { PanelProps } from "./panels";

export const jobArt = (id: string) => `/a/job/${id}.webp`;

function status(s: GameState, j: Job) {
  const current = s.job === j.id,
    past = s.careerHistory.includes(j.id) || !!s.jobMonths[j.id];
  const reqs = jobReqs(s, j);
  const met = reqs.filter((r) => r.ok).length;
  const banned = (s.banned[j.id] ?? 0) - s.totalDays;
  const blocker = s.hospital
    ? "اول باید از بیمارستان مرخص شی"
    : banned > 0
      ? `تا ${fa(banned)} روز دیگه نمی‌تونی برگردی سر این کار`
      : s.stats.health < 15 || s.stats.energy < 10 || s.stats.hygiene < 10
        ? "اول به سلامت، انرژی و بهداشتت برس"
        : "";
  const locked = !!blocker || met !== reqs.length;
  const state = current ? "active" : locked ? "locked" : past ? "past" : "available";
  const label = current
    ? "شغل فعلی"
    : locked
      ? past
        ? "سابقه‌دار · قفل"
        : "قفله"
      : past
        ? "سابقه‌دار"
        : "آماده استخدام";
  const salary = current ? salaryOf(s, j) : salaryOf({ ...s, raise: 0 }, j);
  return { current, past, reqs, met, locked, state, label, salary, blocker };
}
function Fork({ count, dim = false }: { count: number; dim?: boolean }) {
  return (
    <svg className={`fork ${dim ? "dim" : ""}`} viewBox="0 0 300 44" preserveAspectRatio="none" aria-hidden>
      {[12, 8, 1.8].map((w, i) => (
        <g
          key={w}
          fill="none"
          stroke={dim ? ["#413462", "#837298", "#d5c7f0"][i] : ["#382054", "#00c9c4", "#fffcdb"][i]}
          strokeWidth={w}
          strokeLinecap="round"
          strokeDasharray={i === 2 ? "6 6" : undefined}
        >
          {Array.from({ length: count }, (_, k) => {
            const x = (300 * (k + 0.5)) / count;
            return <path key={k} d={`M150 -2V5C150 29 ${x} 12 ${x} 40V46`} />;
          })}
        </g>
      ))}
    </svg>
  );
}

function Node({ s, j, select, root = false }: { s: GameState; j: Job; select: (j: Job) => void; root?: boolean }) {
  const info = status(s, j);
  return (
    <button
      className={`career-node ${info.state} ${root ? "root-node" : ""}`}
      id={"job-" + j.id}
      onClick={() => select(j)}
    >
      <img src={jobArt(j.id)} alt="" />
      <span className="node-copy">
        <b>{j.name}</b>
        <span>
          {root ? "ماهی " : ""}
          {money(info.salary)} تومان
        </span>
        <strong>
          <Icon n={info.current || info.state === "past" ? "check" : info.locked ? "lock" : "up"} s={15} />
          {info.current
            ? "شغل من"
            : info.locked
              ? info.reqs.length
                ? fa(info.met) + " از " + fa(info.reqs.length)
                : "قفل"
              : info.past
                ? "قبلی"
                : "استخدام"}
        </strong>
      </span>
      {root && <Rays />}
    </button>
  );
}
function Fog({ count }: { count: number }) {
  return (
    <div className="fog" aria-label="شغل‌های کشف‌نشده">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} aria-hidden>
          <span>؟</span>
          <Icon n="lock" s={18} />
        </div>
      ))}
    </div>
  );
}
function CareerMap({ s, select }: { s: GameState; select: (j: Job) => void }) {
  const root = jobById(s.job) ?? JOBS[0];
  const next = s.job ? nextJobs(s.job) : [];
  const invites = JOBS.filter((j) => j.invitation && s.invitations.includes(j.id) && j.id !== root.id);
  const known = Array.from(new Set(["porter", ...historyOf(s)]))
    .reverse()
    .filter((id) => id !== root.id && !next.some((j) => j.id === id) && !invites.some((j) => j.id === id));
  return (
    <div className="job-tree">
      <div className="tree-top">
        <span>
          <Icon n="work" s={20} />
          {s.job ? "کارت اینجاست" : "از اینجا شروع کن"}
        </span>
        <b>
          {fa(historyOf(s).length)} از {fa(JOBS.length)} شغل
        </b>
      </div>
      <div key={root.id} className="tree-branch">
        <Node s={s} j={root} root select={select} />
        {!s.job ? (
          <>
            <Fork count={3} dim />
            <Fog count={3} />
            <p className="tree-hint">اولین کارت رو بگیر تا شاخه‌های بعدی رو ببینی.</p>
          </>
        ) : next.length ? (
          <>
            <Fork count={next.length} />
            <div className="destinations">
              {next.map((j) => (
                <div key={j.id}>
                  <Node s={s} j={j} select={select} />
                  {!!nextJobs(j.id).length && (
                    <>
                      <Fork count={nextJobs(j.id).length} dim />
                      <Fog count={nextJobs(j.id).length} />
                    </>
                  )}
                </div>
              ))}
            </div>
            <p className="tree-hint">هر شغلی رو بگیری، فقط یه قدم جلوترش معلوم می‌شه.</p>
          </>
        ) : (
          <div className="top-rank">
            <Icon n="crown" s={42} />
            رسیدی به آخر این شاخه!
          </div>
        )}
      </div>
      {known.length > 0 && (
        <div className="job-history">
          <b>مسیرهای قبلیت</b>
          <div>
            {known.map((id) => {
              const job = jobById(id)!;
              return (
                <button key={id} onClick={() => select(job)}>
                  <img src={jobArt(id)} alt="" />
                  {job.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <section className="invites">
        <h3>
          <Icon n="people" s={29} />
          پیشنهادای محله{" "}
          <span>
            {fa(s.invitations.length)} از {fa(JOBS.filter((j) => j.invitation).length)}
          </span>
        </h3>
        <p>جوابایی که به بچه‌های محل می‌دی می‌تونه برات کار جور کنه.</p>
        <div>
          {invites.map((j) => (
            <Node key={j.id} s={s} j={j} select={select} />
          ))}
          {JOBS.filter((j) => j.invitation && !s.invitations.includes(j.id)).map((_, i) => (
            <Fog key={i} count={1} />
          ))}
        </div>
      </section>
    </div>
  );
}
function Requirement({ req, job, s, go }: { req: Req; job: Job; s: GameState; go: (r: Req) => void }) {
  const subject = req.go[1];
  const icon: Record<string, string> = {
    degree: "cap",
    jobs: "work",
    reputation: "crown",
    invitation: "people",
    home: "home",
    clothes: "shirt",
    phone: "phone2",
    vehicle: "car",
    items: "laptop",
  };
  const skill = subject === "skill" ? (req.course as SkillId) : undefined;
  const target = skill ? job.skills?.[skill] : undefined;
  const current = skill ? s.skills[skill] : 0;
  return (
    <div className={`requirement ${req.ok ? "fulfilled" : ""}`}>
      <span className="req-icon">
        <Icon n={skill ? lessons[skill] : icon[subject] || "book"} s={34} />
        <Icon n={req.ok ? "check" : "lock"} s={16} />
      </span>
      {skill && target ? (
        <div className="req-skill">
          <b>{SKILLS[skill].name}</b>
          <span>
            {fa(current)} از {fa(target)}
          </span>
          <div className="segments">
            {Array.from({ length: target }, (_, i) => (
              <i key={i} className={i < current ? "lit" : ""} />
            ))}
          </div>
        </div>
      ) : (
        <b>{req.label}</b>
      )}
      {!req.ok &&
        req.go[0] !== "work" &&
        available(s, req.go[0]) &&
        available(s, subject) &&
        (subject !== "home" || s.level >= homeLevel(job.home ?? 0)) &&
        (subject !== "vehicle" || job.kind === "bike" || available(s, "car")) && (
          <Btn tone="blue" onClick={() => go(req)}>
            {req.go[0] === "learn" ? "آموزش" : subject === "home" ? "مسکن" : "خرید"}
          </Btn>
        )}
    </div>
  );
}
export function WorkPanel({ s, dispatch, open, close, focusJob }: PanelProps & { focusJob?: string }) {
  const current = jobById(s.job);
  const [sel, setSel] = useState<Job | null>(() => JOBS.find((j) => j.id === focusJob && discovered(s, j)) ?? null);
  const [resign, setResign] = useState(false);
  useLayoutEffect(() => {
    document.querySelector(".career .sheet-body")?.scrollTo(0, 0);
  }, [s.job]);
  const selected = sel && status(s, sel);
  const study = available(s, "learn") && selected?.reqs.find((r) => !r.ok && r.go[0] === "learn");
  const returnTo = { id: "work" as const, focusJob: sel?.id };
  const go = (r: Req) => open({ id: r.go[0], sub: r.go[1], course: r.course, returnTo });

  return (
    <Sheet
      title="مسیر شغلی"
      icon="work"
      kind="career"
      onClose={close}
      action={
        available(s, "learn") && (
          <button className="lesson-link" onClick={() => open({ id: "learn", returnTo })}>
            <Icon n="cap" s={33} />
            آموزش
          </button>
        )
      }
    >
      <CareerMap s={s} select={setSel} />
      <Popup
        title={sel?.name ?? ""}
        show={!!sel}
        kind="job-detail"
        onClose={() => {
          setSel(null);
          setResign(false);
        }}
      >
        {sel && selected && (
          <>
            <div className="job-top">
              <img src={jobArt(sel.id)} alt="" />
              <div>
                <b>{tomans(selected.salary)} تومان در ماه</b>
                <p>ساعت کاری {sel.hours}</p>
                <span>
                  خستگی {fa(sel.fatigue)} از ۱۲ · اعتبار {fa(sel.prestige)} از ۹
                </span>
                <p>سابقه در این شغل {fa(s.jobMonths[sel.id] ?? 0)} ماه</p>
              </div>
            </div>
            {selected.current ? (
              <>
                <Bar v={Math.min(20, s.jobMonths[sel.id] ?? 0) * 5} h={13} />
                <div className="hint">
                  بازده {fa(performance(s) * 100)}٪ · هر ماه سابقه ۱٫۵٪ حقوقتو بیشتر می‌کنه، تا ۳۰٪.
                </div>
                {!resign ? (
                  <div className="flex gap-2">
                    <Btn
                      tone={s.overtime ? "orange" : "blue"}
                      className="flex-1"
                      onClick={() => dispatch({ t: "overtime" })}
                    >
                      اضافه‌کاری {s.overtime ? "روشن" : "خاموش"}
                    </Btn>
                    <Btn tone="red" onClick={() => setResign(true)}>
                      استعفا
                    </Btn>
                  </div>
                ) : (
                  <div className="card space-y-3">
                    <p>از شغل فعلی‌ات استعفا می‌دی؟</p>
                    <div className="flex gap-2">
                      <Btn
                        tone="red"
                        className="flex-1"
                        onClick={() => {
                          dispatch({ t: "job", id: null });
                          setResign(false);
                          setSel(null);
                        }}
                      >
                        تأیید استعفا
                      </Btn>
                      <Btn tone="gray" onClick={() => setResign(false)}>
                        انصراف
                      </Btn>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="require-count">
                  <Icon n="gear" s={25} />
                  {selected.reqs.length
                    ? `${fa(selected.met)} از ${fa(selected.reqs.length)} شرط استخدام`
                    : "بدون پیش‌نیاز"}
                  <Bar
                    v={selected.reqs.length ? (selected.met / selected.reqs.length) * 100 : 100}
                    h={14}
                    color="#09d3c4"
                  />
                </div>
                {selected.reqs.map((r) => (
                  <Requirement key={r.label} s={s} job={sel} req={r} go={go} />
                ))}
                {!!selected.blocker && <div className="hint loss">{selected.blocker}</div>}
                {current && !selected.locked && (
                  <p className="hint">با قبول این شغل، ازت می‌خوان کار قبلیت رو بذاری کنار.</p>
                )}
                {study ? (
                  <Btn tone="orange" className="primary" onClick={() => go(study)}>
                    <Icon n="cap" s={35} />
                    شروع آموزش
                  </Btn>
                ) : (
                  <Btn
                    id="accept-job"
                    tone="orange"
                    className="primary"
                    disabled={selected.locked}
                    onClick={() => {
                      dispatch({ t: "job", id: sel.id });
                      setSel(null);
                    }}
                  >
                    {selected.locked ? "هنوز آماده نیستی" : "قبول شغل"}
                  </Btn>
                )}
              </>
            )}
          </>
        )}
      </Popup>
    </Sheet>
  );
}
