import { useState, useMemo } from "react";
import { fa, Icon } from "../ui";
import { dice, mix, range, type Props, duration } from "./shared";

const customers = [
  [
    "گوشی می‌خوام، بیشتر تو جاده‌م.",
    "شارژر دم دستت هست؟",
    "چه رنگی دوست داری؟",
    "مدل پرچم‌دار نشونت بدم؟",
    "گاهی تا شب به برق نمی‌رسم.",
    "این مدل دو روز باتری داره.",
    "این یکی دوربین بهتری داره.",
    "مدل سبک‌تر هم داریم.",
    "phone",
  ],
  [
    "یه کفش برای مغازه می‌خوام.",
    "چند ساعت سر پایی؟",
    "رنگ لباست چیه؟",
    "سایز پات همیشه ثابته؟",
    "از صبح تا بستن مغازه.",
    "این کفی نرم فشار رو کم می‌کنه.",
    "مدل رسمی رو ببین، چرم اصله.",
    "این یکی بند نداره.",
    "shirt",
  ],
  [
    "برای پیک دنبال موتورم.",
    "روزانه چقدر راه می‌ری؟",
    "چه رنگی برات کنار بذارم؟",
    "مدل جدید رو دیدی؟",
    "صد کیلومتر، بنزین گرون تموم می‌شه.",
    "این کم‌مصرفه، خرجش کمتره.",
    "این یکی تندتر می‌ره.",
    "این مدل زین پهنی داره.",
    "wheel",
  ],
  [
    "یه لپ‌تاپ واسه دانشگاه می‌خوام.",
    "چه نرم‌افزاری استفاده می‌کنی؟",
    "صفحه براق دوست داری؟",
    "کیف لپ‌تاپ هم می‌خوای؟",
    "بیشتر جزوه می‌نویسم، هر روز تو متروام.",
    "این سبکه و شارژ نگه می‌داره.",
    "برای طراحی مدل قوی‌تری دارم.",
    "این یکی نمایشگر بزرگ‌تری داره.",
    "laptop",
  ],
  [
    "برای کارگاه دریل لازم دارم.",
    "روی چی کار می‌کنی؟",
    "داخلی می‌خوای یا خارجی؟",
    "جعبه‌ابزار هم داری؟",
    "دیوار بتنی، مته‌هام زود خراب می‌شن.",
    "مدل چکشی با متهٔ بتن رو ببین.",
    "این پیچ‌گوشتی شارژیه.",
    "یه ست متهٔ چوب هم داریم.",
    "tools",
  ],
  [
    "یه کادو می‌خوام برای رفیقم.",
    "بیشتر وقتش رو چطور می‌گذرونه؟",
    "کاغذ کادو چی باشه؟",
    "اگه دوتا بخری تخفیف بدم؟",
    "آخر هفته‌ها کوه می‌ره، چای دوست داره.",
    "این فلاسک سبک تا شب گرمه.",
    "این لیوان شیشه‌ای خیلی شیکه.",
    "قهوه‌ساز برقی هم داریم.",
    "gift",
  ],
  [
    "یه ماشین واسه محله می‌خوام.",
    "جای پارکت چقدره؟",
    "شتاب برات مهمه؟",
    "سفر جاده‌ای زیاد می‌ری؟",
    "کوچه‌مون باریکه، پارک سخته.",
    "این هاچ‌بک جمع‌وجوره و سنسور داره.",
    "این سدان صندوق بزرگی داره.",
    "وانت هم واسه کار خوبه.",
    "car",
  ],
];
export function Sales({ seed, level, award }: Props) {
  const [round, next] = useState(0),
    [stage, advance] = useState(0),
    [trust, setTrust] = useState(2);
  const row = customers[mix(range(customers.length), seed)[round % customers.length]];
  const count = level + round < 2 ? 2 : 3;
  return (
    <>
      <div className="customer">
        <Icon n={row[8]} s={50} />
        <div>
          <small>
            مشتری {fa(round + 1)} · اعتماد {fa(trust)} از ۳
          </small>
          <p>{row[stage * 4]}</p>
        </div>
      </div>
      <p>{stage ? "چی پیشنهاد می‌دی؟" : "چی ازش می‌پرسی؟"}</p>
      <div className="arc-list" key={round + ":" + stage}>
        {mix(range(count), seed + round * 37 + stage * 19).map((i) => (
          <button
            key={i}
            onClick={() => {
              if (!stage) {
                advance(1);
                setTrust(i ? 1 : 3);
                award(i ? -3 : 7, i ? "نیازش رو دقیق‌تر بپرس" : "خوب پرسیدی!");
              } else {
                award(i ? -4 : trust * 5, i ? "با نیازش جور نبود" : "فروش رفت!");
                setTrust(2);
                advance(0);
                next(round + 1);
              }
            }}
          >
            {row[1 + i + stage * 4]}
          </button>
        ))}
      </div>
    </>
  );
}

