"use client";
/* eslint-disable @next/next/no-img-element */
import { Album } from "./Album";
import { useState, useLayoutEffect, useRef } from "react";
import {
  MOVE_IN_COST,
  HOUSEMATE_COST,
  CHILD_COST,
  ACTIONS,
  ASSETS,
  BIZ_IMAGE,
  BUSINESSES,
  DEGREES,
  HOBBIES,
  HOMES,
  LOANS,
  PEOPLE,
  PHONES,
  PROPERTIES,
  SKILLS,
  type DegreeId,
  type SkillId,
} from "@/game/data";
import {
  bizIncome,
  bizUpgradeCost,
  budget,
  daysToPayday,
  expectedPay,
  nextPayday,
  courseCost,
  courseDays,
  courseName,
  gigPay,
  jobById,
  learningSpeed,
  age,
  price,
  studySlots,
  tapsPerLevel,
  isDegree,
  type Action,
  type GameState,
  type Tab,
} from "@/game/engine";
import { strength } from "@/game/street";
import { CHILD_SRC, GUIDE_SRC, BROTHER_SRC } from "@/game/assets";
import { canRetire, childBlock, personName, moveInBlock } from "@/game/life";
import { buyPrice, sellPrice, spreadOf, worthOf } from "@/game/engine";

import { Sprite } from "./Sprite";
import { goalProgress } from "@/game/missionProgress";
import { Needs, GoalArt } from "./scene";
import { characterView } from "@/game/character";
import { available, goalsFor, finished, levelHint } from "@/game/progression";
import { Bar, Btn, fa, FxChips, Icon, money, Sheet, Popup, lessons } from "./ui";

export interface PanelProps {
  s: GameState;
  dispatch: (a: Action) => void;
  open: (p: Panel) => void;
  close: () => void;
}
export type PanelId = Tab | "profile" | "phone" | "goals";
export interface Panel {
  id: PanelId;
  sub?: string;
  course?: string;
  album?: boolean;
  challenge?: import("./arcade/Arcade").Challenge;
  focusJob?: string;
  returnTo?: Panel;
}

function useTab(initial: string | undefined, fallback: string) {
  return useState(initial ?? fallback);
}

export { WorkPanel } from "./Career";
export { ShopPanel, AssetsPanel } from "./Market";
// ---------------- Learning ----------------
function Relationships({ s, dispatch }: Pick<PanelProps, "s" | "dispatch">) {
  const wait = (id: string) => Math.max(0, (s.cooldowns[id] ?? 0) - s.totalDays);
  return (
    <>
      <div className="hint">اگه سه ماه به کسی سر نزنی، از صمیمیتتون کم می‌شه.</div>
      {PEOPLE.map((p) => (
        <div key={p.id} className="card flex items-center gap-3">
          <span className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-violet-100 text-violet-600">
            <img
              src={
                p.id === "naser"
                  ? GUIDE_SRC
                  : p.id === "brother"
                    ? BROTHER_SRC
                    : p.id === "dad"
                      ? "/a/people/dad.webp"
                      : "/a/people/" +
                        (p.id === "colleague" ? "mani" : p.id === "neighbor" ? "shams" : p.id) +
                        ".webp"
              }
              alt=""
              loading="lazy"
              className="absolute left-1/2 top-0 h-[310%] max-w-none -translate-x-1/2"
            />
          </span>
          <div className="flex-1">
            <b className="text-sm">{personName(p.id)}</b>
            <div className="text-[11px] text-slate-500">
              {p.id === "brother" && s.sharedSince !== null ? "داداش و هم‌خونه" : p.who} · صمیمیت{" "}
              {fa(s.people[p.id] ?? 0)} از ۱۰
            </div>
            <Bar v={(s.people[p.id] ?? 0) * 10} color="#8b5cf6" />
          </div>
          <Btn disabled={wait(p.id) > 0 || s.home < p.need} onClick={() => dispatch({ t: "person", id: p.id })}>
            {s.home < p.need ? (
              <Icon n="lock" />
            ) : wait(p.id) ? (
              `${fa(wait(p.id))} روز`
            ) : (
              <span>
                {money(price(s, p.cost))}
                <small className="block">تومان</small>
              </span>
            )}
          </Btn>
        </div>
      ))}
      <div className="card space-y-2">
        <b>خانواده</b>
        {s.sharedSince === null ? (
          <>
            <div className="text-xs text-slate-500">
              {moveInBlock(s) ?? "نوید هم پایه‌ست."}
              <br />
              اسباب‌کشی {money(price(s, MOVE_IN_COST))} تومان · ماهی {money(price(s, HOUSEMATE_COST))} تومان
            </div>
            <Btn className="w-full" disabled={!!moveInBlock(s)} onClick={() => dispatch({ t: "moveIn" })}>
              <Icon n="heart" />
              هم‌خونه شدن با نوید
            </Btn>
          </>
        ) : (
          <>
            <div className="flex items-end justify-center gap-1">
              <img src={BROTHER_SRC} alt="داداش و هم‌خونه" className="h-32" />
              {s.children.map((born) => (
                <img key={born} src={CHILD_SRC} alt="شاگرد" className="h-20" />
              ))}
            </div>
            <div className="text-xs text-slate-500">
              ثبت‌نام {money(price(s, 10))} تومان · ماهی {money(price(s, CHILD_COST))} تومان
              <br />
              شاگردها {fa(s.children.length)} · {childBlock(s) ?? "حالا می‌تونین خرج تحصیل یه پسر دیگه رو بدین."}
            </div>
            <Btn className="w-full" tone="blue" disabled={!!childBlock(s)} onClick={() => dispatch({ t: "child" })}>
              <Icon n="people" />
              حمایت از یه دانش‌آموز
            </Btn>
          </>
        )}
      </div>
    </>
  );
}
function Practice({
  onChallenge,
  s,
  id,
  progress,
  dispatch,
}: Pick<PanelProps, "s" | "dispatch"> & { id: SkillId; progress: number; onChallenge: (id: SkillId) => void }) {
  if (s.skills[id] === 0)
    return (
      <div className="practice">
        {" "}
        <button
          className="practice-key game-launch"
          id={"game-" + id}
          disabled={!!s.hospital}
          onClick={() => onChallenge(id)}
        >
          <Icon n={lessons[id]} s={28} /> بازی مهارتی <small>۳۰ ثانیه</small>
        </button>
      </div>
    );
  const count = tapsPerLevel(s.skills[id]);
  const left = Math.max(1, Math.ceil((1 - progress) * count - 1e-8));
  return (
    <div className="practice">
      <div className="practice-info">
        <span>{fa(Math.floor(progress * 100))}٪</span>
        <Bar v={progress * 100} h={14} color="#1bdcc5" />
        <small>{fa(left)} ضربه مونده</small>
      </div>
      <button
        className="practice-key"
        id={"tap-" + id}
        disabled={!!s.hospital}
        onClick={() => dispatch({ t: "practice", id })}
      >
        <Icon n="bolt" s={26} />
        {s.hospital ? "اول باید مرخص شی" : "تندتند بزن!"}
        <span key={left} aria-hidden>
          +{fa(100 / count, 2)}٪
        </span>
      </button>
    </div>
  );
}

