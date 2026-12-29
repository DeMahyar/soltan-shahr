// All balancing numbers live here. Money is in million tomans, rates are per game month.
export type Stat = "satiety" | "energy" | "health" | "mood" | "hygiene" | "social";
export type Stats = Record<Stat, number>;
export type Fx = Partial<Stats>;

export const STAT_META: Record<Stat, { name: string; icon: string; color: string }> = {
  satiety: { name: "سیری", icon: "food", color: "#f59e0b" },
  energy: { name: "انرژی", icon: "bolt", color: "#eab308" },
  health: { name: "سلامت", icon: "heart", color: "#ef4444" },
  mood: { name: "روحیه", icon: "smile", color: "#10b981" },
  hygiene: { name: "بهداشت", icon: "drop", color: "#0ea5e9" },
  social: { name: "روابط", icon: "people", color: "#8b5cf6" },
};

export const BASE_DECAY: Stats = { satiety: -25, energy: -9, health: -2, mood: -4, hygiene: -14, social: -6 };

export const SKILLS = {
  english: { name: "زبان انگلیسی", cost: 2, max: 8 },
  computer: { name: "کامپیوتر", cost: 1.5, max: 8 },
  programming: { name: "برنامه‌نویسی", cost: 3, max: 8 },
  accounting: { name: "حسابداری", cost: 2, max: 6 },
  driving: { name: "رانندگی", cost: 1.5, max: 4 },
  mechanics: { name: "مکانیکی", cost: 1.5, max: 6 },
  management: { name: "مدیریت", cost: 4, max: 8 },
  sales: { name: "فروشندگی", cost: 1, max: 6 },
  negotiation: { name: "مذاکره", cost: 2, max: 6 },
  investing: { name: "سرمایه‌گذاری", cost: 4, max: 5 },
} as const;
export type SkillId = keyof typeof SKILLS;

export const DEGREES = {
  diploma: { name: "دیپلم (شبانه)", cost: 2, months: 4, need: null, english: 0 },
  bachelor: { name: "کارشناسی", cost: 6, months: 10, need: "diploma", english: 0 },
  master: { name: "کارشناسی ارشد", cost: 9, months: 8, need: "bachelor", english: 3 },
  medical: { name: "دکترای پزشکی", cost: 14, months: 18, need: "bachelor", english: 4 },
} as const;
export type DegreeId = keyof typeof DEGREES;

export type PathId = "service" | "transport" | "tech" | "office" | "expert";
export const PATHS: Record<PathId, string> = {
  service: "خدمات و فروش",
  transport: "حمل‌ونقل",
  tech: "فنی و فناوری",
  office: "اداری و مدیریت",
  expert: "تخصصی",
};

