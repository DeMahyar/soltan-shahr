import { chromium } from 'playwright'
import { existsSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { steps } from '../src/guide.js'
import { makeState } from '../src/simulation.js'
import { key } from '../src/store.js'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: [
    '--no-sandbox',
    ...(process.env.LOCAL_CERT_PIN
      ? ['--ignore-certificate-errors-spki-list=' + process.env.LOCAL_CERT_PIN]
      : []),
  ],
})
const out = 'test-results/experience'
mkdirSync(out, { recursive: true })
const url = process.env.GAME_URL || 'http://127.0.0.1:3000/'
const errors = []
async function setup(width, height, motion = 'reduce') {
  const p = await browser.newPage({
    viewport: { width, height },
    reducedMotion: motion,
    hasTouch: true,
    isMobile: width < 600,
  })
  p.on('pageerror', (err) => errors.push(err.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  p.setDefaultTimeout(4800)
  await p.addInitScript(() => {
    if (sessionStorage.sample) {
      localStorage.setItem('soltan-shahr-v1', sessionStorage.sample)
      sessionStorage.removeItem('sample')
    }
    window.heard = []
    window.nodes = []
    const Old = window.Audio
    window.Audio = function (url) {
      const clip = new Old(url)
      clip.addEventListener('playing', () => window.heard.push(url))
      return clip
    }
    const start = AudioScheduledSourceNode.prototype.start
    AudioScheduledSourceNode.prototype.start = function (...args) {
      window.nodes.push(this.context.state)
      return start.apply(this, args)
    }
  })
  await p.goto(url)
  await p.evaluate(() => document.fonts.ready)
  return p
}
const read = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
async function load(p, s) {
  await p.evaluate(([k, s]) => sessionStorage.setItem('sample', JSON.stringify(s)), [key, s])
  await p.reload()
  await p.waitForSelector('#person svg')
}
async function tap(p, cmd) {
  if (await p.locator('#shade.closing').count()) await p.waitForSelector('#shade', { state: 'hidden' })
  const sheet = await p.locator('#shade').isVisible()
  const root = cmd.startsWith('guide:') || cmd === 'tipclose' ? '#mentor' : sheet ? '#sheet' : '#stage'
  await p
    .locator(root + ' [data-do="' + cmd + '"]')
    .first()
    .tap()
  if (await p.locator('#shade.closing').count()) await p.waitForSelector('#shade', { state: 'hidden' })
}
async function shot(p, n) {
  await p.screenshot({ path: out + '/' + n + '.jpg', quality: 81 })
}
async function inspect(p, name) {
  const issues = await p.evaluate(() => {
    const bad = []
    for (const b of document.querySelectorAll('button:not([disabled]),input')) {
      if (!b.offsetWidth || b.closest('[inert]')) continue
      const r = b.getBoundingClientRect()
      if (r.width < 39.9 || r.height < 39.9) bad.push([b.dataset.do || b.id, r.width, r.height])
    }
    const body = document.querySelector('.sheet-body')
    if (body && body.scrollWidth > body.clientWidth + 1) bad.push('horizontal overflow')
    const card = document.querySelector('.mentor-card'),
      hole = document.querySelector('.spot')
    if (card) {
      const r = card.getBoundingClientRect(),
        t = hole.getBoundingClientRect()
      if (
        r.bottom > innerHeight + 1 ||
        r.top < 0 ||
        r.right > innerWidth + 1 ||
        r.left < 0 ||
        (r.top < t.bottom && t.top < r.bottom)
      )
        bad.push(['overlap', r.top, r.bottom, t.top, t.bottom])
      const focus = document.querySelector('[data-spot]')
      if (!focus) bad.push('no target')
      else {
        const b = focus.matches('button') ? focus : focus.querySelector('button')
        const box = b.getBoundingClientRect()
        if (!b.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)))
          bad.push(['blocked', b.dataset.do])
      }
    }
    return bad
  })
  if (issues.length) {
    errors.push([name, issues])
    console.log(name, issues)
  }
}
try {
  if (!process.env.PLAY_ONLY)
    for (const [width, height] of [
      [320, 568],
      [360, 800],
      [390, 844],
      [430, 932],
      [1366, 768],
    ]) {
      const p = await setup(width, height, width === 360 ? 'no-preference' : 'reduce')
      const started = Date.now()
      const requests = await p.evaluate(() =>
        performance.getEntriesByType('resource').map((e) => e.name),
      )
      assert.equal(requests.filter((x) => x.endsWith('woff2')).length, 1)
      assert.ok(!requests.some((x) => x.endsWith('night.webp')))
      await p.evaluate(() =>
        Promise.race([
          navigator.serviceWorker.ready.then(() => true),
          new Promise((_, no) => setTimeout(() => no(Error('Worker timeout')), 22000)),
        ]),
      )
      const snapshots = []
      for (let i = 0; i < steps.length; i++) {
        await p.waitForSelector('#mentor[data-step="' + i + '"] .mentor-card')
        if (width === 320 && i === 9) {
          await p.reload()
          assert.equal((await read(p)).tutorial, 9)
        }
        await p.waitForTimeout(170)
        const s = await read(p)
        assert.equal(s.tutorial, i)
        assert.equal(s.days, 0)
        assert.equal(s.event, null)
        snapshots.push(s)
        const name = width + '-' + String(i).padStart(2, '0')
        await inspect(p, name)
        await shot(p, name)
        if (i === 0 && width === 390) {
          await tap(p, 'guide:voice')
          await p.waitForFunction(() => window.heard.length > 0)
        }
        const b = p.locator('[data-spot]')
        if (i === 10)
          await b.locator(width === 430 ? '[data-do="sort:fund"]' : '[data-do="sort:coat"]').tap()
        else await b.tap()
        if (i === 6) {
          assert.equal((await read(p)).job, 'shop')
          assert.ok(Date.now() - started < 180000)
        }
      }
      const s = await read(p)
      assert.equal(s.tutorial, -1)
      assert.equal(s.days, 0)
      assert.equal(s.goal, 1)
      assert.equal(s.cash, width === 430 ? 2450000 : 2200000)
      assert.equal(s.person.shirt, width === 430 ? 0 : 1)
      await tap(p, 'speed:0')
      if (width === 390) {
        assert.ok(await p.evaluate(() => window.nodes.includes('running')))
        console.log('Playing audio', await p.evaluate(() => window.heard.slice(0, 5)))
        await tap(p, 'open:settings')
        await tap(p, 'tutorial')
        for (let i = 0; i < steps.length && (await p.locator('.mentor-card').count()); i++) {
          const b = p.locator('[data-spot]')
          await b.tap()
        }
        assert.equal((await read(p)).tutorial, -1)
        assert.equal((await read(p)).cash, s.cash)
        for (const entry of snapshots) {
          await load(p, entry)
          assert.equal((await read(p)).tutorial, entry.tutorial)
          await tap(p, 'guide:skip')
          assert.equal((await read(p)).tutorial, -1)
          assert.equal((await read(p)).cash, entry.cash)
        }
        console.log('Saved, resumed, replayed and skipped all steps')
      }
      console.log(width, 'tutorial completed', Math.round((Date.now() - started) / 1000), 'seconds')
      await p.close()
    }
  if (!process.env.GUIDE_ONLY) {
    const p = await setup(390, 844)
    await p.evaluate(() =>
      Promise.race([
        navigator.serviceWorker.ready.then(() => true),
        new Promise((_, no) => setTimeout(() => no(Error('Worker timeout')), 22000)),
      ]),
    )
    await tap(p, 'guide:skip')
    await p.context().setOffline(true)
    await p.reload()
    await tap(p, 'open:profile')
    await tap(p, 'open:custom')
    const name = p.locator('#username')
    await name.fill('نیما')
    await name.press('Escape')
    assert.equal(await name.inputValue(), 'نیما')
    await tap(p, 'pick:hair:1')
    assert.equal(await p.evaluate(() => document.activeElement.dataset.do), 'pick:hair:1')
    await name.press('Enter')
    assert.equal((await read(p)).person.name, 'نیما')
    await tap(p, 'open:jobs')
    await tap(p, 'hire:shop')
    await tap(p, 'claim:0')
    await tap(p, 'open:first')
    await tap(p, 'invoice:100')
    assert.equal((await read(p)).intro, false)
    await tap(p, 'invoice:150')
    await tap(p, 'sort:coat')
    await tap(p, 'open:assets')
    await tap(p, 'short:car')
    await p.waitForFunction(() => window.heard.includes('audio/broke.mp3'))
    await tap(p, 'buy:suit')
    await tap(p, 'confirm')
    await tap(p, 'open:phone')
    await tap(p, 'open:fund')
    await tap(p, 'borrow')
    assert.equal((await read(p)).debt, 4e6)
    await tap(p, 'open:finance')
    await tap(p, 'open:fund')
    await tap(p, 'repay')
    await tap(p, 'open:assets')
    await tap(p, 'tab:gold')
    assert.equal(await p.locator('[role="tab"][aria-selected="true"]').innerText(), 'طلا')
    await tap(p, 'close')
    await tap(p, 'open:settings')
    await tap(p, 'quality')
    await p.locator('input[data-volume="voice"]').fill('39')
    await tap(p, 'close')
    await p.reload()
    assert.equal((await read(p)).volumes.voice, 39)
    assert.equal((await read(p)).debt, 0)
    const cdp = await p.context().newCDPSession(p)
    for (const dir of [1, -1]) {
      const x = dir > 0 ? 60 : 320
      for (const [type, dx] of [
        ['touchStart', 0],
        ['touchMove', 20],
        ['touchMove', 120],
        ['touchEnd', 0],
      ]) {
        await cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x: x + dir * dx, y: 380 }],
        })
      }
      await p.waitForTimeout(120)
    }
    assert.equal(p.url(), url)
    assert.equal((await read(p)).place, 1)
    await tap(p, 'open:phone')
    await tap(p, 'open:contracts')
    await tap(p, 'contract:shift')
    await tap(p, 'speed:1')
    await tap(p, 'speed:2')
    await tap(p, 'speed:5')
    let decisions = 0
    for (let i = 0; i < 7; i++) {
      await p.waitForSelector(
        '#shade:not([hidden]) #sheet:is([data-page="event"],[data-page="receipt"])',
        { timeout: 31000 },
      )
      if (await p.locator('#sheet[data-page=receipt]').count()) break
      await tap(p, 'sound')
      await tap(p, 'sound')
      await p.locator('.choice:enabled').last().tap()
      await p.waitForSelector('#shade', { state: 'hidden' })
      decisions++
    }
    const paid = await read(p)
    assert.equal(paid.contract.completed, 1)
    assert.ok(paid.paid === 1 && paid.date.m === 2 && paid.job === 'shop')
    await shot(p, 'salary')
    await tap(p, 'close')
    await tap(p, 'speed:0')
    console.log('Offline career', paid.days, 'days', decisions, 'decisions, paid', paid.cash)
    const s = makeState()
    Object.assign(s, { health: 0, energy: 0, stress: 98, cash: 0, job: 'boss', next: 99, place: 0 })
    await load(p, s)
    assert.equal(await p.locator('#person svg').first().getAttribute('data-feeling'), 'ill')
    for (let i = 0; i < 8; i++) {
      await tap(p, 'open:life')
      await tap(p, 'act:rest')
    }
    assert.equal((await read(p)).job, null)
    await shot(p, 'sickleave')
    const poor = makeState()
    poor.cash = -9e6
    await load(p, poor)
    await tap(p, 'open:phone')
    await tap(p, 'open:rescue')
    await tap(p, 'restart')
    assert.equal((await read(p)).cash, 0)
    const rich = makeState()
    Object.assign(rich, {
      cash: 11e8,
      goal: 6,
      paid: 10,
      rep: 85,
      skill: 79,
      owned: { stand: true, apartment: true },
    })
    await load(p, rich)
    await tap(p, 'claim:6')
    await tap(p, 'open:city')
    for (const action of ['branch', 'hire', 'brand', 'shares', 'home', 'school', 'park', 'hospital']) {
      await tap(p, 'plan:' + action)
      await tap(p, 'city:' + action)
      await inspect(p, 'city ' + action)
      if (['school', 'park', 'hospital'].includes(action)) {
        assert.equal(await p.locator('#stage').getAttribute('data-location'), action)
        await p.waitForTimeout(700)
        await shot(p, action)
        await tap(p, 'open:city')
      }
    }
    await shot(p, 'city')
    await p.reload()
    const c = (await read(p)).city
    assert.equal(c.staff, 1)
    assert.equal(c.brand, 1)
    assert.equal(c.homes, 1)
    assert.equal(c.shares, 1)
    assert.equal(c.influence, 70)
    await tap(p, 'open:goals')
    await tap(p, 'award:builder')
    assert.equal((await read(p)).awards.builder, true)
    console.log('Post-crown, emergency and local reload passed')
    const corrupt = '{"version":1,"cash":"x"}'
    await p.addInitScript(
      ([k, broken]) => {
        if (!sessionStorage.corruption) {
          localStorage.removeItem(k + '-bak')
          localStorage.setItem(k, broken)
          sessionStorage.corruption = 'true'
        }
      },
      [key, corrupt],
    )
    let prompts = 0
    p.on('dialog', (d) => {
      prompts++
      return d.dismiss()
    })
    await p.reload()
    await tap(p, 'open:jobs')
    await tap(p, 'hire:shop')
    await p.reload()
    assert.equal(prompts, 2)
    assert.equal(await p.evaluate((k) => localStorage.getItem(k), key), corrupt)
    console.log('Declining overwrite protects the wallet on reload')
    await p.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
