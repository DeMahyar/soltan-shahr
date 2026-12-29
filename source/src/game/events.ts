import { damageVehicle, vehicleById } from "./garage";
// Situational random events (with choices) and the goal ladder.
import { streetEvents } from "./street";
import { BUSINESSES, HOMES, PEAK_JOBS } from "./data";
import { addFx, jobById, price, rand, salaryOf, sellPrice, type GameState } from "./engine";

export interface Choice {
  label: string;
  run: (s: GameState) => string;
}
export interface GameEvent {
  visitor?: string;
  id: string;
  title: string;
  text: string;
  art: string;
  when: (s: GameState) => boolean;
  choices: Choice[];
}

const fa = (n: number) => n.toLocaleString("fa-IR", { maximumFractionDigits: 1 });
const spend = (s: GameState, base: number) => {
  const v = price(s, base);
  s.money -= v;
  return fa(v);
};
const earn = (s: GameState, base: number) => {
  const v = price(s, base);
  s.money += v;
  return fa(v);
};
const salary = (s: GameState) => {
  const j = jobById(s.job);
  return j ? salaryOf(s, j) : 8 * s.priceIndex;
};
const hasJob = (s: GameState) => !!s.job;
const always = () => true;
const firstBiz = (s: GameState) => Object.keys(s.businesses)[0];