export interface Job {
  id: string;
  name: string;
  path: PathId;
  salary: number;
  fatigue: number;
  hours: string;
  prestige: number;
  skills?: Partial<Record<SkillId, number>>;
  degree?: DegreeId;
  exp?: number;
  formality?: number;
  home?: number;
  kind?: "car" | "bike";
  vehicle?: number;
  phone?: number;
  laptop?: boolean;
  outfit?: string;
  invitation?: boolean;
  reputation?: number;
}
// exp = months already worked in the same path
export const JOBS: Job[] = [
  { id: "porter", name: "کارگر ساده", path: "service", salary: 11, fatigue: 10, hours: "۷ تا ۱۷", prestige: 0 },
  {
    id: "cleaner",
    name: "نظافتچی",
    path: "service",
    salary: 12,
    fatigue: 9,
    hours: "۶ تا ۱۴",
    prestige: 0,
    exp: 1,
  },
  {
    id: "shopboy",
    name: "شاگرد مغازه",
    path: "service",
    salary: 14,
    fatigue: 7,
    hours: "۹ تا ۲۱",
    prestige: 1,
    exp: 2,
    skills: { sales: 1 },
  },
  {
    id: "restaurant",
    name: "کارگر رستوران",
    path: "service",
    salary: 17,
    fatigue: 9,
    hours: "۱۱ تا ۲۳",
    prestige: 1,
    exp: 4,
    formality: 1,
  },
  {
    id: "seller",
    name: "فروشنده",
    path: "service",
    salary: 23,
    fatigue: 7,
    hours: "۱۰ تا ۲۰",
    prestige: 2,
    exp: 7,
    skills: { sales: 2 },
    formality: 1,
  },
  {
    id: "marketer",
    name: "بازاریاب",
    path: "service",
    salary: 36,
    fatigue: 8,
    hours: "۹ تا ۱۷",
    prestige: 3,
    exp: 12,
    skills: { sales: 3, negotiation: 2 },
    formality: 2,
    phone: 2,
  },
  {
    home: 1,
    vehicle: 3,
    kind: "car",
    id: "salesmgr",
    name: "مدیر فروش",
    path: "service",
    salary: 85,
    fatigue: 9,
    hours: "۹ تا ۱۸",
    prestige: 5,
    exp: 24,
    skills: { sales: 5, management: 3, negotiation: 3 },
    formality: 3,
    phone: 2,
  },

  {
    id: "warehouse",
    name: "کارگر انبار",
    path: "transport",
    salary: 14,
    fatigue: 11,
    hours: "۸ تا ۱۷",
    prestige: 0,
  },
  {
    kind: "bike",
    id: "courier",
    name: "پیک موتوری",
    path: "transport",
    salary: 26,
    fatigue: 11,
    hours: "آزاد",
    prestige: 1,
    vehicle: 2,
    skills: { driving: 1 },
  },
  {
    kind: "car",
    id: "taxi",
    name: "راننده تاکسی اینترنتی",
    path: "transport",
    salary: 34,
    fatigue: 9,
    hours: "آزاد",
    prestige: 2,
    vehicle: 3,
    skills: { driving: 2 },
    phone: 2,
  },
  {
    vehicle: 3,
    kind: "car",
    id: "fleet",
    name: "مدیر ناوگان",
    path: "transport",
    salary: 75,
    fatigue: 8,
    hours: "۸ تا ۱۷",
    prestige: 4,
    exp: 20,
    skills: { driving: 3, management: 4 },
    degree: "diploma",
    formality: 2,
  },

  { id: "apprentice", name: "شاگرد مکانیک", path: "tech", salary: 13, fatigue: 9, hours: "۸ تا ۱۸", prestige: 0 },
  {
    id: "repair",
    name: "تعمیرکار",
    path: "tech",
    salary: 25,
    fatigue: 8,
    hours: "۹ تا ۱۹",
    prestige: 2,
    exp: 3,
    skills: { mechanics: 2 },
    formality: 1,
  },
  {
    id: "mechanic",
    name: "استادکار مکانیک",
    path: "tech",
    salary: 44,
    fatigue: 9,
    hours: "۸ تا ۱۸",
    prestige: 3,
    exp: 14,
    skills: { mechanics: 4 },
  },
  {
    id: "technician",
    name: "تکنسین شبکه",
    path: "tech",
    salary: 34,
    fatigue: 6,
    hours: "۸ تا ۱۶",
    prestige: 3,
    degree: "diploma",
    skills: { computer: 3 },
    formality: 1,
  },
  {
    id: "junior",
    name: "برنامه‌نویس",
    path: "tech",
    salary: 55,
    fatigue: 7,
    hours: "۱۰ تا ۱۸",
    prestige: 4,
    skills: { programming: 3, computer: 2 },
    laptop: true,
    formality: 1,
  },
  {
    home: 2,
    id: "senior",
    name: "برنامه‌نویس ارشد",
    path: "tech",
    salary: 135,
    fatigue: 8,
    hours: "دورکاری",
    prestige: 6,
    exp: 20,
    skills: { programming: 6, english: 4 },
    laptop: true,
  },

  {
    id: "clerk",
    name: "کارمند شرکت",
    path: "office",
    salary: 24,
    fatigue: 5,
    hours: "۸ تا ۱۶",
    prestige: 2,
    degree: "diploma",
    skills: { computer: 1 },
    formality: 2,
  },
  {
    id: "designer",
    name: "طراح گرافیک",
    path: "office",
    salary: 38,
    fatigue: 6,
    hours: "۹ تا ۱۷",
    prestige: 3,
    skills: { computer: 4 },
    laptop: true,
    formality: 1,
  },
  {
    id: "accountant",
    name: "حسابدار",
    path: "office",
    salary: 46,
    fatigue: 6,
    hours: "۸ تا ۱۶",
    prestige: 3,
    degree: "diploma",
    skills: { accounting: 3, computer: 2 },
    formality: 2,
  },
  {
    kind: "car",
    home: 2,
    id: "pm",
    name: "مدیر پروژه",
    path: "office",
    salary: 150,
    fatigue: 9,
    hours: "۸ تا ۱۸",
    prestige: 6,
    exp: 24,
    degree: "bachelor",
    skills: { management: 5, english: 3 },
    formality: 3,
    vehicle: 3,
  },
  {
    kind: "car",
    home: 3,
    id: "director",
    name: "مدیرعامل شرکت",
    path: "office",
    salary: 320,
    fatigue: 10,
    hours: "۸ تا ۲۰",
    prestige: 9,
    exp: 30,
    degree: "master",
    skills: { management: 7, negotiation: 5 },
    formality: 3,
    vehicle: 4,
    phone: 3,
  },

  {
    id: "nurse",
    name: "دستیار درمانگاه",
    path: "expert",
    salary: 28,
    fatigue: 8,
    hours: "شیفتی",
    prestige: 3,
    degree: "diploma",
  },
  {
    home: 1,
    id: "engineer",
    name: "مهندس",
    path: "expert",
    salary: 90,
    fatigue: 7,
    hours: "۸ تا ۱۷",
    prestige: 5,
    degree: "bachelor",
    skills: { computer: 3, english: 2 },
    formality: 2,
  },
  {
    kind: "car",
    home: 2,
    id: "doctor",
    name: "پزشک",
    path: "expert",
    salary: 260,
    fatigue: 10,
    hours: "شیفتی",
    prestige: 8,
    degree: "medical",
    outfit: "doctor",
    vehicle: 3,
  },

  {
    id: "barista",
    name: "باریستا",
    path: "service",
    salary: 15,
    fatigue: 8,
    hours: "۸ تا ۱۶",
    prestige: 1,
    invitation: true,
  },
  {
    id: "chef",
    name: "سرآشپز",
    path: "service",
    salary: 39,
    fatigue: 9,
    hours: "۱۲ تا ۲۲",
    prestige: 3,
    invitation: true,
    exp: 6,
  },
  {
    id: "trainer",
    name: "مربی باشگاه",
    path: "service",
    salary: 33,
    fatigue: 9,
    hours: "۱۴ تا ۲۲",
    prestige: 3,
    invitation: true,
  },
  {
    id: "reporter",
    name: "خبرنگار ورزشی",
    path: "office",
    salary: 42,
    fatigue: 7,
    hours: "شناور",
    prestige: 4,
    invitation: true,
    phone: 2,
  },
  {
    home: 1,
    id: "filmmaker",
    name: "فیلم‌ساز",
    path: "office",
    salary: 78,
    fatigue: 8,
    hours: "پروژه‌ای",
    prestige: 6,
    invitation: true,
    laptop: true,
    reputation: 15,
  },
  {
    home: 2,
    id: "pilot",
    name: "خلبان",
    path: "transport",
    salary: 175,
    fatigue: 8,
    hours: "شیفتی",
    prestige: 8,
    degree: "bachelor",
    skills: { english: 5, driving: 4 },
    exp: 24,
    reputation: 30,
  },
  {
    id: "phonefix",
    name: "تعمیرکار موبایل",
    path: "tech",
    salary: 28,
    fatigue: 6,
    hours: "۱۰ تا ۱۸",
    prestige: 2,
    invitation: true,
  },
  {
    home: 2,
    phone: 2,
    id: "lawyer",
    name: "وکیل دادگستری",
    path: "expert",
    salary: 157,
    fatigue: 7,
    hours: "۹ تا ۱۷",
    prestige: 7,
    degree: "master",
    skills: { negotiation: 4 },
    formality: 3,
    reputation: 25,
  },
  {
    home: 2,
    vehicle: 4,
    kind: "car",
    id: "architect",
    name: "معمار ارشد",
    path: "expert",
    salary: 185,
    fatigue: 8,
    hours: "۱۰ تا ۱۹",
    prestige: 8,
    degree: "master",
    skills: { computer: 5, management: 4 },
    laptop: true,
    reputation: 30,
  },
];

