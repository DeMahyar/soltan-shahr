// All monetary values in the simulation are whole tomans.
export const stats = {
  health: 'سلامت',
  energy: 'انرژی',
  joy: 'شادی',
  stress: 'استرس',
  skill: 'مهارت',
  rep: 'اعتبار',
  cash: 'تومان',
}
export const months = 'فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند'.split(' ')
export const places = [
  { id: 'home', name: 'اتاق اجاره‌ای', actions: ['rest', 'tea', 'study', 'call'] },
  { id: 'street', name: 'محله', actions: ['walk', 'odd', 'visit', 'doctor'] },
  { id: 'work', name: 'محل کار', actions: ['extra', 'apprentice', 'tea', 'call'] },
  { id: 'bakery', name: 'نانوایی', actions: ['bread', 'help', 'call'] },
  { id: 'boutique', name: 'فروشگاه پوشاک', actions: ['call'] },
  { id: 'showroom', name: 'نمایشگاه خودرو', actions: ['order', 'call'] },
  { id: 'garage', name: 'تعمیرگاه', actions: ['course', 'odd'] },
  { id: 'office', name: 'دفتر کار', actions: ['order', 'college'] },
  { id: 'grocery', name: 'خواربارفروشی', actions: ['help', 'odd', 'tea'] },
  { id: 'park', name: 'پارک محله', project: true, actions: ['walk', 'visit', 'call'] },
  { id: 'school', name: 'هنرستان', project: true, actions: ['study', 'course', 'college'] },
  { id: 'hospital', name: 'بیمارستان', project: true, actions: ['doctor', 'rest'] },
]
export const jobs = [
  // id, name, outfit, salary, skill, reputation, hours, energy cost, stress, morale, equipment
  ['shop', 'شاگرد مغازه', 'apron', 7600000, 0, 0, 7, 2, 1, 0],
  ['labor', 'کارگر ساختمانی', 'hardhat', 10500000, 0, 0, 10, 5, 2, -1],
  ['bakery', 'نانوا', 'baker', 11400000, 4, 0, 8, 3, 1, 0],
  ['sales', 'فروشنده', 'formal', 13500000, 8, 6, 8, 2, 2, 1],
  ['rider', 'پیک موتوری', 'rider', 19800000, 9, 8, 9, 4, 2, 0, 'bike'],
  ['barista', 'باریستا', 'apron', 15200000, 13, 12, 7, 2, 1, 1],
  ['mechanic', 'مکانیک', 'mechanic', 21400000, 20, 14, 9, 3, 2, 0],
  ['cab', 'راننده تاکسی', 'rider', 31000000, 15, 16, 10, 3, 3, -1, 'car'],
  ['clerk', 'حسابدار', 'formal', 25800000, 28, 22, 8, 2, 2, 0],
  ['artist', 'طراح گرافیک', 'artist', 29600000, 36, 23, 7, 2, 1, 1],
  ['dev', 'برنامه‌نویس', 'dev', 41000000, 48, 30, 8, 2, 2, 0, 'laptop'],
  ['boss', 'مدیر شرکت', 'boss', 62500000, 68, 55, 9, 3, 3, 1],
].map(([id, name, outfit, salary, skill, rep, hours, energy, stress, joy, item]) => ({
  id,
  name,
  outfit,
  salary,
  skill,
  rep,
  hours,
  energy,
  stress,
  joy,
  item,
}))

const workplaces = {
  boss: 'office',
  bakery: 'bakery',
  sales: 'boutique',
  artist: 'office',
  dev: 'office',
  clerk: 'office',
  mechanic: 'garage',
  labor: 'garage',
  rider: 'street',
  cab: 'street',
}
const workplaceTitles = {
  bakery: 'نانوایی',
  boutique: 'فروشگاه پوشاک',
  office: 'دفتر کار',
  garage: 'کارگاه',
  street: 'در مسیر',
  work: 'مغازه',
}
export function sceneFor(s, place = s.place) {
  if (place === 0 && s.owned.villa) return { photo: 'villa', title: 'ویلای من' }
  if (place === 0 && s.owned.tower) return { photo: 'tower', title: 'پنت‌هاوس من' }
  if (place === 0 && s.owned.apartment) return { photo: 'apartment', title: 'آپارتمان من' }
  if (place === 2 && s.job) {
    const photo = workplaces[s.job] || 'work'
    return {
      photo,
      title:
        { barista: 'پیشخوان کافه', mechanic: 'تعمیرگاه', labor: 'کارگاه ساختمانی' }[s.job] ||
        workplaceTitles[photo],
    }
  }
  return { photo: places[place].id === 'grocery' ? 'work' : places[place].id, title: places[place].name }
}

