"use client";
/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react";
import { memories, souvenir, type Memory } from "@/game/album";
import { BROTHER_SRC, CHILD_SRC } from "@/game/assets";
import { Icon, fa, lessons, tomans } from "./ui";

function Photograph({ entry }: { entry: Memory }) {
  const { id, ref, wages } = entry;
  const item = souvenir(id, ref);
  const folder = (
    { job: "job", peak: "job", motor: "veh", car: "veh", apt: "home", room: "home", biz: "biz" } as Record<
      string,
      string
    >
  )[id];
  const image = item && folder ? `/a/${folder}/${ref}.webp` : null;
  const badge = id === "lesson" && item ? lessons[ref!] : memories[id][2];
  return (
    <div className="instant">
      <div className={"print " + (image ? folder : id)}>
        {image ? (
          <img className="subject" src={image} alt={item?.name} draggable={false} />
        ) : (
          <>
            <img
              className="keepsake"
              src={`/a/hero/${["sultan", "rich1", "estate", "manager"].includes(id) ? "rich-proud" : id === "salary" ? "poor-happy" : "mid-happy"}.webp`}
              alt="کاوه"
              draggable={false}
            />
            {id === "wed" || id === "kid" ? (
              <img src={id === "wed" ? BROTHER_SRC : CHILD_SRC} alt="" className="guest" />
            ) : (
              <Icon n={badge} s={84} c="symbol" />
            )}
          </>
        )}
      </div>
      <div className="imprint">{item?.name || (wages ? tomans(wages) + " تومان" : "تهران")}</div>
      <span className="postmark">
        <Icon n={badge} s={26} />
      </span>
    </div>
  );
}
function Leaf({ entry }: { entry?: Memory }) {
  return (
    <>
      {entry ? (
        <>
          <Photograph entry={entry} />
          <h4>{memories[entry.id][0]}</h4>
          <p>{memories[entry.id][1]}</p>
          <footer>
            <span>{entry.date ?? "تاریخ ثبت نشده"}</span>
            {entry.generation > 1 && <small>نسل {fa(entry.generation)}</small>}
          </footer>
        </>
      ) : (
        <>
          <Icon n="book" s={95} />
          <h4>صفحهٔ اول، مال توئه</h4>
          <p>اولین کارت رو که پیدا کنی، عکسش میاد اینجا.</p>
        </>
      )}
    </>
  );
}
export function Album({ entries }: { entries: Memory[] }) {
  const [{ index, last }, setPage] = useState({ index: 0, last: 0 });
  const start = useRef<[number, number] | null>(null);
  function turn(step: number) {
    const next = index + step;
    if (next >= 0 && next < entries.length) setPage({ index: next, last: index });
  }
  return (
    <>
      <div
        className="binding"
        onTouchStart={(e) => {
          const t = e.touches[0];
          start.current = [t.clientX, t.clientY];
        }}
        onTouchEnd={(e) => {
          const origin = start.current;
          start.current = null;
          if (!origin) return;
          const t = e.changedTouches[0],
            x = t.clientX - origin[0],
            y = t.clientY - origin[1];
          if (Math.abs(x) > Math.max(36, 1.3 * Math.abs(y))) turn(x > 0 ? 1 : -1);
        }}
      >
        <section className={"paper" + (last > index ? " underleaf" : "")} key={index} aria-live="polite">
          <Leaf entry={entries[index]} />
        </section>
        {last !== index && (
          <section key={"turn" + index} className={"paper turning " + (last > index ? "reverse" : "")} aria-hidden>
            <Leaf entry={entries[last]} />
          </section>
        )}
        <div className="book-lid" aria-hidden>
          <Icon n="crown" s={80} />
          <strong>آلبوم زندگی</strong>
          <span>یادگاری‌های کاوه</span>
        </div>
      </div>
      <div className="folio">
        <button aria-label="صفحهٔ قبل" onClick={() => turn(-1)} disabled={!index}>
          <Icon n="back" s={20} />
          قبلی
        </button>
        <b>{entries.length ? fa(index + 1) + " از " + fa(entries.length) : "بدون خاطره"}</b>
        <button aria-label="صفحهٔ بعد" onClick={() => turn(1)} disabled={index + 1 >= entries.length}>
          بعدی
          <Icon n="back" s={20} />
        </button>
      </div>
    </>
  );
}
