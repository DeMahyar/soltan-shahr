import { icon as i } from './icons.js'
import { stats, months } from './content.js'
export const sceneUrl = (id) => globalThis.localArt?.[id] || 'art/' + id + '.webp'
const moneyFormat = new Intl.NumberFormat('fa-IR')
export const format = (n) => moneyFormat.format(Math.round(n))
export const yearText = (y) => String(y).replace(/[0-9]/g, (v) => '۰۱۲۳۴۵۶۷۸۹'[v])
export const cash = (n) => format(n) + ' تومان'
export const sign = (n) => (n > 0 ? '+' : '') + format(n)
export const dateText = (d) => format(d.d) + ' ' + months[d.m - 1] + ' ' + yearText(d.y)
export const safe = (t) =>
  String(t)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export const btn = (act, text, css = 'primary', disabled = false, label = '') =>
  `<button type="button" class="${css}" data-do="${act}" ${disabled ? 'disabled' : ''} ${label ? 'aria-label="' + label + '"' : ''}>${text}</button>`
export const effects = (e) =>
  Object.entries(e)
    .map(([k, n]) =>
      n
        ? `<span class="${n > 0 !== (k === 'stress') ? 'pos' : 'neg'}">${k === 'cash' ? '' : stats[k] + ' '}<bdi dir="ltr">${sign(n)}</bdi>${k === 'cash' ? ' تومان' : ''}</span>`
        : '',
    )
    .join(' ')
export const statIcons = {
  health: 'heart',
  energy: 'bolt',
  joy: 'smile',
  stress: 'stress',
  skill: 'book',
  rep: 'star',
}

const nav = (page, key, title) =>
  btn('open:' + page, i(key) + '<span>' + title + '</span>', 'nav-btn ' + page)
export const speedButton = (v) =>
  btn(
    'speed:' + v,
    v < 2 ? i(v ? 'play' : 'pause') : format(v) + '×',
    'speed',
    false,
    ['توقف زمان', 'سرعت عادی', 'دو برابر', '', '', 'پنج برابر'][v],
  )
export function shell() {
  return `<main id="stage">
  <div id="scenes" aria-hidden="true"></div>
  <div id="ambience" aria-hidden="true"></div>
  <div id="actor">
    <div class="contact"></div>
    <button type="button" class="person" aria-label="شخصیت من" data-do="pose" id="person"></button>
    <div id="bubble" role="status" aria-live="polite" hidden></div>
  </div>
  <div id="sky" aria-hidden="true"></div>
  <button type="button" class="explore" data-do="open:map" aria-label="گشت در شهر">${i('pin')}<span id="location" class="sr"></span></button>
  <header>
    <div class="top">
      ${btn('open:time', i('calendar') + '<time></time>', 'calendar-btn ivory', false, 'تقویم و زمان')}
      ${btn('open:settings', i('gear'), 'settings forest', false, 'تنظیمات')}
    </div>
    ${btn('open:finance', `<span class="funds">${i('wallet')}موجودی</span><strong id="wallet"><bdi id="balance"></bdi> <small>تومان</small></strong><span class="monthly"><span>${i('coin')} درآمد ماهانه</span><span><bdi id="income" dir="ltr"></bdi> تومان</span></span>`, 'finance forest', false, 'موجودی و دخل‌وخرج')}
    <div class="gauges">${['health', 'energy', 'joy'].map((k) => btn('open:stats', `<span>${stats[k]}<span class="bar"><span id="g-${k}"></span></span></span>${i(statIcons[k])}`, 'gauge ivory ' + k, false, stats[k])).join('')}</div>
  </header>
  <div class="prompt-row">
    <section class="quest ivory">
     ${btn('open:goals', i('tasks') + '<span><strong id="task"></strong><small id="tip"></small></span>', 'current-goal')}
     ${btn('open:jobs', '<b id="task-action"></b>' + i('right'), 'action-goal')}
    </section>
    <div class="clock forest" dir="ltr">${speedButton(0)}${speedButton(1)}</div>
  </div>
  <nav>
    ${nav('life', 'home', 'زندگی')}
    ${nav('jobs', 'case', 'شغل')}
    ${nav('assets', 'cash', 'دارایی')}
    ${nav('phone', 'phone', 'گوشی')}
    ${nav('profile', 'profile', 'پروفایل')}
  </nav>
  <div id="moneyFx" aria-hidden="true"></div>
  <div id="notice" role="status" hidden></div>
  <div id="shade" hidden>
    <section id="sheet" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="heading"></section>
  </div>
 </main>`
}

// Each pair is a single square texture with two portrait scenes.
const textures = {
  park: ['civic', 3],
  school: ['civic', 4],
  hospital: ['civic', 5],
  street: ['iranstreet', 0],
  home: ['house', 1],
  apartment: ['house', 2],
  work: ['workshops', 1],
  garage: ['workshops', 2],
  boutique: ['retail', 1],
  showroom: ['retail', 2],
  office: ['wealth', 1],
  tower: ['wealth', 2],
  villa: ['villa', 1],
  bakery: ['villa', 2],
}
export function landscape(photo) {
  const [atlas, column] = textures[photo]
  return `<span class="landscape slice${column}"><img alt="" src="${sceneUrl(atlas)}"></span>`
}
export function changeScene(photo) {
  const root = document.querySelector('#scenes')
  const scene = document.createElement('div')
  scene.className = 'scene ' + photo
  scene.innerHTML = landscape(photo)
  const old = root.lastElementChild
  root.appendChild(scene)
  const img = scene.querySelector('img')
  const ready = () => {
    if (scene !== root.lastElementChild) return
    if (old) {
      scene.classList.add('arrive')
      setTimeout(() => {
        for (const child of [...root.children])
          if (child === scene) break
          else child.remove()
      }, 570)
    }
    document.body.style.setProperty('--backdrop', 'url("' + img.src + '")')
  }
  const failed = () => {
    if (scene === root.lastElementChild) {
      root.replaceChildren(scene)
      scene.textContent = 'تصویر این مکان در دسترس نیست'
      document.body.style.removeProperty('--backdrop')
    }
  }
  img.addEventListener('error', failed, { once: true })
  if (img.complete) img.naturalWidth ? ready() : failed()
  else img.addEventListener('load', ready, { once: true })
  const stage = document.querySelector('#stage')
  stage.dataset.location = photo
  const outdoor = ['street', 'villa', 'school', 'park', 'hospital'].includes(photo)
  document.querySelector('#ambience').innerHTML =
    `<div class="ray"></div>${outdoor ? [0, 1, 2].map((n) => `<svg viewBox="0 0 24 24" class="leaf leaf${n}"><path fill="#858040" stroke="#61622c" d="M22 3Q13 24 4 18Q0 3 22 3"/><path d="M18 7Q9 11 2 22" fill="none" stroke="#b09b58"/></svg>`).join('') : Array.from({ length: 7 }, (_, n) => `<i class="dust" style="left:${n * 13 + 2}%;top:${((n * 31) % 56) + 22}%;animation-delay:-${n * 3.2}s"></i>`).join('')}<div class="light"></div>`
}
