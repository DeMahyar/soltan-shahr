import { dispatch, makeState, daysIn } from './simulation.js'
import { contracts } from './contracts.js'
import { events } from './events.js'
import { stats, jobs, places, meals, goals, assets, actions } from './content.js'

export const key = 'soltan-shahr-v1'
const backup = key + '-bak',
  maxCash = 9000000000000
const range = (n, min = 0, max = 100) => Number.isSafeInteger(n) && n >= min && n <= max
const map = (v, f) =>
  v !== null &&
  typeof v === 'object' &&
  !Array.isArray(v) &&
  Object.entries(v).every(([k, n]) => !['__proto__', 'prototype', 'constructor'].includes(k) && f(k, n))
const fields = (v, keys, max) =>
  map(v, (k, n) => keys.includes(k) && range(n, 0, max)) && keys.every((k) => Object.hasOwn(v, k))
const date = (d) => range(d?.y, 1404, 2404) && range(d.m, 1, 12) && range(d.d, 1, daysIn(d))
const known = (id) => events.some((e) => e.id === id)
const str = (v, n) => typeof v === 'string' && v.trim().length > 0 && v.length <= n

export function isSave(s) {
  const p = s?.person,
    c = s?.city
  return !!(
    s?.version === 3 &&
    str(p?.name, 16) &&
    range(p.gender, 0, 1) &&
    range(p.hair, 0, 2) &&
    range(p.face, 0, 2) &&
    range(p.shirt, 0, 3) &&
    date(s.date) &&
    range(s.days, 0, 366000) &&
    range(s.seed, 0, 4294967295) &&
    range(s.paid, 0, 12012) &&
    range(s.goal, 0, goals.length) &&
    range(s.cash, -maxCash, maxCash) &&
    range(s.price, 10000, 500000000) &&
    range(s.gold, 0, 10000) &&
    Object.keys(stats).every((k) => k === 'cash' || range(s[k])) &&
    [0, 1, 2, 5].includes(s.speed) &&
    range(s.place, 0, places.length - 1) &&
    range(s.meal, 0, meals.length - 1) &&
    (s.job === null || jobs.some((j) => j.id === s.job)) &&
    (s.event === null || known(s.event)) &&
    range(s.debt, 0, 24000000) &&
    [0, 1000000, 3000000, 6000000].includes(s.installment) &&
    (s.debt === 0
      ? s.installment === 0
      : s.installment > 0 && s.debt <= 4 * s.installment && s.debt % s.installment === 0) &&
    map(s.owned, (k, v) => Object.hasOwn(assets, k) && v === true) &&
    map(s.grants, (k, v) => s.owned[k] === true && range(v, 0, assets[k]?.effects?.rep ?? 0)) &&
    Array.isArray(s.recent) &&
    s.recent.length <= 7 &&
    s.recent.every(known) &&
    Array.isArray(s.journal) &&
    s.journal.length <= 48 &&
    s.journal.every((r) => date(r?.date) && str(r.text, 250) && range(r.cash, -maxCash, maxCash)) &&
    ['wage', 'profit', 'cost'].every(
      (k) => Number.isFinite(s.account?.[k]) && s.account[k] >= 0 && s.account[k] <= 2000000000,
    ) &&
    ['next', 'bonusAt', 'due', 'cooldown', 'streak'].every((k) => range(s[k], 0, 370000)) &&
    range(s.jobDay, -1, s.days) &&
    [s.quiet, s.muted, s.guided, s.intro, s.low].every((x) => typeof x === 'boolean') &&
    range(s.tutorial, -1, 21) &&
    fields(s.volumes, ['voice', 'fx', 'ambience'], 100) &&
    fields(s.record, Object.keys(makeState().record), 1000000) &&
    fields(s.week, Object.keys(makeState().week), 7) &&
    range(s.absences, 0, 10) &&
    range(s.hospital, 0, 3) &&
    (s.last === '' || (typeof s.last === 'string' && Object.hasOwn(actions, s.last))) &&
    map(s.memory, (k, v) => known(k) && range(v, 0, 5)) &&
    map(
      s.tips,
      (k, v) =>
        ['crisis', 'salary', 'promotion', 'city', 'loan', 'sultan', 'purchase'].includes(k) &&
        v === true,
    ) &&
    map(s.awards, (k, v) => /^[a-z]{2,20}$/.test(k) && v === true) &&
    (s.contract?.key === '' ||
      (typeof s.contract?.key === 'string' && Object.hasOwn(contracts, s.contract.key))) &&
    range(s.contract.count, 0, contracts[s.contract.key]?.days || 0) &&
    range(s.contract.completed, 0, 12012) &&
    range(s.contract.missed, 0, 12012) &&
    (!places[s.place].project || c?.projects?.[places[s.place].id] === true) &&
    range(c?.staff, 0, 20) &&
    range(c.brand, 0, 5) &&
    range(c.branches, 0, 5) &&
    range(c.homes, 0, 10) &&
    range(c.shares, 0, 100) &&
    range(c.quote, 100000, 50000000) &&
    range(c.influence) &&
    range(c.market, 50, 150) &&
    range(c.rival, 0, maxCash) &&
    map(c.projects, (k, v) => ['park', 'school', 'hospital'].includes(k) && v === true)
  )
}

