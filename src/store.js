import { dispatch, makeState, daysIn } from './simulation.js'
import { events } from './events.js'
import { stats, jobs, places, meals, goals } from './content.js'

const key = 'soltan-shahr-v1'
export function isSave(s) {
  return (
    s?.version === 1 &&
    typeof s.person?.name === 'string' &&
    s.person.name.length > 0 &&
    s.person.name.length <= 16 &&
    [s.person.gender, s.person.hair, s.person.face, s.person.shirt].every(Number.isInteger) &&
    s.person.gender >= 0 &&
    s.person.gender < 2 &&
    s.person.hair >= 0 &&
    s.person.hair < 3 &&
    s.person.face >= 0 &&
    s.person.face < 3 &&
    s.person.shirt >= 0 &&
    s.person.shirt < 4 &&
    s.date?.y >= 1404 &&
    s.date.m >= 1 &&
    s.date.m <= 12 &&
    s.date.d > 0 &&
    s.date.d <= daysIn(s.date) &&
    s.owned &&
    typeof s.owned === 'object' &&
    s.debt >= 0 &&
    s.installment >= 0 &&
    Array.isArray(s.journal) &&
    Array.isArray(s.recent) &&
    s.account &&
    ['wage', 'profit', 'cost'].every((k) => Number.isFinite(s.account[k])) &&
    [
      ...Object.keys(stats),
      'days',
      'bonusAt',
      'debt',
      'installment',
      'seed',
      'next',
      'paid',
      'price',
      'gold',
      'goal',
    ].every((k) => Number.isSafeInteger(s[k])) &&
    [0, 1, 2, 5].includes(s.speed) &&
    places[s.place] &&
    meals[s.meal] &&
    s.goal <= goals.length &&
    (!s.event || events.some((e) => e.id === s.event)) &&
    (!s.job || jobs.some((j) => j.id === s.job))
  )
}
export function createStore(storage, seed) {
  let state = makeState(seed),
    error = false,
    prev
  for (const name of [key, key + '-bak']) {
    try {
      const raw = storage.getItem(name)
      const data = JSON.parse(raw)
      if (data?.version === 1) {
        data.debt ??= 0
        data.installment ??= 0
      }
      if (isSave(data)) {
        state = data
        prev = raw
        break
      }
    } catch {
      error = true
    }
  }
  function save() {
    try {
      const raw = JSON.stringify(state)
      if (prev && prev !== raw) storage.setItem(key + '-bak', prev)
      storage.setItem(key, raw)
      prev = raw
      error = false
    } catch {
      error = true
    }
  }
  return {
    get state() {
      return state
    },
    get error() {
      return error
    },
    save,
    send(type, id) {
      const result = dispatch(state, type, id)
      if (result.ok) save()
      return result
    },
    reset(seed) {
      state = makeState(seed)
      prev = null
      try {
        storage.removeItem(key + '-bak')
      } catch {
        error = true
      }
      save()
    },
  }
}
