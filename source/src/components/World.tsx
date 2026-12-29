"use client";
/* eslint-disable @next/next/no-img-element */
import { memo, useEffect, useState, type CSSProperties } from "react";
import { Roof, Flowers, Ground, Weather, type Climate } from "./Weather";
import { HOMES } from "@/game/data";
import { vehicleById } from "@/game/garage";

const buildingSrc = (id: string) => `/a/building/${id}.webp`;
const vehicleSrc = (id: string) => `/a/veh/${id}.webp`;
type Layer = { shown: string; leaving?: string; entering?: boolean };
// Keep the outgoing layer until the incoming pixels are decoded. Only visuals
// depend on this timer. A transaction has already committed before rendering.
function useLayer(id: string, source: (id: string) => string) {
  const [frame, setFrame] = useState<Layer>({ shown: id });
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      if (id) {
        const img = new Image();
        img.src = source(id);
        await img.decode().catch(() => {});
      }
      if (!active) return;
      const instant = matchMedia("(prefers-reduced-motion: reduce)").matches;
      setFrame((old) =>
        old.shown === id
          ? old.entering
            ? { shown: id }
            : old
          : instant
            ? { shown: id }
            : { shown: id, leaving: old.shown, entering: true },
      );
      if (!instant) timer = setTimeout(() => setFrame((old) => (old.entering ? { shown: id } : old)), 1570);
    }
    void load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [id, source]);
  return frame;
}
function Dust({ land = false }: { land?: boolean }) {
  return (
    <div aria-hidden className={"dust" + (land ? " impact" : "")}>
      {Array.from({ length: 10 }, (_, i) => (
        <i
          key={i}
          style={
            { "--i": i, "--dx": (i - 4.5) * 15 + "%", "--dy": -65 - ((i * 7) % 5) * 14 + "%" } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
function Facade({ id, motion = "" }: { id: string; motion?: string }) {
  const home = HOMES.find((h) => h.id === id);
  const src = buildingSrc(id);
  const art = (
    <>
      <img draggable={false} src={src} alt={motion === "crumble" ? "" : home?.name} />
      <Roof id={id} />
    </>
  );
  return (
    <div className={`facade ${id} ${motion}`} data-home={id}>
      {motion === "crumble"
        ? [0, 1, 2, 3].map((i) => (
            <div className="fragment" key={i}>
              {art}
            </div>
          ))
        : art}
    </div>
  );
}
function Parked({ id, motion = "" }: { id: string; motion?: string }) {
  const vehicle = vehicleById(id);
  if (!vehicle) return null;
  return (
    <div className={`parked ${vehicle.kind} ${motion}`} data-vehicle={id}>
      <img
        src={vehicleSrc(id)}
        draggable={false}
        alt={vehicle.name}
        onLoad={({ currentTarget: img }) =>
          img.parentElement?.style.setProperty("--aspect", String(img.naturalWidth / img.naturalHeight))
        }
      />
    </div>
  );
}
export const World = memo(function World({
  home,
  parked,
  weather,
}: {
  home: number;
  parked?: string;
  weather: Climate;
}) {
  const building = useLayer(HOMES[home].id, buildingSrc);
  const parking = useLayer(parked ?? "", vehicleSrc);
  return (
    <div className="neighborhood">
      <img src="/a/horizon.webp" className="horizon" alt="" fetchPriority="high" />
      <Weather w={weather} far />
      <div className="pavement">
        <Ground depth={weather.depth} fallen={weather.fallen} shower={weather.shower} />
      </div>
      <div className="neighbor left-block">
        <img src={buildingSrc("apartment")} alt="" />
        <Roof id="apartment" />
      </div>
      <div className="neighbor right-block">
        <img src={buildingSrc("room")} alt="" />
        <Roof id="room" />
      </div>
      <div className="garden-edge" />
      <div className="lot">
        {building.leaving && <Facade id={building.leaving} motion="crumble" />}
        <Facade key={building.shown} id={building.shown} motion={building.entering ? "unveil" : ""} />
        {building.entering && (
          <>
            <Dust />
            <Dust land />
          </>
        )}
      </div>
      <img src="/a/garden/tree.webp" className="maple" alt="" />
      <img src="/a/garden/hedge.webp" className="hedge" alt="" />
      <img src="/a/garden/flowers.webp" className="flowers" alt="" />
      <Weather w={weather} />
      {parking.leaving && <Parked id={parking.leaving} motion="drive-out" />}
      {parking.shown && (
        <Parked key={parking.shown} id={parking.shown} motion={parking.entering ? "drive-in" : ""} />
      )}
    </div>
  );
});
