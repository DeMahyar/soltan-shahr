import { jobs, assets, actions, goals, places, meals, stats } from './content.js'
import { events } from './events.js'

import { contractBlock, progress, deliver } from './contracts.js'
import { route } from './path.js'
import { business, market, invest, cityWorth } from './city.js'
import {
  preview,
  blocked,
  jobStrain,
  creditLimit,
  collect,
  closeLoan,
  care,
  attendance,
  monthId,
  bonusValue,
  effectCap,
  properKey,
  goldFactor,
  resale,
  goldBid,
  grant,
} from './economy.js'
export { creditLimit }
export const makeState = (seed = 1) => ({
  version: 3,
  tutorial: -1,
  guided: false,
  intro: false,
  tips: {},
  volumes: { voice: 80, fx: 65, ambience: 24 },
  low: false,
  record: {
    bonusWork: 0,
    promotions: 0,
    rents: 0,
    work: 0,
    good: 0,
    defaults: 0,
    paidDays: 0,
    peakJob: 0,
    bad: 0,
  },
  due: 0,
  cooldown: 0,
  hospital: 0,
  absences: 0,
  jobDay: -1,
  last: '',
  streak: 0,
  week: { order: 0, extra: 0, help: 0, visit: 0, call: 0, odd: 0 },
  contract: { key: '', count: 0, completed: 0, missed: 0 },
  memory: {},
  grants: {},
  awards: {},
  city: {
    staff: 0,
    brand: 0,
    branches: 0,
    homes: 0,
    shares: 0,
    quote: 5000000,
    influence: 0,
    projects: {},
    market: 100,
    rival: 420000000,
  },
  person: { name: 'امیر', gender: 0, hair: 0, face: 0, shirt: 0 },
  date: { y: 1404, m: 1, d: 1 },
  days: 0,
  speed: 0,
  place: 1,
  cash: 1500000,
  health: 90,
  energy: 85,
  joy: 75,
  stress: 15,
  skill: 0,
  rep: 2,
  job: null,
  meal: 1,
  paid: 0,
  goal: 0,
  owned: {},
  gold: 0,
  price: 2000000,
  account: { wage: 0, profit: 0, cost: 0 },
  journal: [],
  debt: 0,
  installment: 0,
  bonusAt: 0,
  seed: seed >>> 0,
  next: 6,
  event: null,
  recent: [],
  muted: false,
  quiet: false,
})
export const age = (s) => s.date.y - 1386
export const occupation = (s) => jobs.find((j) => j.id === s.job)
export const level = (s) => 1 + Math.floor((s.skill + s.rep + s.paid * 2) / 12)
const persian = new Intl.DateTimeFormat('en-US-u-ca-persian', {
  day: 'numeric',
  month: 'numeric',
  timeZone: 'UTC',
})
export function daysIn({ y, m }) {
  if (m < 12) return m < 7 ? 31 : 30
  // Persian Esfand 30 can fall on March 19 or 20 depending on Gregorian year.
  const day = Date.UTC(y + 622, 2, 20)
  return [0, -86400000].some((delta) => persian.format(day + delta) === '12/30') ? 30 : 29
}
export function netWorth(s) {
  return (
    s.cash -
    s.debt +
    s.gold * goldBid(s) +
    cityWorth(s.city) +
    Object.keys(assets).reduce((n, k) => n + (s.owned[k] ? resale(assets[k]) : 0), 0)
  )
}
export function finances(s) {
  const job = occupation(s)
  const rent = s.owned.apartment || s.owned.villa || s.owned.tower ? 0 : 1500000
  const food = meals[s.meal].cost
  const utilities = 800000 - (s.owned.bike ? 300000 : 0) + (s.owned.car ? assets.car.cost : 0)
  const { profit, payroll } = business(s)
  const penalties = +(s.energy < 15) + +(s.health < 35) + +(s.joy < 25) + +(s.stress > 80)
  const factor = s.hospital || !s.health ? 0 : 100 - penalties * 15
  const wage = Math.round(((job?.salary || 0) * factor) / 100)
  return {
    rent,
    food,
    utilities,
    profit,
    factor,
    wage,
    income: wage + profit,
    payroll,
    cost: rent + food + utilities + payroll,
  }
}
export const canHire = (s, j) =>
  !!j &&
  !s.hospital &&
  (s.jobDay !== s.days || j.id === s.job) &&
  s.skill >= j.skill &&
  s.rep >= j.rep &&
  (!j.item || s.owned[j.item])
