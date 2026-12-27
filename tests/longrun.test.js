import test from 'node:test'
import assert from 'node:assert/strict'
import { makeState, dispatch, milestone, netWorth } from '../src/simulation.js'
import { events } from '../src/events.js'
import { jobs, assets, actions } from '../src/content.js'
import { createStore, isSave, key } from '../src/store.js'
import { lines } from '../src/lines.js'
import { readFileSync } from 'node:fs'

test('three years of varied decisions stay valid on each save and recover on monthly reload', () => {
  for (let seed = 1; seed <= 4; seed++) {
    const data = new Map(),
      storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
    let game = createStore(storage, seed)
    let rand = seed
    const pick = (list) => {
      rand = (Math.imul(rand, 1103515245) + 12345) >>> 0
      return list[rand % list.length]
    }
    game.send('speed', 5)
    for (let day = 0; day < 1095; day++) {
      const s = game.state,
        tryIt = (k, v) => game.send(k, v)
      if (s.event) {
        const ev = events.find((e) => e.id === s.event)
        for (let i = 0; i < ev.choices.length; i++) if (tryIt('choose', i).ok) break
        assert.equal(s.event, null)
      }
      while (milestone(s)) assert.ok(tryIt('claim', s.goal).ok)
      if (!s.job) tryIt('hire', 'shop')
      if (day % 11 === 1) tryIt('hire', pick(jobs).id)
      if (day % 9 === 1) tryIt('buy', pick(Object.keys(assets)))
      if (day % 7 === 2) tryIt('bonus')
      if (day % 43 === 5) tryIt('borrow')
      if (day % 13 === 0) tryIt('meal', pick([0, 1, 2]))
      if (day % 19 === 1) tryIt('gold', pick([1, -1, 10, 'all']))
      if (day % 31 === 3) tryIt('contract', 'shift')
      const result = tryIt('act', s.energy < 16 ? 'rest' : pick(Object.keys(actions)))
      if (!result.ok) assert.ok(tryIt('tick').ok)
      assert.equal(s.days, day + 1)
      assert.ok(isSave(s) && !game.error && Number.isSafeInteger(netWorth(s)))
      if (s.date.d === 1) {
        game = createStore(storage)
        assert.deepEqual(game.state, s)
        assert.equal(data.get(key), JSON.stringify(s))
      }
    }
  }
})
test('rest cannot farm skill or reputation, and calls lose their benefit', () => {
  const s = makeState()
  s.joy = 0
  const first = dispatch(s, 'act', 'call')
  const second = dispatch(s, 'act', 'call')
  assert.ok(first.effects.joy > second.effects.joy)
  assert.equal(s.rep, 2)
  s.next = 999
  for (let i = 0; i < 730; i++) assert.ok(dispatch(s, 'act', 'rest').ok)
  assert.ok(s.rep <= 2 && s.skill === 0)
})
test('all spoken lines have a local MP3 asset', () => {
  for (const id of [...Object.keys(lines), 'test-amir', 'test-naser']) {
    const b = readFileSync(new URL('../web/audio/' + id + '.mp3', import.meta.url))
    assert.ok(b.length > 1024 && b.indexOf('ID3') === 0, id)
  }
})
