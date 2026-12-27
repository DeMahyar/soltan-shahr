export const projects = {
  park: {
    name: 'پارک محله',
    cost: 85000000,
    rep: 5,
    points: 12,
    tip: 'پیاده‌روی در مسیر سبز ۵ شادی اضافه دارد.',
  },
  school: {
    name: 'هنرستان محله',
    cost: 165000000,
    rep: 8,
    points: 20,
    tip: 'تمرین خانگی یک مهارت بیشتر می‌دهد.',
  },
  hospital: {
    name: 'بیمارستان شهر',
    cost: 320000000,
    rep: 12,
    points: 35,
    tip: 'درمان اورژانسی و مراجعه به درمانگاه ارزان‌تر می‌شود.',
  },
}
export const cityWorth = (c) =>
  c.shares * Math.floor(c.quote * 0.97) + c.homes * 96000000 + c.branches * 64000000
export function business(s) {
  const c = s.city
  const trade = Math.round(
    ((c.branches * 5700000 + c.staff * 1250000) * (1 + c.brand * 0.1) * c.market) / 100,
  )
  const dividends = Math.round(c.shares * c.quote * 0.009)
  const leases =
    c.homes * 3900000 +
    Math.max(0, +!!s.owned.villa + +!!s.owned.tower + +!!s.owned.apartment - 1) * 2750000
  const stores = Object.entries({ store: 15400000, stand: 2400000 }).reduce(
    (n, [k, v]) => n + (s.owned[k] ? v : 0),
    0,
  )
  const base = stores + leases + trade + dividends
  return {
    trade,
    leases,
    dividends,
    profit: Math.round(base * (s.job === 'clerk' ? 1.08 : 1)),
    payroll: c.staff * 750000,
  }
}
export const sources = (s) =>
  [s.job, s.owned.stand, s.owned.store, s.city.branches, s.city.shares, s.city.homes].filter(Boolean)
    .length
export function options(s) {
  const c = s.city
  return {
    branch: {
      name: c.branches ? 'افتتاح شعبه' : 'تأسیس شرکت',
      cost: 80000000,
      tip: 'ماهانه ۵٬۷۰۰٬۰۰۰ تومان پایه و چهار جای کار',
      need:
        c.branches >= 5
          ? 'سقف پنج شعبه'
          : !s.owned.stand && !s.owned.store
            ? 'ابتدا یک کسب‌وکار بخر'
            : s.skill < 35
              ? 'مهارت ۳۵'
              : '',
    },
    transfer: {
      name: 'واگذاری شعبه',
      cost: -64000000,
      tip: '۸۰٪ قیمت خرید. همکاران مازاد به مالک تازه منتقل می‌شوند.',
      need: c.branches ? '' : 'شعبه نداری',
    },
    hire: {
      name: 'استخدام همکار',
      cost: 4200000,
      tip: 'ماهانه ۱٬۲۵۰٬۰۰۰ فروش پایه و ۷۵۰٬۰۰۰ تومان دستمزد',
      need: c.staff >= 4 * c.branches ? 'شعبهٔ جدید لازم است' : '',
    },
    brand: {
      name: 'توسعه برند شخصی',
      cost: (1 + c.brand) * 12000000,
      tip: '۱۰٪ فروش پایهٔ بیشتر و ۳ نفوذ',
      need: c.brand >= 5 ? 'برند ملی' : c.staff <= c.brand ? 'همکار بیشتری استخدام کن' : '',
    },
    shares: {
      name: 'یک سهم از بازار شهر',
      cost: c.quote,
      tip: 'سود ماهانه ۰٫۹٪ ارزش روز، همراه با ریسک افت قیمت',
      need: c.shares >= 100 ? 'سقف سهام' : '',
    },
    sell: {
      name: 'فروش یک سهم',
      cost: -Math.floor(c.quote * 0.97),
      tip: 'کارمزد فروش ۳٪',
      need: c.shares ? '' : 'هنوز سهام نداری',
    },
    home: {
      name: 'خرید ملک اجاره‌ای',
      cost: 120000000,
      tip: 'اجارهٔ ماهانه ۳٬۹۰۰٬۰۰۰ تومان',
      need: c.homes >= 10 ? 'سقف ده ملک' : '',
    },
    dispose: {
      name: 'فروش یک ملک',
      cost: -96000000,
      tip: 'ارزش فروش ۸۰٪ خرید',
      need: c.homes ? '' : 'ملک اجاره‌ای نداری',
    },
    ...Object.fromEntries(
      Object.entries(projects).map(([k, v]) => [
        k,
        {
          ...v,
          need: c.projects[k]
            ? 'افتتاح شد'
            : s.goal < 7
              ? 'عنوان سلطان شهر لازم است'
              : s.rep < v.rep
                ? 'اعتبار کم است'
                : '',
        },
      ]),
    ),
  }
}
export function invest(s, k) {
  const all = options(s),
    a = all[k],
    c = s.city
  if (typeof k !== 'string' || !Object.hasOwn(all, k) || a.need || (a.cost > 0 && s.cash < a.cost))
    return null
  if (a.rep) {
    s.rep -= a.rep
    c.projects[k] = true
    c.influence = Math.min(100, c.influence + a.points)
  } else {
    c[
      {
        branch: 'branches',
        transfer: 'branches',
        hire: 'staff',
        brand: 'brand',
        shares: 'shares',
        sell: 'shares',
        home: 'homes',
        dispose: 'homes',
      }[k]
    ] += a.cost > 0 ? 1 : -1
    if (k === 'transfer') c.staff = Math.min(c.staff, c.branches * 4)
    if (k === 'brand') c.influence = Math.min(100, c.influence + 3)
  }
  s.cash -= a.cost
  return a
}
export function market(s, u) {
  const c = s.city
  c.market = Math.round(70 + u * 60)
  c.quote = Math.max(100000, Math.min(50000000, Math.round(c.quote * (0.82 + 0.36 * u))))
  c.rival = Math.min(8e12, c.rival + Math.round(6000000 + u * 17000000))
  if (s.goal === 7 && c.staff > 0) c.influence = Math.min(100, c.influence + 1)
}