export const EVENTS: GameEvent[] = [
  ...streetEvents,
  {
    id: "gathering",
    title: "افتتاح مغازه",
    art: "item/feast",
    when: always,
    text: "امشب پسرعموت مغازه‌شو باز می‌کنه. اگه بری، باید یه کادوی درست‌وحسابی هم ببری. چی کار می‌کنی؟",
    choices: [
      {
        label: "می‌رم، حسابی خوش می‌گذرونم",
        run: (s) => {
          addFx(s, { social: 25, mood: 15, energy: -10 });
          return `${spend(s, 2)} میلیون کادو، خاطره‌ی خوب`;
        },
      },
      {
        label: "یه بهونه میارم",
        run: (s) => {
          addFx(s, { social: -12 });
          return "پسرعموت دلخور شد";
        },
      },
    ],
  },
  {
    id: "motor",
    title: "موتور خاموش شد!",
    art: "veh/motor",
    when: (s) => s.vehicles.some((id) => vehicleById(id)?.kind === "bike"),
    text: "وسط اتوبان یهو موتورت دود کرد. حالا چی کارش کنیم؟",
    choices: [
      { label: "تعمیرگاه مجاز", run: (s) => `${spend(s, 5)} میلیون هزینه. مثل روز اول شد` },
      {
        label: "خودم دست‌به‌آچار می‌شم",
        run: (s) => {
          if (s.skills.mechanics >= 1 || rand(s) < 0.4) {
            addFx(s, { mood: 8 });
            return `درستش کردی، فقط ${spend(s, 0.8)} میلیون قطعه`;
          }
          damageVehicle(s, "bike", 9);
          addFx(s, { hygiene: -30, mood: -10 });
          return `۹٪ از سلامت موتورت کم شد. ${spend(s, 8)} میلیون`;
        },
      },
    ],
  },
  {
    id: "crash",
    title: "خط‌وخش در ترافیک",
    art: "veh/sedan",
    when: (s) => s.vehicles.some((id) => vehicleById(id)?.kind === "car"),
    text: "پشت چراغ قرمز وایسادی، یکی کوبید به ماشینت!",
    choices: [
      {
        label: "بیمه و کروکی",
        run: (s) => {
          addFx(s, { energy: -12 });
          return `فقط ${spend(s, 2)} میلیون فرانشیز`;
        },
      },
      {
        label: "بی‌خیال، صافکاری آزاد",
        run: (s) => {
          damageVehicle(s, "car", 6);
          return `${spend(s, 12)} میلیون خرج برداشت و ۶٪ از سلامت ماشینت کم شد.`;
        },
      },
    ],
  },
  {
    id: "bonus",
    title: "پاداش عملکرد",
    art: "item/books",
    when: hasJob,
    text: "رئیست از کارت حسابی راضیه. می‌گه خودت انتخاب کن چه پاداشی می‌خوای.",
    choices: [
      {
        label: "پاداش نقدی",
        run: (s) => {
          const v = salary(s) * 0.5;
          s.money += v;
          addFx(s, { mood: 10 });
          return `${fa(v)} میلیون پاداش`;
        },
      },
      {
        label: "مرخصی تشویقی",
        run: (s) => {
          addFx(s, { energy: 35, mood: 18, health: 8 });
          return "حسابی استراحت کردی";
        },
      },
    ],
  },
  {
    id: "raise",
    title: "وقت صحبت درباره‌ی حقوق",
    art: "item/laptop",
    when: (s) => hasJob(s) && s.raise < 0.25,
    text: "امروز رئیس سرحاله. الان وقتشه حرف حقوق رو پیش بکشی؟",
    choices: [
      {
        label: "می‌گم وقتشه حقوقمو زیاد کنین",
        run: (s) => {
          if (rand(s) < 0.35 + s.skills.negotiation * 0.12) {
            s.raise += 0.1;
            s.reaction = { pose: "celebrate", until: s.totalDays + 4 };
            return "۱۰٪ افزایش حقوق گرفتی!";
          }
          addFx(s, { mood: -10 });
          return "گفت «شرایط شرکت خوب نیست»";
        },
      },
      { label: "فعلاً صبر می‌کنم", run: () => "چیزی تغییر نکرد" },
    ],
  },
  {
    id: "layoff",
    title: "تعدیل نیرو",
    art: "item/books",
    when: (s) => hasJob(s) && s.totalDays > 200,
    text: "تو شرکت پیچیده که قراره چند نفرو رد کنن. تو چی کار می‌کنی؟",
    choices: [
      {
        label: "چند شب مجانی اضافه‌کاری می‌کنم",
        run: (s) => {
          addFx(s, { energy: -30, mood: -12 });
          return "جات محکمه، ولی دیگه نای کار نداری";
        },
      },
      {
        label: "خودمو نمی‌بازم",
        run: (s) => {
          if (s.stats.mood > 50 && s.stats.hygiene > 40) return "اسمت تو لیست نبود";
          if (rand(s) < 0.5) {
            s.money += salary(s);
            s.job = null;
            s.overtime = false;
            return "اخراج شدی و یه ماه سنوات گرفتی";
          }
          return "این دفعه به خیر گذشت";
        },
      },
    ],
  },
  {
    id: "rent",
    title: "صاحب‌خانه زنگ زد",
    art: "home/room",
    when: (s) => !s.homeOwned && s.home > 0,
    text: "صاحبخونه زنگ زده می‌گه «با این اجاره نمی‌صرفه. یا بیشتر بده یا خونه رو خالی کن.»",
    choices: [
      { label: "فرقشو یه‌جا می‌دم", run: (s) => `${spend(s, HOMES[s.home].rent * 1.5)} میلیون پرداخت شد` },
      {
        label: "باهاش چونه می‌زنم",
        run: (s) => {
          if (rand(s) < 0.3 + s.skills.negotiation * 0.15) return "کوتاه اومد!";
          addFx(s, { mood: -15 });
          return `یه کم کوتاه اومد. ${spend(s, HOMES[s.home].rent)} میلیون`;
        },
      },
    ],
  },
  {
    id: "found",
    title: "کیف پول در پیاده‌رو",
    art: "item/phone2",
    when: always,
    text: "یه کیف پر از تراول پیدا کردی، کارت ملی صاحبشم توشه. چی کار می‌کنی؟",
    choices: [
      {
        label: "می‌دم به صاحبش",
        run: (s) => {
          addFx(s, { mood: 20, social: 10 });
          return `صاحبش ${earn(s, 1)} میلیون مژدگانی داد`;
        },
      },
      {
        label: "واسه خودم نگهش می‌دارم",
        run: (s) => {
          addFx(s, { mood: -25 });
          return `${earn(s, 4)} میلیون برداشتی ولی وجدانت ولت نمی‌کنه`;
        },
      },
    ],
  },
  {
    id: "partner",
    title: "پیشنهاد شراکت",
    art: "biz/cafe",
    when: (s) => s.money > 60 * s.priceIndex,
    text: "رفیق دوران مدرسه‌ت یه بار جنس وارداتی داره. می‌گه پایه‌ای شریک شیم؟",
    choices: [
      {
        label: "۵۰ میلیون می‌ذارم وسط",
        run: (s) => {
          spend(s, 50);
          if (rand(s) < 0.45 + s.skills.investing * 0.05) return `سود داد. ${earn(s, 78)} میلیون برگشت`;
          return `ضرر کرد. فقط ${earn(s, 18)} میلیون برگشت`;
        },
      },
      { label: "نه، ممنون", run: () => "ریسک نکردی" },
    ],
  },
  {
    id: "freelance",
    title: "پروژه‌ی فریلنسری",
    art: "item/laptop",
    when: (s) => s.items.includes("laptop") && s.skills.computer >= 2,
    text: "یه مشتری کار فوری داره. پولش خوبه، ولی باید چند شب بیدار بمونی.",
    choices: [
      {
        label: "قبول، شب‌ها کار می‌کنم",
        run: (s) => {
          addFx(s, { energy: -30, mood: -5 });
          return `${earn(s, 8 + s.skills.programming * 6 + s.skills.computer * 2)} میلیون دستمزد`;
        },
      },
      { label: "وقت ندارم", run: () => "رد کردی" },
    ],
  },
  {
    id: "bizfire",
    title: "دردسر کسب‌وکار",
    art: "biz/restaurant",
    when: (s) => !!firstBiz(s),
    text: "بازرس اومده می‌گه تأسیسات ایراد داره. اگه درستش نکنی ممکنه کاسبی‌ت بخوابه.",
    choices: [
      {
        label: "همین الان درستش می‌کنم",
        run: (s) => {
          const d = BUSINESSES.find((b) => b.id === firstBiz(s))!;
          return `${spend(s, d.price * 0.03)} میلیون. کار نخوابید`;
        },
      },
      {
        label: "بی‌خیال، باشه واسه بعد",
        run: (s) => {
          const d = BUSINESSES.find((b) => b.id === firstBiz(s))!;
          if (rand(s) < d.risk * 2.5) {
            s.businesses[d.id].closedDays = 45;
            return `${d.name} ۴۵ روز پلمب شد!`;
          }
          return "این‌بار گذشت";
        },
      },
    ],
  },
  {
    id: "bazaar",
    title: "بازار طلا به هم ریخت",
    art: "item/phone3",
    when: (s) => !!s.holdings.gold || !!s.holdings.fund,
    text: "از صبح همه دارن از بالا و پایین شدن قیمت‌ها حرف می‌زنن. چی کار کنیم؟",
    choices: [
      {
        label: "صبر می‌کنم",
        run: (s) => {
          const up = rand(s) < 0.5;
          s.prices.gold *= up ? 1.1 : 1 / 1.1;
          s.prices.fund *= up ? 1.08 : 1 / 1.08;
          return up ? "بازار جهش کرد!" : "بازار ریزش کرد";
        },
      },
      {
        label: "همه رو می‌فروشم",
        run: (s) => {
          for (const id of ["gold", "fund"]) {
            const h = s.holdings[id];
            if (h) {
              s.money += h.units * sellPrice(s, id);
              delete s.holdings[id];
            }
          }
          return "نقد شدی";
        },
      },
    ],
  },
  {
    id: "home-offer",
    title: "ملک زیر قیمت",
    art: "biz/realestate",
    when: (s) => s.money > 900 * s.priceIndex,
    text: "بنگاهیه می‌گه صاحب یه زمین پول لازم شده، بیست درصد زیر قیمت می‌فروشه.",
    choices: [
      {
        label: "می‌خرم (۸۰٪ قیمت)",
        run: (s) => {
          spend(s, 720);
          s.properties.land = (s.properties.land ?? 0) + 1;
          return "زمین رو ارزون خریدی";
        },
      },
      { label: "یه کاسه‌ای زیر نیم‌کاسه‌ست", run: () => "گذشتی" },
    ],
  },
  {
    id: "uncle",
    title: "قابلمه‌ی دایی",
    art: "item/ghormeh",
    when: always,
    text: "دایی برات قورمه‌سبزی فرستاده. عطرش کل کوچه رو برداشته!",
    choices: [
      {
        label: "همین الان!",
        run: (s) => {
          addFx(s, { satiety: 45, mood: 15, social: 8 });
          return "هیچی دستپخت دایی نمی‌شه!";
        },
      },
      {
        label: "با سینا قسمت می‌کنم",
        run: (s) => {
          addFx(s, { satiety: 25, mood: 12, social: 20 });
          s.people.sina = Math.min(10, (s.people.sina ?? 0) + 1);
          return "رفاقت محکم‌تر شد";
        },
      },
    ],
  },
];

