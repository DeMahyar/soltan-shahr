import { createGuide } from './guide.js'
import { audioBus } from './sound.js'
import { feeling, feelings, reactionFor } from './character.js'
import { lines } from './lines.js'
import { createStore } from './store.js'
import { age, netWorth, milestone, finances } from './simulation.js'
import { assets, months, places, goals, sceneFor, stats } from './content.js'
import { panel } from './panels.js'
import { avatar } from './avatar.js'
import { icon } from './icons.js'
import { sceneUrl, shell, format, changeScene, sign, effects } from './ui.js'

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
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
const quiet = () => reduce.matches || store.state.quiet
let balanceFrame,
  restoreFocus,
  reaction = ''
const current = () => pages[pages.length - 1]
const app = $('#app')
app.innerHTML = shell()
const overlay = $('#shade'),
  sheet = $('#sheet')
const audio = audioBus(() => store.state)
const sound = audio.play
function hideNow() {
  clearTimeout(closeId)
  pages = []
  overlay.hidden = true
  overlay.classList.remove('closing')
  sheet.innerHTML = ''
  for (const el of $('#stage').children) el.inert = false
  document.querySelectorAll('nav .on').forEach((el) => el.classList.remove('on'))
}
const guide = createGuide(store, audio, { show, hide: hideNow, render, current })
let queuedTip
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
function renderActor(mood = reaction) {
  const s = store.state
  const k = [
    JSON.stringify(s.person),
    feeling(s, mood),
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
    const changing = !!lastActor
    lastActor = k
    lastMood = mood
    $('#person').setAttribute('aria-label', s.person.name + '، ' + feelings[feeling(s, mood)])
    $('#person').innerHTML = avatar(s, 'player', mood)
    if (changing && !quiet())
      $('#person').animate([{ opacity: 0.68 }, { opacity: 1 }], { duration: 270, easing: 'ease-out' })
  }
}
function render() {
  const s = store.state
  audio.mix()
  $('#stage').classList.toggle('quiet', quiet())
  $('#stage').classList.toggle('low', s.low)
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
    el.closest('button').classList.toggle('critical', s[key] <= (key === 'health' ? 35 : 25))
    el.style.width = s[key] + '%'
    el.closest('button').setAttribute('aria-label', stats[key] + ' ' + format(s[key]) + ' از ۱۰۰')
  }
  const task = goals[s.goal]
  const ready = milestone(s)
  const buttons = { jobs: 'کاریابی', learn: 'آموزش', finance: 'حساب', phone: 'گوشی', assets: 'بازار' }
  const target = task?.target || 'city'
  $('#task').textContent = task?.name || 'سلطان شهر'
  const hints = [
    'یک شغل پیدا کن',
    'مهارت ۱۰ کسب کن',
    'حقوق ماه اول',
    '۲۰ اعتبار بگیر',
    'دکه یا مغازه بخر',
    'صاحب خانه شو',
    'اعتبار ۶۵ · ۳۵۰ میلیون',
  ]
  $('#tip').textContent = ready ? format(task.reward) + ' تومان' : hints[s.goal] || 'مسیر موفقیت تو'
  $('#tip').classList.toggle('long-hint', s.goal === 6 && !ready)
  $('.current-goal').setAttribute('aria-label', task?.tip || 'مسیر سلطان شهر')
  $('#task').classList.toggle('long-title', task?.name.length > 13)
  $('#task-action').textContent = ready ? 'دریافت' : buttons[target] || 'هدف‌ها'
  $('.action-goal').dataset.do = ready ? 'claim:' + s.goal : 'open:' + target
  if (s.job && !s.intro && s.goal > 0) {
    $('#task').textContent = 'سفارش اول'
    $('#tip').textContent = 'دستمزد فوری'
    $('#task-action').textContent = 'بررسی'
    $('.action-goal').dataset.do = 'open:first'
  } else if (!task) {
    $('#tip').textContent = 'نفوذ ' + format(s.city.influence) + ' از ۱۰۰'
    $('#task-action').textContent = 'شهر'
  }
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
  if (lastMoney !== s.cash) {
    cancelAnimationFrame(balanceFrame)
    if (lastMoney != null && !quiet()) {
      const start = performance.now(),
        from = lastMoney,
        end = s.cash
      const step = (now) => {
        const t = Math.min(1, (now - start) / 430)
        wallet.textContent = format(end + (from - end) * (1 - t) ** 3)
        if (t < 1) balanceFrame = requestAnimationFrame(step)
      }
      balanceFrame = requestAnimationFrame(step)
    }
  }
  lastMoney = s.cash
  renderActor()
}
function draw(keep = false) {
  const active = document.activeElement,
    previous = active.dataset?.do,
    caret = active.id === 'username' ? [active.selectionStart, active.selectionEnd] : null
  if (overlay.hidden) restoreFocus = active
  const pos = keep ? $('.sheet-body')?.scrollTop : 0
  clearTimeout(closeId)
  overlay.hidden = false
  overlay.classList.remove('closing')
  sheet.innerHTML = panel(current(), store.state, context, pages.length > 1)
  sheet.dataset.page = current()
  $('.sheet-body').scrollTop = pos || 0
  const s = store.state
  const constrained = ['event', 'custom', 'reset', 'trade', 'receipt', 'quit', 'invest'].includes(
    current(),
  )
  overlay.classList.toggle('full-shade', constrained)
  sheet.setAttribute('aria-modal', String(constrained))
  for (const el of $('#stage').children)
    if (el !== overlay && el.id !== 'notice' && el.id !== 'mentor')
      el.inert = constrained || el.tagName !== 'NAV'
  for (const tab of sheet.querySelectorAll('.tabs [data-do^="tab:"]')) {
    tab.parentElement.setAttribute('role', 'tablist')
    tab.setAttribute('role', 'tab')
    tab.setAttribute('aria-selected', tab.classList.contains('selected'))
    if (!s.job && tab.dataset.do === 'tab:location2') tab.disabled = true
  }
  for (const b of sheet.querySelectorAll('.speeds button,[data-do^="gender:"]'))
    b.setAttribute('aria-pressed', b.classList.contains('selected'))
  for (const [command, enabled] of Object.entries({
    sound: !s.muted,
    motion: !s.quiet,
    quality: !s.low,
  }))
    sheet.querySelector('[data-do="' + command + '"]')?.setAttribute('aria-pressed', enabled)
  for (const b of document.querySelectorAll('nav button'))
    b.classList.toggle('on', b.dataset.do === 'open:' + pages[0])
  const prior =
    keep &&
    Array.from(sheet.querySelectorAll('button')).find((b) => !b.disabled && b.dataset.do === previous)
  if (keep && caret && $('#username')) {
    $('#username').focus({ preventScroll: true })
    $('#username').setSelectionRange(...caret)
  } else (prior || sheet).focus({ preventScroll: true })
}
function show(page, how = 'push') {
  if (!guide.active()) guide.clear()
  $('#notice').hidden = true
  $('#moneyFx').replaceChildren()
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
  if (guide.active()) return hideNow()
  pages = []
  if (overlay.hidden) return
  overlay.classList.add('closing')
  closeId = setTimeout(
    () => {
      for (const el of $('#stage').children) el.inert = false
      document.querySelectorAll('nav .on').forEach((el) => el.classList.remove('on'))
      overlay.hidden = true
      if (restoreFocus?.isConnected) restoreFocus.focus({ preventScroll: true })
      overlay.classList.remove('closing')
      sheet.innerHTML = ''
    },
    quiet() ? 0 : 165,
  )
}
function back() {
  if (!current() || store.state.event) return
  if (pages.length === 1) return close()
  pages.pop()
  draw()
}
window.gameBack = () => {
  if (guide.active()) {
    guide.stop()
    return true
  }
  if (overlay.classList.contains('closing')) return true
  if (current()) {
    back()
    return true
  }
  return false
}
window.addEventListener('keydown', (e) => {
  if (e.target.id === 'username') {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.target.blur()
      return
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      click('saveperson')
      return
    }
  }
  if (e.key === 'Escape') back()
  if (e.key === 'Tab' && current() && overlay.classList.contains('full-shade')) {
    const list = [...sheet.querySelectorAll('button:enabled,input')]
    if (e.shiftKey && [list[0], sheet].includes(e.target)) {
      e.preventDefault()
      list.at(-1)?.focus()
    } else if (!e.shiftKey && e.target === list.at(-1)) {
      e.preventDefault()
      list[0]?.focus()
    }
  }
  if (['ArrowRight', 'ArrowLeft'].includes(e.key) && e.target.getAttribute('role') === 'tab') {
    const options = [...e.target.parentElement.querySelectorAll('button:enabled')]
    const item =
      options[
        (options.indexOf(e.target) + (e.key === 'ArrowRight' ? -1 : 1) + options.length) % options.length
      ]
    item.click()
    sheet.querySelector('.tabs .selected')?.focus()
  }
})
function react(mood) {
  reaction = mood
  clearTimeout(poseId)
  $('#actor').classList.remove('cheer', 'sigh')
  renderActor(mood)
  void $('#actor').offsetHeight
  if (['yay', 'pay', 'win', 'buy', 'promotion'].includes(mood)) $('#actor').classList.add('cheer')
  else if (['sad', 'broke', 'fired', 'angry'].includes(mood)) $('#actor').classList.add('sigh')
  poseId = setTimeout(() => {
    reaction = ''
    renderActor()
    $('#actor').classList.remove('cheer', 'sigh')
  }, 1450)
}
function reward(amount) {
  sound(amount > 0 ? 'money' : 'spend')
  if (quiet()) return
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
    sound('fail')
    react('broke')
    if (!s.person.gender && fb.reason.includes('پول')) audio.speak('broke')
    notice(fb.reason)
    return
  }
  render()
  if (['act', 'choose', 'tick'].includes(kind)) resetClock()
  if (['act', 'choose', 'tick', 'motion'].includes(kind)) updateLight()
  if (kind === 'tick' && fb.ready) notice('پاداش هدف آماده است!')
  const tip = fb.crisis
    ? 'crisis'
    : fb.promotion
      ? 'promotion'
      : kind === 'claim' && id === 6
        ? 'sultan'
        : fb.receipt?.pay > 0
          ? 'salary'
          : kind === 'buy'
            ? 'purchase'
            : ''
  if (tip && !guide.active() && !s.tips[tip]) queuedTip = { name: tip, at: performance.now() + 2600 }
  if (fb.crisis) notice(fb.crisis)
  if (fb.fired) react('fired')
  if (fb.opened && !s.person.gender) audio.speak('win')
  if (fb.unlocked || fb.level) {
    const award = document.createElement('span')
    award.className = 'level-up'
    award.textContent = fb.unlocked ? 'شغل تازه · ' + fb.unlocked : 'سطح ' + format(fb.level)
    $('#moneyFx').appendChild(award)
    setTimeout(() => award.remove(), 2600)
    sound('unlock')
  }
  if (fb.receipt) {
    sound('month')
    fb.receipt.level = fb.level
    if (fb.receipt.pay > 0 && !s.person.gender) audio.speak('better')
    fb.receipt.crisis = fb.crisis
    context.receipt = fb.receipt
    show('receipt', 'root')
    if (fb.receipt.pay > 0) sound('money')
    react(fb.amount >= 0 ? 'pay' : 'sad')
    return
  }
  if (s.event && ['sound', 'claim', 'bonus'].includes(kind)) {
    draw(true)
    if (fb.amount) sound('money')
    if (fb.text) notice(fb.text)
    return
  }
  if (s.event) {
    sound('message')
    react('event')
    show('event', 'root')
    return
  }
  if (kind === 'tick') {
    sound(fb.fired ? 'loss' : fb.crisis ? 'alert' : 'day')
    const alert = s.energy === 0 ? 'انرژی ندارم، وقت استراحته!' : s.stress >= 85 ? 'یه چای می‌چسبه!' : ''
    if (alert && lastKey !== alert) {
      say(alert)
      sound('alert')
      if (!s.person.gender && !s.energy) audio.speak('tired')
    }
    lastKey = alert
    return
  }
  if (kind === 'place') return
  if (kind === 'speed') {
    if (current() === 'time') draw(true)
    updateLight()
    return
  }
  const keep = ['gold', 'meal', 'sound', 'motion', 'quality', 'city'].includes(kind)
  if (fb.opened) {
    close()
    react('win')
    sound('complete')
    say('افتتاح ' + fb.text + ' مبارک محله!')
  } else if (kind === 'city') show('city', 'root')
  else if (keep) draw(true)
  else if (current()) close()
  if (fb.amount && !current()) reward(fb.amount)
  else if (fb.amount) sound(fb.amount > 0 ? 'money' : 'spend')
  if (!keep) {
    react(reactionFor(kind, id, fb))
    const cue = fb.fired
      ? 'loss'
      : fb.promotion
        ? 'promotion'
        : {
            claim: 'complete',
            award: 'complete',
            custom: 'cloth',
            hire: 'success',
            buy: 'buy',
            sort: 'buy',
            choose: 'tap',
            restart: 'success',
          }[kind]
    if (cue) sound(cue)
    if (!s.person.gender) {
      if (kind === 'hire') audio.speak(fb.promotion ? 'win' : 'gotjob')
      if (kind === 'buy' && ['villa', 'apartment', 'tower'].includes(id)) audio.speak('home')
      if (kind === 'claim') audio.speak(id === 6 ? 'win' : 'test-amir')
      if (kind === 'act' && id === 'rest') audio.speak('tired')
    }
  }
  if (fb.crisis) notice(fb.crisis)
  else if (fb.effects)
    notice('<strong>' + fb.text + '</strong><div>' + effects(fb.effects) + '</div>', true)
  else if (fb.text && !fb.opened && kind !== 'city')
    notice(fb.text + (fb.ready ? ' • جایزه‌ات آماده است!' : ''))
  if (store.error) notice('ذخیره انجام نشد. فضای دستگاه را بررسی کن.')
}
function click(code) {
  const [cmd, arg, delta] = code.split(':'),
    s = store.state
  const d = context.draft
  if (cmd === 'short') {
    sound('fail')
    react('broke')
    notice(
      'برای ' + assets[arg].name + ' هنوز ' + format(assets[arg].price - s.cash) + ' تومان کم داری.',
    )
    if (!s.person.gender) audio.speak('broke')
    return
  }
  if (cmd === 'tutorial') return guide.start()
  if (cmd === 'tipclose') {
    guide.clear()
    audio.stop()
    return
  }
  if (cmd === 'open' && arg === 'phone') react('phone')
  if (cmd === 'open' && arg === 'time') react('watch')
  if (cmd === 'open')
    show(arg, document.querySelector('nav [data-do="' + code + '"]') && navigationTap ? 'root' : 'push')
  else if (cmd === 'invoice') {
    if (arg === '150') show('voucher', 'replace')
    else notice('سه بستهٔ ۵۰٬۰۰۰ تومانی را دوباره حساب کن.')
  } else if (cmd === 'plan') {
    context.confirm = { id: arg }
    show('invest')
  } else if (cmd === 'tab') {
    if (arg.startsWith('location')) {
      send('place', +arg.slice(8))
      draw()
    } else show(arg, 'replace')
    sheet.querySelector('.tabs .selected')?.focus({ preventScroll: true })
  } else if (cmd === 'close') close()
  else if (cmd === 'back') back()
  else if (cmd === 'move') {
    let to = (s.place + Number(arg) + places.length) % places.length
    while ((to === 2 && !s.job) || (places[to].project && !s.city.projects[places[to].id]))
      to = (to + Number(arg) + places.length) % places.length
    send('place', to)
  } else if (cmd === 'place') {
    send('place', +arg)
    close()
  } else if (cmd === 'pose') {
    react(['explain', 'watch', 'fold', 'puzzle', 'phone'][poseCount % 5])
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
    if (!store.reset(seed(), true)) {
      notice('شروع دوباره ذخیره نشد. فضای دستگاه را بررسی کن.')
      return
    }
    queuedTip = null
    audio.stop()
    resetClock()
    updateLight()
    render()
    show('custom', 'root')
  } else send(cmd, arg != null && Number.isFinite(+arg) ? +arg : arg)
}
let poseCount = 0
app.addEventListener('click', (e) => {
  if (overlay.classList.contains('closing') && overlay.contains(e.target)) return
  if (e.target === overlay && !guide.active()) return close()
  const b = e.target.closest('button[data-do]')
  if (!b || b.disabled) return
  if (!guide.active() && b.dataset.do !== 'tipclose' && !$('#mentor').hidden) {
    guide.clear()
    audio.stop()
  }
  lastInput = performance.now()
  audio.unlock()
  navigationTap = !!b.closest('nav')
  const action = b.dataset.do.split(':')[0]
  sound(
    action === 'open'
      ? navigationTap
        ? 'tab'
        : 'open'
      : action === 'close' || action === 'back'
        ? 'close'
        : action === 'pick' || action === 'gender'
          ? 'cloth'
          : action === 'tab'
            ? 'tab'
            : 'tap',
  )
  if (!guide.handle(b, () => click(b.dataset.do))) click(b.dataset.do)
  navigationTap = false
})
let navigationTap = false,
  startTouch
