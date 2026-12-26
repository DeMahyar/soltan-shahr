import { createStore } from './store.js'
import { age, netWorth, milestone, finances } from './simulation.js'
import { months, places, goals, sceneFor, stats } from './content.js'
import { panel } from './panels.js'
import { avatar } from './avatar.js'
import { icon } from './icons.js'
import { shell, format, changeScene, sign, effects } from './ui.js'

const $ = (sel) => document.querySelector(sel)
const seed = () => Math.floor(Math.random() * 4294967296)
let storage
try {
  storage = window.localStorage
} catch {}
const store = createStore(storage, seed())
const context = {}
let pages = [],
  lastActor = '',
  lastScene = '',
  lastMoney,
  lastKey = '',
  lastMood = '',
  noticeId,
  poseId,
  bubbleId,
  closeId
const current = () => pages[pages.length - 1]
const app = $('#app')
app.innerHTML = shell()
const overlay = $('#shade'),
  sheet = $('#sheet')
let audio
function sound(type = 'tap') {
  if (store.state.muted) return
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') audio.resume()
    if (audio.state !== 'running') return
    const osc = audio.createOscillator(),
      gain = audio.createGain()
    const t = audio.currentTime,
      coin = type === 'money',
      duration = coin ? 0.27 : 0.08
    osc.type = coin ? 'sine' : 'triangle'
    osc.frequency.setValueAtTime(coin ? 1240 : 520, t)
    osc.frequency.exponentialRampToValueAtTime(coin ? 1750 : 240, t + 0.052)
    gain.gain.setValueAtTime(0.043, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    osc.connect(gain)
    gain.connect(audio.destination)
    osc.start()
    osc.stop(t + duration)
  } catch {}
}
function notice(text, html = false) {
  const el = $('#notice')
  clearTimeout(noticeId)
  el.hidden = false
  if (html) el.innerHTML = text
  else el.textContent = text
  noticeId = setTimeout(() => (el.hidden = true), 2600)
}
function say(text) {
  clearTimeout(bubbleId)
  const el = $('#bubble')
  el.textContent = text
  el.hidden = false
  bubbleId = setTimeout(() => (el.hidden = true), 2600)
}
function renderActor(mood = '') {
  const s = store.state
  const k = [
    JSON.stringify(s.person),
    s.place,
    age(s) >= 32,
    age(s) >= 45,
    s.job,
    s.energy < 18,
    s.health < 35,
    s.joy < 25,
    s.stress > 80,
    netWorth(s) >= 35000000,
  ].join('/')
  if (lastActor !== k || lastMood !== mood) {
    const changing = !!lastActor && lastActor !== k
    lastActor = k
    lastMood = mood
    $('#person').innerHTML = avatar(s, 'player', mood)
    if (changing && !s.quiet)
      $('#person').animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 420 })
  }
}
function render() {
  const s = store.state
  $('#stage').classList.toggle('quiet', s.quiet)
  const { photo: bg, title } = sceneFor(s)
  if (bg !== lastScene) {
    lastScene = bg
    $('#bubble').hidden = true
    changeScene(bg)
  }
  $('#location').textContent = title
  $('time').textContent = format(s.date.d) + ' ' + months[s.date.m - 1]
  $('#income').textContent = sign(finances(s).income)
  for (const key of ['health', 'energy', 'joy']) {
    const el = $('#g-' + key)
    el.style.width = s[key] + '%'
    el.closest('button').setAttribute('aria-label', stats[key] + ' ' + format(s[key]) + ' از ۱۰۰')
  }
  const task = goals[s.goal]
  const ready = milestone(s)
  const buttons = { jobs: 'کاریابی', learn: 'آموزش', finance: 'حساب', phone: 'گوشی', assets: 'بازار' }
  const target = task?.target || 'goals'
  $('#task').textContent = task?.name || 'سلطان شهر'
  const hints = [
    'یک شغل پیدا کن',
    'مهارت ۱۰ کسب کن',
    'حقوق ماه اول',
    '۲۰ اعتبار بگیر',
    'دکه یا مغازه بخر',
    'صاحب خانه شو',
    '۳۵۰ میلیون ثروت',
  ]
  $('#tip').textContent = ready ? format(task.reward) + ' تومان' : hints[s.goal] || 'مسیر موفقیت تو'
  $('#task').classList.toggle('long-title', task?.name.length > 13)
  $('#task-action').textContent = ready ? 'دریافت' : buttons[target] || 'هدف‌ها'
  $('.action-goal').dataset.do = ready ? 'claim:' + s.goal : 'open:' + target
  const play = $('.clock button:last-child')
  const next = { 0: 1, 1: 2, 2: 5, 5: 1 }[s.speed]
  play.dataset.do = 'speed:' + next
  play.setAttribute(
    'aria-label',
    s.speed ? 'سرعت ' + format(s.speed) + '، تغییر به ' + format(next) : 'پخش زمان',
  )
  play.innerHTML = s.speed ? format(s.speed) + '×' : icon('play')
  $('.clock').classList.toggle('running', s.speed > 0)
  $('.clock button:first-child').setAttribute('aria-pressed', String(!s.speed))
  const wallet = $('#balance')
  wallet.textContent = format(s.cash)
  wallet.className =
    (s.cash < 0 ? 'debt ' : '') +
    (wallet.textContent.length > 14 ? 'huge' : wallet.textContent.length > 11 ? 'many' : '')
  if (lastMoney != null && s.cash !== lastMoney && !s.quiet)
    wallet.animate([{ transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 380 })
  lastMoney = s.cash
  renderActor()
}
function draw(keep = false) {
  const pos = keep ? $('.sheet-body')?.scrollTop : 0
  clearTimeout(closeId)
  overlay.hidden = false
  overlay.classList.remove('closing')
  sheet.innerHTML = panel(current(), store.state, context, pages.length > 1)
  sheet.dataset.page = current()
  $('.sheet-body').scrollTop = pos || 0
  for (const el of $('#stage').children) if (el !== overlay && el.id !== 'notice') el.inert = true
}
function show(page, how = 'push') {
  $('#bubble').hidden = true
  if (page === 'custom') context.draft = { ...store.state.person }
  if (how === 'root') pages = []
  if (how === 'replace') pages.pop()
  if (pages.includes(page)) pages = pages.slice(0, pages.indexOf(page))
  pages.push(page)
  draw()
}
function close() {
  if (store.state.event) return
  pages = []
  for (const el of $('#stage').children) el.inert = false
  overlay.classList.add('closing')
  closeId = setTimeout(
    () => {
      overlay.hidden = true
      overlay.classList.remove('closing')
      sheet.innerHTML = ''
    },
    store.state.quiet ? 0 : 165,
  )
}
function back() {
  if (!current() || store.state.event) return
  if (pages.length === 1) return close()
  pages.pop()
  draw()
}
window.gameBack = () => {
  if (current()) {
    back()
    return true
  }
  return false
}
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') back()
})
function react(mood) {
  clearTimeout(poseId)
  $('#actor').classList.remove('cheer', 'sigh')
  renderActor(mood)
  void $('#actor').offsetHeight
  $('#actor').classList.add(mood === 'yay' ? 'cheer' : 'sigh')
  poseId = setTimeout(() => {
    renderActor()
    $('#actor').classList.remove('cheer', 'sigh')
  }, 1450)
}
function reward(amount) {
  if (amount > 0) sound('money')
  if (store.state.quiet) return
  const v = document.createElement('span')
  v.className = 'float-money ' + (amount < 0 ? 'negative' : '')
  v.innerHTML = icon('coin') + '<bdi dir="ltr">' + sign(amount) + '</bdi>'
  $('#moneyFx').appendChild(v)
  setTimeout(() => v.remove(), 1800)
}
const resetClock = () => {
  remaining = 4000
}
function send(kind, id) {
  const fb = store.send(kind, id),
    s = store.state
  if (!fb.ok) {
    notice(fb.reason)
    return
  }
  render()
  if (['act', 'choose', 'tick'].includes(kind)) resetClock()
  if (['act', 'choose', 'tick', 'motion'].includes(kind)) updateLight()
  if (kind === 'tick' && fb.ready) notice('پاداش هدف آماده است!')
  if (fb.receipt) {
    context.receipt = fb.receipt
    show('receipt', 'root')
    if (fb.receipt.pay > 0) reward(fb.receipt.pay)
    react(fb.amount >= 0 ? 'yay' : 'sad')
    return
  }
  if (s.event) {
    show('event', 'root')
    return
  }
  if (kind === 'tick') {
    const alert = s.energy === 0 ? 'انرژی ندارم، وقت استراحته!' : s.stress >= 85 ? 'یه چای می‌چسبه!' : ''
    if (alert && lastKey !== alert) say(alert)
    lastKey = alert
    return
  }
  if (kind === 'place') return
  if (kind === 'speed') {
    if (current() === 'time') close()
    updateLight()
    return
  }
  const keep = ['gold', 'meal', 'sound', 'motion'].includes(kind)
  if (keep) draw(true)
  else if (current()) close()
  if (fb.amount) reward(fb.amount)
  if (!keep) {
    const negative = fb.effects && (fb.effects.joy < 0 || (fb.effects.stress > 0 && !fb.effects.cash))
    react(negative ? 'sad' : 'yay')
  }
  if (fb.effects) notice('<strong>' + fb.text + '</strong><div>' + effects(fb.effects) + '</div>', true)
  else if (fb.text) notice(fb.text + (fb.ready ? ' • جایزه‌ات آماده است!' : ''))
  if (store.error) notice('ذخیره انجام نشد. فضای دستگاه را بررسی کن.')
}
function click(code) {
  const [cmd, arg, delta] = code.split(':'),
    s = store.state
  const d = context.draft
  if (cmd === 'open') show(arg)
  else if (cmd === 'tab') {
    if (arg.startsWith('location')) {
      send('place', +arg.slice(8))
      draw()
    } else show(arg, 'replace')
  } else if (cmd === 'close') close()
  else if (cmd === 'back') back()
  else if (cmd === 'move') send('place', (s.place + +arg + places.length) % places.length)
  else if (cmd === 'place') {
    send('place', +arg)
    close()
  } else if (cmd === 'pose') {
    react('yay')
    const lines = [
      s.job ? 'این ماه هم می‌ترکونم!' : 'وقتشه یه کار پیدا کنم!',
      s.energy < 30 ? 'یه چرت کوتاه لازمه!' : 'چای می‌چسبه، نه؟',
      'سلام! من ' + s.person.name + ' هستم.',
      goals[s.goal]?.tip || 'این شهر مال ماست!',
    ]
    say(lines[poseCount++ % lines.length])
  } else if (cmd === 'pick' || cmd === 'gender') {
    d.name = $('#username').value
    if (cmd === 'gender') {
      const defaults = ['امیر', 'نگین']
      if (d.name === defaults[d.gender]) d.name = defaults[+arg]
      d.gender = +arg
    } else {
      const k = arg === 'shirt' && s.owned.suit ? 4 : 3
      d[arg] = (d[arg] + +delta + k) % k
    }
    draw(true)
  } else if (cmd === 'saveperson') {
    d.name = $('#username').value.trim()
    if (!d.name) {
      notice('یک نام وارد کن')
      $('#username').focus()
      return
    }
    send('custom', d)
  } else if (cmd === 'buy' || cmd === 'sell') {
    context.confirm = { kind: cmd, id: arg }
    show('trade')
  } else if (cmd === 'confirm') send(context.confirm.kind, context.confirm.id)
  else if (cmd === 'save') {
    store.save()
    notice(store.error ? 'امکان ذخیره وجود ندارد' : 'بازی روی دستگاه ذخیره شد')
  } else if (cmd === 'reset') {
    store.reset(seed())
    resetClock()
    updateLight()
    render()
    show('custom', 'root')
  } else send(cmd, arg != null && Number.isFinite(+arg) ? +arg : arg)
}
let poseCount = 0
app.addEventListener('click', (e) => {
  if (overlay.classList.contains('closing') && overlay.contains(e.target)) return
  if (e.target === overlay) return close()
  const b = e.target.closest('button[data-do]')
  if (!b || b.disabled) return
  sound()
  click(b.dataset.do)
})
let startX = 0,
  startY = 0
