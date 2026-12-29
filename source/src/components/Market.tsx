"use client";
/* eslint-disable @next/next/no-img-element */
import { available, homeLevel } from "@/game/progression";
import { sound } from "@/audio/mixer";
import { useEffect, useState, useRef, type ReactNode } from "react";
import { FOODS, HOMES, ITEMS, OUTFITS, PHONES, VEHICLES } from "@/game/data";
import { heroSrc, homeImg, outfitSrc } from "@/game/assets";
import { Resale } from "./Resale";
import { vehicleById } from "@/game/garage";
import { price, type Action } from "@/game/engine";
import { Sprite } from "./Sprite";
import { Btn, fa, FxChips, Icon, money, Popup, Rays, Sheet, TabRail, tomans } from "./ui";
import type { PanelProps } from "./panels";

const categories: [string, string][] = [
  ["vehicle", "نقلیه"],
  ["home", "مسکن"],
  ["clothes", "پوشاک"],
  ["food", "خوراک"],
  ["phone", "گوشی"],
  ["items", "وسایل"],
];
const headings: Record<string, [string, string]> = {
  vehicle: ["وسایل نقلیه", "wheel"],
  home: ["خانه و مسکن", "home"],
  food: ["خوراک", "meal"],
  clothes: ["پوشاک", "shirt"],
  phone: ["گوشی", "phone"],
  items: ["تجهیزات", "tools"],
};
const groups: [string, string][] = [
  ["all", "همه"],
  ["bike", "موتور"],
  ["car", "خودرو"],
  ["lux", "لوکس"],
  ["garage", "پارکینگ"],
];
type Offer = {
  name: string;
  img: string;
  amount: number;
  action: Action;
  label?: string;
  note?: string;
  refund?: number;
  look?: boolean;
};
const description = (text: string) => text.replace(/([+−][۰-۹]+٪?)/g, "\u2066$1\u2069");
const classes = ["راحتی", "مرتب", "اداری", "رسمی"];
function Price({ value, monthly = false }: { value: number; monthly?: boolean }) {
  return (
    <div className="tag">
      {value ? `${money(value)} تومان` : "رایگان"}
      {monthly && " در ماه"} <Icon n="cash" s={23} />
    </div>
  );
}
function Product({
  name,
  img,
  owned,
  children,
  look,
  feature = false,
}: {
  name: string;
  img: string;
  owned?: string;
  children: ReactNode;
  look?: ReactNode;
  feature?: boolean;
}) {
  return (
    <article className={`product ${owned ? "owned" : ""} ${feature ? "feature" : ""}`}>
      <div className="product-art">{look || <img loading={feature ? "eager" : "lazy"} src={img} alt={name} />}</div>
      <div className="product-copy">
        <h3 className="paint">{name}</h3>
        {children}
      </div>
      {owned && (
        <span className="ribbon">
          <Icon n="check" s={17} />
          {owned}
        </span>
      )}
    </article>
  );
}
function Level({ v, label, icon }: { v: number; label: string; icon: string }) {
  return (
    <div className="rating">
      <Icon n={icon} s={15} />
      <span>{label}</span>
      <span className="segments" aria-label={`${fa(v)} از ۶`}>
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} className={i < v ? "lit" : ""} />
        ))}
      </span>
    </div>
  );
}