EVENTS.push(
  {
    id: "yalda",
    title: "شب یلدا",
    art: "item/feast",
    when: (s) => s.month === 8 && s.day >= 24,
    text: "امشب یلداست! انار و هندونه و حافظ حاضره، کیا رو خبر کنیم؟",
    choices: [
      {
        label: "فامیل رو دعوت می‌کنم",
        run: (s) => {
          addFx(s, { social: 30, mood: 20, satiety: 30, energy: -8 });
          return `${spend(s, 3)} میلیون خرج شب چله. فالت خوب اومد`;
        },
      },
      {
        label: "یلدای جمع‌وجور",
        run: (s) => {
          addFx(s, { mood: 8, social: 8 });
          return "یه انار و یه غزل حافظ";
        },
      },
    ],
  },
  {
    id: "chaharshanbe",
    title: "چهارشنبه‌سوری",
    art: "home/yard",
    when: (s) => s.month === 11 && s.day >= 22 && s.day <= 26,
    text: "صدای ترقه کل کوچه رو برداشته. بچه‌های محل آتیش روشن کردن، تو هم میای؟",
    choices: [
      {
        label: "از روی آتیش می‌پرم",
        run: (s) => {
          addFx(s, { mood: 18, social: 12 });
          if (rand(s) < 0.1) {
            addFx(s, { health: -10 });
            return "پاچه‌ی شلوارت سوخت!";
          }
          return "زردی من از تو، سرخی تو از من";
        },
      },
      {
        label: "از پنجره تماشا می‌کنم",
        run: (s) => {
          addFx(s, { energy: 8 });
          return "خوش گذشت و خطری هم نداشت";
        },
      },
    ],
  },
  {
    id: "sizdah",
    title: "سیزده‌به‌در",
    art: "home/villa",
    when: (s) => s.month === 0 && s.day === 13,
    text: "همه زدن بیرون، تو خونه می‌مونی یا میای پارک؟",
    choices: [
      {
        label: "می‌رم پارک، با کاهو و سکنجبین!",
        run: (s) => {
          addFx(s, { mood: 15, social: 15, health: 4, energy: -6 });
          return `${spend(s, 0.6)} میلیون. سبزه رو گره زدی`;
        },
      },
      {
        label: "خونه می‌مونم، می‌خوابم",
        run: (s) => {
          addFx(s, { energy: 25 });
          return "نحسیش بهت نرسید!";
        },
      },
    ],
  },
);

