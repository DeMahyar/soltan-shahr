import { JOBS } from "./data";
import type { GameState } from "./engine";
import type { GameEvent } from "./events";
export function strength(s: GameState) {
  const { energy, health, satiety } = s.stats;
  return Math.min(
    100,
    Math.round(s.conditioning + health * 0.15 + energy * 0.1 + satiety * 0.1 + Math.min(s.food, 3) * 5),
  );
}
export function trainBody(s: GameState) {
  const gym = s.hobbies.includes("club"),
    active = gym || s.hobbies.includes("football") || s.items.includes("gym");
  const wellFed = s.stats.satiety >= 50;
  const gain = active ? (gym ? 1.25 : 0.55) * (wellFed ? 1 + s.food * 0.2 : 0.25) : -0.12;
  s.conditioning = Math.min(50, Math.max(0, s.conditioning + gain));
}
function reward(s: GameState, rep: number, cash = 0, id?: string) {
  const old = s.reputation;
  s.reputation = Math.max(0, Math.min(100, s.reputation + rep));
  s.money += cash * s.priceIndex;
  const result = [];
  if (id && !s.invitations.includes(id)) {
    s.invitations.push(id);
    result.push("شغل «" + JOBS.find((j) => j.id === id)!.name + "» برات باز شد");
  }
  if (cash)
    result.push(
      (cash * s.priceIndex).toLocaleString("fa-IR", { maximumFractionDigits: 2 }) + " میلیون تومان گرفتی",
    );
  if (old !== s.reputation)
    result.push(
      Math.abs(s.reputation - old).toLocaleString("fa-IR") +
        " تا اعتبار " +
        (s.reputation > old ? "گرفتی" : "از دست دادی"),
    );
  s.reaction = {
    pose: id || rep >= 5 ? "proud" : rep < 0 ? "sad" : cash ? "happy" : "kind",
    until: s.totalDays + 4,
  };
  return result.length ? " " + result.join("، ") + "." : "";
}
export const streetEvents: GameEvent[] = [
  {
    id: "cafeShift",
    visitor: "cafe",
    title: "حمید، صاحب کافه",
    art: "street/cafe",
    text: "امروز کافه ترکیده، شاگردم هم نیومده. یه دستی می‌رسونی؟",
    when: (s) => !s.invitations.includes("barista"),
    choices: [
      { label: "پیش‌بند بده، من پشت بارم!", run: (s) => "حمید کارتو پسندید!" + reward(s, 3, 1, "barista") },
      { label: "فقط سفارش‌ها رو می‌رسونم", run: (s) => "سفارش‌ها به‌موقع رسید." + reward(s, 1, 2) },
      { label: "شرمنده، الان نمی‌رسم", run: () => "حمید خودش کافه رو چرخوند. این دفعه خبری از کار نبود." },
    ],
  },
  {
    id: "alley",
    visitor: "rival",
    title: "شلوغی سر کوچه",
    art: "street/rival",
    text: "یه قلدر جلوی سوپری وایساده و به یکی از بچه‌های محل گیر داده. حالا با تو هم دعواش شده!",
    when: () => true,
    choices: [
      {
        label: "جلوش وایمیستم",
        run: (s) => {
          if (strength(s) >= 60) {
            s.stats.energy = Math.max(0, s.stats.energy - 6);
            return "دعوا رو بردی! تا دید حریفت نمی‌شه، گذاشت رفت." + reward(s, 6);
          }
          s.stats.health = Math.max(1, s.stats.health - 8);
          s.stats.energy = Math.max(0, s.stats.energy - 10);
          return "زورِت نرسید. بچه‌ها جداتون کردن. یه مدت برو باشگاه و غذای بهتری بخور." + reward(s, -1);
        },
      },
      {
        label: "باهاش حرف می‌زنم",
        run: (s) =>
          s.skills.negotiation >= 1 || s.reputation >= 5
            ? "با دو کلمه حرف آرومش کردی." + reward(s, 4)
            : "خیلی شاکی بود. مغازه‌دارا اومدن و قضیه ختم به خیر شد.",
      },
      { label: "از همسایه‌ها کمک می‌گیرم", run: (s) => "همه اومدن، طرف بی‌خیال شد." + reward(s, 1) },
    ],
  },
  {
    id: "broken",
    visitor: "student",
    title: "نوید، داداشت",
    art: "street/student",
    text: "گوشیم خاموش شده، همهٔ عکسام توشه. می‌تونی بدون پاک کردنشون درستش کنی؟",
    when: (s) => !s.invitations.includes("phonefix"),
    choices: [
      {
        label: "اول باتری رو چک می‌کنم",
        run: (s) =>
          s.skills.mechanics + s.skills.computer >= 1
            ? "باتری رو جا زدی، گوشی روشن شد. نوید تو رو به مغازه معرفی کرد!" + reward(s, 3, 3, "phonefix")
            : "هنوز قلقشو بلد نیستی. یه سطح کامپیوتر یا مکانیکی یاد بگیر.",
      },
      { label: "می‌برمت پیش تعمیرکار", run: (s) => "خیالش از عکساش راحت شد." + reward(s, 2) },
    ],
  },
  {
    id: "gymTry",
    visitor: "coach",
    title: "مربی باشگاه محل",
    art: "street/coach",
    text: "یه مربی کم داریم. پایه‌ای یه دور با بچه‌ها تمرین کنی؟",
    when: (s) => !s.invitations.includes("trainer"),
    choices: [
      {
        label: "آره، بزن بریم!",
        run: (s) =>
          strength(s) >= 60
            ? "مربی از آمادگیت خوشش اومد!" + reward(s, 4, 2, "trainer")
            : "نفست کم اومد. چند روز باشگاه برو و به غذات برس.",
      },
      { label: "فعلاً تو ثبت‌نام کمکت می‌کنم", run: (s) => "همه رو سر وقت ثبت‌نام کردی." + reward(s, 1, 1) },
    ],
  },
  {
    id: "kitchen",
    visitor: "chef",
    title: "داش کامران، سرآشپز",
    art: "street/chef",
    text: "مهمونای جشن تیم زود رسیدن. تو جای من بودی با این برنج نیم‌پز چی کار می‌کردی؟",
    when: (s) => !s.invitations.includes("chef"),
    choices: [
      {
        label: "همینو می‌کشیدم، وقت نیست",
        run: (s) => "برنج زیر دندون صدا می‌داد! کامران دیگه بهت کار نداد." + reward(s, -1),
      },
      {
        label: "اول پیش‌غذا، تا برنج دم بکشه",
        run: (s) => "هم مهمونا راضی بودن هم کامران!" + reward(s, 4, 2, "chef"),
      },
    ],
  },
  {
    id: "interview",
    visitor: "reporter",
    title: "آرین، خبرنگار ورزشی",
    art: "street/reporter",
    text: "می‌گن کاپیتان تیم محله قراره بره. خبرشو همین الان بزنم؟",
    when: (s) => !s.invitations.includes("reporter"),
    choices: [
      {
        label: "اول از خودش بپرسیم",
        run: (s) => "خودش گفت شایعه‌ست. آرین ازت خواست همکارش بشی." + reward(s, 3, 0, "reporter"),
      },
      { label: "بزن، کلی بازدید می‌خوره", run: (s) => "خبر الکی بود. بچه‌های تیم از دستت شاکین." + reward(s, -2) },
    ],
  },
  {
    id: "shortFilm",
    visitor: "director",
    title: "سامان، کارگردان",
    art: "street/director",
    text: "دارم از محله فیلم می‌سازم. به نظرت از کجا شروع کنیم؟",
    when: (s) => !s.invitations.includes("filmmaker"),
    choices: [
      {
        label: "از قصهٔ مغازه‌دارای قدیمی",
        run: (s) => "فیلمت حسابی گل کرد! سامان پروژهٔ بعدی رو سپرد بهت." + reward(s, 4, 4, "filmmaker"),
      },
      {
        label: "از ماشینای گرون تو خیابون",
        run: (s) => "چندتا نمای تبلیغاتی خوب گرفتی، ولی قصهٔ فیلم جور نشد." + reward(s, 0, 2),
      },
    ],
  },
  {
    id: "witness",
    visitor: "attorney",
    title: "آقای راد، وکیل محل",
    art: "street/attorney",
    text: "ببین، یکی زده به ماشین همسایه و رفته. خودت چیزی دیدی یا فقط شنیدی؟",
    when: () => true,
    choices: [
      { label: "می‌گم چی شنیدم و کی دیده", run: (s) => "با کمک شاهد اصلی خسارت همسایه رو گرفتن." + reward(s, 3) },
      { label: "می‌گم دیدم، زودتر حل شه", run: (s) => "دوربین نشون داد اونجا نبودی. بد شد!" + reward(s, -3) },
    ],
  },
];
