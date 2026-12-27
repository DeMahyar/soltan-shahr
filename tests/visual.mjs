import { chromium } from 'playwright'
import { existsSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { makeState } from '../src/simulation.js'
import { jobs } from '../src/content.js'
const root = 'test-results/review/'
mkdirSync(root, { recursive: true })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--no-sandbox'],
})
const failures = []
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1.75,
    reducedMotion: 'reduce',
  })
  p.on('pageerror', (e) => failures.push(e.message))
  p.on('response', (r) => {
    if (!r.ok()) failures.push(r.url())
  })
  const open = async (key) => {
    await p
      .locator(
        '#shade:not([hidden]) #sheet [data-do="' +
          key +
          '"],#stage:not(:has(#shade:not([hidden]))) [data-do="' +
          key +
          '"]',
      )
      .first()
      .tap({ timeout: 5000 })
  }
  const hide = async () => {
    await open('close')
    await p.waitForSelector('#shade', { state: 'hidden' })
  }
  const shot = async (name, actor = false) => {
    await p.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((im) => im.decode()))
      await Promise.all(
        [...document.querySelectorAll('svg image')].map((im) => {
          const tmp = new Image()
          tmp.src = im.getAttribute('href')
          return tmp.decode()
        }),
      )
    })
    await p.waitForTimeout(100)
    if (actor) {
      await p.locator('#actor').screenshot({ path: root + name + '.png' })
    } else await p.screenshot({ path: root + name + '.png' })
  }
  await p.addInitScript(() => {
    const s = sessionStorage.getItem('scenario')
    if (s) localStorage.setItem('soltan-shahr-v1', s)
  })
  await p.goto(process.env.GAME_URL || 'http://127.0.0.1:3000/')
  await p.locator('[data-do="guide:skip"]').tap()
  await p.waitForSelector('#person svg')
  const scene = async (s) => {
    await p.evaluate((s) => sessionStorage.setItem('scenario', JSON.stringify(s)), s)
    await p.reload()
    await p.waitForSelector('#person svg')
  }
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await p.context().setOffline(true)
  await shot('01-street')
  for (const [i, page] of [
    'life',
    'jobs',
    'assets',
    'phone',
    'profile',
    'settings',
    'map',
    'finance',
    'time',
    'stats',
  ].entries()) {
    await open('open:' + page)
    const name = String(i + 2).padStart(2, '0') + '-' + page
    await shot(name)
    if (page === 'profile') {
      await open('open:custom')
      await open('gender:1')
      await open('pick:face:1')
      await open('pick:shirt:1')
      await p.locator('input').fill('نگین')
      await p.locator('input').blur()
      await shot('12-custom')
    }
    await hide()
  }
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await open('speed:1')
  await p.waitForSelector('#stage.dusk', { timeout: 5500 })
  await open('speed:0')
  await p.waitForTimeout(1000)
  await shot('13-night')
  const movement = await p
    .locator('#actor')
    .evaluate((el) => el.getAnimations({ subtree: true }).map((a) => a.animationName))
  for (const expected of ['blink', 'breath', 'weightShift', 'look', 'fingers'])
    assert.ok(movement.includes(expected), expected + ' missing from ' + movement.join(', '))
  await p.emulateMedia({ reducedMotion: 'reduce' })
  for (let gender = 0; gender < 2; gender++) {
    for (const [index, job] of [null, null, null, null, 'shop', 'mechanic', 'rider'].entries()) {
      const s = makeState()
      s.person = { name: 'شهروند', gender, face: index % 3, hair: index % 3, shirt: job ? 0 : index }
      if (job) {
        s.job = job
        s.place = 2
      }
      if (index === 3) s.owned.suit = true
      await scene(s)
      assert.equal(await p.locator('#actor [data-layer=hand]').count(), 1)
      await shot('rig-' + gender + '-' + index, true)
    }
  }
  for (const [i, photo] of [
    'home',
    'work',
    'garage',
    'bakery',
    'boutique',
    'showroom',
    'office',
    'apartment',
    'tower',
    'villa',
  ].entries()) {
    const s = makeState()
    s.place = [0, 2, 2, 2, 4, 5, 2, 0, 0, 0][i]
    s.job = [null, 'shop', 'mechanic', 'bakery', 'sales', null, 'dev', 'boss', 'boss', 'boss'][i]
    s.person.gender = i % 2
    s.person.name = i % 2 ? 'نگین' : 'امیر'
    if (i >= 7) {
      s.owned[photo] = true
      s.owned.suit = true
      s.person.shirt = 3
      s.date.y = 1419
    }
    if (s.job) s.goal = i >= 7 ? 6 : 1
    await scene(s)
    assert.equal(await p.locator('#stage').getAttribute('data-location'), photo)
    await shot(i + 14 + '-' + photo)
  }
  const s = makeState()
  s.event = 'bread'
  await scene(s)
  await shot('24-decision')
  s.event = null
  s.cash = 35000000
  s.date.y = 1435
  s.person.face = 2
  await scene(s)
  await shot('25-mature')
  await open('open:assets')
  await open('buy:bike')
  await shot('26-buy')
  await hide()
  s.job = jobs[0].id
  s.person.gender = 1
  s.energy = 8
  s.stress = 92
  s.date.y = 1405
  s.person.face = 0
  s.place = 2
  await scene(s)
  await shot('27-tired')
  await p.setViewportSize({ width: 360, height: 640 })
  await scene(makeState())
  await shot('28-small')
  assert.deepEqual(failures, [])
  console.log(
    'All rooms, panels, low energy, ageing, 14 wardrobe variants, motion and offline night transition passed.',
  )
} finally {
  await browser.close()
}