export const FOODS = [
  { id: "bread", name: "نون و پنیر و گردو", cost: 2.5, fx: { satiety: 22, health: -1, mood: -1 } },
  { id: "ash", name: "آش رشته و غذای خونگی", cost: 4.5, fx: { satiety: 27, health: 1 } },
  { id: "ghormeh", name: "قرمه‌سبزی و برنج ایرانی", cost: 8, fx: { satiety: 32, health: 3, mood: 3 } },
  { id: "kebab", name: "چلوکباب کوبیده", cost: 17, fx: { satiety: 38, health: 2, mood: 7 } },
  { id: "feast", name: "سفره‌ی شاهانه", cost: 45, fx: { satiety: 46, health: 6, mood: 11 } },
] as const;

export const HOMES = [
  { id: "shed", name: "خونهٔ کلنگی", rent: 1.5, deposit: 0, buy: 0, fx: { energy: 4, hygiene: 6, mood: -4 } },
  { id: "room", name: "اتاق اجاره‌ای", rent: 4, deposit: 8, buy: 0, fx: { energy: 8, hygiene: 11 } },
  {
    id: "yard",
    name: "خانه‌ی حیاط‌دار قدیمی",
    rent: 8,
    deposit: 30,
    buy: 1600,
    fx: { energy: 11, hygiene: 14, mood: 4, health: 1 },
  },
  {
    id: "apartment",
    name: "آپارتمان معمولی",
    rent: 16,
    deposit: 90,
    buy: 3200,
    fx: { energy: 14, hygiene: 17, mood: 6, health: 1 },
  },
  {
    id: "modern",
    name: "آپارتمان مدرن",
    rent: 38,
    deposit: 300,
    buy: 5000,
    fx: { energy: 17, hygiene: 20, mood: 9, health: 2, social: 2 },
  },
  {
    id: "luxury",
    name: "خانه‌ی لوکس",
    rent: 85,
    deposit: 900,
    buy: 4500,
    fx: { energy: 20, hygiene: 22, mood: 12, health: 3, social: 4 },
  },
  {
    id: "penthouse",
    name: "پنت‌هاوس برج",
    rent: 0,
    deposit: 0,
    buy: 7000,
    fx: { energy: 23, hygiene: 24, mood: 15, health: 3, social: 6 },
  },
  {
    id: "villa",
    name: "ویلای اختصاصی شمال",
    rent: 0,
    deposit: 0,
    buy: 10000,
    fx: { energy: 27, hygiene: 26, mood: 19, health: 6, social: 8 },
  },
] as const;