export function LearnPanel({
  s,
  dispatch,
  sub,
  course,
  close,
  onChallenge,
}: PanelProps & { sub?: string; course?: string; onChallenge: (id: SkillId) => void }) {
  const [tab, setTab] = useTab(sub, "skill");
  useLayoutEffect(() => {
    if (course) document.getElementById("course-" + course)?.scrollIntoView({ block: "center" });
  }, [course, tab]);
  const card = (id: string, level: string, max: boolean, blocked?: string) => {
    const t = s.training.find((x) => x.id === id);
    const days = courseDays(s, id) / learningSpeed(s);
    return (
      <div
        key={id}
        id={"course-" + id}
        className={`card lesson ${t || max ? "owned" : ""} ${id === course ? "recommended" : ""}`}
      >
        <div className="flex items-center gap-3">
          <Icon n={lessons[id] || "cap"} s={43} />
          <div className="flex-1">
            <b>{courseName(id)}</b> <span className="chip bg-sky-100 text-sky-800">{level}</span>
            <div className="text-xs text-slate-500">
              {blocked ??
                (max
                  ? "تکمیل شده"
                  : `شهریه ${money(courseCost(s, id))} تومان در ماه · ${s.skills[id as SkillId] === 0 ? "بازی مهارتی" : fa(days / 30, 1) + " ماه"}`)}
            </div>
          </div>
          {!max && (
            <Btn
              tone={t ? "orange" : "green"}
              disabled={!!blocked && !t}
              onClick={() => dispatch({ t: "train", id })}
            >
              {t ? "توقف" : "شروع"}
            </Btn>
          )}
        </div>
        {t && !isDegree(id) && (
          <Practice onChallenge={onChallenge} id={id as SkillId} s={s} dispatch={dispatch} progress={t.progress} />
        )}
        {t && isDegree(id) && (
          <div className="mt-2">
            <Bar v={t.progress * 100} />
          </div>
        )}
      </div>
    );
  };
  return (
    <Sheet
      title="رشد و روابط"
      icon="cap"
      kind="learn"
      onClose={close}
      tabs={[
        ["skill", "مهارت‌ها"],
        ["degree", "درس و دانشگاه"],
        ["people", "روابط"],
      ]}
      tab={tab}
      onTab={setTab}
    >
      {tab === "people" ? (
        <Relationships s={s} dispatch={dispatch} />
      ) : (
        <>
          <div className="hint">
            کلاس هم‌زمان {fa(s.training.length)} از {fa(studySlots(s))}
            {s.phone < 2 && " · با گوشی هوشمند دوتا کلاس می‌ری"}
            {tab === "skill" && (
              <p>سطح اول رو با بازی بگیر. از سطح دوم، کلاس خودش جلو می‌ره و با ضربه سریع‌تر می‌شه.</p>
            )}
          </div>
          {tab === "skill"
            ? (Object.keys(SKILLS) as SkillId[]).map((k) =>
                card(k, `سطح ${fa(s.skills[k])} از ${fa(SKILLS[k].max)}`, s.skills[k] >= SKILLS[k].max),
              )
            : (Object.keys(DEGREES) as DegreeId[]).map((k) => {
                const d = DEGREES[k],
                  have = s.degrees.includes(k);
                const blocked = have
                  ? undefined
                  : d.need && !s.degrees.includes(d.need)
                    ? `پیش‌نیاز: ${DEGREES[d.need].name}`
                    : s.skills.english < d.english
                      ? `پیش‌نیاز: زبان سطح ${fa(d.english)}`
                      : undefined;
                return card(k, have ? "دارای مدرک" : "مدرک", have, blocked);
              })}
        </>
      )}
    </Sheet>
  );
}

