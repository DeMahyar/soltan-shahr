import { chromium } from 'playwright'
import { existsSync, mkdirSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { makeState } from '../src/simulation.js'
import { jobs } from '../src/content.js'
mkdirSync('test-results', { recursive: true })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--no-sandbox'],
})
const page = await browser.newPage({ offline: true, viewport: { width: 393, height: 873 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('request', (req) => {
  if (req.url().startsWith('http') && req.url() !== 'https://portable.test/') errors.push(req.url())
})
const ready = async () => {
  await page.waitForSelector('#person svg', { timeout: 5000 })
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.querySelectorAll('.scene img')].map((img) => img.decode()))
  })
}
try {
  await page.addInitScript(() => {
    const data = sessionStorage.getItem('sample')
    if (data) {
      localStorage.setItem('soltan-shahr-v1', data)
      sessionStorage.removeItem('sample')
    }
  })
  const html = await readFile('build/SoltanShahr.html')
  await page.route('https://portable.test/', (route) =>
    route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }),
  )
  await page.goto('https://portable.test/')
  await ready()
  await page.locator('[data-do="open:map"]').first().click()
  await page.locator('[data-do="place:0"]').click()
  await page.reload()
  await ready()
  assert.equal(await page.locator('#location').textContent(), 'خانه من')
  for (const [id, index] of ['home', 'apartment', ...jobs.map((j) => j.id)].map((x, i) => [x, i])) {
    let s = makeState()
    s.place = 0
    if (index > 1) {
      s.place = 2
      s.job = id
    } else if (index === 1) {
      s.person.shirt = 3
      s.owned = { apartment: true, suit: true }
      s.date.y = 1422
    }
    s.person.gender = index % 2 ? 0 : 1
    s.person.hair = index % 3
    await page.evaluate((data) => sessionStorage.setItem('sample', JSON.stringify(data)), s)
    await page.reload()
    await ready()
    if (['apartment', 'mechanic', 'dev', 'labor', 'boss', 'bakery'].includes(id))
      await page.screenshot({ path: 'test-results/' + id + '.png' })
    assert.ok(
      await page
        .locator('.scene img')
        .evaluateAll((imgs) => imgs.length && imgs.every((img) => img.naturalWidth > 800)),
    )
  }
  await page.setViewportSize({ width: 1280, height: 800 })
  await ready()
  await page.locator('[data-do="open:map"]').click()
  await page.evaluate(() => Promise.all(Array.from(document.images).map((i) => i.decode())))
  assert.deepEqual(errors, [])
  console.log('Portable build passed offline, with local saves, home upgrades, map and all uniforms')
} finally {
  await browser.close()
}