// v0 and v1 are the two historical save formats. Application 0.2 used v1.
// Never fill in missing identity, balance, calendar or career data by guessing.
export function migrate(d) {
  if (!d || ![0, 1].includes(d.version)) return d
  if (
    !['person', 'cash', 'date', 'days', 'job', 'owned', 'goal', 'account'].every((k) =>
      Object.hasOwn(d, k),
    )
  )
    return null
  const s = { ...makeState(), ...d, version: 3, tutorial: -1, guided: true, intro: true }
  if (!s.job && s.place === 2) s.place = 1
  if (s.debt) s.due = 0
  if (s.record) {
    s.record.rents = s.paid
    s.record.peakJob = jobs.findIndex((j) => j.id === s.job) + 1
    s.record.work = s.paid * 15
  }
  for (const k of Object.keys(s.owned || {}))
    if (assets[k]?.effects?.rep) s.grants[k] = assets[k].effects.rep
  return s
}

export function createStore(storage, seed) {
  let state = makeState(seed),
    error = false,
    locked = false,
    notice = '',
    prev,
    found = false
  for (const name of [key, backup]) {
    try {
      const raw = storage.getItem(name)
      if (raw === null) continue
      if (typeof raw !== 'string' || raw.length > 65536) throw Error()
      const data = JSON.parse(raw),
        migrated = migrate(data)
      if (!isSave(migrated)) throw Error()
      state = migrated
      found = true
      prev = raw
      if (name === backup) notice = 'ذخیرهٔ اصلی در دسترس نبود. آخرین پشتیبان سالم بازیابی شد.'
      else if (data.version !== 3) notice = 'ذخیرهٔ قدیمی به نسخهٔ تازه منتقل شد.'
      error = false
      break
    } catch {
      error = true
    }
  }
  locked = error && !found
  function save() {
    if (locked) return false
    try {
      if (!isSave(state)) throw Error()
      const raw = JSON.stringify(state)
      if (raw.length > 65536) throw Error()
      if (prev && prev !== raw) storage.setItem(backup, prev)
      else if (!prev) storage.setItem(backup, raw)
      storage.setItem(key, raw)
      prev = raw
      error = false
      return true
    } catch {
      error = true
      return false
    }
  }
  return {
    get state() {
      return state
    },
    get error() {
      return error
    },
    get locked() {
      return locked
    },
    get notice() {
      return notice
    },
    get fresh() {
      return !found && !locked
    },
    save,
    send(type, id) {
      const result = dispatch(state, type, id)
      if (result.ok) save()
      return result
    },
    // Explicit confirmation is the only way out of read-only recovery.
    reset(seed, confirm = false) {
      if (locked && !confirm) return false
      try {
        storage.removeItem(backup)
        storage.removeItem(key)
        locked = false
        prev = null
        notice = ''
        state = makeState(seed)
        return save()
      } catch {
        error = true
        return false
      }
    },
  }
}