export function Negotiation({ seed, level, award }: Props) {
  const [round, next] = useState(0),
    [premium, change] = useState(25),
    [service, setService] = useState(0),
    [tries, setTries] = useState(0);
  const pick = dice(seed + round * 12983),
    base = 70 + pick(24) * 5,
    preferred = 1 + pick(2),
    limit = 7 + pick(12);
  const maxTries = level + round < 3 ? 4 : 3;
  const extras = ["بدون خدمات", "ارسال رایگان", "نصب در محل"];
  const margin = premium - (service === 0 ? 0 : service === 1 ? 4 : 6);
  const acceptable = limit + (preferred === service ? 10 : 0);
  const [feedback, hint] = useState("");
  const bid = () => {
    const ok = premium <= acceptable;
    if (ok || tries === maxTries - 1) {
      award(ok ? Math.max(1, margin + 4) : -4, ok ? "سود معامله " + fa(margin) : "مشتری منصرف شد");
      setTries(0);
      hint("");
      change(25);
      setService(0);
      next(round + 1);
    } else {
      hint(premium - acceptable > 7 ? "خیلی بالاست، بیشتر راه بیا." : "نزدیک شدیم، یه کم کمترش کن.");
      setTries(tries + 1);
    }
  };
  return (
    <>
      <div className="customer">
        <Icon n="tv" s={53} />
        <div>
          <small>
            قیمت خرید {fa(base)} · {fa(maxTries - tries)} فرصت
          </small>
          <p>{preferred === 1 ? "ماشین ندارم ببرمش خونه." : "خودم بلد نیستم نصبش کنم."}</p>
        </div>
      </div>
      <div className="arc-row">
        {extras.map((label, i) => (
          <button key={label} aria-pressed={i === service} onClick={() => setService(i)}>
            {label}
          </button>
        ))}
      </div>
      <div className="offer-slider">
        قیمت فروش {fa(base + premium)} · سود {fa(margin)}
        <input
          dir="ltr"
          type="range"
          min="7"
          max="30"
          value={premium}
          aria-label="قیمت فروش"
          onChange={(e) => change(Number(e.target.value))}
        />
      </div>
      <small>{feedback || "با خدمات مناسب، خریدار بیشتر می‌پردازه."}</small>
      <button className="mint" disabled={margin <= 0} onClick={bid}>
        پیشنهاد بده
      </button>
    </>
  );
}

