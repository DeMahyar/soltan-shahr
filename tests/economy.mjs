import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const root = pathToFileURL(resolve(process.argv[2] || 'src') + '/')
const { makeState, dispatch, canHire, milestone, netWorth, actionBlock } = await import(
  new URL('simulation.js', root)
)
const { jobs, assets } = await import(new URL('content.js', root))
const { events } = await import(new URL('events.js', root))
const modern = makeState().version === 3
const { route } = modern ? await import(new URL('path.js', root)) : {}
const profiles = [
  'rest',
  'idle',
  'career',
  'shop',
  'labor',
  'loans',
  'free',
  'odd',
  'extra',
  'gold',
  'invest',
  'rush',
  'critical',
  ...(modern ? ['ambitious'] : []),
]
function run(mode, seed = 1) {
  const s = makeState(seed),
    doIt = (k, v) => dispatch(s, k, v).ok
  const paid = ['career', 'gold', 'invest', 'rush', 'ambitious'].includes(mode)
  let title,
    fires = 0,
    previous = -1
  doIt('speed', 5)
  if (['shop', 'labor', 'extra'].includes(mode)) doIt('hire', mode === 'shop' ? 'shop' : 'labor')
  if (mode === 'critical') Object.assign(s, { health: 0, energy: 0, joy: 0, stress: 100, job: 'boss' })
  for (let loop = 0; s.days < 730 && loop < 3000; loop++) {
    if (s.event) {
      const choices = events.find((e) => e.id === s.event).choices
      const score = ({ e }) =>
        (e.cash || 0) / 1e5 + (e.rep || 0) * 2 + (e.skill || 0) + (e.energy || 0) * 0.05
      for (const i of choices
        .map((_, i) => i)
        .filter((i) => !(choices[i].e.cash < 0))
        .sort((i, j) => score(choices[j]) - score(choices[i])))
        if (doIt('choose', i)) break
      assert.equal(s.event, null)
    }
    while (milestone(s)) {
      assert.ok(doIt('claim', s.goal))
      if (s.goal === 7) title = s.days
    }
    if ((paid || mode === 'loans') && s.days >= s.bonusAt) doIt('bonus')
    if (mode === 'loans') {
      doIt('borrow')
      doIt('buy', 'stand')
    }
    if (paid) {
      const best = jobs
        .filter((j) => canHire(s, j) && j.energy <= 3)
        .sort((a, b) => b.salary - a.salary)[0]
      if (best && best.id !== s.job) doIt('hire', best.id)
      if (mode === 'ambitious') {
        if (s.job && !s.intro) doIt('sort', 'coat')
        if (s.date.d === 1) doIt('contract', 'shift')
        if (s.days < 110 && !s.debt && s.rep >= 15) doIt('borrow')
        if (s.cash > 25e6 && !s.owned.phone) doIt('buy', 'phone')
        for (const m of route(s, netWorth(s)))
          if (m.ready && typeof m.id === 'string') doIt('award', m.id)
      }
      const wishlist =
        mode === 'invest'
          ? ['stand', 'laptop', 'store', 'apartment', 'company']
          : ['laptop', 'stand', 'apartment', 'store', 'company']
      for (const k of wishlist)
        if (assets[k] && !s.owned[k] && s.cash >= assets[k].price + 500000) doIt('buy', k)
      if (mode === 'gold') while (s.cash > s.price + 2e6 && doIt('gold', 1)) {}
      if (modern && mode === 'invest' && s.cash > 85e6 && s.city.branches < 3) doIt('city', 'branch')
      if (modern && mode === 'invest' && s.city.branches && s.cash > 8e7) {
        doIt('city', 'hire')
        doIt('city', 'shares')
        doIt('city', 'home')
      }
    }
    const fatigued = s.energy < 24 || s.stress > 65 || s.health < 40
    const rest = () => (fatigued ? 'rest' : mode)
    const act = paid
      ? fatigued
        ? 'rest'
        : s.skill < 68
          ? s.cash > 13e5
            ? 'course'
            : 'study'
          : s.rep < 65
            ? 'help'
            : ['ambitious', 'rush'].includes(mode) && !actionBlock(s, 'order')
              ? 'order'
              : 'extra'
      : mode === 'free'
        ? fatigued
          ? 'rest'
          : s.skill < 12
            ? 'study'
            : 'order'
        : ['odd', 'extra'].includes(mode)
          ? rest()
          : mode === 'rest'
            ? 'rest'
            : ''
    const job = s.job
    if (!act || !doIt('act', act)) assert.ok(doIt('tick'))
    if (job && !s.job) fires++
    assert.ok(s.days > previous)
    previous = s.days
  }
  assert.equal(s.days, 730)
  return {
    mode,
    cash: +(s.cash / 1e6).toFixed(1),
    net: +(netWorth(s) / 1e6).toFixed(1),
    rep: s.rep,
    skill: s.skill,
    health: s.health,
    goal: s.goal,
    title: title || '-',
    fires,
  }
}
const results = profiles.map((m) => run(m))
console.table(results)
const samples = Array.from({ length: 60 }, (_, i) => {
  const s = makeState(i + 1)
  s.next = 3000
  s.speed = 1
  for (let i = 0; i < 730; i++) dispatch(s, 'tick')
  return s.price / 2e6
}).sort((a, b) => a - b)
console.log('Gold median and losing seeds', samples[30], samples.filter((x) => x < 1).length)
if (modern) {
  const by = Object.fromEntries(results.map((v) => [v.mode, v]))
  assert.ok(by.free.net < by.career.net && by.rest.rep < 100 && by.rest.skill < 100)
  assert.ok(by.critical.fires && by.critical.net < 1)
  const days = Array.from({ length: 20 }, (_, i) => run('ambitious', i + 1).title).sort((a, b) => a - b)
  console.log('20 seeds: fastest, upper median, slowest', days[0], days[10], days.at(-1))
  assert.ok(days.every((n) => n > 217 && n <= 730))
  for (const k of ['career', 'rush', 'invest']) assert.ok(by[k].title > 217 && by[k].title <= 730, k)
}
