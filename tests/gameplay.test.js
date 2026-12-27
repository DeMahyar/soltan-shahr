import test from 'node:test'
import assert from 'node:assert/strict'
import {
  makeState,
  dispatch,
  actionEffects,
  actionBlock,
  finances,
  netWorth,
  milestone,
  creditLimit,
} from '../src/simulation.js'
import { goldFactor, goldBid } from '../src/economy.js'
import { events } from '../src/events.js'
import { isSave } from '../src/store.js'
const init = (patch) => Object.assign(makeState(), { next: 999, speed: 1 }, patch)
const yes = (s, t, id) => {
  let r = dispatch(s, t, id)
  assert.ok(r.ok, t + ' ' + r.reason)
  return r
}
test('M1 cap and equipment, overtime and weekend reset', () => {
  const s = init({ skill: 90, job: 'boss' })
  const base = actionEffects(s, 'order').cash
  s.owned.laptop = true
  assert.ok(actionEffects(s, 'order').cash > base)
  yes(s, 'act', 'order')
  yes(s, 'act', 'order')
  assert.ok(actionBlock(s, 'order'))
  yes(s, 'act', 'extra')
  yes(s, 'act', 'extra')
  assert.ok(actionBlock(s, 'extra'))
  while (s.days < 7) yes(s, 'tick')
  assert.ok(!actionBlock(s, 'order'))
})
test('M2 sick leave and repeated absence lead to warning, dismissal and recovery', () => {
  const s = init({ job: 'boss', health: 0, rep: 80, cash: 0 })
  const cues = []
  for (let i = 0; i < 10; i++) cues.push(yes(s, 'act', 'rest'))
  assert.ok(cues.some((f) => f.fired))
  assert.ok(cues.some((f) => f.crisis?.includes('اخطار')))
  assert.ok(s.health > 30 && s.cash < 0 && !s.job)
  s.cash = -10e6
  yes(s, 'restart')
  assert.equal(s.cash, 0)
  yes(s, 'hire', 'shop')
})
test('M3 no free reputation or ten day management diploma', () => {
  for (const id of ['call', 'help', 'course']) {
    const s = init({ cash: 9e7 })
    for (let i = 0; i < 17; i++) {
      if (!dispatch(s, 'act', id).ok) yes(s, 'act', 'rest')
    }
    assert.ok(s.rep < 12 && s.skill < 68)
  }
  const s = init({ date: { y: 1404, m: 1, d: 31 }, job: 'shop' })
  yes(s, 'tick')
  assert.equal(s.paid, 0)
  yes(s, 'bonus')
  s.days += 7
  assert.ok(!dispatch(s, 'bonus').ok)
})
test('M4 unbiased weekly factor, bulk order, spread and no invalid liquidation', () => {
  assert.equal(goldFactor(0) + goldFactor(1), 2)
  const s = init({ cash: 26e6 })
  yes(s, 'gold', 10)
  yes(s, 'gold', 'max')
  assert.equal(s.gold, 13)
  assert.equal(netWorth(s), 13 * goldBid(s))
  yes(s, 'gold', 'all')
  assert.ok(s.cash < 26e6)
  s.gold = -100
  assert.ok(!dispatch(s, 'gold', -1).ok)
  s.price = 1
  assert.ok(!dispatch(s, 'gold', 1).ok)
})
test('M5 month-end draw, default, settlement and waiting period', () => {
  const s = init({ cash: -1e8, rep: 40, date: { y: 1404, m: 1, d: 31 } })
  assert.equal(creditLimit(s), 0)
  s.cash = 1
  yes(s, 'borrow')
  yes(s, 'tick')
  assert.equal(s.debt, 24e6)
  s.cash = 0
  for (let i = 0; i < 31; i++) yes(s, 'tick')
  assert.equal(s.debt, 24e6)
  assert.ok(s.rep < 40 && s.record.defaults === 1)
  s.cash = 30e6
  yes(s, 'repay')
  assert.equal(creditLimit(s), 0)
  s.days += 60
  assert.equal(creditLimit(s), 4e6)
})
test('invalid API names, duplicate contract, clinic cap and real effects only', () => {
  const s = init({ health: 100, rep: 98, cash: 3e6 })
  for (const k of ['constructor', '__proto__', 'length', null, undefined]) {
    for (const type of ['sell', 'buy', 'act', 'custom', 'place', 'meal', 'choose', 'city'])
      assert.ok(!dispatch(s, type, k).ok)
  }
  assert.ok(actionBlock(s, 'doctor'))
  yes(s, 'buy', 'suit')
  yes(s, 'sell', 'suit')
  assert.equal(s.rep, 98)
  yes(s, 'hire', 'shop')
  assert.ok(!dispatch(s, 'quit').ok)
  assert.ok(!dispatch(s, 'hire', 'labor').ok)
  yes(s, 'tick')
  yes(s, 'quit')
  assert.ok(!dispatch(s, 'hire', 'shop').ok)
  assert.ok(isSave(s))
})
test('decisions always have an affordable exhaustion-safe choice, music and reward stay accessible', () => {
  for (const e of events) {
    const s = init({ event: e.id, cash: -1e7, energy: 0 })
    yes(s, 'sound')
    yes(s, 'bonus')
    assert.equal(s.event, e.id)
    for (const [i, c] of e.choices.entries()) if (c.e.energy < 0) assert.ok(!dispatch(s, 'choose', i).ok)
    yes(
      s,
      'choose',
      e.choices.findIndex((c) => !(c.e.cash < 0) && !(c.e.energy < 0)),
    )
  }
})
test('story continuity and context, applicable discounts, job hours', async () => {
  const { narrative } = await import('../src/events.js')
  const e = (id) => events.find((v) => v.id === id)
  const s = init({ job: 'labor', owned: { villa: true } })
  for (const id of ['boss', 'snow', 'power', 'water', 'food']) assert.ok(!e(id).when(s))
  s.job = 'shop'
  assert.ok(e('boss').when(s))
  s.event = 'cat'
  yes(s, 'choose', 1)
  assert.match(narrative(s, e('cat')), /بچه‌گربه/)
  const before = actionEffects(s, 'bread')
  s.place = 3
  assert.ok(actionEffects(s, 'bread').cash > before.cash)
  s.days = 1
  s.job = 'labor'
  yes(s, 'tick')
  assert.equal(s.energy, 78)
})
test('grants, reward chaining and mandatory monthly performance', () => {
  const s = init({ cash: 5e8, skill: 55 })
  yes(s, 'hire', 'shop')
  assert.ok(yes(s, 'claim', 0).ready)
  s.rep = 100
  s.goal = 6
  assert.equal(milestone(s), false)
  s.paid = 8
  assert.ok(milestone(s))
  yes(s, 'buy', 'tower')
  yes(s, 'sell', 'tower')
  assert.equal(s.rep, 100)
})
test('earned side goals and first voucher are never paid twice', () => {
  const s = init({ cash: 9e6 })
  yes(s, 'hire', 'shop')
  yes(s, 'sort', 'coat')
  assert.equal(s.person.shirt, 1)
  assert.ok(!dispatch(s, 'sort', 'fund').ok)
  yes(s, 'buy', 'phone')
  yes(s, 'award', 'phone')
  assert.ok(!dispatch(s, 'award', 'phone').ok)
  assert.ok(isSave(s))
})
test('companies, wages, share spread, rental sale, civic projects and influence', () => {
  const s = init({ cash: 2e9, skill: 55, rep: 85 })
  assert.ok(!dispatch(s, 'city', 'branch').ok)
  yes(s, 'buy', 'stand')
  yes(s, 'city', 'branch')
  yes(s, 'city', 'hire')
  yes(s, 'city', 'brand')
  assert.equal(finances(s).payroll, 750000)
  const before = s.cash
  for (const k of ['home', 'shares', 'sell', 'dispose']) yes(s, 'city', k)
  assert.ok(s.cash < before)
  assert.ok(!dispatch(s, 'city', 'park').ok)
  s.goal = 7
  for (const k of ['park', 'school', 'hospital']) {
    yes(s, 'city', k)
    assert.ok(!dispatch(s, 'city', k).ok)
  }
  yes(s, 'award', 'builder')
  assert.equal(s.city.influence, 70)
  assert.ok(isSave(s))
})
test('monthly commission: qualifying shifts, payment, refusal of duplicates, deadline and failure', () => {
  const s = init({ job: 'shop' })
  yes(s, 'contract', 'shift')
  assert.ok(!dispatch(s, 'contract', 'supply').ok)
  for (let i = 0; i < 30; i++) yes(s, 'tick')
  assert.equal(s.contract.count, 6)
  const r = yes(s, 'tick')
  assert.equal(r.receipt.contract.pay, 1250000)
  assert.equal(s.contract.completed, 1)
  yes(s, 'contract', 'supply')
  for (let i = 0; i < 31; i++) yes(s, 'tick')
  assert.equal(s.contract.missed, 1)
  s.date.d = 31
  assert.ok(!dispatch(s, 'contract', 'supply').ok)
  assert.ok(isSave(s))
})
test('unlocked civic spaces, no trapped investments, company sale when overdrawn', () => {
  const s = init({ goal: 7, rep: 80, cash: 2e9, owned: { stand: true }, skill: 70 })
  yes(s, 'city', 'branch')
  yes(s, 'city', 'hire')
  yes(s, 'city', 'park')
  assert.equal(s.place, 9)
  assert.ok(isSave(s))
  assert.ok(actionEffects(s, 'walk').joy > 6)
  s.cash = -1e8
  yes(s, 'city', 'transfer')
  assert.equal(s.city.staff, 0)
  assert.equal(s.city.branches, 0)
})
test('emotion priorities are independent of wealth, animation keeps the right wardrobe', async () => {
  const { pose, feeling } = await import('../src/character.js')
  const s = init({ cash: -5e6 })
  assert.equal(feeling(s), 'worried')
  assert.equal(feeling(s, 'pay'), 'happy')
  s.cash = 200e6
  s.health = 10
  assert.equal(feeling(s, 'yay'), 'ill')
  s.health = 100
  s.stress = 99
  assert.equal(feeling(s), 'angry')
  s.stress = 15
  assert.equal(feeling(s), 'confident')
  assert.equal(pose(s, 1, 'phone').atlas, 'pause')
  for (const g of [0, 1])
    for (const cue of ['rest', 'watch', 'phone', 'fold', 'yawn', 'puzzle', 'buy', 'win', 'fired']) {
      s.person.gender = g
      const frame = pose(s, 0, cue)
      assert.ok(Number.isFinite(frame.x + frame.y) && frame.index < 3)
    }
})
