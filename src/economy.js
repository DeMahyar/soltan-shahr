import { actions, assets, jobs } from './content.js'

export const resale = (a) => Math.round(a.price * 0.8)
export const goldBid = (s) => Math.floor(s.price * 0.98)
export const goldFactor = (u) => 1 + (u - 0.5) * 0.18
export const monthId = (s) => (s.date.y - 1404) * 12 + s.date.m
export const grant = (s, a) => Math.min(a.effects?.rep || 0, 100 - s.rep)
export const creditLimit = (s) =>
  s.debt || s.cash < 0 || s.days < s.cooldown
    ? 0
    : Math.min(
        s.record.defaults > s.record.good ? 4000000 : 24000000,
        s.rep >= 40 ? 24000000 : s.rep >= 15 ? 12000000 : s.rep >= 6 ? 4000000 : 0,
      )
export function closeLoan(s) {
  s.installment = 0
  s.due = 0
  s.cooldown = Math.max(s.cooldown, s.days + (s.record.bad ? 60 : 14))
  s.record.bad = 0
}
export function collect(s, fb, log) {
  if (!s.debt || monthId(s) < s.due) return 0
  s.due = monthId(s) + 1
  const due = s.installment
  if (s.cash < due) {
    s.record.defaults++
    s.record.bad++
    s.rep = Math.max(0, s.rep - 6)
    s.cooldown = s.days + 60
    fb.crisis = 'قسط عقب افتاد. ۶ اعتبار از دست دادی و وام بعدی محدود شد.'
    log(s, fb.crisis)
    return 0
  }
  s.cash -= due
  s.debt -= due
  s.record.good++
  log(s, 'پرداخت قسط صندوق محله', -due)
  if (!s.debt) closeLoan(s)
  return due
}
export const jobStrain = (s, j) =>
  Math.max(1, j.energy + Math.max(0, j.hours - 8) - (s.owned.car ? 1 : 0)) + (s.date.y >= 1431 ? 1 : 0)
export const bonusValue = (s) => 150000 + Math.min(s.paid, 8) * 25000
export const properKey = (obj, id) => typeof id === 'string' && Object.hasOwn(obj, id)
export const effectCap = (s, e) =>
  Object.fromEntries(
    Object.entries(e).map(([k, n]) => [k, k === 'cash' ? n : Math.max(-s[k], Math.min(100 - s[k], n))]),
  )