export const VEHICLES = [
  { id: "bicycle", kind: "cycle", name: "دوچرخه", level: 1, price: 7, upkeep: 0.2, fx: { health: 2 } },
  { id: "motor", kind: "bike", name: "موتور ۱۲۵", level: 2, price: 65, upkeep: 1.5, fx: { mood: 1 } },
  { id: "pride", kind: "car", name: "پراید دست‌دوم", level: 3, price: 380, upkeep: 4, fx: { mood: 2 } },
  { id: "sedan", kind: "car", name: "سدان تمیز", level: 4, price: 1100, upkeep: 9, fx: { mood: 4, social: 2 } },
  { id: "suv", kind: "car", name: "شاسی‌بلند", level: 5, price: 3200, upkeep: 22, fx: { mood: 6, social: 4 } },
  {
    id: "sport",
    kind: "car",
    name: "کوپه‌ی اسپرت",
    level: 6,
    price: 3800,
    upkeep: 40,
    fx: { mood: 10, social: 7 },
  },
  { id: "moped", kind: "bike", name: "موتور برقی", level: 2, price: 49, upkeep: 0.7, fx: { mood: 1, health: 1 } },
  { id: "scooter", kind: "bike", name: "وسپای کلاسیک", level: 2, price: 125, upkeep: 1.9, fx: { mood: 3 } },
  {
    id: "street",
    kind: "bike",
    name: "موتور شهری ۲۵۰",
    level: 3,
    price: 180,
    upkeep: 2.6,
    fx: { mood: 3, social: 1 },
  },
  { id: "trail", kind: "bike", name: "کراس کوهستان", level: 3, price: 310, upkeep: 4, fx: { mood: 5, health: 2 } },
  {
    id: "racer",
    kind: "bike",
    name: "موتور مسابقه‌ای",
    level: 4,
    price: 680,
    upkeep: 7,
    fx: { mood: 7, social: 3 },
  },
  {
    id: "touring",
    kind: "bike",
    name: "تورینگ لوکس",
    level: 5,
    price: 1450,
    upkeep: 14,
    fx: { mood: 8, social: 6 },
  },
  { id: "classic", kind: "car", name: "پیکان کلاسیک", level: 3, price: 260, upkeep: 5, fx: { mood: 3 } },
  { id: "hatch", kind: "car", name: "هاچ‌بک شهری", level: 3, price: 530, upkeep: 4.5, fx: { mood: 3, social: 1 } },
  { id: "pickup", kind: "car", name: "وانت آبی", level: 3, price: 620, upkeep: 6, fx: { mood: 2, social: 3 } },
  {
    id: "tuned",
    kind: "car",
    name: "کوپهٔ تیونینگ",
    level: 4,
    price: 1680,
    upkeep: 14,
    fx: { mood: 7, social: 3 },
  },
  {
    id: "executive",
    kind: "car",
    name: "سدان تشریفاتی",
    level: 5,
    price: 3470,
    upkeep: 27,
    fx: { mood: 6, social: 8 },
  },
  { id: "exotic", kind: "car", name: "سوپراسپرت", level: 6, price: 5800, upkeep: 52, fx: { mood: 12, social: 10 } },
] as const;