export function ShopPanel({ s, dispatch, close, sub }: PanelProps & { sub?: string }) {
  const tabs = categories.filter(([id]) => available(s, id));
  const [tab, setTab] = useState(
    sub && tabs.some(([id]) => id === sub) ? sub : available(s, "vehicle") ? "vehicle" : "food",
  );
  const [sale, setSale] = useState("");
  const [group, setGroup] = useState("all");
  const [order, setOrder] = useState<(Offer & { index: number }) | null>(null);
  const paid = useRef<typeof order>(null);
  const [title, icon] = headings[tab];
  const refund = s.homeOwned ? 0 : price(s, HOMES[s.home].deposit * 0.8);
  const balance = order ? s.money - order.amount + (order.refund ?? 0) : 0;
  const insufficient = order && order.amount - (order.refund ?? 0) > s.money;
  useEffect(() => {
    if (order) sound.fx(insufficient ? "empty" : "open");
  }, [order, insufficient]);
  const changed = order && s.priceIndex !== order.index;
  const offer = (item: Offer, highlight = false) => {
    const lacks = s.money < item.amount - (item.refund ?? 0);
    return (
      <Btn
        className={`trade ${lacks ? "limited" : ""}`}
        tone={highlight ? "green" : "orange"}
        onClick={() => setOrder({ ...item, index: s.priceIndex })}
      >
        {lacks && <Icon n="lock" s={18} />}
        {item.label || "خرید"}
      </Btn>
    );
  };
  const vehicles = VEHICLES.filter((v) => available(s, v.kind))
    .filter((v) =>
      group === "garage"
        ? s.vehicles.includes(v.id)
        : group === "all" || (group === "lux" ? v.level >= 5 : v.kind === group),
    )
    .sort((a, b) =>
      group === "garage"
        ? s.vehicles.indexOf(b.id) - s.vehicles.indexOf(a.id)
        : group === "all"
          ? Number(b.id === "motor") - Number(a.id === "motor") || a.price - b.price
          : a.price - b.price,
    );
  return (
    <Sheet
      title={title}
      icon={icon}
      onClose={close}
      kind={`market ${tab === "phone" ? "handsets" : tab}`}
      tab={tab}
      tabs={tabs}
      onTab={setTab}
      scrollKey={tab === "vehicle" ? group : tab}
      before={
        tab === "vehicle" && (
          <TabRail tabs={groups.filter(([id]) => available(s, id))} tab={group} onTab={setGroup} />
        )
      }
    >
      {tab === "vehicle" && (
        <div className="catalog" key={group}>
          {group === "garage" && !vehicles.length && (
            <div className="card garage-empty">
              <Icon n="wheel" s={58} />
              هنوز چیزی تو پارکینگت نیست.
              <Btn tone="orange" onClick={() => setGroup("all")}>
                بریم بازار
              </Btn>
            </div>
          )}
          {vehicles.map((v, i) => {
            const owned = s.vehicles.includes(v.id),
              img = `/a/veh/${v.id}.webp`,
              cost = price(s, v.price);
            const note = `نگهداری ماهانه ${money(price(s, v.upkeep))} تومان · سطح ${fa(v.level)}`;
            const listing = s.garage[v.id]?.listing;
            const wide = i === 0 || i === 3;
            return (
              <Product
                key={v.id}
                img={img}
                name={v.name}
                feature={wide}
                owned={owned ? (listing ? "آگهی فعاله" : "مال تو") : ""}
              >
                <Price value={cost} />
                <div className="specs">
                  <div className="rating">
                    <Icon n="gear" s={15} />
                    نگهداری <span>{money(price(s, v.upkeep))}</span>
                  </div>
                  <Level v={v.level} icon="wheel" label={`سطح ${fa(v.level)}`} />
                </div>
                <FxChips fx={v.fx} />
                {owned ? (
                  <Btn
                    id={"sale-" + v.id}
                    tone={listing ? "orange" : "blue"}
                    className="trade"
                    onClick={() => setSale(v.id)}
                  >
                    {listing ? `پیشنهادها (${fa(listing.bids.length)})` : "فروش"}
                  </Btn>
                ) : (
                  offer({ name: v.name, img, action: { t: "vehicle", id: v.id }, amount: cost, note }, wide)
                )}
                {i === 0 && <Rays />}
              </Product>
            );
          })}
        </div>
      )}
      <Resale s={s} dispatch={dispatch} vehicle={vehicleById(sale)} close={() => setSale("")} />
      {tab === "home" &&
        HOMES.map((h, i) => {
          if (s.level < homeLevel(i) || (!h.rent && h.buy && !available(s, "estate"))) return null;
          const mine = s.ownedHomes.includes(i),
            here = s.home === i,
            img = homeImg(i);
          return (
            <article key={h.id} className={`card realty ${mine || here ? "owned" : ""}`}>
              <div className="house-art">
                <img src={img} alt={h.name} loading="lazy" />
                <h3 className="paint">{h.name}</h3>
                {(mine || here) && (
                  <span className="ribbon">
                    {here ? "محل زندگی" : ""}
                    {here && mine ? " · " : ""}
                    {mine ? "ملک تو" : ""}
                  </span>
                )}
              </div>
              <div className="space-y-2 p-3">
                <b className="home-level">سطح {fa(i)}</b> <FxChips fx={h.fx} />
                <div className="rent-info">
                  {mine
                    ? `نگهداری ${money(price(s, h.buy * 0.0006))} تومان در ماه`
                    : h.rent
                      ? `اجاره ${money(price(s, h.rent))} در ماه · ودیعه ${money(price(s, h.deposit))} تومان`
                      : "فقط برای فروش"}
                </div>
                <div className="flex gap-2">
                  {!here &&
                    (h.rent > 0 || mine) &&
                    (mine ? (
                      <Btn onClick={() => dispatch({ t: "rent", i })}>سکونت در خانه‌ی خودت</Btn>
                    ) : (
                      offer(
                        {
                          name: h.name,
                          img,
                          amount: price(s, h.deposit),
                          refund,
                          label: "اجاره",
                          action: { t: "rent", i },
                          note: `اجاره ماهانه ${money(price(s, h.rent))} تومان به‌علاوه ودیعه`,
                        },
                        true,
                      )
                    ))}
                  {available(s, "estate") &&
                    h.buy > 0 &&
                    !mine &&
                    offer({
                      name: h.name,
                      img,
                      amount: price(s, h.buy),
                      refund,
                      action: { t: "buyHome", i },
                      label: `خرید ${money(price(s, h.buy))} تومان`,
                    })}
                </div>
              </div>
            </article>
          );
        })}
      {tab === "clothes" && (
        <div className="catalog">
          {OUTFITS.map((o) => {
            const mine = s.outfits.includes(o.id),
              active = s.outfit === o.id;
            const img = o.family === "solo" ? outfitSrc(o.id) : heroSrc(o.family, "idle");
            return (
              <Product
                key={o.id}
                name={o.name}
                img={img}
                look={<Sprite lazy src={img} alt={o.name} />}
                owned={active ? "بر تن" : mine ? "در کمد" : ""}
              >
                <Price value={price(s, o.price)} />
                <p>پوشش {classes[o.formality]}</p>
                {active ? (
                  <Btn disabled>پوشیده‌ای</Btn>
                ) : (
                  offer(
                    {
                      name: o.name,
                      img,
                      look: true,
                      amount: mine ? 0 : price(s, o.price),
                      label: mine ? "بپوش" : "پرو و خرید",
                      note: `پوشش ${classes[o.formality]}`,
                      action: { t: "outfit", id: o.id },
                    },
                    mine,
                  )
                )}
              </Product>
            );
          })}
        </div>
      )}
      {tab === "food" &&
        FOODS.map((f, i) => {
          const img = `/a/item/${f.id}.webp`;
          return (
            <Product key={f.id} name={f.name} img={img} feature owned={s.food === i ? "برنامه تو" : ""}>
              <Price value={price(s, f.cost) * (s.items.includes("fridge") ? 0.85 : 1)} monthly />
              <FxChips fx={f.fx} />
              <Btn disabled={s.food === i} onClick={() => dispatch({ t: "food", i })}>
                {s.food === i ? "انتخاب شده" : "انتخاب"}
              </Btn>
            </Product>
          );
        })}
      {tab === "phone" &&
        PHONES.map((p) => {
          const img = `/a/item/${p.id}.webp`;
          return (
            <Product
              key={p.id}
              name={p.name}
              img={img}
              feature
              owned={s.phone === p.level ? "گوشی تو" : s.phone > p.level ? "باز شده" : ""}
            >
              <Price value={price(s, p.price)} />
              <p>
                {p.level === 1 && !available(s, "bank")
                  ? "پیام و تقویم"
                  : p.level === 2 && !available(s, "market")
                    ? "کاریابی و دو کلاس هم‌زمان"
                    : p.level === 3 && !available(s, "management")
                      ? "گوشی پرچم‌دار"
                      : p.desc}
              </p>
              {s.phone >= p.level ? (
                <Btn disabled>فعال شده</Btn>
              ) : (
                offer({
                  name: p.name,
                  img,
                  amount: price(s, p.price),
                  action: { t: "phone", level: p.level },
                  note: p.desc,
                })
              )}
            </Product>
          );
        })}
      {tab === "items" && (
        <div className="catalog">
          {ITEMS.map((it) => {
            const img = `/a/item/${it.id}.webp`,
              mine = s.items.includes(it.id);
            return (
              <Product key={it.id} name={it.name} img={img} owned={mine ? "مال تو" : ""}>
                <Price value={price(s, it.price)} />
                <p>{description(it.desc)}</p>
                {mine ? (
                  <Btn disabled>خریده‌ای</Btn>
                ) : (
                  offer({
                    img,
                    name: it.name,
                    note: description(it.desc),
                    amount: price(s, it.price),
                    action: { t: "item", id: it.id },
                  })
                )}
              </Product>
            );
          })}
        </div>
      )}
      <Popup title={order?.name ?? ""} show={!!order} onClose={() => setOrder(null)} kind="checkout">
        {order && (
          <>
            <div className={`purchase-img ${order.look ? "try" : ""}`}>
              {order.look ? (
                <Sprite src={order.img} />
              ) : (
                <img className={order.img.startsWith("/a/home/") ? "cover" : ""} src={order.img} alt={order.name} />
              )}
            </div>
            <p>{order.note}</p>
            <div className="receipt">
              <span>
                {order.action.t === "rent" ? "ودیعه" : "مبلغ خرید"}
                <b>{tomans(order.amount)} تومان</b>
              </span>
              {!!order.refund && (
                <span>
                  برگشت ودیعه<b>{tomans(order.refund)} تومان</b>
                </span>
              )}
              {!changed && (
                <span className={insufficient ? "loss" : "gain"}>
                  {insufficient ? "کسری موجودی" : "مانده حساب"}
                  <b>{tomans(Math.abs(balance))} تومان</b>
                </span>
              )}
            </div>
            {changed ? (
              <p>قیمت‌ها عوض شدن. قیمت جدید رو تو فروشگاه ببین.</p>
            ) : (
              <Btn
                id="confirm-trade"
                className="primary"
                tone="orange"
                disabled={!!insufficient}
                onClick={() => {
                  if (paid.current === order) return;
                  paid.current = order;
                  dispatch(order.action);
                  setOrder(null);
                }}
              >
                {insufficient
                  ? "موجودی کافی نیست"
                  : order.action.t === "rent"
                    ? "تأیید اجاره"
                    : order.amount
                      ? "تأیید خرید"
                      : "بپوش"}
              </Btn>
            )}
            <button className="cancel" onClick={() => setOrder(null)}>
              بازگشت به فروشگاه
            </button>
          </>
        )}
      </Popup>
    </Sheet>
  );
}
export function AssetsPanel(props: PanelProps & { sub?: string }) {
  return <ShopPanel {...props} sub={props.sub ?? "home"} />;
}
