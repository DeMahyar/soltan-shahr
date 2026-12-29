"use client";
/* eslint-disable @next/next/no-img-element */
import {
  Component,
  memo,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type SyntheticEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { STAT_META, type Stat } from "@/game/data";

const numbers = [0, 1, 2, 3, 4].map(
  (maximumFractionDigits) => new Intl.NumberFormat("fa-IR", { maximumFractionDigits }),
);
export const fa = (n: number, d = 0) => numbers[d].format(n);
export const signed = (n: number, d = 0) => `\u2066${n < 0 ? "−" : n > 0 ? "+" : ""}${fa(Math.abs(n), d)}\u2069`;
export function money(v: number, plus = false) {
  const a = Math.abs(v);
  const number = (value: number, d: number) => signed((v < 0 ? -1 : 1) * value, d).replace("+", plus ? "+" : "");
  if (a >= 1000) return `${number(a / 1000, 3)} میلیارد`;
  if (a >= 1) return `${number(a, 2)} میلیون`;
  if (a >= 0.001) return `${number(a * 1000, 1)} هزار`;
  return number(a * 1e6, 0);
}
export const tomans = (v: number) => `\u2066${v < 0 ? "−" : ""}${fa(Math.round(Math.abs(v) * 1e6))}\u2069`;

export const lessons: Record<string, string> = {
  english: "book",
  computer: "laptop",
  programming: "laptop",
  accounting: "wallet",
  driving: "wheel",
  mechanics: "tools",
  management: "work",
  sales: "store",
  negotiation: "people",
  investing: "chart",
  medical: "medkit",
};

const glyphs: Record<string, string> = {
  star: "M12 2l3.2 6.4 7 1-5.1 5 1.2 7L12 18l-6.3 3.4 1.2-7-5.1-5 7-1Z",
  check: "M3 12l6 6L21 5",
  x: "m5 5 14 14M19 5 5 19",
  back: "M3 12h17M12 4l8 8-8 8",
  down: "m5 8 7 7 7-7",
  pause: "M8 5v14M16 5v14",
  play: "M6 4v16l13-8Z",
  fast: "M2 5v14l9-7ZM13 5v14l9-7Z",
  spark: "m12 1 2.4 8.6L23 12l-8.6 2.4L12 23l-2.4-8.6L1 12l8.6-2.4Z",
  plus: "M12 4v16M4 12h16",
  up: "m4 14 8-8 8 8M4 20l8-8 8 8",
  moon: "M19 17A10 10 0 0 1 8 3a10 10 0 1 0 11 14Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1",
  snow: "M12 2v20M3 7l18 10M3 17 21 7M8 3l4 4 4-4M8 21l4-4 4 4",
  flower: "M12 12c-12 3-10-10-3-6 2-7 11-2 7 3 8-1 6 9-1 6 3 9-11 7-6 0-7 4-10-6 3-3Z",
  melon: "M2 12a10 10 0 0 0 20 0ZM6 13a6 6 0 0 0 12 0",
};
const itemIcons = new Set(["medkit", "gym", "meal", "laptop", "bed", "tv", "books", "bread", "ash", "phone2"]);
const aliases: Record<string, string> = {
  food: "meal",
  idea: "book",
  soccer: "gym2",
  business: "store",
  cashflow: "chart",
};
export function iconSrc(n: string) {
  n = aliases[n] ?? n;
  return `/a/${itemIcons.has(n) ? "item" : "icon"}/${n}.webp`;
}
export const Icon = memo(function Icon({ n, c = "", s = 20 }: { n: string; c?: string; s?: number }) {
  if (glyphs[n])
    return (
      <svg
        className={`glyph ${c}`}
        width={s}
        height={s}
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={n === "pause" ? 4 : 2.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={
          n === "star"
            ? "currentColor"
            : ["play", "fast", "spark", "moon", "flower", "melon"].includes(n)
              ? "currentColor"
              : "none"
        }
        aria-hidden
      >
        <path d={glyphs[n]} />
      </svg>
    );
  return <img className={`icon ${c}`} width={s} height={s} draggable={false} src={iconSrc(n)} alt="" aria-hidden />;
});

export function Rays({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      className={`rays ${className}`}
      viewBox="0 0 42 39"
      fill="#ffcd12"
      stroke="#241640"
      strokeWidth="2.2"
      strokeLinejoin="round"
    >
      <path d="M5 24 3 6Q5 0 10 4l1 18Zm10 2L24 6q6-3 7 3L20 28Zm8 5 13-7q6 0 3 6l-14 6Z" />
    </svg>
  );
}

export function Btn({
  children,
  onClick,
  tone = "green",
  disabled,
  className = "",
  id,
}: {
  children: ReactNode;
  onClick?: () => void;
  tone?: "green" | "blue" | "orange" | "red" | "gray" | "gold";
  disabled?: boolean;
  className?: string;
  id?: string;
}) {
  return (
    <button id={id} type="button" className={`btn btn-${tone} ${className}`} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}
export function Bar({ v, color = "#4bd529", h = 9 }: { v: number; color?: string; h?: number }) {
  return (
    <span className="meter" style={{ height: h }}>
      <i style={{ transform: `scaleX(${Math.min(1, Math.max(0, v / 100))})`, backgroundColor: color }} />
    </span>
  );
}

// The exiting subtree stays mounted, inert and frozen, until the reverse animation finishes.
// No game action runs from an animation or a timer.
type Frame = ReactElement | null | false | undefined;
export class Presence extends Component<{ children: Frame; className?: string }, { shown: Frame }> {
  state = { shown: this.props.children };
  timer?: ReturnType<typeof setTimeout>;
  static getDerivedStateFromProps(p: { children: Frame }) {
    return p.children ? { shown: p.children } : null;
  }
  componentDidUpdate(prev: { children: Frame }) {
    if (this.props.children) {
      clearTimeout(this.timer);
      return;
    }
    if (!prev.children) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(
      () => {
        if (!this.props.children) this.setState({ shown: null });
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 210,
    );
  }
  componentWillUnmount() {
    clearTimeout(this.timer);
  }
  block = (e: SyntheticEvent) => {
    e.stopPropagation();
    e.preventDefault();
  };
  render() {
    const closing = !this.props.children;
    return this.state.shown ? (
      <div
        data-exit={closing || undefined}
        inert={closing}
        onClickCapture={closing ? this.block : undefined}
        onKeyDownCapture={closing ? this.block : undefined}
        className={`presence ${this.props.className || ""}`}
      >
        {this.state.shown}
      </div>
    ) : null;
  }
}

function Dialog({
  children,
  onClose,
  title,
  kind,
}: {
  children: ReactNode;
  onClose?: () => void;
  title: string;
  kind: string;
}) {
  const node = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = node.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className={`overlay ${kind}`}
      ref={node}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose?.();
      }}
      onClick={(e) => {
        if (e.target === node.current) onClose?.();
      }}
    >
      <div className="modal">
        {onClose && (
          <button className="drag-handle" onClick={onClose} aria-label="بستن">
            <Icon n="down" s={23} />
          </button>
        )}
        {title && <h3 className="modal-title">{title}</h3>}
        {children}
      </div>
    </dialog>
  );
}
export function Popup({
  show,
  children,
  title,
  onClose,
  kind = "",
}: {
  show: boolean;
  children: ReactNode;
  title: string;
  onClose?: () => void;
  kind?: string;
}) {
  return (
    <Presence>
      {show && (
        <Dialog title={title} onClose={onClose} kind={kind}>
          {children}
        </Dialog>
      )}
    </Presence>
  );
}

export function PageTitle({
  title,
  icon,
  back,
  action,
}: {
  title: string;
  icon: string;
  back?: () => void;
  action?: ReactNode;
}) {
  return (
    <div className="mast">
      {back && (
        <button className="back" onClick={back} aria-label="بازگشت">
          <Icon n="back" s={24} />
        </button>
      )}
      <h2 className={`paint ${title.length > 14 ? "long" : ""}`}>
        {title}
        <Icon n={icon} s={52} />
        <Rays />
      </h2>
      {action}
    </div>
  );
}
type Tabs = [string, string][];
export function TabRail({ tabs, tab, onTab }: { tabs: Tabs; tab?: string; onTab?: (t: string) => void }) {
  const index = Math.max(
    0,
    tabs.findIndex(([id]) => tab === id),
  );
  return (
    <div className="rail" style={{ "--count": tabs.length } as CSSProperties}>
      <i className="rail-marker" style={{ transform: `translateX(-${index * 100}%)` }} />
      {tabs.map(([id, label]) => (
        <button key={id} className="tab" aria-pressed={tab === id} onClick={() => onTab?.(id)}>
          {label}
        </button>
      ))}
    </div>
  );
}
export function Sheet({
  title,
  icon = "crown",
  onClose,
  tabs,
  tab,
  onTab,
  children,
  action,
  kind = "",
  before,
  scrollKey = tab,
}: {
  title: string;
  icon?: string;
  onClose: () => void;
  tabs?: Tabs;
  tab?: string;
  onTab?: (t: string) => void;
  children: ReactNode;
  action?: ReactNode;
  kind?: string;
  before?: ReactNode;
  scrollKey?: string;
}) {
  const body = useRef<HTMLDivElement>(null);
  const scroll = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const el = body.current!,
      id = scrollKey ?? "";
    el.scrollTop = scroll.current.get(id) ?? 0;
    const save = () => scroll.current.set(id, el.scrollTop);
    el.addEventListener("scroll", save, { passive: true });
    return () => el.removeEventListener("scroll", save);
  }, [scrollKey]);
  return (
    <section className={`sheet ${kind}`} aria-label={title}>
      <div className="sheet-head">
        <PageTitle title={title} icon={icon} back={onClose} action={action} />
        {tabs && <TabRail tabs={tabs} tab={tab} onTab={onTab} />}
        {before}
      </div>
      <div ref={body} className="sheet-body" key={scrollKey}>
        {children}
      </div>
    </section>
  );
}
export function FxChips({ fx }: { fx: Record<string, number> }) {
  return (
    <div className="fx">
      {Object.entries(fx).map(([k, v]) => (
        <span key={k} className={v < 0 ? "negative" : ""}>
          <Icon n={STAT_META[k as Stat].icon} s={15} />
          {STAT_META[k as Stat].name} {signed(v)}
        </span>
      ))}
    </div>
  );
}
