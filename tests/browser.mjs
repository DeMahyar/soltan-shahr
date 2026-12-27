import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { makeState } from '../src/simulation.js'
import { events } from '../src/events.js'
const out = 'test-results/'
mkdirSync(out, { recursive: true })
const url = process.env.GAME_URL || 'http://127.0.0.1:3000/'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--no-sandbox'],
})
const issues = []
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
})
const page = await context.newPage()
const key = 'soltan-shahr-v1'
const state = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
const save = async (s) => {
  await page.evaluate(([k, s]) => sessionStorage.setItem('test-fixture', JSON.stringify(s)), [key, s])
  await page.reload()
  await ready()
}
const view = async (name) => page.screenshot({ path: out + name + '.png' })
const inspect = async (name) => {
  await page.evaluate(() =>
    Promise.all(
      document
        .getElementById('sheet')
        .getAnimations()
        .map((anim) => anim.finished),
    ),
  )
  const result = await page.evaluate(() => {
    const size = (el) => el.getBoundingClientRect()
    const bad = []
    for (const el of document.querySelectorAll('button,input')) {
      if (!el.offsetWidth || el.closest('[inert]')) continue
      const r = size(el)
      if (r.width < 39.9 || r.height < 39.9)
        bad.push((el.dataset.do || el.id) + ' ' + r.width + 'x' + r.height)
    }
    for (const el of document.querySelectorAll(
      '#stage header button,nav button,nav button span,.clock,.clock button,.quest,.action-goal,.sheet-body',
    )) {
      const r = size(el)
      if (!r.width || !r.height) continue
      if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5)
        bad.push((el.className || el.tagName) + ' out of viewport')
      if (el.className === 'sheet-body' && el.scrollWidth > el.clientWidth + 1)
        bad.push('sheet overflow')
    }
    const match = (a, b) => {
      const x = size(document.querySelector(a)),
        y = size(document.querySelector(b))
      return x.left < y.right && x.right > y.left && x.top < y.bottom && x.bottom > y.top
    }
    if (
      match('.calendar-btn', '.settings') ||
      match('.finance', '.gauges') ||
      match('.gauges', '#actor') ||
      match('.prompt-row', '#actor') ||
      match('.prompt-row', 'nav')
    )
      bad.push('overlap')
    for (const el of document.querySelectorAll('nav .nav-btn>span:last-child')) {
      if (size(el).bottom > size(el.closest('nav')).bottom + 1) bad.push('nav label')
    }
    return bad
  })
  if (result.length) issues.push([name, result])
}
const ready = async () => {
  await page.waitForSelector('#person svg')
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((img) => img.decode()))
  })
}
const click = async (cmd) => {
  const b = page
    .locator(((await page.locator('#shade').isVisible()) ? '#sheet ' : '') + '[data-do="' + cmd + '"]')
    .first()
  await b.tap({ timeout: 4000 })
  if (await page.locator('#shade.closing').count())
    await page.waitForSelector('#shade', { state: 'hidden', timeout: 1500 })
}
const doc = () => page.locator('#sheet').getAttribute('data-page')
page.on('pageerror', (err) => issues.push(err.message))
page.on('console', (m) => {
  if (m.type() === 'error') issues.push(m.text())
})
try {
  await page.addInitScript(() => {
    const data = sessionStorage.getItem('test-fixture')
    if (data) {
      localStorage.setItem('soltan-shahr-v1', data)
      sessionStorage.removeItem('test-fixture')
    }
  })
  await page.goto(url)
  await page.locator('[data-do="guide:skip"]').tap()
  await ready()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await ready()
  assert.equal(await page.locator('#location').textContent(), 'محله')
  console.log('Offline launch and local assets passed')
  for (const [w, h] of [
    [320, 568],
    [360, 640],
    [360, 800],
    [375, 667],
    [390, 844],
    [412, 915],
    [430, 932],
    [480, 800],
    [768, 1024],
    [1024, 1366],
    [800, 600],
    [1366, 768],
    [1600, 900],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    await ready()
    await inspect(w + 'x' + h)
    if ([320, 390, 768, 1366].includes(w)) await view('room-' + w)
  }
  console.log('Viewport sweep', issues)
  await page.setViewportSize({ width: 320, height: 568 })
  for (const route of [
    'profile',
    'custom',
    'phone',
    'life',
    'jobs',
    'assets',
    'finance',
    'stats',
    'map',
    'city',
    'contracts',
    'time',
    'settings',
    'quick',
    'goals',
    'bonus',
  ]) {
    if (route === 'contracts') await click('open:phone')
    if (route === 'city') await click('open:assets')
    if (route === 'custom') await click('open:profile')
    if (['quick', 'goals', 'bonus'].includes(route)) await click('open:life')
    await click('open:' + route)
    assert.equal(await doc(), route)
    await inspect(route)
    await view('panel-' + route)
    await click('close')
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await click('open:profile')
  await click('open:custom')
  await page.locator('input').fill('نگین')
  await click('gender:1')
  await click('pick:hair:1')
  await click('pick:face:1')
  await click('pick:shirt:1')
  await view('custom')
  await click('saveperson')
  assert.deepEqual((await state()).person, { name: 'نگین', gender: 1, hair: 1, face: 1, shirt: 1 })
  await click('open:map')
  await click('place:0')
  assert.equal(await page.locator('#location').textContent(), 'اتاق اجاره‌ای')
  await click('open:map')
  await click('place:1')
  await page.waitForTimeout(600)
  await view('street')
  await click('open:jobs')
  await click('hire:shop')
  assert.equal((await state()).job, 'shop')
  await click('open:goals')
  await click('claim:0')
  await click('open:life')
  await click('open:bonus')
  await click('bonus')
  await click('open:finance')
  await click('tab:diet')
  await click('meal:0')
  await click('tab:diary')
  await click('close')
  await click('open:jobs')
  await click('tab:learn')
  await click('act:course')
  await click('open:phone')
  await click('act:call')
  assert.equal((await state()).days, 2)
  await click('speed:1')
  await click('speed:2')
  await click('speed:5')
  await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).days >= 3, key)
  await click('open:profile')
  const paused = (await state()).days
  await page.waitForTimeout(1020)
  assert.equal((await state()).days, paused)
  await click('close')
  await page.waitForSelector('[data-page="event"]', { timeout: 8000 })
  const saved = await state()
  assert.ok(saved.event)
  await view('event')
  await page.reload()
  await ready()
  assert.deepEqual(await state(), saved)
  await click('choose:0')
  await click('speed:0')
  assert.equal((await state()).event, null)
  await page.waitForTimeout(2600)
  await view('work')
  const sample = makeState()
  sample.date.d = 31
  sample.next = 100
  sample.job = 'shop'
  sample.account.wage = 6300000
  sample.account.cost = 2100000
  await save(sample)
  await click('open:time')
  await click('speed:5')
  assert.equal(await doc(), 'time')
  await click('close')
  await page.waitForSelector('[data-page="receipt"]', { timeout: 4500 })
  await view('pay')
  assert.equal((await state()).date.m, 2)
  await click('close')
  await click('speed:0')
  await click('open:assets')
  await click('buy:suit')
  await click('confirm')
  assert.equal((await state()).owned.suit, true)
  await click('open:assets')
  await click('tab:owned')
  await click('sell:suit')
  await click('confirm')
  await click('open:assets')
  await click('tab:gold')
  await click('gold:1')
  assert.equal((await state()).gold, 1)
  await click('gold:-1')
  await click('close')
  await click('open:settings')
  await click('motion')
  await click('sound')
  await click('save')
  await click('open:guide')
  await click('back')
  await click('open:reset')
  await click('reset')
  assert.equal((await state()).days, 0)
  assert.equal(await doc(), 'custom')
  const trusted = makeState()
  trusted.rep = 20
  await save(trusted)
  await click('open:phone')
  await click('open:fund')
  await click('borrow')
  assert.equal((await state()).debt, 12000000)
  await click('open:finance')
  await click('open:fund')
  await click('repay')
  assert.equal((await state()).cash, trusted.cash)
  const large = makeState()
  large.person.name = 'نام شخصیت بلند'
  large.cash = 1520360300
  await page.setViewportSize({ width: 320, height: 568 })
  await save(large)
  await view('long')
  await page.setViewportSize({ width: 320, height: 568 })
  await inspect('long')
  for (const ev of events) {
    const s = makeState()
    s.event = ev.id
    s.cash = -2500000
    await save(s)
    await inspect(ev.id)
    assert.ok((await page.locator('.choice:enabled').count()) > 0)
  }
  console.log(
    'Character, employment, goals, economy, controls, events, recovery, assets, phone, settings passed',
  )
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