export const assets = {
  phone: {
    name: 'گوشی هوشمند',
    icon: 'phone',
    price: 2800000,
    tip: '۳ پروژه در هفته و ۱۸٪ دستمزد بیشتر برای هر پروژه',
  },
  suit: {
    name: 'کت شیک',
    icon: 'shirt',
    price: 1700000,
    tip: 'پوشش رسمی و تا ۵ اعتبار',
    effects: { rep: 5 },
  },
  laptop: {
    name: 'لپ‌تاپ',
    icon: 'laptop',
    price: 7500000,
    tip: 'تمرین در خانه دو برابر و دسترسی به شغل برنامه‌نویس',
  },
  bike: {
    name: 'موتور شهری',
    icon: 'bike',
    price: 12000000,
    tip: 'امکان پیک شدن و صرفه‌جویی ماهانه ۳۰۰٬۰۰۰ تومان',
  },
  stand: {
    name: 'دکه چای',
    icon: 'tea',
    price: 18000000,
    tip: 'کسب‌وکار مستقل با سود ماهانه',
    income: 2400000,
  },
  car: {
    name: 'خودروی شهری',
    icon: 'car',
    price: 48000000,
    tip: 'مسافرکشی و تا یک واحد خستگی کمتر · هزینهٔ ماهانه ۶۵۰٬۰۰۰ تومان',
    cost: 650000,
  },
  apartment: {
    name: 'آپارتمان نقلی',
    icon: 'home',
    price: 95000000,
    tip: 'سکونت یا دریافت اجاره در کنار خانه‌های دیگر',
    effects: { rep: 10 },
  },
  store: {
    name: 'سوپرمارکت',
    icon: 'shop',
    price: 135000000,
    tip: 'درآمد ماهانه حتی در روزهای استراحت',
    income: 15400000,
  },
  tower: {
    name: 'پنت‌هاوس',
    icon: 'home',
    price: 275000000,
    tip: 'خانهٔ قبلی ماهانه ۲٬۷۵۰٬۰۰۰ تومان اجاره می‌آورد. یک شادی در روز',
    effects: { rep: 15 },
  },
  villa: {
    name: 'ویلای لواسان',
    icon: 'home',
    price: 490000000,
    tip: 'درآمد اجاره از خانهٔ اضافی و کاهش روزانه دو استرس',
    effects: { rep: 20 },
  },
}
export const meals = [
  { name: 'اقتصادی', cost: 850000, tip: 'روزهای زوج ۲ شادی و یک انرژی کمتر' },
  { name: 'غذای خانگی', cost: 1600000, tip: 'هر سه روز یک واحد سلامت' },
  { name: 'سفره رنگین', cost: 3250000, tip: 'روزانه یک سلامت، یک شادی و دو انرژی' },
]
export const actions = {
  bread: { name: 'صبحانه با سنگک داغ', icon: 'tea', e: { cash: -65000, energy: 18, joy: 6, health: 2 } },
  rest: {
    name: 'خواب و استراحت',
    icon: 'moon',
    e: { energy: 34, stress: -15, health: 4 },
    off: true,
    tip: 'بدون حقوق و پاداش جمعه. غیبت طولانی به اخراج می‌انجامد',
  },
  tea: { name: 'چای و نبات', icon: 'tea', e: { cash: -35000, joy: 6, energy: 12, stress: -8 } },
  walk: { name: 'قدم زدن در پارک', icon: 'tree', e: { health: 6, joy: 6, stress: -7, energy: -3 } },
  visit: {
    name: 'دورهمی با همسایه‌ها',
    icon: 'heart',
    e: { cash: -135000, rep: 4, joy: 14, stress: -6 },
  },
  doctor: { name: 'درمانگاه محله', icon: 'heart', e: { cash: -320000, health: 38, stress: -4 } },
  odd: {
    name: 'کمک در باربری',
    icon: 'box',
    e: { cash: 460000, energy: -16, stress: 5, rep: 1 },
    off: true,
    tip: 'دستمزد نقدی به‌جای شغل ثابت',
  },
  extra: { name: 'اضافه‌کاری', icon: 'cash', e: { energy: -12, stress: 6, skill: 1 }, job: true },
  apprentice: { name: 'یادگیری از همکار', icon: 'book', e: { skill: 2, rep: 1, energy: -6 }, job: true },
  study: { name: 'تمرین در خانه', icon: 'book', e: { skill: 2, energy: -7, stress: 2 } },
  course: { name: 'کارگاه فنی‌وحرفه‌ای', icon: 'book', e: { skill: 7, energy: -8, cash: -580000 } },
  college: {
    name: 'دوره مدیریت کسب‌وکار',
    icon: 'case',
    e: { skill: 12, rep: 5, energy: -10, cash: -2450000 },
  },
  call: { name: 'زنگ به خانواده', icon: 'phone', e: { stress: -10, joy: 9, rep: 1 } },
  help: { name: 'کمک به همسایه', icon: 'heart', e: { energy: -9, rep: 4, joy: 5 } },
  order: { name: 'گرفتن پروژه آزاد', icon: 'laptop', e: { energy: -14, stress: 5, skill: 1 }, min: 12 },
}
export const goals = [
  ['اولین قدم', 'یک شغل پیدا کن.', 350000, (s) => !!s.job || s.record.peakJob > 0, 'jobs'],
  ['دست به آچار', 'مهارتت را به ۱۰ برسان.', 650000, (s) => s.skill >= 10, 'learn'],
  ['طعم حقوق', 'حداقل ۱۵ روز کار کن و پایان ماه حقوق بگیر.', 1000000, (s) => s.paid > 0, 'finance'],
  ['خوش‌نام محله', '۲۰ اعتبار اجتماعی به دست بیاور.', 1800000, (s) => s.rep >= 20, 'phone'],
  [
    'پول برایت کار می‌کند',
    'یک دکه چای یا سوپرمارکت بخر.',
    3200000,
    (s) => s.owned.stand || s.owned.store,
    'assets',
  ],
  [
    'کلید خانه',
    'صاحب خانه شو.',
    6000000,
    (s) => s.owned.apartment || s.owned.tower || s.owned.villa,
    'assets',
  ],
  [
    'سلطان شهر',
    '۸ ماه کار مؤثر، اعتبار ۶۵ و ثروت خالص ۳۵۰٬۰۰۰٬۰۰۰ تومان',
    25000000,
    (s, wealth) => s.rep >= 65 && wealth >= 350000000 && s.paid >= 8,
    'assets',
  ],
].map(([name, tip, reward, done, target]) => ({ name, tip, reward, done, target }))
