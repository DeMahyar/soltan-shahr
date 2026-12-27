import { goals } from './content.js'
import { sources } from './city.js'

// Index keeps old milestone claims valid. Side missions are independent and
// can be claimed in any order even before the next career milestone.
export function route(s, worth) {
  const owns = (k) => (s.owned[k] ? 1 : 0)
  const house = +!!(s.owned.apartment || s.owned.tower || s.owned.villa)
  const business = +!!(s.owned.stand || s.owned.store)
  const all = [
    ['قرارداد', +(s.record.peakJob > 0 || !!s.job), 1],
    ['مهارت', s.skill, 10],
    ['ماه کارکرد', s.paid, 1],
    ['اعتبار', s.rep, 20],
    ['کسب‌وکار', business, 1],
    ['خانه', house, 1],
    ['ثروت خالص', worth, 350000000],
  ]
  const main = goals.map((g, id) => ({
    ...g,
    id,
    group: [0, 1, 0, 1, 1, 2, 2][id],
    requirements: [all[id]],
    claimed: s.goal > id,
    ready: s.goal === id && g.done(s, worth),
  }))
  main[6].requirements.push(['اعتبار', s.rep, 65], ['ماه کارکرد', s.paid, 8])
  const side = [
    [0, 'outfit', 'لباس مصاحبه', 'از بازار کت شیک بخر.', 'assets', 'کت', owns('suit'), 1, 310000],
    [
      0,
      'rent',
      'اول ماه بی‌دغدغه',
      'با تراز غیرمنفی از تسویه بگذر.',
      'finance',
      'تسویه',
      s.record.rents,
      1,
      420000,
    ],
    [
      0,
      'phone',
      'آنلاینِ بازار',
      'گوشی بخر تا مشتری بیشتری بگیری.',
      'assets',
      'گوشی',
      owns('phone'),
      1,
      540000,
    ],
    [
      1,
      'bike',
      'کوچه‌های میان‌بُر',
      'برای کم کردن خرج رفت‌وآمد موتور بخر.',
      'assets',
      'موتور',
      owns('bike'),
      1,
      1100000,
    ],
    [1, 'special', 'استادکار', 'تخصصت را در آموزش بالا ببر.', 'learn', 'مهارت', s.skill, 35, 1400000],
    [
      1,
      'promotion',
      'صندلی تازه',
      'از شغل قبلی به ردهٔ بالاتری برو.',
      'jobs',
      'ارتقا',
      s.record.promotions,
      1,
      1200000,
    ],
    [1, 'driver', 'کلید ماشین', 'اولین خودرویت را بخر.', 'assets', 'خودرو', owns('car'), 1, 3900000],
    [
      2,
      'founder',
      'شرکت خودم',
      'با یک کسب‌وکار و ۳۵ مهارت، شرکت بساز.',
      'city',
      'شعبه',
      s.city.branches,
      1,
      6500000,
    ],
    [
      2,
      'network',
      'سه جریان درآمد',
      'حقوق، کسب‌وکار و سرمایه‌گذاری را ترکیب کن.',
      'city',
      'منبع',
      sources(s),
      3,
      3100000,
    ],
    [2, 'trusted', 'معتمد محله', 'با کمک و کار اعتبار بساز.', 'phone', 'اعتبار', s.rep, 65, 2500000],
    [3, 'team', 'تیم حرفه‌ای', 'همکار استخدام کن.', 'city', 'کارمند', s.city.staff, 6, 8000000],
    [
      3,
      'leader',
      'رقیب بازار',
      'با احتساب ارزش فروش از گروه البرز جلو بزن.',
      'city',
      'ثروت خالص',
      worth,
      s.city.rival,
      19000000,
    ],
    [
      3,
      'holding',
      'بازار در دست تو',
      'از هلدینگ دریا جلو بزن.',
      'city',
      'ثروت خالص',
      worth,
      s.city.rival * 2,
      32000000,
    ],
    [
      3,
      'builder',
      'یادگار محله',
      'با افتتاح سه بنای عمومی، محله را آباد کن.',
      'city',
      'افتتاح',
      Object.keys(s.city.projects).length,
      3,
      40000000,
    ],
  ]
  return [
    ...main,
    ...side.map(([group, id, name, tip, target, label, count, total, reward]) => ({
      group,
      id,
      name,
      tip,
      target,
      reward,
      claimed: !!s.awards[id],
      ready: !s.awards[id] && count >= total && (group !== 3 || s.goal === 7),
      requirements: [[label, count, total]],
    })),
  ]
}
export const groups = ['شروع مستقل', 'پیشرفت شغلی', 'ثروت و اعتبار', 'پس از تاج']
export const firstOrder = {
  name: 'سفارش اول',
  tip: 'فاکتور را بررسی کن',
  text: 'صندوق‌دار سه بسته چای، هر کدام ۵۰٬۰۰۰ تومان ثبت کرده. رسید درست را برایش بفرست تا دستمزد بگیری.',
}