// family: which pose set the outfit uses; "solo" outfits have a single dedicated sprite
export const OUTFITS = [
  { id: "poor", name: "تیشرت رنگ‌ورورفته", price: 0, formality: 0, family: "poor" },
  { id: "work", name: "لباس کار", price: 5, formality: 1, family: "solo" },
  { id: "sport", name: "ست ورزشی", price: 7, formality: 1, family: "solo" },
  { id: "courier", name: "کاپشن موتورسواری", price: 10, formality: 1, family: "solo" },
  { id: "mid", name: "اورشرت و جین", price: 12, formality: 1, family: "mid" },
  { id: "bomber", name: "کاپشن خلبانی", price: 17, formality: 1, family: "solo" },
  { id: "office", name: "پیراهن اداری", price: 22, formality: 2, family: "solo" },
  { id: "doctor", name: "روپوش پزشکی", price: 30, formality: 2, family: "solo" },
  { id: "rich", name: "کت‌وشلوار سرمه‌ای", price: 110, formality: 3, family: "rich" },
  { id: "luxury", name: "ست کِرم دیزاینر", price: 600, formality: 3, family: "solo" },
] as const;

export const PHONES = [
  { id: "phone1", name: "گوشی دکمه‌ای", price: 0, level: 1, desc: "پیام، تقویم و بانک" },
  { id: "phone2", name: "گوشی هوشمند", price: 28, level: 2, desc: "کاریابی، تاکسی، اخبار و آموزش دوم هم‌زمان" },
  { id: "phone3", name: "پرچم‌دار", price: 160, level: 3, desc: "املاک و مدیریت کسب‌وکار از راه دور" },
] as const;