export const milestone = (s) => goals[s.goal]?.done(s, netWorth(s)) || false
export const actionEffects = (s, k) => preview(s, k, finances(s))
export const actionBlock = (s, k) => blocked(s, k, actionEffects(s, k))
export function storyEffects(s, c) {
  const e = { ...c.e }
  for (const k of ['skill', 'rep'])
    if (e[k] > 0 && !(e.cash < 0)) {
      e[k] = e.energy < 0 && s[k] < 15 && !Object.hasOwn(s.memory, s.event) ? 1 : 0
    }
  return effectCap(s, e)
}
export const availableChoice = (s, c) =>
  !!c && !(c.e.cash < 0 && s.cash + c.e.cash < 0) && !(c.e.energy < 0 && s.energy + c.e.energy < 0)

function rng(s) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0
  return s.seed / 4294967296
}
function change(s, effects) {
  for (const [key, n] of Object.entries(effects)) {
    if (key === 'cash') s.cash += n
    else if (key in stats) s[key] = Math.max(0, Math.min(100, s[key] + n))
  }
}
function record(s, text, cash = 0) {
  s.journal.unshift({ date: { ...s.date }, text, cash })
  s.journal.length = Math.min(48, s.journal.length)
}
function newEvent(s) {
  const options = events.filter((e) => !s.recent.includes(e.id) && e.when(s))
  if (!options.length) return
  s.event = options[Math.floor(rng(s) * options.length)].id
  s.recent = [s.event, ...s.recent.slice(0, 6)]
  s.next = s.days + 10 + Math.floor(rng(s) * 7)
}
function settle(s, feedback) {
  const { wage, profit, cost } = s.account
  const pay = Math.round(wage),
    rent = Math.round(cost),
    dividend = Math.round(profit)
  if (pay) {
    if (s.record.paidDays >= 15) s.paid++
    record(s, 'واریز حقوق', pay)
  }
  if (dividend) record(s, 'سود کسب‌وکار', dividend)
  record(s, 'هزینه زندگی', -rent)
  s.cash += pay + dividend - rent
  deliver(s, feedback, record)
  if (s.cash >= 0 && rent > 0) s.record.rents++
  s.record.paidDays = 0
  const installment = collect(s, feedback, record)
  market(s, rng(s))
  s.account = { wage: 0, profit: 0, cost: 0 }
  feedback.receipt = {
    contract: feedback.contract,
    pay,
    rent,
    dividend,
    installment,
    month: s.date.m,
    year: s.date.y,
  }
  if (s.cash < 0) {
    change(s, { stress: 8, joy: -5, rep: -3 })
    if (s.cash < -6000000) feedback.crisis = 'حساب منفی است. از بخش گوشی طرح بازگشت را ببین.'
  } else if (pay) change(s, { joy: 6, rep: 1 })
}
function advance(s, feedback, off = false) {
  const date = s.date,
    n = daysIn(date)
  care(s, feedback, record)
  const f = finances(s),
    j = occupation(s),
    weekend = s.days % 7 === 0
  const worked = attendance(s, j, off, weekend, feedback, record)
  if (worked) s.account.wage += f.wage / n
  s.account.cost += f.cost / n
  s.account.profit += f.profit / n
  if (s.hospital) {
    s.hospital--
    change(s, { health: 12, stress: -15, energy: 15 })
  } else if (worked && !weekend) {
    change(s, {
      energy: -jobStrain(s, j),
      stress: j.stress,
      joy: j.joy,
      skill: s.record.work % 8 === 0 && s.skill < j.skill + 12 ? 1 : 0,
      rep: s.record.work % 13 === 0 && s.rep < j.rep + 10 ? 1 : 0,
    })
  } else if (!off)
    change(s, {
      energy: weekend ? 10 : j ? 0 : 2,
      stress: weekend ? -6 : j ? 0 : -1,
      joy: weekend ? 3 : 0,
    })
  if (s.owned.villa) change(s, { stress: -2 })
  if (s.owned.tower) change(s, { joy: 1 })
  if (s.meal === 0 && date.d % 2 === 0) change(s, { joy: -2, energy: -1 })
  if (s.meal === 1 && date.d % 3 === 0) change(s, { health: 1 })
  if (s.meal === 2) change(s, { health: 1, joy: 1, energy: 2 })
  if (s.energy < 15 || s.stress > 80) change(s, { health: -2, joy: -1 })
  if (s.joy < 25) change(s, { stress: 1 })
  if (s.cash < 0 && date.d % 3 === 0) change(s, { stress: 2 })
  care(s, feedback, record)
  progress(s, worked, weekend)
  s.days++
  if (s.days % 7 === 0) {
    for (const k in s.week) s.week[k] = 0
    s.price = Math.max(10000, Math.min(500000000, Math.round(s.price * goldFactor(rng(s)))))
  }
  if (date.d === n) {
    settle(s, feedback)
    date.d = 1
    if (++date.m > 12) {
      date.m = 1
      date.y++
      feedback.birthday = true
      record(s, 'تولد و آغاز سال تازه')
    }
    if (s.days >= s.next) s.next = s.days + 1
  } else {
    date.d++
    if (!s.hospital && s.days >= s.next) newEvent(s)
  }
}

