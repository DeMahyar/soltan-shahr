import { memo, type CSSProperties } from "react";
import { monthLength } from "@/game/engine";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
// Calendar only. Changing speed, reopening a save or viewing a menu can't reroll weather.
export function climate(month: number, day: number, year: number) {
  const t = month + (day - 1) / monthLength(month, year);
  const winter = t < 3 ? t + 12 : t;
  const snow = clamp((winter - 8.8) * 1.3) * clamp((12.32 - winter) * 1.4);
  const depth = clamp((winter - 9) * 0.95) * clamp(12.45 - winter);
  const gold = clamp((t - 5.62) * 0.91) * clamp((9.7 - t) * 1.05);
  const fallen = clamp((t - 6) * 0.5) * clamp((9.5 - t) * 1.5);
  const bloom = clamp(t * 2.7) * clamp((2.9 - t) * 1.35);
  const heat = clamp((t - 2.42) * 1.35) * clamp((6.24 - t) * 1.6);
  const shower = bloom * clamp((Math.cos((day + year * 3 + month * 31) * 0.48) - 0.57) * 2.5);
  return { snow, depth, gold, fallen, bloom, heat, shower };
}
export type Climate = ReturnType<typeof climate>;
export function weatherStyle(w: Climate): CSSProperties {
  return {
    "--snowpack": w.depth,
    "--autumn": w.gold,
    "--warm": w.heat,
    "--bloom": w.bloom,
    "--shower": w.shower,
    "--copper": -60 * w.gold + "deg",
    "--chroma": 1 + w.bloom * 0.26 - w.snow * 0.74,
    "--wind": 1.05 + w.gold * 3.3 + "deg",
  } as CSSProperties;
}
// Each contour uses local artwork coordinates (280 x 280). Door intervals leave
// a clear path between the two banks. The sprite's own alpha is the final mask.
export const surfaces = {
  shed: {
    door: [71, 132],
    roof: "M4 99L22 81L54 80L55 84H115L118 79L187 78L224 81L254 82L275 99Q231 94 197 99T125 96T63 100Q29 94 4 99Z M53 6Q69 0 83 4T116 5V10H54Z",
    ledges: "M20 66H34 M248 66H260 M169 207H232",
  },
  room: {
    door: [69, 119],
    roof: "M3 5H29L30 12H250L253 5H276V11L259 12L253 18Q206 12 169 18T78 16L26 19L22 11H3Z",
    ledges: "M4 151H105 M97 146H189 M191 151H275 M17 116H79 M210 116H259",
  },
  yard: {
    door: [114, 180],
    roof: "M26 10H47V13H95V6H202V13H252V10H271V17Q244 21 196 17L193 12Q148 17 102 13L99 19L28 17Z",
    ledges: "M63 140H100 M205 140H266 M5 190H29 M98 50L148 23L195 50",
  },
  apartment: {
    door: [114, 160],
    roof: "M4 36H104V20H175V36H275V42Q224 39 172 43L167 27Q138 23 111 27L108 42Q59 39 4 43Z M26 13H49V18H26Z",
    ledges: "M10 114H102 M182 114H270 M7 186H95 M96 195H174 M181 186H273",
  },
  modern: {
    door: [125, 182],
    roof: "M3 34H100V5H186V34H276V42Q228 38 181 40V11Q151 7 106 11V40Q58 37 3 42Z",
    ledges: "M17 93H100 M185 93H276 M17 151H101 M185 151H276 M4 209H99 M186 209H276",
  },
  luxury: {
    door: [116, 164],
    roof: "M4 36H86L82 4H198L193 36H277V42Q238 38 188 42L190 11Q148 7 90 12L92 41Q40 38 4 43Z",
    ledges: "M25 96H86 M194 96H255 M25 153H86 M194 153H255 M7 214H85 M95 199H185 M194 214H273",
  },
  penthouse: {
    door: [110, 181],
    roof: "M16 52Q41 41 80 49T155 60Q219 55 268 60V66Q234 61 158 66Q109 64 77 56Q48 48 16 58Z M91 13Q144 9 199 14L198 18H93Z",
    ledges:
      "M12 108Q44 95 118 114 M194 115Q250 108 270 119 M11 151Q44 141 118 156 M194 160Q259 151 272 161 M10 209Q57 200 118 215 M194 216Q257 209 271 218",
  },
  villa: {
    door: [107, 174],
    roof: "M4 88H75L86 67H105Q140 54 175 67H195L205 88H276L272 93Q225 89 198 94L191 73L173 74Q139 60 108 74H91L82 95Q37 90 6 94Z M37 42H79L94 26H184L201 42H243V48H196L181 31Q137 35 98 32L82 48H37Z",
    ledges: "M30 166H83 M195 166H249 M11 220H30 M250 220H268 M46 235H94 M188 235H230",
  },
} as const;
export const Roof = memo(function Roof({ id }: { id: string }) {
  const {
    door: [l, r],
    roof,
    ledges,
  } = surfaces[id as keyof typeof surfaces];
  const banks = `M4 279v-7q13 -6 22 0Q${l - 26} 263 ${l - 6} 277V280Z M${r + 5} 280Q${r + 18} 262 ${r + 36} 272Q238 266 274 274V280Z`;
  const ledge = `${ledges} M${l} 276h${(r - l) * 0.32} M${r - 9} 276h9 M${l - 3} 279h${r - l + 6}`;
  return (
    <svg
      className="roof-frost"
      aria-hidden
      viewBox="0 0 280 280"
      preserveAspectRatio="none"
      style={{ maskImage: `url(/a/building/${id}.webp)` }}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g fill="#b9ddf4" transform="translate(0 2)">
        <path d={roof} />
        <path d={ledge} fill="none" stroke="#92b6d5" strokeWidth="4" />
      </g>
      <path d={roof} fill="#fbffff" stroke="#f1fbff" strokeWidth="2" />
      <path d={ledge} fill="none" stroke="#fcffff" strokeWidth="4" />
      <path d={ledge} fill="none" stroke="#f7feff" strokeWidth="6" strokeDasharray="9 21 12 16" />
      <path d={banks} fill="#f3fbff" />
    </svg>
  );
});
const colors = ["#cf4f27", "#ffbb27", "#b7461b", "#ea8228", "#f4bf47"];
const Leaf = ({ i }: { i: number }) => (
  <svg viewBox="0 0 22 17" width="100%" height="100%">
    <path d="M1 15Q4 -1 21 2Q17 18 1 15" fill={colors[i % 5]} stroke="#963919" />
    <path d="M0 16L16 5" stroke="#903b1f" />
  </svg>
);
const Blossom = () => (
  <svg viewBox="0 0 24 24" width="100%" height="100%">
    {[0, 72, 144, 216, 288].map((a) => (
      <ellipse
        key={a}
        cx="12"
        cy="6"
        rx="4.3"
        ry="5.6"
        transform={`rotate(${a} 12 12)`}
        fill="#fff1f4"
        stroke="#ff8fa3"
      />
    ))}
    <circle cx="12" cy="12" r="3" fill="#ffb521" />
  </svg>
);
const Snow = () => (
  <svg viewBox="0 0 24 24" width="100%" height="100%">
    <path
      d="M12 1V23M2 6L22 18M2 18L22 6M8 3L12 7 16 3M8 21L12 17 16 21"
      stroke="#fff"
      strokeWidth="2.7"
      fill="none"
      strokeLinecap="round"
    />
  </svg>
);
export function SeasonArt({ month }: { month: number }) {
  return month < 3 ? (
    <Blossom />
  ) : month < 6 ? (
    <svg viewBox="0 0 24 24">
      <path stroke="#ffdc54" strokeWidth="3" strokeLinecap="round" d="M12 2V22M2 12H22M5 5L19 19M5 19L19 5" />
      <circle cx="12" cy="12" r="7" stroke="#a74917" fill="#ffcf32" />
      <circle cx="10" cy="10" r="3" fill="#fff5a8" />
    </svg>
  ) : month < 9 ? (
    <Leaf i={1} />
  ) : (
    <Snow />
  );
}
// Fixed low particle budget. Only position and opacity animate, without game ticks or a JS render loop.
const stream = (type: "flakes" | "leaves" | "petals" | "rain", count: number) =>
  Array.from({ length: count }, (_, i) => {
    const near = ((i * 17) % 29) / 29;
    const time =
      (i % 4 === 0 ? 1.38 : 1) *
      (type === "rain" ? 0.72 + near * 0.53 : type === "flakes" ? 9 - near * 5 : 8 - near * 3);
    const size =
      (i % 4 === 0 ? 0.68 : 1) *
      (type === "flakes" ? 3 + near * 7 : type === "leaves" ? 10 + near * 8 : 5 + near * 5);
    return (
      <i
        key={i}
        style={
          {
            left: ((i * 43.74) % 108) - 5 + "%",
            width: size,
            height: size,
            animationDuration: time + "s",
            animationDelay: -time * (((i * 31.1) % 79) / 79) + "s",
            "--drift": (i % 2 ? -1 : 1) * (9 + (i % 22)) + "px",
            "--fall": (i % 4 === 0 ? 49 : 60 + ((i * 17) % 24)) + "cqh",
          } as CSSProperties
        }
      >
        {type === "flakes" && size > 7 ? <Snow /> : type === "leaves" ? <Leaf i={i} /> : null}
      </i>
    );
  });
