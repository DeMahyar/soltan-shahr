import test from 'node:test'
import assert from 'node:assert/strict'
import { makeState } from '../src/simulation.js'
import { createStore, isSave, key } from '../src/store.js'
const storage = () => {
  const m = new Map()
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, v),
    removeItem: (k) => m.delete(k),
  }
}
test('B1 invalid and future formats are never overwritten by autosave or pagehide', () => {
  for (const bad of [
    '{',
    'null',
    '',
    JSON.stringify({ version: 1, cash: 'x' }),
    JSON.stringify({ ...makeState(), version: 2 }),
  ]) {
    const m = storage()
    m.setItem(key, bad)
    const a = createStore(m)
    assert.ok(a.locked)
    a.send('speed', 5)
    a.save()
    assert.equal(m.getItem(key), bad)
    assert.ok(!a.reset(3))
    assert.ok(a.reset(3, true))
    assert.ok(!a.error)
    m.setItem(key, bad)
    const b = createStore(m)
    assert.equal(b.state.seed, 3)
    assert.ok(b.notice && !b.error)
  }
})
test('B1 old wallets and character persist including absent legacy defaults', () => {
  for (const version of [0, 1]) {
    const m = storage(),
      s = { ...makeState(), version, cash: 7654321, goal: 3, paid: 2, owned: { apartment: true } }
    for (const k of ['gold', 'price', 'bonusAt', 'debt', 'installment', 'tutorial', 'record', 'memory'])
      delete s[k]
    m.setItem(key, JSON.stringify(s))
    const a = createStore(m)
    assert.ok(!a.locked && a.notice)
    assert.equal(a.state.cash, s.cash)
    assert.equal(a.state.goal, 3)
    assert.equal(a.state.tutorial, -1)
    assert.equal(a.state.price, 2000000)
    a.save()
    assert.deepEqual(createStore(m).state, a.state)
  }
})
test('B1 reset failing to write cannot resurrect old wallet', () => {
  const m = storage()
  createStore(m, 100).save()
  const a = createStore(m)
  m.setItem = () => {
    throw Error()
  }
  assert.equal(a.reset(9), false)
  assert.equal(a.error, true)
  assert.equal(createStore(m, 7).state.seed, 7)
})
test('B2 malformed financial values, indexes, logs and dates are rejected', () => {
  for (const patch of [
    { health: 99999 },
    { health: -50 },
    { rep: 99999 },
    { gold: -100 },
    { price: 1 },
    { price: -2e6 },
    { goal: -1 },
    { goal: 8 },
    { days: -1 },
    { account: { wage: 1e15, profit: 0, cost: 0 } },
    { debt: 24e6, installment: 0 },
    { owned: { villa: 'x' } },
    { owned: { foo: true } },
    { journal: Array(1e5).fill(null) },
    { meal: '1' },
    { date: { y: 9999, m: 1, d: 1 } },
    { date: { y: 1404, m: 12, d: 30 } },
    { cash: NaN },
    { cash: Infinity },
    { cash: 1e16 },
    { recent: ['constructor'] },
    { next: -3 },
    { job: '__proto__' },
  ])
    assert.equal(isSave({ ...makeState(), ...patch }), false, Object.keys(patch)[0])
})