// ---------------- Business & investments ----------------
export function BizPanel({ s, dispatch: submit, close, sub }: PanelProps & { sub?: string }) {
  const [tab, setTab] = useTab(sub && available(s, sub) ? sub : undefined, "biz");
  const [confirm, setConfirm] = useState<{
    action: Action;
    title: string;
    description: string;
    index: number;
  } | null>(null);
  // Multiple DOM events on one receipt are still just one order, even before React paints.
  const paid = useRef<typeof confirm>(null);
  const dispatch = (action: Action) => {
    let title = "",
      description = "";
    if (action.t === "bizSell") {
      const b = s.businesses[action.id],
        d = BUSINESSES.find((b) => b.id === action.id)!;
      title = "واگذاری " + d.name;
      description = `با واگذاری کامل این کسب‌وکار، ${money(price(s, d.price * (0.6 + 0.3 * (b.level - 1))) + b.till)} تومان همراه با دخل برمی‌گرده به حسابت.`;
    } else if (action.t === "property" || action.t === "sellProperty") {
      const d = PROPERTIES.find((p) => p.id === action.id)!;
      title = (action.t === "property" ? "خرید " : "فروش ") + d.name;
      description = `${money(price(s, d.price * (action.t === "property" ? 1 : 0.93)))} تومان برای یک واحد`;
    } else if (action.t === "asset" || action.t === "sellAsset") {
      title = ASSETS.find((a) => a.id === action.id)!.name;
      description =
        action.t === "asset"
          ? `خرید به ارزش ${money(action.amount)} تومان`
          : "همهٔ دارایی‌ت رو به قیمت روز بازار می‌فروشی.";
    } else if (action.t === "loan") {
      const l = LOANS.find((l) => l.id === action.id)!;
      title = l.name;
      description = `بازپرداخت ${money(price(s, l.amount) * (1 + l.rate))} تومان در ${fa(l.months)} قسط`;
    } else if (action.t === "bizBuy") {
      const b = BUSINESSES.find((b) => b.id === action.id)!;
      title = "راه‌اندازی " + b.name;
      description = `هزینه شروع ${money(price(s, b.price))} تومان`;
    } else return submit(action);
    setConfirm({ title, action, description, index: s.priceIndex });
  };
  const till = Object.values(s.businesses).reduce((a, b) => a + b.till, 0);
  const chunks = [0.1, 0.5].map((r) => Math.floor(Math.max(0, s.money) * r)).filter((v) => v >= 1);
  return (
    <Sheet
      title={available(s, "market") ? "کسب‌وکار و سرمایه" : "کسب‌وکار"}
      icon="store"
      kind="business"
      onClose={close}
      tabs={(
        [
          ["biz", "کسب‌وکار"],
          ["bank", "بانک"],
          ["market", "بازار"],
          ["estate", "املاک"],
        ] as [string, string][]
      ).filter(([id]) => available(s, id))}
      tab={tab}
      onTab={setTab}
    >
      {tab === "biz" && (
        <>
          {till > 0 && (
            <Btn tone="gold" className="w-full" onClick={() => dispatch({ t: "collect" })}>
              جمع‌کردن دخل: {money(till)}
            </Btn>
          )}
          {BUSINESSES.map((d) => {
            const b = s.businesses[d.id];
            const needMore = d.id === "holding" && Object.keys(s.businesses).length < 5;
            const lacks = Object.entries(d.skills).filter(([k, v]) => s.skills[k as SkillId] < (v as number));
            return (
              <div key={d.id} className={`card company ${b ? "owned" : ""}`}>
                <div className="flex gap-3">
                  <img
                    src={`/a/biz/${BIZ_IMAGE[d.id] ?? d.id}.webp`}
                    alt={d.name}
                    loading="lazy"
                    className="biz-img"
                  />
                  <div className="flex-1 text-xs">
                    <b className="text-base">{d.name}</b>
                    {b && <span className="chip gain">مال تو</span>}
                    {b ? (
                      <>
                        <div className="rating-stars">
                          {Array.from({ length: 5 }, (_, i) => (
                            <Icon n="star" s={18} key={i} c={i < b.level ? "earned" : "unearned"} />
                          ))}
                          <span className="sr-only">سطح {fa(b.level)} از ۵</span>
                        </div>
                        <div className="text-emerald-700">سود خالص {money(bizIncome(s, d.id))}/ماه</div>
                        <div className="text-slate-500">
                          کارکنان {fa(2 + b.level * 2)} ·{" "}
                          {b.closedDays > 0
                            ? `پلمب (${fa(b.closedDays)} روز)`
                            : b.manager
                              ? "مدیر دارد"
                              : `دخل ${money(b.till)}`}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-slate-500">
                          فروش {money(price(s, d.revenue))} · هزینه {money(price(s, d.opex))} /ماه
                        </div>
                        <div className="text-slate-500">
                          ریسک {d.risk > 0.18 ? "بالا" : d.risk > 0.11 ? "متوسط" : "کم"}
                        </div>
                        {lacks.length > 0 && (
                          <div className="text-rose-600">
                            نیاز:{" "}
                            {lacks.map(([k, v]) => `${SKILLS[k as SkillId].name} ${fa(v as number)}`).join("، ")}
                          </div>
                        )}
                        {d.id === "holding" && <div className="text-slate-500">۵ کسب‌وکار لازمه</div>}
                      </>
                    )}
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {!b && (
                    <Btn
                      tone="orange"
                      disabled={!!lacks.length || needMore}
                      className="flex-1"
                      onClick={() => dispatch({ t: "bizBuy", id: d.id })}
                    >
                      {(!!lacks.length || needMore || s.money < price(s, d.price)) && <Icon n="lock" s={18} />}
                      راه‌اندازی {money(price(s, d.price))} تومان
                    </Btn>
                  )}
                  {b && available(s, "management") && b.level < 5 && (
                    <Btn tone="blue" className="flex-1 text-xs" onClick={() => dispatch({ t: "bizUp", id: d.id })}>
                      شعبه‌ی نو {money(bizUpgradeCost(s, d.id))}
                    </Btn>
                  )}
                  {b && available(s, "management") && !b.manager && (
                    <Btn
                      tone="orange"
                      className="flex-1 text-xs"
                      onClick={() => dispatch({ t: "bizManager", id: d.id })}
                    >
                      مدیر {money(price(s, d.price * 0.08))}
                    </Btn>
                  )}
                  {b && (
                    <Btn tone="gray" className="text-xs" onClick={() => dispatch({ t: "bizSell", id: d.id })}>
                      واگذاری
                    </Btn>
                  )}
                </div>
              </div>
            );
          })}
        </>
      )}
      {tab === "bank" && (
        <>
          <div className="card">
            <Icon n="bank" c="float-left" s={45} />
            <b>سپرده‌ی بلندمدت</b>
            <div className="text-xs text-slate-500">سود ماهانه ۱٪ · موجودی سپرده {money(s.deposit)} تومان</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {chunks.map((v) => (
                <Btn key={v} className="flex-1" onClick={() => dispatch({ t: "deposit", amount: v })}>
                  واریز {money(v)}
                </Btn>
              ))}
              {s.deposit > 0 && (
                <Btn tone="gray" onClick={() => dispatch({ t: "deposit", amount: 0 })}>
                  برداشت
                </Btn>
              )}
            </div>
          </div>
          {s.loan && (
            <div className="card">
              <b>وام جاری</b>
              <div className="text-xs">
                مانده {money(s.loan.left)} · قسط {money(s.loan.installment)}
              </div>
              <Btn tone="blue" className="mt-2 w-full" onClick={() => dispatch({ t: "repay" })}>
                تسویه‌ی کامل
              </Btn>
            </div>
          )}
          {LOANS.map((l) => (
            <div key={l.id} className="card flex items-center gap-2">
              <Icon n="cash" s={35} />
              <div className="flex-1 text-xs">
                <b className="text-sm">{l.name}</b>
                <div>
                  {money(price(s, l.amount))} تومان · {fa(l.months)} قسط · کارمزد {fa(l.rate * 100)}٪
                </div>
                <div className="text-slate-500">شغل فعال و {fa(l.needExp)} ماه سابقه</div>
              </div>
              <Btn tone="orange" disabled={!!s.loan} onClick={() => dispatch({ t: "loan", id: l.id })}>
                دریافت
              </Btn>
            </div>
          ))}
        </>
      )}
      {tab === "market" && (
        <>
          <div className="hint">
            اینجا همه‌چی با پول بازیه. قیمت‌ها بالا و پایین می‌رن، پس سودت تضمینی نیست. سرمایه‌گذاری یاد بگیری،
            فاصلهٔ قیمت خرید و فروش کمتر می‌شه.
          </div>
          {ASSETS.map((a) => {
            const h = s.holdings[a.id],
              value = h ? h.units * sellPrice(s, a.id) : 0;
            return (
              <div key={a.id} className={`card space-y-1 ${h ? "owned" : ""}`}>
                <div className="flex items-center gap-2">
                  <Icon n={a.id === "gold" ? "coin" : a.id === "fund" ? "chart" : "laptop"} s={40} />
                  <b>{a.name}</b>
                </div>
                <div>
                  <span className="text-xs font-bold">
                    خرید {money(buyPrice(s, a.id))} · فروش {money(sellPrice(s, a.id))} تومان
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  نوسان {a.vol > 0.15 ? "زیاد" : a.vol > 0.07 ? "متوسط" : "کم"} · اختلاف{" "}
                  {fa(spreadOf(s, a.id) * 200, 1)}٪
                  {h && (
                    <>
                      {" "}
                      · دارایی تو {money(value)}{" "}
                      <span className={value >= h.cost ? "text-emerald-600" : "text-rose-600"}>
                        ({value >= h.cost ? "سود" : "ضرر"} {money(Math.abs(value - h.cost))})
                      </span>
                    </>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {chunks.map((v) => (
                    <Btn
                      key={v}
                      className="flex-1 text-xs"
                      onClick={() => dispatch({ t: "asset", id: a.id, amount: v })}
                    >
                      خرید {money(v)}
                    </Btn>
                  ))}
                  {h && (
                    <Btn tone="gray" onClick={() => dispatch({ t: "sellAsset", id: a.id })}>
                      فروش همه
                    </Btn>
                  )}
                </div>
              </div>
            );
          })}
        </>
      )}
      {tab === "estate" &&
        PROPERTIES.map((p) => (
          <div key={p.id} className={`card ${s.properties[p.id] ? "owned" : ""}`}>
            <div className="flex items-center gap-3">
              <img src={`/a/estate/${p.id}.webp`} alt={p.name} className="biz-img" />
              <div className="flex-1 text-xs">
                <b className="text-sm">{p.name}</b>{" "}
                {s.properties[p.id] ? (
                  <span className="chip bg-amber-100">{fa(s.properties[p.id])} واحد</span>
                ) : null}
                <div className="text-emerald-700">اجاره {money(price(s, p.rent))}/ماه</div>
                <div className="text-slate-500">سود رشد قیمتش عید میاد تو حسابت</div>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <Btn className="flex-1" onClick={() => dispatch({ t: "property", id: p.id })}>
                {s.money < price(s, p.price) && <Icon n="lock" s={16} />}خرید {money(price(s, p.price))} تومان
              </Btn>
              {s.properties[p.id] > 0 && (
                <Btn tone="gray" onClick={() => dispatch({ t: "sellProperty", id: p.id })}>
                  فروش یکی
                </Btn>
              )}
            </div>
          </div>
        ))}
      <Popup title={confirm?.title || ""} show={!!confirm} onClose={() => setConfirm(null)}>
        {confirm && (
          <>
            {confirm.action.t === "property" || confirm.action.t === "sellProperty" ? (
              <div className="purchase-img">
                <img className="cover" src={`/a/estate/${confirm.action.id}.webp`} alt="" />
              </div>
            ) : confirm.action.t === "bizBuy" || confirm.action.t === "bizSell" ? (
              <div className="purchase-img">
                <img className="cover" src={`/a/biz/${confirm.action.id}.webp`} alt="" />
              </div>
            ) : (
              <Icon n="wallet" s={58} c="mx-auto" />
            )}
            <p>{confirm.index === s.priceIndex ? confirm.description : "قیمت‌ها عوض شدن. دوباره انتخاب کن."}</p>
            <Btn
              tone="orange"
              disabled={s.priceIndex !== confirm.index}
              onClick={() => {
                if (paid.current === confirm) return;
                paid.current = confirm;
                submit(confirm.action);
                setConfirm(null);
              }}
            >
              تأیید
            </Btn>
            <Btn tone="gray" onClick={() => setConfirm(null)}>
              انصراف
            </Btn>
          </>
        )}
      </Popup>
    </Sheet>
  );
}

// ---------------- Life ----------------
export function LifePanel({
  s,
  dispatch,
  close,
  sub,
  open,
  album,
  showAlbum,
}: PanelProps & { sub?: string; album?: boolean; showAlbum: (v: boolean) => void }) {
  const [tab, setTab] = useTab(sub && available(s, sub) ? sub : undefined, "now");
  const actionIcon: Record<string, string> = {
    meal: "meal",
    nap: "nap",
    bath: "drop",
    doctor: "medkit",
    trip: "car",
    walk: "pin",
    cinema: "ticket",
    football: "soccer",
    cafe: "people",
    club: "gym",
  };
  const wait = (id: string) => Math.max(0, (s.cooldowns[id] ?? 0) - s.totalDays);
  return (
    <Sheet
      title="زندگی و سلامت"
      icon="heart"
      kind="care"
      action={
        <button className="lesson-link album-link" onClick={() => showAlbum(true)}>
          <Icon n="book" s={26} />
          آلبوم زندگی
        </button>
      }
      onClose={close}
      tabs={(
        [
          ["now", "همین الان"],
          ["stats", "وضعیت"],
          ["hobby", "تفریح"],
          ["people", "روابط"],
        ] as [string, string][]
      ).filter(([id]) => available(s, id))}
      tab={tab}
      onTab={setTab}
    >
      <Popup show={!!album} title="آلبوم زندگی" kind="album" onClose={() => showAlbum(false)}>
        <Album entries={s.album} />
      </Popup>
      {tab === "stats" && (
        <>
          <Needs s={s} />
          <Btn tone="orange" onClick={() => setTab("now")}>
            رسیدگی به نیازها
          </Btn>
        </>
      )}
      {tab === "now" &&
        ACTIONS.map((a) => (
          <div key={a.id} className="card flex items-center gap-2">
            <Icon n={actionIcon[a.id]} s={43} />
            <div className="flex-1 space-y-1">
              <b>{a.name}</b>
              <FxChips fx={a.fx} />
            </div>
            <Btn id={`act-${a.id}`} disabled={wait(a.id) > 0} onClick={() => dispatch({ t: "act", id: a.id })}>
              {wait(a.id) ? (
                `${fa(wait(a.id))} روز`
              ) : a.cost ? (
                <span>
                  {money(price(s, a.cost))}
                  <small className="block">تومان</small>
                </span>
              ) : (
                "رایگان"
              )}
            </Btn>
          </div>
        ))}
      {tab === "hobby" && (
        <div className="card body-power">
          <Icon n="gym" s={44} />
          <div>
            <b>قدرتت {fa(strength(s))} از ۱۰۰</b>
            <Bar v={strength(s)} h={13} />
            <small>باشگاه و غذای خوب قوی‌ترت می‌کنه. اعتبارت با کارایی که تو محل می‌کنی بالا می‌ره.</small>
          </div>
          <Btn
            tone="blue"
            onClick={() => open({ id: "shop", sub: "food", returnTo: { id: "life", sub: "hobby" } })}
          >
            غذا
          </Btn>
        </div>
      )}
      {tab === "hobby" && (
        <>
          <div className="hint">تا سه تا تفریح انتخاب کن. اثر و هزینه‌شون ماهانه‌ست.</div>
          {HOBBIES.map((h) => {
            const on = s.hobbies.includes(h.id);
            return (
              <div key={h.id} className={`card flex items-center gap-3 ${on ? "ring-2 ring-emerald-500" : ""}`}>
                <Icon n={actionIcon[h.id]} s={38} />
                <div className="flex-1 space-y-1">
                  <b>{h.name}</b>
                  <div className="text-xs text-rose-600">
                    {h.cost ? `${money(price(s, h.cost))}/ماه` : "رایگان"}
                  </div>
                  <FxChips fx={h.fx} />
                </div>
                <Btn
                  id={"hobby-" + h.id}
                  tone={on ? "orange" : "green"}
                  onClick={() => dispatch({ t: "hobby", id: h.id })}
                >
                  {on ? "لغو" : "شروع"}
                </Btn>
              </div>
            );
          })}
        </>
      )}
      {tab === "people" && <Relationships s={s} dispatch={dispatch} />}
    </Sheet>
  );
}

// ---------------- Goals ----------------
const goalLinks: Record<string, Panel> = {
  job: { id: "work" },
  salary: { id: "profile", sub: "money" },
  lesson: { id: "learn" },
  skill: { id: "learn" },
  needs: { id: "life" },
  clothes: { id: "shop", sub: "clothes" },
  room: { id: "shop", sub: "home" },
  yard: { id: "shop", sub: "home" },
  apt: { id: "shop", sub: "home" },
  villa: { id: "shop", sub: "home" },
  phone: { id: "shop", sub: "phone" },
  motor: { id: "shop" },
  car: { id: "shop" },
  luxury: { id: "shop" },
  biz: { id: "biz" },
  manager: { id: "biz" },
  biz3: { id: "biz" },
  company: { id: "biz" },
  promo: { id: "work" },
  peak: { id: "work" },
  diploma: { id: "learn", sub: "degree" },
  wed: { id: "learn", sub: "people" },
  kid: { id: "learn", sub: "people" },
  invest: { id: "biz", sub: "bank" },
  estate: { id: "biz", sub: "estate" },
};
export function GoalsPanel({ s, dispatch, close, open }: PanelProps) {
  const { list, next } = goalsFor(s);
  const hint = levelHint(s);
  const count = list.filter((g) => finished(s, g)).length;
  const order = (g: (typeof list)[number]) =>
    g === next ? 0 : s.claimed.includes(g.id) ? 3 : finished(s, g) ? 1 : 2;
  return (
    <Sheet title="اهداف و دستاوردها" kind="goals" icon="crown" onClose={close}>
      <div className="hint">
        سطح {fa(s.level)} · {fa(count)} از {fa(list.length)} هدف این مرحله
        {hint && <p>{hint}</p>}
      </div>
      <Bar v={(count / list.length) * 100} color="#f59e0b" />
      {list
        .sort((a, b) => order(a) - order(b))
        .map((g) => {
          const got = s.claimed.includes(g.id),
            ready = !got && finished(s, g);
          return (
            <div
              key={g.id}
              className={`card flex items-center gap-3 ${got ? "opacity-60" : ""} ${ready ? "ring-2 ring-amber-400" : ""}`}
            >
              <span className="goal-art">
                <GoalArt goal={g} />
              </span>
              <div className="flex-1 space-y-1">
                {g === next && <div className="text-xs font-black text-indigo-700">قدم بعدی</div>}
                <b className="text-sm">{g.title}</b>
                <div className="text-xs gain">
                  {got ? "گرفتی" : "جایزه"} {money(price(s, g.reward))} تومان
                </div>
                <Bar v={goalProgress(s, g)} />
              </div>
              {g === next && (goalLinks[g.id] || g.id === "gig") && (
                <Btn tone="blue" onClick={() => (g.id === "gig" ? close() : open(goalLinks[g.id]))}>
                  {g.id === "gig" ? "محله" : "بریم"}
                </Btn>
              )}
              {ready && (
                <Btn tone="gold" onClick={() => dispatch({ t: "claim", id: g.id })}>
                  بگیر
                </Btn>
              )}
            </div>
          );
        })}
    </Sheet>
  );
}

// ---------------- Profile ----------------
export function ProfilePanel({
  s,
  dispatch,
  open,
  close,
  sub,
  settings,
}: PanelProps & { sub?: string; settings: React.ReactNode }) {
  const [tab, setTab] = useTab(sub && available(s, sub) ? sub : undefined, "money");
  const b = budget(s);
  const worth = worthOf(s);
  const [heir, setHeir] = useState(false);
  return (
    <Sheet
      title="پروفایل"
      icon="gear"
      onClose={close}
      tabs={(
        [
          ["me", "شخصیت"],
          ["money", "دخل و خرج"],
          ["skills", "توانایی‌ها"],
          ["settings", "تنظیمات"],
        ] as [string, string][]
      ).filter(([id]) => available(s, id))}
      tab={tab}
      onTab={setTab}
    >
      {tab === "me" && (
        <>
          <div className="card identity">
            <Sprite src={characterView(s).src} alt="ظاهر فعلی" />
            <div>
              <h3>{s.name}</h3>
              <p>
                {fa(age(s))} ساله · نسل {fa(s.generation)}
              </p>
              <p>{jobById(s.job)?.name || "بیکار"}</p>
              <p>
                قدرت {fa(strength(s))} · اعتبار {fa(s.reputation)}
              </p>
              <p>{HOMES[s.home].name}</p>
              <Btn tone="orange" onClick={() => setTab("settings")}>
                تنظیمات و ذخیره
              </Btn>
            </div>
          </div>
          <Needs s={s} />
          <Btn onClick={() => open({ id: "goals" })}>اهداف و دستاوردها</Btn>
        </>
      )}
      {tab === "money" && (
        <>
          <div className="card payoff">
            <h3>
              <Icon n="calendar" s={33} />
              اول {nextPayday(s)} · {fa(daysToPayday(s))} روز دیگه
            </h3>
            <span>
              حقوقی که تا امروز کار کردی <b>{money(s.ledger.wages)} تومان</b>
            </span>
            <span>
              خرج تا اینجا، بدون قسط <b>{money(s.ledger.costs)} تومان</b>
            </span>
            <span>
              تخمین تسویه{" "}
              <b className={expectedPay(s, b) < 0 ? "loss" : "gain"}>{money(expectedPay(s, b), true)} تومان</b>
            </span>
            <small>حقوق و خرج هر روز با شرایط همون روز حساب می‌شه. اول ماه با قسط وام تسویه می‌کنی.</small>
          </div>
          {s.statement && (
            <div className="card payoff">
              <b>صورت‌حساب ماه قبل</b>
              <span>
                حقوق <b>{money(s.statement.wages)} تومان</b>
              </span>
              <span>
                بقیهٔ درآمد <b>{money(s.statement.income - s.statement.wages)} تومان</b>
              </span>
              <span>
                جمع هزینه‌ها <b>{money(s.statement.costs)} تومان</b>
              </span>
              <span>
                تغییر موجودی <b>{money(s.statement.net, true)} تومان</b>
              </span>
            </div>
          )}
          <div className="card text-center">
            <div className="text-xs text-slate-500">ارزش خالص دارایی</div>
            <b className="text-2xl text-teal-800">{money(worth)} تومان</b>
          </div>
          {(
            [
              ["درآمد ماهانه", b.income, "text-emerald-700", "+"],
              ["هزینه‌ی ماهانه", b.expense, "text-rose-600", "−"],
            ] as const
          ).map(([title, lines, cls, sign]) => (
            <div key={title} className="card">
              <b>{title}</b>
              {lines.map((l) => (
                <div
                  key={l.label}
                  className="flex justify-between border-b border-dashed border-slate-200 py-1 text-sm"
                >
                  <span>{l.label}</span>
                  <span className={cls}>{money(sign === "+" ? l.amount : -l.amount, true)}</span>
                </div>
              ))}
              {!lines.length && <div className="text-xs text-slate-500">هنوز درآمدی نداری</div>}
            </div>
          ))}
          <div className={`card text-center font-black ${b.net >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
            تراز ماهانه {money(b.net, true)} تومان
          </div>
          {b.unmanaged > 0 && (
            <div className="hint">{money(b.unmanaged)} تومان در ماه تو دخل کاسبی‌هات جمع می‌شه.</div>
          )}
        </>
      )}
      {tab === "skills" && (
        <div className="card space-y-2">
          {(Object.keys(SKILLS) as SkillId[]).map((k) => (
            <div key={k} className="text-xs">
              <div className="mb-1 flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Icon n={lessons[k]} s={24} />
                  {SKILLS[k].name}
                </span>
                <b>
                  {fa(s.skills[k])} از {fa(SKILLS[k].max)}
                </b>
              </div>
              <Bar v={(s.skills[k] / SKILLS[k].max) * 100} color="#0d9488" />
            </div>
          ))}
          <div className="text-sm">مدارک: {s.degrees.map((d) => DEGREES[d].name).join("، ") || "زیر دیپلم"}</div>
          <div className="text-sm">ورشکستگی‌ها: {fa(s.bankruptcies)}</div>
          <Btn tone="blue" className="w-full" onClick={() => dispatch({ t: "tutorial", step: 0 })}>
            اجرای دوباره‌ی آموزش
          </Btn>
          <div className="hint">
            نسل {fa(s.generation)} · میراث: {fa((s.generation - 1) * 15)}٪ حقوق و یادگیری بیشتر. بعد از لقب سلطان،
            یا با حمایت از یه شاگرد، ۵ سال بازی و دارایی کافی، می‌تونی راه رو به نسل بعد بسپاری.
          </div>
          {canRetire(s) && !heir && (
            <Btn tone="gold" className="w-full" onClick={() => setHeir(true)}>
              <Icon n="crown" />
              شروع نسل بعد
            </Btn>
          )}
          {heir && (
            <Btn tone="orange" onClick={() => dispatch({ t: "legacy" })}>
              تأیید نسل بعد (دارایی‌ها از نو)
            </Btn>
          )}
        </div>
      )}
      {tab === "settings" && settings}
    </Sheet>
  );
}

// ---------------- Phone ----------------
export function PhonePanel({ s, dispatch, open, close }: PanelProps) {
  const [app, setApp] = useState<"" | "messages" | "calendar" | "news" | "taxi">("");
  const apps: [string, string, string, number, () => void, string?][] = [
    [
      "پیام‌ها",
      "bell",
      "#10b981",
      1,
      () => {
        setApp("messages");
        dispatch({ t: "readLog" });
      },
    ],

    ["تقویم", "calendar", "#ef4444", 1, () => setApp("calendar")],
    ["بانک", "bank", "#0369a1", 1, () => open({ id: "biz", sub: "bank" }), "bank"],
    ["کاریابی", "work", "#ea580c", 2, () => open({ id: "work" })],
    ["تاکسی", "car", "#eab308", 2, () => setApp("taxi"), "car"],
    ["اخبار شهر", "chart", "#7c3aed", 2, () => setApp("news"), "market"],
    ["آموزش", "book", "#0d9488", 2, () => open({ id: "learn" }), "learn"],
    ["فروشگاه", "shop", "#db2777", 2, () => open({ id: "shop" })],
    ["املاک", "home", "#92400e", 3, () => open({ id: "biz", sub: "estate" }), "estate"],
    ["مدیریت کسب‌وکار", "crown", "#1e293b", 3, () => open({ id: "biz" }), "management"],
  ];
  return (
    <Sheet
      title={PHONES[s.phone - 1].name}
      icon="phone"
      kind="mobile"
      scrollKey={app}
      onClose={app ? () => setApp("") : close}
    >
      <div className="mx-auto w-full rounded-[2.2rem] border-[10px] border-slate-900 bg-gradient-to-b from-slate-800 to-teal-900 p-3 text-white shadow-2xl">
        <div className="mx-auto mb-3 h-4 w-24 rounded-full bg-black" />
        {app === "" ? (
          <div className="phone-grid">
            {apps
              .filter((app) => !app[5] || available(s, app[5]))
              .map(([name, icon, color, need, go]) => (
                <button
                  key={name}
                  disabled={s.phone < need}
                  onClick={go}
                  className="flex flex-col items-center gap-1 text-[10px] disabled:opacity-75"
                >
                  <span
                    className="relative grid h-14 w-14 place-items-center rounded-2xl shadow-lg"
                    style={{ background: color }}
                  >
                    <Icon n={icon} s={36} />
                    {s.phone < need && <Icon n="lock" c="absolute -bottom-1 -right-1" s={20} />}
                    {name === "پیام‌ها" && s.unread > 0 && <i className="dot">{fa(Math.min(9, s.unread))}</i>}
                  </span>
                  {name}
                </button>
              ))}
          </div>
        ) : (
          <div key={app} className="phone-app min-h-72 space-y-2 pb-4 text-sm">
            <button className="chip bg-white/15" onClick={() => setApp("")}>
              <Icon n="back" c="inline" /> بازگشت
            </button>
            {app === "messages" &&
              s.log.map((l, i) => (
                <div key={i} className="rounded-2xl bg-white/12 p-2">
                  <small className="opacity-60">{l.date}</small>
                  <div>{l.text}</div>
                </div>
              ))}
            {app === "calendar" && (
              <div className="rounded-2xl bg-white p-4 text-center text-slate-800">
                <div>فصل {["بهار", "تابستان", "پاییز", "زمستان"][Math.floor(s.month / 3)]}</div>
                <b className="text-5xl">{fa(s.day)}</b>
                <div>
                  {
                    [
                      "فروردین",
                      "اردیبهشت",
                      "خرداد",
                      "تیر",
                      "مرداد",
                      "شهریور",
                      "مهر",
                      "آبان",
                      "آذر",
                      "دی",
                      "بهمن",
                      "اسفند",
                    ][s.month]
                  }{" "}
                  {s.year.toLocaleString("fa-IR", { useGrouping: false })}
                </div>
                <div className="mt-2 text-xs text-slate-500">نوروز بعدی، تسویهٔ سود املاک و تغییر قیمت‌ها</div>
              </div>
            )}
            {app === "news" && (
              <>
                <div className="rounded-2xl bg-white/12 p-2">
                  شاخص قیمت‌ها نسبت به شروع: {fa(s.priceIndex * 100)}
                </div>
                {ASSETS.map((a) => (
                  <div key={a.id} className="rounded-2xl bg-white/12 p-2">
                    {a.name}: {money(s.prices[a.id])}
                  </div>
                ))}
                <div className="rounded-2xl bg-white/12 p-2">
                  {s.month >= 9 ? "بازار شب عید حسابی داغه!" : "همه‌چی گرون شده. وقتشه یه مهارت تازه یاد بگیری!"}
                </div>
              </>
            )}
            {app === "taxi" && (
              <div className="space-y-2 text-center">
                <img
                  src={`/a/veh/${s.vehicles.at(-1) ?? "motor"}.webp`}
                  alt=""
                  className="mx-auto h-28 object-contain"
                />
                <p>
                  {s.vehicles.some((v) => v !== "bicycle")
                    ? "روزی یه بار می‌تونی سفر بگیری."
                    : "تا ماشین یا موتور نگیری، فقط خرده‌کاری گیرت میاد."}
                </p>
                <Btn tone="gold" className="w-full" onClick={() => dispatch({ t: "gig" })}>
                  قبول سفر · {money(price(s, gigPay(s)))}
                </Btn>
              </div>
            )}
          </div>
        )}
      </div>
    </Sheet>
  );
}
