import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { extname } from 'node:path'
import assert from 'node:assert/strict'
const apk = 'build/SoltanShahr-test.apk'
const run = (...args) => execFileSync('unzip', args, { maxBuffer: 10e6 })
const files = run('-Z1', apk).toString().trim().split('\n')
const resources = new Map()
for (const path of files.filter((p) => p.startsWith('assets/'))) {
  const payload = run('-p', apk, path)
  const name = path.slice(7)
  assert.ok(payload.equals(readFileSync('dist/' + name)), name + ' differs from web build')
  resources.set('/' + name, payload)
}
for (const name of readdirSync('dist/art')) assert.ok(resources.has('/art/' + name))
for (const name of ['classes.dex', 'resources.arsc', 'AndroidManifest.xml'])
  assert.ok(files.includes(name))
console.log(resources.size, 'APK resources match web bundle byte for byte')
mkdirSync('test-results', { recursive: true })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--no-sandbox'],
})
try {
  const page = await browser.newPage({
    offline: true,
    isMobile: true,
    hasTouch: true,
    viewport: { width: 360, height: 640 },
    deviceScaleFactor: 1.5,
  })
  const errors = []
  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css',
    '.woff2': 'font/woff2',
    '.webmanifest': 'application/manifest+json',
  }
  page.on('pageerror', (err) => errors.push(err.message))
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    const file = resources.get(url.pathname)
    if (url.origin !== 'https://game.local' || !file) {
      errors.push(url.href)
      return route.abort()
    }
    return route.fulfill({ body: file, contentType: mime[extname(url.pathname)] })
  })
  await page.goto('https://game.local/index.html')
  await page.waitForSelector('#person svg')
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const tap = async (key) =>
    page
      .locator('[data-do="' + key + '"]')
      .first()
      .tap({ timeout: 8000 })
  await tap('open:jobs')
  await tap('hire:shop')
  await page.waitForTimeout(800)
  await tap('open:time')
  await tap('speed:5')
  await page.waitForFunction(() => document.querySelector('time').textContent.startsWith('۲ '), null, {
    timeout: 8000,
  })
  await tap('speed:0')
  await page.reload()
  await page.waitForSelector('.scene.work')
  await tap('open:settings')
  await tap('motion')
  await tap('close')
  assert.ok(await page.locator('#stage.quiet').count())
  await page.waitForTimeout(700)
  await page.screenshot({ path: 'test-results/apk-assets.png' })
  assert.deepEqual(errors, [])
  console.log('Offline Chromium with APK content at 4x CPU slowdown passed smoke test')
} finally {
  await browser.close()
}
