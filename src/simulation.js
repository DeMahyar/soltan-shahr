import { jobs, assets, actions, goals, places, meals, stats } from './content.js'
import { events } from './events.js'

export const makeState = (seed = 1) => ({
  version: 1,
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
    s.gold * s.price +
    Object.keys(assets).reduce((n, k) => n + (s.owned[k] ? assets[k].price : 0), 0)
  )
}
// The local fund lends against reputation. A draw never increases net worth.
export const creditLimit = (s) =>
  s.rep >= 40 ? 24000000 : s.rep >= 15 ? 12000000 : s.rep >= 6 ? 4000000 : 0
export function finances(s) {
  const job = occupation(s)
  const rent = s.owned.apartment || s.owned.villa || s.owned.tower ? 0 : 1500000
  const food = meals[s.meal].cost
  const utilities = 800000 - (s.owned.bike ? 300000 : 0) + (s.owned.car ? assets.car.cost : 0)
  const profit = Object.entries(assets).reduce((v, [k, a]) => v + (s.owned[k] ? a.income || 0 : 0), 0)
  const penalties = +(s.energy < 15) + +(s.health < 35) + +(s.joy < 25) + +(s.stress > 80)
  const factor = 100 - penalties * 15
  const wage = Math.round(((job?.salary || 0) * factor) / 100)
  return {
    rent,
    food,
    utilities,
    profit,
    factor,
    wage,
    income: wage + profit,
    cost: rent + food + utilities,
  }
}
export const canHire = (s, j) =>
  !!j && s.skill >= j.skill && s.rep >= j.rep && (!j.item || s.owned[j.item])
export const milestone = (s) => goals[s.goal]?.done(s, netWorth(s)) || false
export function actionEffects(s, key) {
  const e = { ...actions[key].e }
  if (key === 'study' && s.owned.laptop) e.skill *= 2
  if (key === 'extra') e.cash = Math.floor(finances(s).wage / 55)
  if (key === 'order') e.cash = 90000 + s.skill * 12000 + s.rep * 3200
  return e
}
export function actionBlock(s, key) {
  const a = actions[key]
  if (!a) return 'فعالیت نامعتبر'
  if (a.job && !s.job) return 'نیاز به شغل'
  if (a.min > s.skill) return 'مهارت ۱۲ لازم است'
  const e = actionEffects(s, key)
  if (e.cash < 0 && s.cash + e.cash < 0) return 'پول کافی نداری'
  if (e.energy < 0 && s.energy + e.energy < 0) return 'انرژی کم است'
  return ''
}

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
    s.paid++
    record(s, 'واریز حقوق', pay)
  }
  if (dividend) record(s, 'سود کسب‌وکار', dividend)
  record(s, 'هزینه زندگی', -rent)
  const installment = Math.min(s.installment, s.debt)
  s.cash += pay + dividend - rent - installment
  if (installment) {
    record(s, 'قسط صندوق محله', -installment)
    s.debt -= installment
    if (!s.debt) s.installment = 0
  }
  s.account = { wage: 0, profit: 0, cost: 0 }
  feedback.receipt = { pay, rent, dividend, installment, month: s.date.m, year: s.date.y }
  if (s.cash < 0) change(s, { stress: 8, joy: -5 })
  else if (pay) change(s, { joy: 6, rep: 1 })
}
function advance(s, feedback, off = false) {
  const date = s.date,
    n = daysIn(date)
  const f = finances(s),
    j = occupation(s)
  // Daily accrual preserves partial months through job, diet and ownership changes.
  if (!off) s.account.wage += f.wage / n
  s.account.cost += f.cost / n
  s.account.profit += f.profit / n
  const weekend = s.days % 7 === 0 // 1 Farvardin 1404 is Friday
  if (j && !off && !weekend) {
    const strain = Math.max(1, j.energy - (s.owned.car ? 1 : 0)) + (age(s) >= 45 ? 1 : 0)
    change(s, {
      energy: -strain,
      stress: j.stress,
      joy: j.joy,
      skill: s.days % 4 === 0 ? 1 : 0,
      rep: s.days % 9 === 0 ? 1 : 0,
    })
  } else if (!off)
    change(s, { energy: weekend ? 10 : 2, stress: weekend ? -6 : -1, joy: weekend ? 3 : 0 })
  if (s.meal === 0 && date.d % 2 === 0) change(s, { joy: -1 })
  if (s.meal === 1 && date.d % 3 === 0) change(s, { health: 1 })
  if (s.meal === 2) change(s, { health: 1, joy: 1 })
  if (s.energy < 15 || s.stress > 80) change(s, { health: -2, joy: -1 })
  if (s.joy < 25) change(s, { stress: 1 })
  if (s.cash < 0 && date.d % 3 === 0) change(s, { stress: 2 })
  s.days++
  if (s.days % 7 === 0)
    s.price = Math.max(1000000, Math.round((s.price * (0.92 + rng(s) * 0.18)) / 1000) * 1000)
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
    if (s.days >= s.next) newEvent(s)
  }
}