export const ITEMS = [
  { id: "medkit", name: "جعبه‌ی کمک‌های اولیه", price: 3, desc: "سلامت +۳ در ماه", fx: { health: 3 } },
  { id: "books", name: "کتابخانه‌ی کوچک", price: 6, desc: "سرعت یادگیری +۱۵٪", fx: {} },
  { id: "gym", name: "دمبل و وسایل ورزش", price: 15, desc: "سلامت +۲ و روحیه +۱", fx: { health: 2, mood: 1 } },
  { id: "bed", name: "تخت‌خواب خوب", price: 22, desc: "انرژی +۴ در ماه", fx: { energy: 4 } },
  { id: "tv", name: "تلویزیون", price: 32, desc: "روحیه +۳ در ماه", fx: { mood: 3 } },
  { id: "fridge", name: "یخچال", price: 45, desc: "هزینه‌ی خوراک ۱۵٪ کمتر", fx: { health: 1 } },
  { id: "laptop", name: "لپ‌تاپ", price: 55, desc: "شرط مشاغل رایانه‌ای. یادگیری +۲۰٪", fx: {} },
] as const;

export const HOBBIES = [
  { id: "club", name: "باشگاه بدنسازی", cost: 4, fx: { health: 7, mood: 2, energy: -2 } },
  { id: "walk", name: "پیاده‌روی در پارک", cost: 0, fx: { health: 2, mood: 1, energy: -1 } },
  { id: "cinema", name: "سینما و سریال", cost: 1.5, fx: { mood: 5 } },
  { id: "football", name: "فوتسال محله", cost: 1.5, fx: { health: 4, social: 5, energy: -3 } },
  { id: "cafe", name: "دورهمی در کافه", cost: 3, fx: { social: 8, mood: 3 } },
] as const;

export const ACTIONS = [
  { id: "meal", name: "ساندویچ سر کوچه", cost: 0.3, days: 3, fx: { satiety: 25 } },
  { id: "nap", name: "چرت بعدازظهر", cost: 0, days: 6, fx: { energy: 20 } },
  { id: "bath", name: "حمام و اصلاح", cost: 0.2, days: 5, fx: { hygiene: 40 } },
  { id: "doctor", name: "ویزیت دکتر", cost: 3, days: 12, fx: { health: 35 } },
  { id: "trip", name: "سفر شمال", cost: 25, days: 60, fx: { mood: 40, energy: 30, social: 15 } },
] as const;

export const PEOPLE = [
  { id: "uncle", name: "دایی", who: "زنگ و سر زدن", cost: 0.3, need: 0 },
  { id: "sina", name: "سینا، رفیق قدیمی", who: "چای و درددل", cost: 0.8, need: 0 },
  { id: "naser", name: "عمو ناصر", who: "تجربه‌ی بازار", cost: 0.5, need: 0 },
  { id: "brother", name: "نوید، داداشت", who: "صمیمیت که به ۶ برسه، می‌تونین هم‌خونه بشین", cost: 2, need: 1 },
  { id: "dad", name: "پدر", who: "بازی تخته و نصیحت", cost: 0.4, need: 0 },
  { id: "neighbor", name: "آقای شمس، همسایه", who: "نذری و احوال‌پرسی", cost: 0.6, need: 1 },
  { id: "colleague", name: "مانی، همکار", who: "ناهار بعد از کار، اخطارها رو کم می‌کنه", cost: 1.2, need: 0 },
] as const;