app.addEventListener(
  'touchstart',
  (e) => {
    startTouch =
      !guide.active() &&
      !current() &&
      e.touches.length === 1 &&
      !e.target.closest('header,nav,.prompt-row')
        ? e.touches[0]
        : null
  },
  { passive: true },
)
app.addEventListener('touchcancel', () => (startTouch = null))
app.addEventListener(
  'touchmove',
  (e) => {
    if (e.touches.length !== 1) startTouch = null
    if (!startTouch) return
    const dx = Math.abs(e.touches[0].clientX - startTouch.clientX),
      dy = Math.abs(e.touches[0].clientY - startTouch.clientY)
    if (dx > 8 && dx > dy && e.cancelable) e.preventDefault()
  },
  { passive: false },
)
app.addEventListener(
  'touchend',
  (e) => {
    if (!startTouch) return
    const dx = e.changedTouches[0].clientX - startTouch.clientX,
      dy = e.changedTouches[0].clientY - startTouch.clientY
    startTouch = null
    if (!current() && Math.abs(dx) > 65 && Math.abs(dy) < 50) {
      if (e.cancelable) e.preventDefault()
      click('move:' + (dx < 0 ? 1 : -1))
    }
  },
  { passive: false },
)
app.addEventListener('input', (e) => {
  const key = e.target.dataset.volume
  if (key) {
    const value = Number(e.target.value)
    store.send('volume', { key, value })
    audio.mix()
    e.target.parentNode.querySelector('output').textContent = format(value) + '٪'
  }
})
app.addEventListener('change', (e) => {
  if (e.target.dataset.volume) {
    audio.unlock()
    sound('tap')
    if (e.target.dataset.volume === 'voice') audio.speak('test-naser')
  }
})
let lastIdle = 0,
  lastInput = performance.now()
