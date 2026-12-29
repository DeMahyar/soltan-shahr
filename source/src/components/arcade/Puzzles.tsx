import { useState, useEffect, useMemo } from "react";
import { fa, Icon } from "../ui";
import { type Props, dice, mix, range } from "./shared";

const words =
  "book:کتاب,street:خیابون,home:خانه,night:شب,green:سبز,apple:سیب,train:قطار,bread:نان,window:پنجره,city:شهر,cloud:ابر,summer:تابستان,bridge:پل,dream:رؤیا,future:آینده,journey:سفر,repair:تعمیر,price:قیمت,borrow:قرض گرفتن,salary:حقوق,bill:صورت‌حساب,share:سهم,profit:سود,loss:زیان,income:درآمد,expense:هزینه,trade:تجارت,market:بازار,trust:اعتماد,contract:قرارداد,invest:سرمایه‌گذاری,receipt:رسید,budget:بودجه,debtor:بدهکار,warehouse:انبار,guarantee:ضمانت,interest:بهره,liability:بدهی,insurance:بیمه,discount:تخفیف,estimate:برآورد,supply:عرضه,demand:تقاضا,asset:دارایی"
    .split(",")
    .map((x) => x.split(":"));
export function English({ level, seed, award }: Props) {
  const [round, next] = useState(0),
    [matched, match] = useState<number[]>([]),
    [selected, select] = useState<number>();
  const count = Math.min(5, 3 + Math.floor((level + round) / 3));
  const pairs = useMemo(
    () => mix(words.slice(level * 4, level * 4 + 16), seed + round * 7919).slice(0, count),
    [level, round, seed, count],
  );
  const choose = (key: number) => {
    if (selected === undefined || selected < 10 === key < 10) {
      select(key);
      return;
    }
    select(undefined);
    if (selected % 10 !== key % 10) {
      award(-3, "معنی‌ش فرق داره");
      return;
    }
    award(9, pairs[key % 10][1]);
    if (matched.length + 1 === count) {
      match([]);
      next(round + 1);
    } else match([...matched, key % 10]);
  };
  return (
    <>
      <p>هر واژه رو به معنی درستش وصل کن</p>
      <div className="arc-columns" dir="ltr" key={round}>
        {[range(count), mix(range(count), seed + round + 11)].map((col, c) => (
          <div key={c}>
            {col.map((i) => (
              <button
                key={i}
                disabled={matched.includes(i)}
                aria-pressed={selected === i + 10 * c}
                onClick={() => choose(i + 10 * c)}
              >
                {matched.includes(i) ? <Icon n="check" /> : pairs[i][c]}
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

// Port bits point up, right, down, left. Each column spans two adjacent junctions.
const rotate = (m: number) => ((m << 1) & 15) | (m >> 3);
export function wiring(seed: number, n: number) {
  const pick = dice(seed);
  const rows = range(n + 1).map(() => pick(3));
  const cells = range(n * 3).map((i) => {
    const x = i % n,
      y = Math.floor(i / n),
      a = rows[x],
      b = rows[x + 1];
    if (y < Math.min(a, b) || y > Math.max(a, b)) return pick(2) ? 3 : 5;
    return (a === y ? 8 : 0) | (b === y ? 2 : 0) | (y > Math.min(a, b) ? 1 : 0) | (y < Math.max(a, b) ? 4 : 0);
  });
  return { cells, entry: rows[0] * n, exit: rows[n] * n + n - 1 };
}
export function trace(cells: number[], n: number, entry: number, exit: number) {
  const lit = new Set<number>();
  let at = entry,
    port = 8;
  while (cells[at] & port && !lit.has(at)) {
    lit.add(at);
    const out = cells[at] ^ port;
    if (out === 2 && at === exit) return { lit, connected: true };
    if ((out === 8 && at % n === 0) || (out === 2 && at % n === n - 1)) break;
    at += out === 1 ? -n : out === 2 ? 1 : out === 4 ? n : -1;
    port = out === 1 ? 4 : out === 2 ? 8 : out === 4 ? 1 : 2;
  }
  return { lit, connected: false };
}
export function Computer({ seed, level, award }: Props) {
  const [round, next] = useState(0),
    [turns, set] = useState<number[]>([]);
  const n = level + round >= 3 ? 4 : 3;
  const { entry, exit, cells } = useMemo(() => {
    const board = wiring(seed + round * 3191, n),
      pick = dice(seed + 123 + round);
    board.cells = board.cells.map((v, i) => {
      const steps = pick(4);
      let tile = range(steps).reduce((t) => rotate(t), v);
      if (i === board.entry) while (tile & 8) tile = rotate(tile);
      return tile;
    });
    return board;
  }, [seed, n, round]);
  const tiles = cells.map((v, i) => range((turns[i] || 0) % 4).reduce((t) => rotate(t), v));
  const { lit, connected } = trace(tiles, n, entry, exit);
  return (
    <>
      <p>کابل رو از فلش تا چراغ وصل کن</p>
      <div key={round} className="wiring" dir="ltr" style={{ gridTemplateColumns: `repeat(${n},1fr)` }}>
        {tiles.map((mask, i) => (
          <button
            key={i}
            aria-label={"چرخش کابل " + fa(i + 1)}
            data-live={lit.has(i)}
            disabled={connected}
            onClick={() => {
              const t = turns.slice();
              t[i] = (t[i] || 0) + 1;
              set(t);
              const test = tiles.slice();
              test[i] = rotate(mask);
              if (trace(test, n, entry, exit).connected) award(40, "اتصال برقرار شد");
            }}
          >
            <svg viewBox="0 0 60 60">
              {[1, 2, 4, 8].map((port, j) =>
                mask & port ? (
                  <path
                    key={port}
                    d="M30 30V0"
                    transform={`rotate(${j * 90} 30 30)`}
                    stroke="currentColor"
                    strokeWidth="9"
                  />
                ) : null,
              )}
              <circle cx="30" cy="30" r="8" fill="currentColor" />
              <circle cx="30" cy="30" r="4" fill="#262154" />
            </svg>
            {entry === i && <i>➜</i>}
            {exit === i && <b data-on={connected} />}
          </button>
        ))}
      </div>
      <button
        disabled={!connected}
        onClick={() => {
          next(round + 1);
          set([]);
        }}
      >
        {connected ? "شبکهٔ بعدی" : "با ضربه کابل رو بچرخون"}
      </button>
    </>
  );
}
const arrows = ["↑", "→", "↓", "←"];
export function Programming({ level, seed, award }: Props) {
  const [round, next] = useState(0),
    [code, write] = useState<number[]>([]),
    [step, run] = useState(-1);
  const n = level + round >= 3 ? 4 : 3;
  const board = useMemo(() => {
    const path = mix([...range(n - 1).map(() => 1), ...range(n - 1).map(() => -n)], seed + round * 3571);
    let p = n * (n - 1);
    const safe = [p];
    for (const d of path) {
      p += d;
      safe.push(p);
    }
    const walls = mix(
      range(n * n).filter((i) => !safe.includes(i)),
      seed + round,
    ).slice(0, Math.min(n * n - safe.length, 2 + level + round));
    return { start: safe[0], end: p, walls };
  }, [n, round, seed, level]);
  let at = board.start;
  for (const d of code.slice(0, Math.max(0, step))) {
    if ((d === 1 && at % n === n - 1) || (d === 3 && at % n === 0)) {
      at = -1;
      break;
    }
    at += [-n, 1, n, -1][d];
    if (at < 0 || at >= n * n || board.walls.includes(at)) {
      at = -1;
      break;
    }
  }
  useEffect(() => {
    if (step < 0) return;
    const timer = setTimeout(() => {
      if (at === board.end) {
        award(35, "بسته رسید!");
        next((v) => v + 1);
        write([]);
        run(-1);
      } else if (at === -1 || step >= code.length) {
        award(-3, at === -1 ? "مسیر بسته‌ست" : "به مقصد نرسیدی");
        run(-1);
      } else run(step + 1);
    }, 235);
    return () => clearTimeout(timer);
  }, [step, at, board, code, award]);
  return (
    <>
      <p>با {fa(2 * n - 2)} دستور ربات رو به بسته برسون</p>
      <div className="bot-map" style={{ gridTemplateColumns: `repeat(${n},1fr)` }} dir="ltr">
        {range(n * n).map((i) => (
          <span key={i} className={board.walls.includes(i) ? "wall" : ""}>
            {i === at ? (
              <svg viewBox="0 0 48 48">
                <path d="M24 16V4" stroke="#29154b" strokeWidth="3" />
                <circle cx="24" cy="5" r="4" fill="#ff8041" />
                <rect x="4" y="12" width="40" height="31" rx="10" stroke="#29154b" strokeWidth="3" fill="#25decf" />
                <path d="M13 24h6m10 0h6M18 34h12" stroke="#29154b" strokeWidth="5" />
              </svg>
            ) : i === board.end ? (
              <Icon n="gift" s={33} />
            ) : null}
          </span>
        ))}
      </div>
      <div dir="ltr" className="code-strip">
        {range(2 * n - 2).map((i) => (
          <b className={i === step - 1 ? "on" : ""} key={i}>
            {arrows[code[i]] ?? "·"}
          </b>
        ))}
      </div>
      <div className="arc-row" dir="ltr">
        {arrows.map((a, i) => (
          <button key={a} disabled={step >= 0 || code.length === 2 * n - 2} onClick={() => write([...code, i])}>
            {a}
          </button>
        ))}
      </div>
      <div className="arc-row">
        <button className="mint" disabled={step >= 0 || !code.length} onClick={() => run(0)}>
          اجرا
        </button>
        <button disabled={step >= 0 || !code.length} onClick={() => write(code.slice(0, -1))}>
          برگشت
        </button>
      </div>
    </>
  );
}
export function Accounting({ seed, level, award }: Props) {
  const [round, next] = useState(0),
    [notes, put] = useState<number[]>([]);
  const pick = dice(seed + round * 197);
  const paid = level + round < 2 ? 100 : level + round < 5 ? 200 : 500;
  const bill = paid === 100 ? (3 + pick(15)) * 5 : Math.floor(paid * 0.5) + pick(Math.floor(paid * 0.44));
  const total = notes.reduce((s, n) => s + n, 0);
  return (
    <>
      <div className="till-slip">
        <b>رسید خرید · هزار تومن</b>
        <div>
          قیمت کالا <b>{fa(bill)}</b>
        </div>
        <div>
          پول مشتری <b>{fa(paid)}</b>
        </div>
        <div>
          برگشتی تو <b>{fa(total)}</b>
        </div>
      </div>
      <div className="banknotes">
        {[100, 50, 20, 10, 5, 1].map((n) => (
          <button key={n} disabled={n > paid || notes.length >= 20} onClick={() => put([...notes, n])}>
            <Icon n="cash" />
            {fa(n)}
          </button>
        ))}
      </div>
      <div className="arc-row">
        <button
          className="mint"
          disabled={!total}
          onClick={() => {
            if (total + bill === paid) {
              award(25, "حساب درسته");
              next(round + 1);
              put([]);
            } else award(-3, total + bill < paid ? "هنوز کمه" : "زیادی دادی");
          }}
        >
          تحویل
        </button>
        <button disabled={!total} onClick={() => put(notes.slice(0, -1))}>
          برگشت
        </button>
      </div>
    </>
  );
}
