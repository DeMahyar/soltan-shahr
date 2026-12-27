// The board is optional and rolls over on the Jalali monthly settlement.
// Only distinct calendar days can count. A day spent on leave is not a shift.
export const contracts = {
  supply: {
    name: 'اسباب‌کشی کتابخانه',
    text: 'باربری در محله یا تعمیرگاه',
    kind: 'odd',
    days: 3,
    bonus: 650000,
    rep: 3,
    gate: () => '',
  },
  shift: {
    name: 'شیفت‌های طلایی',
    text: 'روز کاری با انرژی حداقل ۳۰ در پایان شیفت',
    kind: 'shift',
    days: 6,
    bonus: 1250000,
    rep: 4,
    gate: (s) => (s.job ? '' : 'شغل ثابت لازم است'),
  },
  school: {
    name: 'آموزش هم‌محله‌ای‌ها',
    text: 'تمرین خانگی یا شرکت در کارگاه',
    kind: 'study',
    days: 4,
    bonus: 950000,
    rep: 5,
    gate: (s) => (s.skill >= 12 ? '' : 'مهارت ۱۲ لازم است'),
  },
  pitch: {
    name: 'پشتیبانی فروشگاه‌ها',
    text: 'تحویل پروژهٔ آزاد',
    kind: 'order',
    days: 4,
    bonus: 2700000,
    rep: 4,
    gate: (s) => (s.owned.phone && s.owned.laptop ? '' : 'گوشی و لپ‌تاپ لازم است'),
  },
  tender: {
    name: 'مناقصهٔ شهرداری',
    text: 'تحویل پروژه با تیم سه‌نفره',
    kind: 'order',
    days: 6,
    bonus: 12500000,
    rep: 7,
    gate: (s) => (s.city.staff >= 3 && s.city.influence >= 10 ? '' : '۳ همکار و ۱۰ نفوذ لازم است'),
  },
}
export function contractBlock(s, id, daysLeft) {
  if (typeof id !== 'string' || !Object.hasOwn(contracts, id)) return 'پیشنهاد نامعتبر'
  const c = contracts[id]
  if (s.contract.key) return 'این ماه قرارداد داری'
  if (c.days > daysLeft) return 'فرصت کافی تا تسویه نیست'
  return c.gate(s)
}
export function progress(s, worked, weekend) {
  const c = contracts[s.contract.key]
  if (!c || s.contract.count >= c.days || s.hospital || c.gate(s)) return
  const matches =
    c.kind === 'shift'
      ? worked && !weekend && s.energy >= 30
      : s.last === c.kind || (c.kind === 'study' && s.last === 'course')
  if (matches) s.contract.count++
}
export function deliver(s, fb, log) {
  const plan = s.contract,
    c = contracts[plan.key]
  if (!c) return
  const ok = plan.count >= c.days
  const pay = ok ? c.bonus : 0
  const rep = Math.min(100 - s.rep, ok ? c.rep : Math.max(-2, -s.rep))
  s.rep += rep
  s.cash += pay
  if (ok) plan.completed++
  else plan.missed++
  const message = c.name + (ok ? ' · تحویل به‌موقع' : ' · مهلت گذشت')
  log(s, message, pay)
  fb.contract = { message, pay, rep }
  plan.key = ''
  plan.count = 0
}
