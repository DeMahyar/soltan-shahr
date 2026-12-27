import test from 'node:test'
import assert from 'node:assert/strict'
import {
  makeState,
  daysIn,
  age,
  dispatch,
  occupation,
  netWorth,
  canHire,
  milestone,
  finances,
  actionEffects,
  actionBlock,
} from '../src/simulation.js'
import { createStore, isSave } from '../src/store.js'
import { jobs, assets, actions, goals } from '../src/content.js'
import { events } from '../src/events.js'
import { avatar } from '../src/avatar.js'
const send = (s, command, id) => {
  const fb = dispatch(s, command, id)
  assert.ok(fb.ok, command + ' ' + id + ' ' + fb.reason)
  return fb
}
function memory() {
  const m = new Map()
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, v),
    removeItem: (k) => m.delete(k),
  }
}
test('Jalali boundaries and birthdays, including leap Esfand', () => {
  const leapYears = [1403, 1408, 1412, 1416, 1420]
  for (let y = 1401; y <= 1420; y++) {
    let days = 0
    for (let m = 1; m <= 12; m++) {
      const n = daysIn({ y, m })
      days += n
      const s = makeState()
      s.date = { y, m, d: n }
      s.speed = 1
      const fb = send(s, 'tick')
      assert.equal(s.date.d, 1)
      assert.equal(s.date.m, m === 12 ? 1 : m + 1)
      assert.equal(age(s), y - 1386 + Number(m === 12))
      assert.equal(Boolean(fb.birthday), m === 12)
    }
    assert.equal(days, leapYears.includes(y) ? 366 : 365, 'year ' + y)
  }
})
test('real pause and deterministic results at all three speeds', () => {
  const baseline = makeState()
  assert.equal(dispatch(baseline, 'tick').ok, false)
  assert.equal(dispatch(baseline, 'speed', 9).ok, false)
  assert.deepEqual(baseline, makeState())
  const runs = [1, 2, 5].map((speed) => {
    const s = makeState()
    send(s, 'speed', speed)
    send(s, 'hire', 'shop')
    for (let k = 0; k < 200; k++) {
      send(s, 'tick')
      if (s.event)
        send(
          s,
          'choose',
          events
            .find((e) => e.id === s.event)
            .choices.findIndex((c) => !(c.e.cash < 0) && !(s.energy + c.e.energy < 0)),
        )
    }
    return { ...s, speed: 0 }
  })
  assert.deepEqual(runs[0], runs[1])
  assert.deepEqual(runs[0], runs[2])
})
test('monthly settlement and proration survive changing diet, jobs and quitting', () => {
  const s = makeState()
  s.next = 100
  send(s, 'speed', 1)
  send(s, 'hire', 'shop')
  for (let k = 0; k < 10; k++) send(s, 'tick')
  send(s, 'hire', 'labor')
  send(s, 'meal', 0)
  for (let k = 0; k < 5; k++) send(s, 'tick')
  send(s, 'quit')
  for (let k = 0; k < 15; k++) send(s, 'tick')
  const start = s.cash
  const { receipt: r } = send(s, 'tick')
  assert.equal(r.pay, Math.round((7600000 * 10 + 10500000 * 5) / 31))
  assert.equal(r.rent, Math.round((3900000 * 10 + 3150000 * 21) / 31))
  assert.equal(s.cash, start + r.pay - r.rent)
  assert.equal(s.paid, 1)
  assert.deepEqual(s.account, { wage: 0, cost: 0, profit: 0 })
})
test('all careers enforce requirements and visibly change work clothes', () => {
  assert.ok(jobs.length >= 10)
  const s = makeState()
  for (const j of jobs) {
    const t = makeState()
    if (j.skill > 0) assert.equal(dispatch(t, 'hire', j.id).ok, false)
    t.skill = j.skill
    t.rep = j.rep
    if (j.item) {
      assert.ok(!canHire(t, j))
      t.owned[j.item] = true
    }
    send(t, 'hire', j.id)
    assert.equal(occupation(t).id, j.id)
    assert.equal(finances(t).income, j.salary)
    assert.notEqual(avatar(t), avatar(s))
    assert.ok(!dispatch(t, 'hire', j.id).ok)
    if (j.item) assert.ok(!dispatch(t, 'sell', j.item).ok)
  }
})
test('conditions reduce pay and exhaustion has recoverable consequences', () => {
  const s = makeState()
  send(s, 'hire', 'shop')
  for (const [k, v] of Object.entries({ health: 1, energy: 1, joy: 1, stress: 99 })) {
    const before = finances(s).wage
    s[k] = v
    assert.ok(finances(s).wage < before)
  }
  assert.equal(finances(s).factor, 40)
  assert.ok(actionBlock(s, 'extra'))
  send(s, 'act', 'rest')
  assert.equal(s.account.wage, 0)
  assert.ok(s.energy > 15)
  send(s, 'act', 'rest')
  assert.ok(finances(s).factor > 40)
})
test('every activity has an actual effect, takes one day, and enforces cash and job checks', () => {
  for (const [key, a] of Object.entries(actions)) {
    const s = makeState()
    s.cash = -1
    if (a.job || a.e.cash < 0) assert.equal(dispatch(s, 'act', key).ok, false)
    s.cash = 9000000
    s.skill = 15
    send(s, 'hire', 'shop')
    const before = { ...s },
      effect = actionEffects(s, key)
    send(s, 'act', key)
    assert.equal(s.days, 1)
    assert.ok(Object.keys(effect).some((k) => before[k] !== s[k]))
  }
})
test('debt recovery needs no ad, money or energy', () => {
  const s = makeState()
  s.cash = -400000
  s.energy = 0
  send(s, 'act', 'rest')
  send(s, 'act', 'odd')
  assert.ok(s.cash > 0)
})
test('asset purchases, resale, work tools, investment and recurring returns', () => {
  for (const [k, a] of Object.entries(assets)) {
    const s = makeState()
    assert.equal(dispatch(s, 'buy', k).ok, false)
    s.cash = a.price
    send(s, 'buy', k)
    assert.equal(netWorth(s), Math.round(a.price * 0.8))
    assert.equal(s.cash, 0)
    if (a.income) assert.equal(finances(s).profit, a.income)
    if (k === 'apartment') assert.equal(finances(s).rent, 0)
    if (k === 'laptop') assert.equal(actionEffects(s, 'study').skill, 4)
    if (k === 'suit') assert.equal(s.person.shirt, 3)
    assert.equal(dispatch(s, 'buy', k).ok, false)
    send(s, 'sell', k)
    assert.equal(s.cash, Math.round(a.price * 0.8))
    assert.equal(dispatch(s, 'sell', k).ok, false)
  }
  const s = makeState()
  s.cash = 25000000
  send(s, 'buy', 'stand')
  send(s, 'gold', 1)
  assert.equal(s.gold, 1)
  s.next = 100
  send(s, 'speed', 1)
  for (let i = 0; i < 30; i++) send(s, 'tick')
  assert.equal(send(s, 'tick').receipt.dividend, 2400000)
  const v = netWorth(s)
  send(s, 'gold', -1)
  assert.equal(netWorth(s), v)
  assert.equal(dispatch(s, 'gold', -1).ok, false)
})
test('all story choices work, each story offers a free way out, no double decision', () => {
  assert.ok(events.length >= 15)
  assert.equal(new Set(events.map((e) => e.id)).size, events.length)
  for (const e of events) {
    assert.ok(e.choices.length >= 2)
    assert.ok(e.choices.some((c) => !(c.e.cash < 0)))
    e.choices.forEach((c, idx) => {
      const s = makeState()
      s.event = e.id
      s.speed = 5
      s.cash = -1
      assert.equal(dispatch(s, 'tick').ok, false)
      if (c.e.cash < 0) assert.equal(dispatch(s, 'choose', idx).ok, false)
      s.cash = 1000000
      send(s, 'choose', idx)
      assert.equal(s.cash, 1000000 + (c.e.cash || 0))
      assert.equal(s.event, null)
      assert.equal(dispatch(s, 'choose', idx).ok, false)
    })
  }
})
test('time, event, partial account, character, backup and reset persist locally', () => {
  const m = memory(),
    a = createStore(m, 42)
  a.send('custom', { name: 'نگین', gender: 1, hair: 1, face: 2, shirt: 2 })
  a.send('hire', 'shop')
  a.send('speed', 5)
  for (let i = 0; i < 6; i++) a.send('tick')
  assert.ok(a.state.event)
  assert.deepEqual(createStore(m, 41).state, a.state)
  m.setItem('soltan-shahr-v1', '{')
  const b = createStore(m)
  assert.equal(b.state.days, 5)
  assert.equal(b.state.person.name, 'نگین')
  b.reset(17)
  assert.deepEqual(createStore(m).state, makeState(17))
  const broken = createStore()
  broken.send('speed', 1)
  assert.ok(broken.error)
})
test('rewards can be claimed only once at each milestone', () => {
  const s = makeState()
  send(s, 'bonus')
  assert.ok(!dispatch(s, 'bonus').ok)
  assert.ok(!dispatch(s, 'claim', 0).ok)
  send(s, 'hire', 'shop')
  send(s, 'claim', 0)
  assert.ok(!dispatch(s, 'claim', 0).ok)
})
test('a complete no-cheat career, from starting room to final goal', () => {
  const s = makeState(18)
  send(s, 'speed', 5)
  send(s, 'hire', 'shop')
  const unlocked = []
  for (let d = 0; d < 1500 && s.goal < goals.length; d++) {
    if (s.event) {
      const e = events.find((e) => e.id === s.event)
      assert.ok(e.when(s))
      send(
        s,
        'choose',
        e.choices.findIndex((c) => !(c.e.cash < 0) && !(s.energy + c.e.energy < 0)),
      )
    }
    if (s.days >= s.bonusAt && (!s.bonusAt || s.record.work - s.record.bonusWork >= 4)) send(s, 'bonus')
    while (milestone(s)) send(s, 'claim', s.goal)
    for (const k of ['laptop', 'stand', 'apartment', 'store']) {
      if (!s.owned[k] && s.cash >= assets[k].price) {
        send(s, 'buy', k)
        unlocked.push(k)
      }
    }
    const best = jobs
      .filter((j) => canHire(s, j) && j.energy <= 3)
      .sort((a, b) => b.salary - a.salary)[0]
    if (best && best.id !== s.job) send(s, 'hire', best.id)
    if (s.energy < 25 || s.stress > 65) send(s, 'act', 'rest')
    else if (s.skill < 68) send(s, 'act', s.cash > 1300000 ? 'course' : 'study')
    else if (s.rep < 65) send(s, 'act', 'help')
    else send(s, 'tick')
    assert.ok(isSave(s))
  }
  assert.equal(s.goal, goals.length)
  assert.ok(unlocked.includes('apartment'))
  assert.ok(netWorth(s) >= 350000000)
  console.log('Final milestone at day', s.days, 'net worth', netWorth(s), 'job', s.job)
})
test('neighborhood loan requires trust, never increases wealth and is fully amortized', () => {
  const s = makeState()
  assert.equal(dispatch(s, 'borrow').ok, false)
  for (const [rep, amount] of [
    [6, 4000000],
    [15, 12000000],
    [40, 24000000],
  ]) {
    s.days += 14
    s.rep = rep
    const wealth = netWorth(s)
    send(s, 'borrow')
    assert.equal(s.debt, amount)
    assert.equal(netWorth(s), wealth)
    assert.equal(dispatch(s, 'borrow').ok, false)
    send(s, 'repay')
    assert.equal(s.debt, 0)
    assert.equal(netWorth(s), wealth)
  }
  s.days += 14
  s.cash = 5e7
  send(s, 'borrow')
  send(s, 'speed', 1)
  s.next = 300
  for (let i = 0; i < 31; i++) assert.equal(send(s, 'tick').receipt?.installment || 0, 0)
  for (let m = 1; m <= 4; m++) {
    const total = daysIn(s.date)
    let fb
    for (let d = 0; d < total; d++) fb = send(s, 'tick')
    assert.equal(fb.receipt.installment, 6000000)
    assert.equal(s.debt, (4 - m) * 6000000)
  }
  assert.equal(s.installment, 0)
})
test('selected working area matches each contract, and home purchase changes the art', async () => {
  const { sceneFor } = await import('../src/content.js')
  const s = makeState()
  assert.equal(sceneFor(s).photo, 'street')
  send(s, 'place', 0)
  assert.equal(sceneFor(s).photo, 'home')
  s.owned.apartment = true
  assert.equal(sceneFor(s).photo, 'apartment')
  for (const [id, photo] of Object.entries({
    shop: 'work',
    rider: 'street',
    dev: 'office',
    mechanic: 'garage',
  })) {
    s.job = id
    s.place = 2
    assert.equal(sceneFor(s).photo, photo)
  }
})

test('phone calls do not move the player and a new house replaces rent without deleting assets', async () => {
  const { sceneFor, places } = await import('../src/content.js')
  const s = makeState()
  assert.ok(!dispatch(s, 'place', 2).ok)
  send(s, 'hire', 'shop')
  for (const [k, p] of places.entries()) {
    if (p.project) {
      assert.ok(!dispatch(s, 'place', k).ok)
      s.city.projects[p.id] = true
    }
    send(s, 'place', k)
    assert.ok(sceneFor(s).title)
    for (const a of p.actions) assert.ok(actions[a])
  }
  send(s, 'place', 2)
  send(s, 'act', 'call')
  assert.equal(s.place, 2)
  s.cash = 1000000000
  for (const home of ['apartment', 'tower', 'villa']) {
    send(s, 'buy', home)
    assert.equal(finances(s).rent, 0)
    assert.equal(sceneFor(s).photo, home)
  }
  send(s, 'sell', 'villa')
  assert.equal(sceneFor(s).photo, 'tower')
  send(s, 'sell', 'tower')
  assert.equal(sceneFor(s).photo, 'apartment')
  send(s, 'sell', 'apartment')
  assert.equal(sceneFor(s).photo, 'home')
  assert.ok(finances(s).rent > 0)
})