function idle() {
  const s = store.state
  if (
    performance.now() - lastInput > 7000 &&
    !document.hidden &&
    !current() &&
    !quiet() &&
    !s.low &&
    !reaction &&
    s.tutorial < 0
  ) {
    const pool =
      s.energy < 35
        ? ['yawn', 'rest', 'watch']
        : s.owned.phone
          ? ['phone', 'watch', 'fold', 'explain']
          : ['fold', 'watch', 'phone', 'explain']
    let idx = (lastIdle + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length
    lastIdle = idx
    react(pool[idx])
  }
  setTimeout(idle, 9400 + Math.random() * 10500)
}
setTimeout(idle, 8800)
let remaining = 4000,
  lastTime = performance.now()
// At fast speed keep daylight steady to avoid flashing twice per second.
function updateLight() {
  const s = store.state
  const phase = 1 - remaining / 4000
  const dusk = phase > 0.56 && phase < 0.92 && s.speed < 2 && !quiet()
  const street = $('#scenes .street:last-child')
  if (dusk && street && !street.querySelector('.night'))
    street.insertAdjacentHTML(
      'beforeend',
      '<span class="landscape night"><img alt="" src="' + sceneUrl('night') + '"></span>',
    )
  $('#stage').classList.toggle('dusk', dusk)
}
function tick() {
  const now = performance.now(),
    dt = Math.min(300, now - lastTime)
  lastTime = now
  if (
    !document.hidden &&
    !current() &&
    !guide.active() &&
    queuedTip?.at < now &&
    now - lastInput > 2800 &&
    $('#notice').hidden
  ) {
    guide.advice(queuedTip.name)
    queuedTip = null
  }
  if (guide.active() || document.hidden || current() || !store.state.speed) return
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
if (store.locked) {
  if (
    window.confirm(
      'ذخیره و پشتیبان قابل خواندن نیستند. با تأیید، داده‌های قبلی پاک می‌شوند و زندگی تازه‌ای آغاز می‌شود. با لغو، بازی بدون بازنویسی ادامه می‌یابد.',
    )
  )
    store.reset(seed(), true)
  if (store.error) notice('حالت موقت فعال است. ذخیرهٔ قبلی بازنویسی نمی‌شود.')
} else if (store.notice) notice(store.notice)
if (store.state.event) show('event', 'root')
else if (store.fresh) guide.start()
else if (guide.active()) guide.sync()
reduce.addEventListener?.('change', () => {
  render()
  updateLight()
})
setInterval(tick, 100)
if (
  !window.localArt &&
  'serviceWorker' in navigator &&
  location.protocol !== 'file:' &&
  location.hostname !== 'game.local'
) {
  navigator.serviceWorker.register('./sw.js').catch(() => notice('حالت آفلاین وب هنوز آماده نیست'))
}