export function Investing({ seed, level, award }: Props) {
  const [round, next] = useState(0),
    [coins, set] = useState([0, 0, 0]);
  const pick = dice(seed + round * 2901),
    n = Math.min(8, 4 + Math.floor((level + round) / 2));
  const risks = [0, 1 + pick(2), 4 + pick(3)],
    returns = [1, 3 + pick(2), 6 + pick(3)];
  const high = 1 + pick(Math.floor(n / 2)),
    mid = 1 + pick(n - high - 1);
  const dot = (a: number[], b: number[]) => a.reduce((v, k, i) => v + k * b[i], 0);
  const goal = [n - high - mid, mid, high],
    limit = dot(risks, goal),
    target = dot(returns, goal);
  const risk = dot(coins, risks),
    profit = dot(coins, returns),
    left = n - coins.reduce((a, b) => a + b, 0);
  const change = (i: number, d: number) => set(coins.map((v, k) => (k === i ? v + d : v)));
  return (
    <>
      <div className="portfolio">
        <b>ژتون باقی‌مونده {fa(left)}</b>
        <span data-pass={profit >= target}>
          سود {fa(profit)} · حداقل {fa(target)}
        </span>
        <span data-pass={risk <= limit}>
          ریسک {fa(risk)} · حداکثر {fa(limit)}
        </span>
      </div>
      {["سپرده", "صندوق", "سهام"].map((label, i) => (
        <div className="allocation" key={label}>
          <Icon n={["bank", "wallet", "chart"][i]} s={32} />
          <div>
            <b>{label}</b>
            <small>
              سود {fa(returns[i])} · ریسک {fa(risks[i])}
            </small>
          </div>
          <button aria-label={"افزایش " + label} disabled={!left} onClick={() => change(i, 1)}>
            +
          </button>
          <b>{fa(coins[i])}</b>
          <button aria-label={"کاهش " + label} disabled={!coins[i]} onClick={() => change(i, -1)}>
            −
          </button>
        </div>
      ))}
      <button
        className="mint"
        disabled={left > 0}
        onClick={() => {
          if (profit >= target && risk <= limit) {
            award(35, "سبد متعادله");
            next(round + 1);
            set([0, 0, 0]);
          } else award(-3, risk > limit ? "ریسک رو کم کن" : "سود بیشتری لازمه");
        }}
      >
        ثبت سبد
      </button>
    </>
  );
}

const crew = ["آرش", "رضا", "امیر"],
  jobs = ["ارسال", "صندوق", "تعمیر"],
  art = ["car", "wallet", "tools"];
export function Management({ level, ms, seed, award }: Props) {
  const n = level > 1 ? 3 : 2;
  const [until, assign] = useState([0, 0, 0]),
    [selected, select] = useState<number>(),
    [sent, send] = useState<number[]>([]);
  const orders = useMemo(() => {
    const pick = dice(seed);
    return range(22).map((i) => {
      const due = i < 2 ? 0 : (i - 1) * (2250 - level * 95);
      return {
        id: i,
        job: pick(n),
        start: due,
        deadline: Math.min(duration, due + 6200 + pick(1900) - level * 180),
      };
    });
  }, [seed, n, level]);
  const queue = orders.filter((o) => o.start <= ms && ms < o.deadline && !sent.includes(o.id));
  const task = queue.find((o) => o.id === selected) ?? queue[0];
  return (
    <>
      <p>سفارش رو بزن، بعد کارمند آزاد رو انتخاب کن</p>
      <div className="job-queue">
        {queue.slice(0, 4).map((o) => (
          <button key={o.id} aria-pressed={task === o} onClick={() => select(o.id)}>
            <Icon n={art[o.job]} s={26} />
            {jobs[o.job]}
            <small>{fa((o.deadline - ms) / 1000, 1)} ثانیه</small>
          </button>
        ))}
        {!queue.length && <small>همهٔ سفارش‌ها سپرده شدن!</small>}
      </div>
      <div className="arc-row">
        {crew.slice(0, n).map((name, i) => {
          const busy = ms < until[i],
            cost = task?.job === i ? 1350 : 3850;
          return (
            <button
              className="worker"
              key={i}
              disabled={busy || !task}
              onClick={() => {
                if (!task) return;
                const finish = ms + cost;
                assign(until.map((v, j) => (j === i ? finish : v)));
                send([...sent, task.id]);
                select(undefined);
                award(
                  finish <= task.deadline ? 9 : -3,
                  finish <= task.deadline ? "به‌موقع می‌رسه" : "زمان کافی نبود",
                );
              }}
            >
              <Icon n={art[i]} s={28} />
              {name}
              <small>{busy ? fa((until[i] - ms) / 1000, 1) + " ثانیه" : jobs[i]}</small>
            </button>
          );
        })}
      </div>
      <small>متخصص ۱٫۳۵ ثانیه، بقیه ۳٫۸۵ ثانیه وقت می‌خوان.</small>
    </>
  );
}
