import { lines } from './lines.js'
import { btn, format, sceneUrl } from './ui.js'

export const steps = [
  ['welcome', null, '#person'],
  ['money', null, '.finance'],
  ['receipt', 'finance', '#sheet .exit'],
  ['stats', null, '.gauge.health'],
  ['readings', 'stats', '#sheet .exit'],
  ['job', null, '.action-goal'],
  ['hire', 'jobs', '[data-do="hire:shop"]'],
  ['reward', null, '.action-goal'],
  ['first', null, '.action-goal'],
  ['invoice', 'first', '[data-do="invoice:150"]'],
  ['voucher', 'voucher', '.voucher'],
  ['calendar', null, '.calendar-btn'],
  ['speed', 'time', '#sheet [data-do="speed:1"]'],
  ['life', null, 'nav .life'],
  ['daily', 'life', '#sheet [data-do="open:quick"]'],
  ['jobs', 'quick', 'nav .jobs'],
  ['learn', 'jobs', '#sheet [data-do="tab:learn"]'],
  ['assets', 'learn', 'nav .assets'],
  ['phone', 'assets', 'nav .phone'],
  ['profile', 'phone', 'nav .profile'],
  ['goals', 'profile', '#sheet [data-do="open:goals"]'],
  ['finish', 'goals', '#sheet .exit'],
]
const face = (index = 0) =>
  `<span class="naser face-${index}" aria-hidden="true" style="background-image:url('${sceneUrl('naser')}')"></span>`