app.addEventListener(
  'touchstart',
  (e) => {
    startX = e.touches[0].clientX
    startY = e.touches[0].clientY
  },
  { passive: true },
)
app.addEventListener(
  'touchend',
  (e) => {
    const dx = e.changedTouches[0].clientX - startX,
      dy = e.changedTouches[0].clientY - startY
    if (!current() && Math.abs(dx) > 65 && Math.abs(dy) < 50) click('move:' + (dx < 0 ? 1 : -1))
  },
  { passive: true },
)
let remaining = 4000,
  lastTime = performance.now()
// At fast speed keep daylight steady to avoid flashing twice per second.
function updateLight() {
  const s = store.state
  const phase = 1 - remaining / 4000
  const dusk = phase > 0.56 && phase < 0.92 && s.speed < 2 && !s.quiet
  $('#stage').classList.toggle('dusk', dusk)
}
function tick() {
  const now = performance.now(),
    dt = Math.min(300, now - lastTime)
  lastTime = now
  if (document.hidden || current() || !store.state.speed) return
  remaining -= dt * store.state.speed
  updateLight()
  if (remaining <= 0) send('tick')
}
document.addEventListener('visibilitychange', () => {
  lastTime = performance.now()
  if (document.hidden) store.save()
})
window.addEventListener('pagehide', () => store.save())
render()
if (store.error) notice('ذخیره روی این دستگاه در دسترس نیست')
if (store.state.event) show('event', 'root')
setInterval(tick, 100)
if (
  !window.localArt &&
  'serviceWorker' in navigator &&
  location.protocol !== 'file:' &&
  location.hostname !== 'game.local'
) {
  navigator.serviceWorker.register('./sw.js').catch(() => notice('حالت آفلاین وب هنوز آماده نیست'))
}
