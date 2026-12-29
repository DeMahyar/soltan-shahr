"use client";
/* eslint-disable @next/next/no-img-element */
import { memo } from "react";
export const Sprite = memo(function Sprite({
  src,
  className,
  alt = "",
  lazy = false,
}: {
  src: string;
  className?: string;
  alt?: string;
  lazy?: boolean;
}) {
  return (
    <img
      src={src}
      alt={alt}
      loading={lazy ? "lazy" : "eager"}
      draggable={false}
      className={className}
      onLoad={(e) => {
        if (lazy) return;
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const el = e.currentTarget;
        el.getAnimations()
          .filter((a) => a.id === "change-look")
          .forEach((a) => a.cancel());
        const bg = el.classList.contains("backdrop");
        el.animate(
          bg
            ? [{ opacity: 0.64 }, { opacity: 1 }]
            : [
                { opacity: 0.64, translate: "0 3px" },
                { opacity: 1, translate: "0 0" },
              ],
          { id: "change-look", duration: bg ? 280 : 185, easing: "ease-out" },
        );
      }}
    />
  );
});
