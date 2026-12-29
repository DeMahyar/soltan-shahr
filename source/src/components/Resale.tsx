"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { buyers, meetsVehicle, vehicleInfo, type Vehicle } from "@/game/garage";
import { jobById } from "@/game/engine";
import { Bar, Btn, fa, Icon, money, Popup, tomans } from "./ui";
import type { PanelProps } from "./panels";

export function Resale({
  s,
  dispatch,
  vehicle,
  close,
}: Pick<PanelProps, "s" | "dispatch" | "close"> & { vehicle?: Vehicle }) {
  const [picked, setPicked] = useState<number | null>(null);
  const car = vehicle && s.vehicles.includes(vehicle.id) ? vehicle : null;
  const detail = car ? vehicleInfo(s, car) : null;
  const ad = detail?.listing;
  const offer = ad?.bids.find((b) => b.token === picked);
  const job = jobById(s.job);
  const lose = !!(
    job?.vehicle &&
    car &&
    !meetsVehicle(
      job,
      s.vehicles.filter((id) => id !== car.id),
    )
  );
  return (
    <Popup
      title={car?.name ?? ""}
      kind="resale"
      show={!!car}
      onClose={() => {
        setPicked(null);
        close();
      }}
    >
      {car && detail && (
        <>
          <div className="appraisal">
            <img alt={car.name} src={`/a/veh/${car.id}.webp`} />
            <div>
              <b>سلامت {fa(detail.condition)}٪</b>
              <Bar v={detail.condition} h={11} color={detail.condition >= 70 ? "#2bd886" : "#ff9730"} />
              <small>{fa(detail.age)} روز دستت بوده</small>
              <span>ارزش روز</span>
              <b>{money(detail.value)} تومان</b>
            </div>
          </div>
          {lose && <div className="hint loss">اگه بفروشیش، کار «{job?.name}» رو از دست می‌دی.</div>}
          {!ad ? (
            <>
              <p className="hint">
                سن و سلامت وسیله روی قیمت اثر می‌ذاره. آگهی رایگانه، تا وقتی نفروختی هنوز مال خودته.
              </p>
              <Btn
                id="list-vehicle"
                tone="orange"
                className="primary"
                onClick={() => dispatch({ t: "advertise", id: car.id })}
              >
                <Icon n="bell" s={23} />
                ثبت آگهی فروش
              </Btn>
            </>
          ) : offer ? (
            <>
              <div className="payoff card">
                <h3>فروش به {buyers[offer.buyer][0]}</h3>
                <b className="gain">{tomans(offer.amount)} تومان</b>
                <span>
                  موجودی بعد از فروش <b>{money(s.money + offer.amount)} تومان</b>
                </span>
              </div>
              <Btn
                tone="orange"
                id="accept-bid"
                className="primary"
                onClick={() => dispatch({ t: "sellVehicle", id: car.id, token: offer.token })}
              >
                تأیید فروش
              </Btn>
              <Btn tone="gray" onClick={() => setPicked(null)}>
                برگرد به پیشنهادها
              </Btn>
            </>
          ) : (
            <>
              <h4 className="bid-count">
                <Icon n="people" s={31} />
                پیشنهادها <small>مشتری بعدی تا {fa(ad.due - s.totalDays)} روز دیگه</small>
              </h4>
              {!ad.bids.length && (
                <p className="hint">آگهی روی دیواره. بذار زمان بازی بگذره، بعد از «پارکینگ» پیشنهادها رو ببین.</p>
              )}
              {[...ad.bids]
                .sort((a, b) => b.amount - a.amount)
                .map((b) => (
                  <div className="bid" key={b.token}>
                    <div className="bid-person">
                      <img src={`/a/street/${buyers[b.buyer][2]}.webp`} alt="" />
                    </div>
                    <div>
                      <b>{buyers[b.buyer][0]}</b>
                      <span>{buyers[b.buyer][1]}</span>
                      <strong>{tomans(b.amount)} تومان</strong>
                    </div>
                    <div>
                      <Btn className="take" onClick={() => setPicked(b.token)}>
                        قبول
                      </Btn>
                      <Btn
                        className="decline"
                        tone="gray"
                        onClick={() => dispatch({ t: "rejectBid", id: car.id, token: b.token })}
                      >
                        رد
                      </Btn>
                    </div>
                  </div>
                ))}
              {!!ad.bids.length && <small>سه پیشنهاد آخر می‌مونه. صبر کنی شاید قیمت بهتری بگیری.</small>}
              <div className="bid-actions">
                <Btn tone="blue" onClick={close}>
                  منتظر می‌مونم
                </Btn>
                <Btn tone="gray" onClick={() => dispatch({ t: "withdraw", id: car.id })}>
                  حذف آگهی
                </Btn>
              </div>
            </>
          )}
        </>
      )}
    </Popup>
  );
}