const particles = {
  flakes: stream("flakes", 36),
  leaves: stream("leaves", 12),
  petals: stream("petals", 14),
  rain: stream("rain", 25),
};
// Coordinates are registered to the pavement artwork, never to the viewport.
// The back curb ends at y=32. The road stripe at 115 and the wheel track stay clear.
const litter = Array.from({ length: 48 }, (_, i) => {
  const back = i % 3 === 0;
  const x = (i * 173) % 478,
    y = back ? 10 + (i % 10) : 128 + ((i * 7) % 40);
  const size = (back ? 8 : 12) + ((i * 7) % 6);
  return (
    <g key={i} transform={`translate(${x} ${y}) scale(1 .52) rotate(${(i * 59) % 180})`}>
      <svg width={size} height={size}>
        <Leaf i={i} />
      </svg>
    </g>
  );
});
export const Ground = memo(function Ground({
  depth,
  fallen,
  shower,
}: {
  depth: number;
  fallen: number;
  shower: number;
}) {
  return (
    <svg aria-hidden className="ground-cover" viewBox="0 0 480 240" preserveAspectRatio="none">
      {depth > 0 && (
        <g className="ground-snow">
          <path
            fill="#cee6fd"
            d="M0 5H480V26Q434 22 391 24T300 25T210 23T108 25T0 26Z M0 127Q55 122 131 126T240 125T385 126T480 124V240H0Z"
          />
          <path
            fill="#f9feff"
            d="M0 4H480V19Q440 24 404 19Q378 14 356 20Q319 22 271 19L215 22L112 20Q93 24 52 19Q18 20 0 22Z M0 121Q28 116 75 124T135 125Q144 121 162 124L284 127Q313 123 362 126T438 119L480 118V146Q451 136 407 140Q377 142 359 136Q339 131 299 135L190 133Q147 139 121 137Q58 132 0 148Z"
          />
          <path fill="#b3d4eb" d="M0 32Q39 23 72 33Q26 38 0 36Z M429 33Q452 27 480 30V36Q451 33 429 33Z" />
          <path fill="#fff" d="M0 29Q27 22 52 32L0 33ZM431 31Q466 21 480 27V33Z" />
        </g>
      )}
      {fallen > 0 && (
        <g className="ground-leaves" style={{ opacity: fallen }}>
          {litter}
        </g>
      )}
      {shower > 0 && (
        <g className="puddles" style={{ opacity: shower }}>
          <path
            fill="#739fd4"
            opacity=".53"
            stroke="#485483"
            d="M0 91Q36 84 80 90L109 91Q141 98 66 99T0 101Z M290 107Q309 98 356 100T430 104Q460 110 340 112Z M365 156Q389 146 415 149Q447 143 480 148V156Q405 164 365 156Z"
          />
          <path stroke="#d3f2ff" strokeWidth="1.5" d="M21 92h34m-6 4h31m241 9h52m-7 3h39m-11 45h28m27-4h22" />
          {[
            [28, 94],
            [77, 93],
            [320, 105],
            [395, 107],
            [414, 155],
            [457, 152],
          ].map(([x, y], i) => (
            <ellipse
              key={x}
              className="ripple"
              cx={x}
              cy={y}
              rx="12"
              ry="3"
              stroke="#edffff"
              fill="none"
              style={{ animationDelay: -i * 0.42 + "s" }}
            />
          ))}
        </g>
      )}
    </svg>
  );
});
export const Weather = memo(function Weather({ w, far = false }: { w: Climate; far?: boolean }) {
  return (
    <div aria-hidden className={far ? "weather distant" : "weather street-air"}>
      {!far && w.heat > 0 && <div className="heat-haze" />}
      {Object.entries({ flakes: w.snow, leaves: w.gold, petals: w.bloom, rain: w.shower }).map(
        ([name, value]) =>
          value > 0 && (
            <div key={name} className={"drizzle " + name} style={{ opacity: value }}>
              {particles[name as keyof typeof particles].filter((_, i) => (far ? i % 4 === 0 : i % 4 !== 0))}
            </div>
          ),
      )}
    </div>
  );
});
export const Flowers = memo(function Flowers() {
  return (
    <div className="blossom-crown" aria-hidden>
      {[
        [52, 11],
        [61, 18],
        [72, 15],
        [83, 22],
        [52, 28],
        [69, 30],
        [87, 34],
        [58, 39],
        [74, 42],
        [80, 50],
        [55, 49],
        [68, 53],
      ].map(([x, y]) => (
        <i key={x} style={{ left: x + "%", top: y + "%" }}>
          <Blossom />
        </i>
      ))}
    </div>
  );
});