export function preview(s, key, f) {
  if (!properKey(actions, key)) return {}
  const e = { ...actions[key].e }
  const j = jobs.find((j) => j.id === s.job)
  const repeat = s.last === key ? s.streak : 0
  if (key === 'study' && s.owned.laptop) e.skill *= 2
  if (key === 'extra') e.cash = Math.floor(f.wage / 75)
  if (key === 'order') {
    const tools = s.owned.laptop ? 1 : 0.64,
      availability = j ? (13 - j.hours) / 6 : 1
    const gear = s.owned.phone ? 1.18 : 1
    e.cash = Math.floor(
      ((180000 + s.skill * 5400 + s.rep * 1000) * tools * availability * gear * f.factor) / 100,
    )
    e.skill = s.skill < 40 ? 1 : 0
  }
  if (key === 'call') e.rep = 0
  if (key === 'odd') e.rep = s.week.odd === 0 && s.rep < 15 ? 1 : 0
  if (key === 'help' || key === 'visit') e.rep = Math.max(0, 2 - s.week.help - s.week.visit)
  if (key === 'apprentice') e.rep = s.rep < 20 && s.days % 4 === 0 ? 1 : 0
  if (key === 'apprentice' && s.place === 2) e.energy += 2
  if (key === 'odd' && s.place === 6) e.cash += 45000
  if (key === 'bread' && s.place === 3) e.cash += 15000
  if (key === 'help' && s.place === 8) e.energy += 3
  if (key === 'tea' && s.job === 'barista') e.cash = 0
  if (key === 'course') e.skill = 4
  if (key === 'college') {
    e.skill = 6
    e.rep = 2
  }
  if (key === 'doctor' && s.city.projects.hospital) e.cash = -100000
  if (key === 'study' && s.city.projects.school) e.skill++
  if (key === 'walk' && s.city.projects.park) e.joy += 5
  if (repeat > 0) {
    const ratio = Math.max(0.25, 1 / (1 + repeat))
    for (const k of ['rep', 'skill', 'joy', 'health', 'energy', 'cash'])
      if (e[k] > 0) e[k] = Math.floor(e[k] * ratio)
    if (e.stress < 0) e.stress = Math.ceil(e.stress * ratio)
  }
  if (key === 'study' || key === 'apprentice') e.skill = Math.max(1, e.skill)
  if (e.skill > 0 && s.skill >= 35 && ['study', 'apprentice', 'course'].includes(key))
    e.skill = Math.max(1, Math.floor(e.skill * 0.6))
  return effectCap(s, e)
}
export function blocked(s, key, e) {
  const a = actions[key]
  if (!properKey(actions, key)) return 'فعالیت نامعتبر'
  if (s.hospital && key !== 'rest') return 'دورهٔ نقاهت را با استراحت بگذران'
  if (a.job && !s.job) return 'نیاز به شغل'
  if (a.min > s.skill) return 'مهارت ۱۲ لازم است'
  if (key === 'order' && s.week.order >= (s.owned.phone ? 3 : 2)) return 'سفارش تازه از جمعه'
  if (key === 'extra' && s.week.extra >= 2) return 'سقف دو اضافه‌کاری تا جمعه'
  if (e.cash < 0 && s.cash + e.cash < 0) return 'پول کافی نداری'
  if (
    a.e.energy < 0 &&
    s.energy +
      a.e.energy +
      (key === 'help' && s.place === 8 ? 3 : key === 'apprentice' && s.place === 2 ? 2 : 0) <
      0
  )
    return 'انرژی کم است'
  if (key === 'doctor' && s.health === 100) return 'سلامت کامل است'
  if (['college', 'course', 'apprentice', 'study'].includes(key) && !e.skill && !e.rep)
    return 'دورهٔ مفید دیگری انتخاب کن'
  if (e.cash < 0 && !Object.entries(e).some(([k, v]) => (k === 'stress' ? v < 0 : v > 0)))
    return 'فعلاً نیازی نداری'
  return ''
}

export function care(s, fb, log) {
  if (s.health > 0 || s.hospital) return
  const cost = s.city.projects.hospital ? 240000 : 1200000
  s.hospital = 3
  s.cash -= cost
  s.health = 30
  s.energy = 20
  s.stress = Math.min(75, s.stress)
  s.absences = s.job ? Math.max(s.absences, 3) : 0
  fb.crisis = 'بستری شدی. سه روز نقاهت و هزینهٔ درمان در دفترت ثبت شد.'
  log(s, 'درمان اورژانسی', -cost)
}
export function attendance(s, j, off, weekend, fb, log) {
  const absent = off || s.hospital > 0 || s.energy === 0 || s.health < 10 || s.stress === 100
  if (!j) return false
  if (!weekend) {
    if (absent) {
      s.absences++
      if (s.absences === 3 || s.absences === 5) {
        fb.crisis = 'اخطار کاری گرفتی. پیش از ششمین غیبت به کار برگرد.'
        log(s, fb.crisis)
      }
      if (s.absences >= 6) {
        log(s, 'پایان قرارداد ' + j.name + ' به دلیل غیبت')
        s.job = null
        s.jobDay = s.days
        s.place = 0
        s.rep = Math.max(0, s.rep - 4)
        s.absences = 0
        fb.fired = true
        fb.crisis = 'قراردادت فسخ شد. استراحت کن و دوباره به کاریابی سر بزن.'
      }
    } else {
      s.absences = Math.max(0, s.absences - 2)
      s.record.work++
    }
  }
  if (!absent) s.record.paidDays++
  return !absent
}