// The only state transition entry point. Returns transient cues separately from saves.
export function dispatch(s, type, id) {
  const fb = { ok: true },
    fail = (reason) => ({ ok: false, reason })
  const cash = s.cash,
    before = milestone(s)
  if (s.event && type !== 'choose') return fail('اول تصمیم بگیر')
  switch (type) {
    case 'speed':
      if (![0, 1, 2, 5].includes(id)) return fail('سرعت نامعتبر')
      s.speed = id
      break
    case 'tick':
      if (!s.speed) return fail('زمان متوقف است')
      advance(s, fb)
      break
    case 'place':
      if (!places[id]) return fail('مکان نامعتبر')
      s.place = id
      break
    case 'custom': {
      const { name, gender, hair, face, shirt } = id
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
      s.job = id
      s.place = 2
      record(s, 'استخدام به عنوان ' + j.name)
      fb.text = s.speed ? 'استخدام شدی!' : 'استخدام شدی! برای شروع، پخش را بزن.'
      break
    }
    case 'quit':
      if (!s.job) return fail('شغلی نداری')
      record(s, 'استعفا از ' + occupation(s).name)
      s.job = null
      s.place = 0
      fb.text = 'استعفا ثبت شد'
      break
    case 'meal':
      if (!meals[id]) return fail('برنامه نامعتبر')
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
      change(s, effects)
      record(s, a.name, effects.cash)
      fb.text = a.name
      fb.effects = effects
      advance(s, fb, a.off)
      break
    }
    case 'buy': {
      const a = assets[id]
      if (!a || s.owned[id] || a.price > s.cash) return fail('خرید ممکن نیست')
      s.owned[id] = true
      s.cash -= a.price
      if (a.effects) change(s, a.effects)
      if (id === 'suit') s.person.shirt = 3
      if (['apartment', 'villa', 'tower'].includes(id)) s.place = 0
      record(s, 'خرید ' + a.name, -a.price)
      fb.text = a.name + ' مبارک!'
      break
    }
    case 'sell': {
      const a = assets[id]
      if (!a || !s.owned[id] || occupation(s)?.item === id) return fail('این وسیله ابزار کارت است')
      delete s.owned[id]
      if (id === 'suit' && s.person.shirt === 3) s.person.shirt = 0
      if (a.effects?.rep) change(s, { rep: -a.effects.rep })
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
      record(s, 'وام صندوق محله', amount)
      fb.text = 'وام به حسابت واریز شد'
      break
    }
    case 'repay': {
      if (!s.debt || s.cash < s.debt) return fail('موجودی تسویه کافی نیست')
      record(s, 'تسویه صندوق محله', -s.debt)
      s.cash -= s.debt
      s.debt = s.installment = 0
      fb.text = 'وام تسویه شد'
      break
    }
    case 'gold': {
      if (![1, -1].includes(id) || (id === 1 && s.cash < s.price) || (id === -1 && !s.gold))
        return fail('موجودی کافی نیست')
      s.gold += id
      s.cash -= s.price * id
      fb.text = id > 0 ? 'خرید طلا' : 'فروش طلا'
      record(s, fb.text, -s.price * id)
      break
    }
    case 'bonus': {
      if (s.days < s.bonusAt) return fail('هنوز وقت جایزه نشده')
      const bonus = 250000 + Math.min(s.paid, 12) * 50000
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
      const c = ev?.choices[id]
      if (!c || (c.e.cash < 0 && s.cash + c.e.cash < 0)) return fail('پول کافی نداری')
      change(s, c.e)
      record(s, ev.name + ' • ' + c.text, c.e.cash)
      s.event = null
      fb.text = c.text
      fb.effects = c.e
      break
    }
    case 'sound':
      s.muted = !s.muted
      break
    case 'motion':
      s.quiet = !s.quiet
      break
    default:
      return fail('فرمان نامعتبر')
  }
  fb.amount = s.cash - cash
  fb.ready = !before && !!milestone(s)
  return fb
}