const target = (s) => (s.guided && s.tutorial === 5 ? ['job', null, 'nav .jobs'] : steps[s.tutorial])
export function createGuide(store, audio, { show, hide, render, current }) {
  const stage = document.querySelector('#stage')
  const mentor = document.createElement('section')
  mentor.id = 'mentor'
  mentor.hidden = true
  stage.appendChild(mentor)
  let focus = null,
    redirect,
    resizeObserver,
    adviceId
  const active = () => store.state.tutorial >= 0
  function clear() {
    clearTimeout(adviceId)
    cancelAnimationFrame(redirect)
    resizeObserver?.disconnect()
    focus = null
    mentor.hidden = true
    mentor.innerHTML = ''
    stage.classList.remove('guided')
    stage.querySelectorAll('[data-spot]').forEach((b) => b.removeAttribute('data-spot'))
  }
  function stop() {
    audio.stop()
    clear()
    const s = store.state
    s.guided = true
    s.tutorial = -1
    store.save()
    hide()
    render()
    document.querySelector('#person').focus({ preventScroll: true })
  }
  function position() {
    if (!focus?.isConnected || !active()) return
    const root = stage.getBoundingClientRect()
    const body = focus.closest('.sheet-body')
    if (body) {
      const r = focus.getBoundingClientRect(),
        box = body.getBoundingClientRect()
      if (r.bottom > box.bottom - 5 || r.top < box.top + 4)
        body.scrollTop += r.top + r.height / 2 - box.top - box.height / 2
    }
    const rect = focus.getBoundingClientRect(),
      hole = mentor.querySelector('.spot'),
      card = mentor.querySelector('.mentor-card')
    let top = rect.top - root.top,
      bottom = rect.bottom - root.top,
      left = rect.left - root.left,
      width = rect.width
    if (!store.state.tutorial) {
      left += width * 0.23
      width *= 0.54
      bottom = top + rect.height * 0.52
    }
    Object.assign(hole.style, {
      top: top - 3 + 'px',
      left: left - 3 + 'px',
      width: width + 6 + 'px',
      height: bottom - top + 6 + 'px',
    })
    const h = card.offsetHeight,
      padding = 10
    const safeTop = Math.max(8, parseFloat(getComputedStyle(stage).getPropertyValue('--t')) || 0)
    const safeBottom = Math.max(8, parseFloat(getComputedStyle(stage).getPropertyValue('--b')) || 0)
    let y = top > root.height - bottom ? top - h - 19 : bottom + 19
    if ([9, 10].includes(store.state.tutorial))
      y = Math.max(
        safeTop,
        document.querySelector('#sheet').getBoundingClientRect().top - root.top - h - 12,
      )
    if ([2, 4, 21].includes(store.state.tutorial)) y = root.height - h - safeBottom - 6
    y = Math.min(root.height - h - safeBottom, Math.max(safeTop, y))
    if (y + h > top - padding && y < bottom + padding) {
      if (top - h - padding >= safeTop) y = top - h - padding
      else if (bottom + padding + h <= root.height - safeBottom) y = bottom + padding
    }
    card.style.top = y + 'px'
  }
  function sync() {
    clear()
    const s = store.state
    if (!active() || !target(s)) return
    stage.classList.add('guided')
    const [key, page, selector] = target(s)
    if (page && current() !== page) show(page, 'root')
    if (!page) hide()
    if (s.tutorial === 6 && s.job) return step(7)
    if (s.tutorial === 7 && s.goal) return step(8)
    if (s.tutorial >= 8 && s.tutorial <= 10 && (!s.job || s.intro)) return step(11)
    focus = stage.querySelector(selector)
    if (!focus || focus.disabled) {
      if (s.tutorial === 11) return stop()
      return step(11)
    }
    document.querySelector('#notice').hidden = true
    document.querySelector('#bubble').hidden = true
    const line = lines[key]
    mentor.dataset.step = s.tutorial
    mentor.innerHTML = `<div class="spot"></div><article class="mentor-card">
    ${face(['reward', 'voucher', 'finish'].includes(key) ? 2 : key === 'readings' ? 1 : 0)}
    <div><strong>عمو ناصر</strong><small>${format(s.tutorial + 1)} از ${format(steps.length)}</small>
    <p role="status" aria-live="polite">${line}</p>
    <footer>${btn('guide:skip', 'رد کن', 'skip')}${btn('guide:voice', 'بشنو', 'listen')}${key === 'finish' ? btn('guide:done', 'شروع', 'primary') : ''}</footer>
    </div></article>`
    mentor.hidden = false
    focus.dataset.spot = key
    const choice = focus.matches('button') ? focus : focus.querySelector('button')
    choice.focus({ preventScroll: true })
    position()
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(position)
      resizeObserver.observe(mentor.querySelector('.mentor-card'))
      resizeObserver.observe(stage)
    }
    redirect = requestAnimationFrame(position)
    audio.speak(key)
  }
  function step(n) {
    if (n >= steps.length) return stop()
    store.state.tutorial = n
    store.save()
    sync()
  }
  function start() {
    if (store.state.event) return
    step(0)
  }
  function handle(button, invoke) {
    if (!active()) return false
    const s = store.state,
      k = s.tutorial
    if (button?.dataset.do === 'guide:voice') {
      audio.speak(target(s)[0])
      return true
    }
    if (['guide:done', 'guide:skip'].includes(button?.dataset.do)) {
      stop()
      return true
    }
    if (!focus?.contains(button)) return true
    if (k === 0) audio.play('open')
    if (k !== 0 && !(s.guided && k === 12)) invoke()
    if (k === 5 && s.guided) step(11)
    else step(k + 1)
    return true
  }
  function advice(key) {
    const s = store.state
    if (active() || !key || s.tips[key] || !lines[key]) return
    s.tips[key] = true
    store.save()
    clear()
    mentor.hidden = false
    mentor.innerHTML = `<aside class="advice" role="status">${face(key === 'crisis' ? 1 : 2)}<p>${lines[key]}</p>${btn('tipclose', 'بستن', 'skip')}</aside>`
    audio.speak(key)
    adviceId = setTimeout(clear, 5200)
  }
  function keydown(e) {
    if (!active()) return
    if (e.key === 'Escape') {
      stop()
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    if (e.key === 'Tab') {
      const list = [
        ...(focus?.matches('button') ? [focus] : focus.querySelectorAll('button')),
        ...mentor.querySelectorAll('button'),
      ]
      e.preventDefault()
      e.stopImmediatePropagation()
      list[
        (list.indexOf(document.activeElement) + list.length + (e.shiftKey ? -1 : 1)) % list.length
      ]?.focus({ preventScroll: true })
    }
  }
  window.addEventListener('keydown', keydown, true)
  window.addEventListener('resize', position)
  document.addEventListener('scroll', position, true)
  return { start, active, stop, sync, handle, advice, clear }
}
