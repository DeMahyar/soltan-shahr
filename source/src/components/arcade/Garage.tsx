import { useEffect, useMemo, useRef, useState } from "react";
import { fa, Icon } from "../ui";
import { dice, mix, range, type Props, duration } from "./shared";

export function Driving({ level, ms, seed, award }: Props) {
  const [lane, steer] = useState(1);
  const handled = useRef(-1),
    touched = useRef(false);
  const count = 18 + level * 2;
  const waves = useMemo(() => {
    const pick = dice(seed);
    let last = 1;
    const stream = [];
    for (let i = 0; i < count; i++) {
      const coin = (last + 1 + pick(2)) % 3;
      last = coin;
      const block = (coin + 1 + pick(2)) % 3;
      stream.push({ coin, block, double: i >= Math.max(2, 7 - level * 2) && pick(3) > 0 });
    }
    return stream;
  }, [seed, count, level]);
  const t = (ms / duration) * count;
  const wave = Math.floor(t),
    phase = t - wave;
  const hit = phase >= 0.78 ? wave : wave - 1;
  useEffect(() => {
    if (hit < 0 || handled.current >= hit || !waves[hit]) return;
    handled.current = hit;
    const { coin, block, double } = waves[hit];
    if (!touched.current) return;
    touched.current = false;
    if (lane === coin) award(9, "سکه گرفتی!");
    else if (lane === block || double) award(-4, "برخورد با مانع");
    else award(3, "رد شدی");
  }, [hit, waves, lane, award]);
  const w = waves[wave];
  return (
    <>
      <p>خط رو لمس کن و سکه‌ها رو بگیر</p>
      <div className="arc-road" dir="ltr">
        <svg viewBox="0 0 300 340" preserveAspectRatio="none" aria-hidden="true">
          <rect width="300" height="340" fill="#464065" />
          <path
            d="M14 -100V340M286 -60V340"
            stroke="#fd8666"
            strokeWidth="7"
            strokeDasharray="28 42"
            strokeDashoffset={-t * 840}
          />
          <path
            d="M29 -80V340M271 -20V340"
            stroke="#dad8ff"
            opacity=".48"
            strokeWidth="2"
            strokeDasharray="16 64"
            strokeDashoffset={-t * 900}
          />
          <path d="M7 0v340M293 0v340" stroke="#fff1a7" strokeWidth="5" />
          <path
            d="M100 -80V340M200 -80V340"
            strokeDasharray="28 22"
            strokeDashoffset={-t * 600}
            strokeWidth="4"
            stroke="#beb6e8"
          />
        </svg>
        {w && (
          <div className="traffic" key={wave} style={{ transform: `translateY(${phase * 115 - 10}%)` }}>
            {range(3).map((i) => (
              <span key={i}>
                {i === w.coin ? (
                  <Icon n="coin" s={33} />
                ) : i === w.block || w.double ? (
                  <svg viewBox="0 0 64 50">
                    <path d="M11 45V15M53 45V15" stroke="#211748" strokeWidth="7" />
                    <rect
                      x="2"
                      y="6"
                      width="60"
                      height="28"
                      rx="6"
                      stroke="#281842"
                      strokeWidth="4"
                      fill="#ff622e"
                    />
                    <path d="M7 30L20 10M24 30L37 10M41 30L54 10" stroke="white" strokeWidth="8" />
                  </svg>
                ) : null}
              </span>
            ))}
          </div>
        )}
        <div className="arc-auto" style={{ transform: `translateX(${lane * 100}%)` }}>
          <svg viewBox="0 0 54 88">
            <rect x="1" y="12" width="52" height="19" rx="5" fill="#201746" />
            <rect x="1" y="57" width="52" height="19" rx="5" fill="#201746" />
            <rect x="5" y="2" width="44" height="83" rx="13" fill="#03dacf" stroke="#191038" strokeWidth="3" />
            <path
              d="M10 22Q27 16 44 22L39 35H15ZM10 68L16 57H38L44 68Z"
              fill="#454579"
              stroke="#1b153a"
              strokeWidth="3"
            />
            <path d="M13 8h9m10 0h9" stroke="#fff6bb" strokeWidth="5" />
            <path d="M10 76h9m16 0h9" stroke="#e5355e" strokeWidth="6" />
          </svg>
        </div>
        {range(3).map((i) => (
          <button
            type="button"
            aria-label={["چپ", "وسط", "راست"][i]}
            aria-pressed={i === lane}
            key={i}
            onPointerDown={() => {
              touched.current = true;
              steer(i);
            }}
            onClick={(e) => {
              if (e.detail > 0) return;
              touched.current = true;
              steer(i);
            }}
          />
        ))}
      </div>
    </>
  );
}

const repairs = [
  ["استارت ضعیفه و چراغ‌ها کم‌نور شدن", "باتری", "شارژر"],
  ["فرمون به چپ می‌کشه و چرخ جلو کم‌باده", "لاستیک", "تلمبه"],
  ["آمپر آب بالاست و زیر رادیاتور خیسه", "رادیاتور", "نشتی‌گیر"],
  ["با روشن کردن کولر صدای جیغ میاد", "تسمه", "آچار تنظیم"],
  ["موتور ریپ می‌زنه، جرقه نمی‌زنه", "شمع", "بکس شمع"],
  ["نور چراغ جلو مدام قطع و وصل می‌شه", "سیم چراغ", "سیم‌چین"],
];
export function Mechanics({ level, ms, seed, award }: Props) {
  const [round, next] = useState(0),
    [step, advance] = useState(0);
  const index = mix(range(repairs.length), seed)[round % repairs.length];
  const fault = repairs[index];
  const choices = mix(
    [
      index,
      ...mix(
        range(repairs.length).filter((i) => i !== index),
        seed + round,
      ).slice(0, level + round >= 3 ? 3 : 2),
    ],
    seed + round * 739 + step * 79,
  );
  const pointer = 50 + 48 * Math.sin(ms / (490 - 32 * level));
  const center = 32 + dice(seed + round * 781)(37),
    radius = Math.max(9, 20 - level * 1.6 - round);
  return (
    <>
      <div className="customer">
        <Icon n="car" s={53} />
        <div>
          <small>گزارش راننده</small>
          <p>{fault[0]}</p>
        </div>
      </div>
      <div className="repair-tags">
        <span>{step ? fault[1] : "قطعه"}</span>
        <Icon n="tools" s={39} />
        <span>{step === 2 ? fault[2] : "ابزار"}</span>
      </div>
      {step < 2 ? (
        <>
          <p>{step ? "با کدوم ابزار؟" : "کجا رو بررسی کنیم؟"}</p>
          <div className="arc-list" key={round + ":" + step}>
            {choices.map((i) => (
              <button
                key={i}
                onClick={() => {
                  if (index === i) {
                    award(5, step ? "ابزار درسته" : "تشخیص درست");
                    advance(step + 1);
                  } else award(-3, "یه بار دیگه بررسی کن");
                }}
              >
                {repairs[i][step + 1]}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <p>وقتی عقربه تو سبزه، تعمیر کن</p>
          <div className="tune" dir="ltr">
            <i style={{ left: center - radius + "%", width: radius * 2 + "%" }} />
            <b style={{ left: pointer + "%" }} />
          </div>
          <button
            className="mint"
            onClick={() => {
              if (Math.abs(pointer - center) <= radius) {
                award(17, "تعمیر شد!");
                next(round + 1);
                advance(0);
              } else award(-2, "دوباره تنظیم کن");
            }}
          >
            تعمیر
          </button>
        </>
      )}
    </>
  );
}