// The only state transition entry point. Returns transient cues separately from saves.
export function dispatch(s, type, id) {
  const oldLevel = level(s),
    optionsBefore = jobs.filter(
      (j) => s.skill >= j.skill && s.rep >= j.rep && (!j.item || s.owned[j.item]),
    )
  const fb = { ok: true },
    fail = (reason) => ({ ok: false, reason })
  const cash = s.cash,
    before = milestone(s)
  if (s.event && !['sound', 'volume', 'quality', 'motion', 'bonus', 'claim', 'choose'].includes(type))
    return fail('اول تصمیم بگیر')
  switch (type) {
    case 'speed':
      if (![0, 1, 2, 5].includes(id)) return fail('سرعت نامعتبر')
      s.speed = id
      break
    case 'tick':
      if (!s.speed) return fail('زمان متوقف است')
      s.last = ''
      s.streak = 0
      advance(s, fb)
      break
    case 'place':
      if (
        !Number.isInteger(id) ||
        !places[id] ||
        (id === 2 && !s.job) ||
        (places[id].project && !s.city.projects[places[id].id])
      )
        return fail('مکان نامعتبر')
      s.place = id
      break
    case 'custom': {
      const { name, gender, hair, face, shirt } = id || {}
      const valid = (n, max) => Number.isInteger(n) && n >= 0 && n <= max
      if (
        typeof name !== 'string' ||
        !name.trim() ||
        name.trim().length > 16 ||
        !valid(gender, 1) ||
        !valid(hair, 2) ||
        !valid(face, 2) ||
        !valid(shirt, s.owned.suit ? 3 : 2)
      )
        return fail('نام یا ظاهر را بررسی کن')
      s.person = { name: name.trim(), gender, hair, face, shirt }
      fb.text = s.job ? 'ظاهر ذخیره شد' : 'حالا از شغل و مهارت یک کار انتخاب کن.'
      break
    }
    case 'hire': {
      const j = jobs.find((x) => x.id === id)
      if (!canHire(s, j) || s.job === id) return fail('شرایط استخدام را نداری')
      const rank = jobs.indexOf(j) + 1
      if (s.record.peakJob && rank > s.record.peakJob) {
        s.record.promotions++
        fb.promotion = true
      }
      s.record.peakJob = Math.max(rank, s.record.peakJob)
      s.jobDay = s.days
      s.absences = 0
      s.job = id
      s.place = 2
      record(s, 'استخدام به عنوان ' + j.name)
      fb.text = s.speed ? 'استخدام شدی!' : 'استخدام شدی! برای شروع، پخش را بزن.'
      break
    }
    case 'quit':
      if (!s.job || s.jobDay === s.days) return fail('تا فردا برای تغییر شغل صبر کن')
      s.jobDay = s.days
      s.absences = 0
      record(s, 'استعفا از ' + occupation(s).name)
      s.job = null
      s.place = 0
      fb.text = 'استعفا ثبت شد'
      break
    case 'meal':
      if (!Number.isInteger(id) || !meals[id]) return fail('برنامه نامعتبر')
      s.meal = id
      fb.text = 'برنامه خوراک تغییر کرد'
      break
    case 'act': {
      const reason = actionBlock(s, id)
      if (reason) return fail(reason)
      const a = actions[id],
        effects = actionEffects(s, id)
      const place = places.findIndex((p) => p.actions.includes(id))
      if (
        !['help', 'order', 'call', 'course', 'college'].includes(id) &&
        place >= 0 &&
        !places[s.place].actions.includes(id)
      )
        s.place = place
      s.streak = s.last === id ? s.streak + 1 : 1
      s.last = id
      if (Object.hasOwn(s.week, id)) s.week[id]++
      care(s, fb, record)
      change(s, effects)
      record(s, a.name, effects.cash)
      fb.text = a.name
      fb.effects = effects
      advance(s, fb, a.off)
      break
    }
    case 'buy': {
      const a = assets[id]
      if (!properKey(assets, id) || !a || s.owned[id] || a.price > s.cash) return fail('خرید ممکن نیست')
      s.owned[id] = true
      s.cash -= a.price
      if (a.effects) {
        s.grants[id] = grant(s, a)
        change(s, a.effects)
      }
      if (id === 'suit') s.person.shirt = 3
      if (['apartment', 'villa', 'tower'].includes(id)) s.place = 0
      record(s, 'خرید ' + a.name, -a.price)
      fb.text = a.name + ' مبارک!'
      break
    }
    case 'sell': {
      const a = assets[id]
      if (!properKey(assets, id) || !a || s.owned[id] !== true || occupation(s)?.item === id)
        return fail('این وسیله ابزار کارت است')
      delete s.owned[id]
      if (id === 'suit' && s.person.shirt === 3) s.person.shirt = 0
      if (s.grants[id]) change(s, { rep: -s.grants[id] })
      delete s.grants[id]
      const sale = Math.round(a.price * 0.8)
      s.cash += sale
      record(s, 'فروش ' + a.name, sale)
      fb.text = 'فروخته شد'
      break
    }
    case 'borrow': {
      const amount = creditLimit(s)
      if (!amount || s.debt) return fail('شرایط وام را نداری')
      s.cash += amount
      s.debt = amount
      s.installment = amount / 4
      s.due = monthId(s) + 1
      record(s, 'وام صندوق محله', amount)
      fb.text = 'وام به حسابت واریز شد'
      break
    }
    case 'repay': {
      if (!s.debt || s.cash < s.debt) return fail('موجودی تسویه کافی نیست')
      record(s, 'تسویه صندوق محله', -s.debt)
      s.cash -= s.debt
      s.debt = 0
      closeLoan(s)
      fb.text = 'وام تسویه شد'
      break
    }
    case 'gold': {
      if (
        ![1, -1, 10, -10, 'max', 'all'].includes(id) ||
        !Number.isSafeInteger(s.gold) ||
        s.gold < 0 ||
        !Number.isSafeInteger(s.price) ||
        s.price < 10000 ||
        s.price > 5e8
      )
        return fail('مقدار نامعتبر')
      const q =
        id === 'max'
          ? Math.min(10000 - s.gold, Math.floor(s.cash / s.price))
          : id === 'all'
            ? -s.gold
            : id
      const cost = q * (q > 0 ? s.price : goldBid(s))
      if (
        !q ||
        (id === 'max' && q < 0) ||
        s.gold + q < 0 ||
        s.gold + q > 10000 ||
        (q > 0 && cost > s.cash)
      )
        return fail('موجودی کافی نیست')
      s.gold += q
      s.cash -= cost
      fb.text = q > 0 ? 'خرید طلا' : 'فروش طلا'
      record(s, fb.text, -cost)
      break
    }
    case 'bonus': {
      if (s.days < s.bonusAt) return fail('هنوز وقت جایزه نشده')
      if (s.bonusAt && s.record.work < 4 + (s.record.bonusWork || 0))
        return fail('چهار نوبت کار تازه لازم است')
      s.record.bonusWork = s.record.work
      const bonus = bonusValue(s)
      s.bonusAt = s.days + 7
      s.cash += bonus
      change(s, { joy: 5 })
      record(s, 'هدیه هفتگی', bonus)
      fb.text = 'هدیه هفتگی'
      break
    }
    case 'claim': {
      if (!milestone(s) || s.goal !== id) return fail('هدف کامل نشده')
      const g = goals[s.goal++]
      s.cash += g.reward
      record(s, 'پاداش ' + g.name, g.reward)
      fb.text = 'پاداش ' + g.name
      break
    }
    case 'choose': {
      const ev = events.find((e) => e.id === s.event)
      const c = Number.isInteger(id) && ev?.choices[id]
      if (!availableChoice(s, c)) return fail('پول یا انرژی کافی نداری')
      fb.effects = storyEffects(s, c)
      change(s, fb.effects)
      s.memory[s.event] = id
      record(s, ev.name + ' • ' + c.text, c.e.cash)
      s.event = null
      fb.text = c.text
      if (s.city.staff && ev.id === 'rivals' && id === 2) s.city.staff--
      if (ev.id === 'stocks' && !id) s.city.influence = Math.min(100, s.city.influence + 2)
      fb.choice = true
      break
    }
    case 'award': {
      const a = route(s, netWorth(s)).find((m) => m.id === id && typeof id === 'string' && m.ready)
      if (!a) return fail('هنوز هدف کامل نشده')
      s.awards[id] = true
      s.cash += a.reward
      fb.text = 'پاداش ' + a.name
      record(s, fb.text, a.reward)
      break
    }
    case 'sort':
      if (s.intro || !s.job || !['coat', 'fund'].includes(id)) return fail('این سفارش قبلاً انجام شده')
      s.intro = true
      s.skill = Math.min(100, s.skill + 1)
      s.place = 1
      s.cash += 350000
      record(s, 'دستمزد اولین سفارش', 350000)
      if (id === 'coat') {
        s.person.shirt = 1
        change(s, { rep: 2 })
        fb.text = 'کت جین را با بن پوشاک گرفتی. ۲ اعتبار بیشتر!'
      } else {
        s.cash += 250000
        record(s, 'بن نقدی صندوق', 250000)
        fb.text = 'بن نقدی را برای اجاره کنار گذاشتی.'
      }
      break
    case 'contract': {
      const reason = contractBlock(s, id, daysIn(s.date) - s.date.d + 1)
      if (reason) return fail(reason)
      s.contract.key = id
      fb.text = 'قرارداد ثبت شد. تا پایان ماه فرصت داری.'
      record(s, fb.text)
      break
    }
    case 'city': {
      const a = invest(s, id)
      if (!a) return fail('شرایط این تصمیم را نداری')
      if (a.rep) {
        s.place = places.findIndex((p) => p.id === id)
        fb.opened = true
      }
      record(s, a.name, -a.cost)
      fb.text = a.name
      break
    }
    case 'restart': {
      if (
        s.cash >= -6000000 ||
        s.job ||
        netWorth(s) > 0 ||
        s.gold ||
        Object.keys(s.owned).length ||
        cityWorth(s.city)
      )
        return fail('ابتدا از کار و دارایی‌هایت کمک بگیر')
      s.cash = 0
      s.rep = 0
      s.cooldown = s.days + 60
      s.stress = 35
      s.energy = 60
      fb.text = 'با حمایت محله از صفر شروع کردی. بدهی صندوق باقی است.'
      record(s, fb.text, -cash)
      break
    }
    case 'quality':
      s.low = !s.low
      break
    case 'volume':
      if (
        !id ||
        !properKey(s.volumes, id.key) ||
        !Number.isInteger(id.value) ||
        id.value < 0 ||
        id.value > 100
      )
        return fail('صدای نامعتبر')
      s.volumes[id.key] = id.value
      break
    case 'sound':
      s.muted = !s.muted
      break
    case 'motion':
      s.quiet = !s.quiet
      break
    default:
      return fail('فرمان نامعتبر')
  }
  if (level(s) > oldLevel) fb.level = level(s)
  const unlocked = jobs.find(
    (j) =>
      !optionsBefore.includes(j) && s.skill >= j.skill && s.rep >= j.rep && (!j.item || s.owned[j.item]),
  )
  if (unlocked) fb.unlocked = unlocked.name
  fb.amount = s.cash - cash
  fb.ready = (!before || type === 'claim') && !!milestone(s)
  return fb
}