export const BUSINESSES = [
  { id: "grocery", name: "سوپرمارکت محله", price: 220, revenue: 26, opex: 11, risk: 0.1, skills: {} },
  { id: "online", name: "فروشگاه اینترنتی", price: 320, revenue: 34, opex: 15, risk: 0.2, skills: { computer: 3 } },
  { id: "cafe", name: "کافه", price: 650, revenue: 70, opex: 36, risk: 0.18, skills: { management: 1 } },
  { id: "garage", name: "تعمیرگاه", price: 1100, revenue: 100, opex: 55, risk: 0.12, skills: { mechanics: 3 } },
  {
    id: "restaurant",
    name: "رستوران سنتی",
    price: 2000,
    revenue: 200,
    opex: 130,
    risk: 0.2,
    skills: { management: 2 },
  },
  {
    id: "transport",
    name: "شرکت حمل‌ونقل",
    price: 2200,
    revenue: 340,
    opex: 210,
    risk: 0.15,
    skills: { management: 3, driving: 3 },
  },
  {
    id: "software",
    name: "شرکت نرم‌افزاری",
    price: 2800,
    revenue: 420,
    opex: 230,
    risk: 0.25,
    skills: { programming: 5, management: 4 },
  },
  {
    id: "realestate",
    name: "مجموعه‌ی املاک",
    price: 4000,
    revenue: 560,
    opex: 300,
    risk: 0.2,
    skills: { negotiation: 5 },
  },
  { id: "factory", name: "کارخانه", price: 6000, revenue: 1000, opex: 580, risk: 0.15, skills: { management: 7 } },
  {
    id: "holding",
    name: "هلدینگ سلطان",
    price: 9000,
    revenue: 1700,
    opex: 1000,
    risk: 0.1,
    skills: { management: 8, investing: 4 },
  },
] as const;
export const BIZ_IMAGE: Record<string, string> = {};

// No built-in drift: prices move both ways around their base. spread = cost of each side of a trade.
export const ASSETS = [
  { id: "gold", name: "سکه و طلا", base: 10, vol: 0.05, spread: 0.02 },
  { id: "fund", name: "صندوق شاخصی", base: 5, vol: 0.08, spread: 0.015 },
  { id: "startup", name: "سهام شرکت نوپا", base: 2, vol: 0.18, spread: 0.04 },
] as const;

export const PROPERTIES = [
  { id: "land", name: "زمین حاشیه‌ی شهر", price: 900, rent: 2, growth: 0.022 },
  { id: "shopunit", name: "مغازه در بازار", price: 3000, rent: 28, growth: 0.012 },
  { id: "flat", name: "واحد اجاره‌ای", price: 5500, rent: 46, growth: 0.014 },
  { id: "tower", name: "طبقه‌ی اداری برج", price: 9000, rent: 100, growth: 0.012 },
] as const;

export const LOANS = [
  { id: "small", name: "وام قرض‌الحسنه", amount: 40, months: 12, rate: 0.04, needExp: 2 },
  { id: "medium", name: "وام بانکی", amount: 300, months: 18, rate: 0.28, needExp: 10 },
  { id: "large", name: "وام سرمایه در گردش", amount: 3000, months: 24, rate: 0.4, needExp: 30 },
] as const;

export const MOVE_IN_COST = 40;
export const HOUSEMATE_COST = 3.5;
export const CHILD_COST = 2.5;
export const MAX_CHILDREN = 3;
/** Jobs at the top of the career tree; holding one unlocks the final title and a business bonus. */
export const PEAK_JOBS = ["director", "doctor"];
export const PEAK_BIZ_BONUS = 0.25;
/** Progressive monthly tax on real (inflation-adjusted) income: [threshold, marginal rate] */
export const TAX_BRACKETS: [number, number][] = [
  [150, 0.2],
  [450, 0.35],
  [900, 0.5],
];