export interface Goal {
  id: string;
  title: string;
  reward: number;
  icon: string;
  done: (s: GameState) => boolean;
}
const skillSum = (s: GameState) => Object.values(s.skills).reduce((a, b) => a + b, 0);
const worked = (s: GameState) => Object.values(s.pathMonths).reduce((a, b) => a + b, 0);
const bizCount = (s: GameState) => Object.keys(s.businesses).length;

export const GOALS: Goal[] = [
  { id: "job", title: "اولین شغلتو پیدا کن", reward: 2, icon: "work", done: (s) => !!s.job },
  {
    id: "gig",
    title: "یه روز کار روزمزد انجام بده",
    reward: 0.3,
    icon: "coin",
    done: (s) => s.cooldowns.gig !== undefined,
  },
  { id: "lesson", title: "اولین سطح مهارت رو بگیر", reward: 0.5, icon: "cap", done: (s) => skillSum(s) >= 1 },
  { id: "salary", title: "تا اولین روز حقوق سر کار بمون", reward: 4, icon: "coin", done: (s) => worked(s) >= 1 },
  {
    id: "needs",
    title: "بعد از روز دهم، سه نیاز اصلی رو به ۵۰ برسون",
    reward: 2,
    icon: "heart",
    done: (s) => Math.min(s.stats.mood, s.stats.energy, s.stats.health) >= 50 && s.totalDays > 10,
  },
  { id: "clothes", title: "یک دست لباس تازه بخر", reward: 3, icon: "shirt", done: (s) => s.outfits.length > 1 },
  { id: "room", title: "از خونهٔ کلنگی به اتاق اجاره‌ای برو", reward: 5, icon: "home", done: (s) => s.home >= 1 },
  { id: "skill", title: "دو سطح مهارت یاد بگیر", reward: 4, icon: "book", done: (s) => skillSum(s) >= 2 },
  { id: "phone", title: "گوشی هوشمند بخر", reward: 6, icon: "phone", done: (s) => s.phone >= 2 },
  {
    id: "motor",
    title: "موتور بخر",
    reward: 10,
    icon: "car",
    done: (s) => s.vehicles.some((id) => vehicleById(id)?.kind === "bike"),
  },
  {
    id: "promo",
    title: "به حقوق ۲۵ میلیون برس",
    reward: 12,
    icon: "work",
    done: (s) => {
      const j = jobById(s.job);
      return !!j && salaryOf(s, j) >= 25 * s.priceIndex;
    },
  },
  { id: "diploma", title: "دیپلم بگیر", reward: 12, icon: "book", done: (s) => s.degrees.includes("diploma") },
  { id: "yard", title: "خانه‌ی حیاط‌دار بگیر", reward: 20, icon: "home", done: (s) => s.home >= 2 },
  {
    id: "car",
    title: "اولین خودرو رو بخر",
    reward: 40,
    icon: "car",
    done: (s) => s.vehicles.some((id) => vehicleById(id)?.kind === "car"),
  },
  { id: "biz", title: "اولین کاسبی‌تو راه بنداز", reward: 30, icon: "shop", done: (s) => bizCount(s) >= 1 },
  {
    id: "manager",
    title: "برای کسب‌وکارت مدیر استخدام کن",
    reward: 25,
    icon: "people",
    done: (s) => Object.values(s.businesses).some((b) => b.manager),
  },
  {
    id: "invest",
    title: "سرمایه‌گذاری کن",
    reward: 15,
    icon: "chart",
    done: (s) => s.deposit > 0 || Object.keys(s.holdings).length > 0,
  },
  { id: "rich1", title: "یک میلیارد تومان پول نقد جمع کن", reward: 50, icon: "coin", done: (s) => s.money >= 1000 },
  { id: "apt", title: "صاحب‌خانه شو", reward: 100, icon: "home", done: (s) => s.ownedHomes.length > 0 },
  { id: "biz3", title: "سه کسب‌وکار داشته باش", reward: 100, icon: "shop", done: (s) => bizCount(s) >= 3 },
  {
    id: "estate",
    title: "یک ملک سرمایه‌ای بخر",
    reward: 100,
    icon: "chart",
    done: (s) => Object.values(s.properties).some((n) => n > 0),
  },
  { id: "wed", title: "با نوید هم‌خونه شو", reward: 30, icon: "heart", done: (s) => s.sharedSince !== null },
  { id: "kid", title: "خرج تحصیل یه پسر رو بده", reward: 40, icon: "people", done: (s) => s.children.length > 0 },
  {
    id: "peak",
    title: "مدیرعامل یا پزشک شو",
    reward: 150,
    icon: "crown",
    done: (s) => PEAK_JOBS.includes(s.job ?? ""),
  },
  {
    id: "company",
    title: "شرکت نرم‌افزاری یا حمل‌ونقل تأسیس کن",
    reward: 200,
    icon: "shop",
    done: (s) => !!s.businesses.software || !!s.businesses.transport,
  },
  {
    id: "luxury",
    title: "خودروی سطح ۶ بخر",
    reward: 300,
    icon: "car",
    done: (s) => s.vehicles.some((id) => vehicleById(id)?.kind === "car" && vehicleById(id)!.level === 6),
  },
  {
    id: "villa",
    title: "پنت‌هاوس یا ویلا بخر",
    reward: 600,
    icon: "home",
    done: (s) => s.ownedHomes.some((h) => h >= 6),
  },
  {
    id: "sultan",
    title: "هلدینگ سلطان + اوج شغلی (۶ ماه مدیرعامل یا پزشک). سلطان شهر شو!",
    reward: 3000,
    icon: "crown",
    done: (s) => !!s.businesses.holding && s.peaked,
  },
];
