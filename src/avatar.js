import { age, netWorth, occupation } from './simulation.js'
import { pose } from './character.js'
import { sceneUrl } from './ui.js'

export const hairNames = [
  ['موج‌دار', 'فندقی', 'فرق کج'],
  ['موج‌دار', 'مسی', 'چتری'],
]
export const faceNames = [
  ['طبیعی', 'عینکی', 'ریش کوتاه'],
  ['طبیعی', 'عینکی', 'کک‌ومک'],
]
export const shirtNames = ['پیراهن زیتونی', 'کت جین', 'هودی آجری', 'کت رسمی']

// Left pupil aligns with the portrait coordinate system. Then shoulder, wrist,
// and shoe anchors are measured on each piece of the costume sheet.
// [atlas, pupil x, pupil y, elbow x/y, wrist x/y, sole y, left edge, right edge]
const rigs = [
  [
    ['iran', 499, 119, 671, 557, 733, 527, 1528, 0, 1024],
    ['day', 256, 84, 387, 368, 411, 351, 1015, 35, 516],
    ['day', 740, 84, 878, 365, 894, 349, 1015, 516, 1007],
    ['day', 1223, 84, 1352, 366, 1376, 346, 1013, 1007, 1536],
    ['job', 247, 88, 356, 370, 392, 352, 1011, 15, 507],
    ['job', 738, 88, 858, 369, 884, 351, 1011, 507, 1000],
    ['job', 1230, 88, 1341, 373, 1372, 353, 1011, 1000, 1536],
  ],
  [
    ['iran', 478, 120, 654, 533, 712, 491, 1523, 0, 1024],
    ['day', 257, 84, 386, 360, 422, 328, 1017, 30, 530],
    ['day', 736, 84, 867, 359, 902, 328, 1017, 530, 1006],
    ['day', 1216, 84, 1348, 362, 1383, 329, 1017, 1006, 1536],
    ['job', 254, 88, 373, 366, 411, 337, 1009, 18, 538],
    ['job', 734, 88, 856, 367, 892, 336, 1009, 538, 1007],
    ['job', 1214, 88, 1337, 367, 1372, 337, 1009, 1007, 1536],
  ],
]
const uniforms = {
  apron: 4,
  baker: 4,
  hardhat: 5,
  mechanic: 5,
  rider: 6,
  artist: 1,
  dev: 2,
  formal: 3,
  boss: 3,
}
const hairClip = [
  'M370 0H610V97L572 91L547 48L525 55L510 54Q486 93 456 80L465 90L456 106L468 156L461 156Q446 129 426 137Q415 161 451 182L458 181V212H365Z',
  'M308 0H603V309L523 246L527 200L543 196L555 127L535 75L516 55L472 65L446 115L445 155Q419 130 412 148Q408 169 436 179L456 187L470 241L453 265L301 295Z',
]
// Lid, iris cover and lower lash are redrawn together in the local eye plane.
function eyelid(x, y, w, angle) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${w / 40} 1)">
 <g class="blink"><path fill="#edac7a" d="M-23 6Q-10-19 18-11L25 3L13 12H-17Z"/><path fill="#ce814c" d="M-18 2Q-8-11 20-5Q3-3-18 2"/><path fill="#402418" d="M-23 3Q0 10 20-2Q4 14-23 3"/></g></g>`
}
const glasses = `<g stroke="#292729" stroke-width="4.3" stroke-linejoin="round"><path fill="#91bfc24d" d="M-29 -7Q-5 -17 22 -13C25 12 9 18 -16 13Q-26 11 -29 -7ZM42 -15Q56 -21 71 -16Q75 7 55 6Q43 4 42 -15Z"/><path fill="none" d="M-28 -7L-64 8M22 -9Q34 -14 42 -11"/><path stroke-width="1.8" stroke="#feeddc" d="M-21 -4L-11 -7M49 -11L55 -13"/></g>`
function expression(s, mood, x, y) {
  const female = !!s.person.gender
  const low =
    mood === 'sad' || (mood !== 'yay' && (s.energy < 18 || s.health < 35 || s.joy < 25 || s.stress > 80))
  const mouth = female ? [517, 161] : [536, 164]
  const smile = low || mood === 'yay'
  const distance = female ? 50 : 53
  return `<g data-layer="eyes">${eyelid(x, y, female ? 46 : 42, -12)}${eyelid(x + distance, y - 11, 32, -10)}</g>
 ${s.person.face === 1 ? `<g data-layer="eyewear" transform="translate(${x} ${y}) scale(${female ? 0.95 : 1} 1)">${glasses}</g>` : ''}
 ${s.person.face === 2 && female ? '<path fill="#6c3823" d="M473 153q4-3 5 1t-5 0M468 146q3-2 3 1t-3 0M464 156q3-2 3 1t-3 0M484 151q3-2 3 1t-3 0M478 146q3-2 3 1t-3 0"/><path fill="#a63735" d="M494 163Q509 163 522 155Q530 153 534 156L542 152Q544 172 516 169Z"/>' : ''}
 ${smile ? `<g data-layer="mouth" transform="translate(${mouth[0]} ${mouth[1]}) rotate(-7) scale(${female ? 0.8 : 1} 1)"><path fill="${female ? '#f0aa78' : '#e9a36a'}" d="M-33 -5Q0 -11 31 -6L31 8Q0 17 -34 4Z"/>${low ? '<path fill="#78402a" d="M-29 5Q-4 -9 28 3Q-7 -3 -29 8"/>' : '<path fill="#6e3120" d="M-31 -5Q-4 3 28 -5Q3 28 -31 -5"/><path fill="#fff3dc" d="M-25 -3Q-6 2 24 -3Q3 11 -25 -3"/>'}</g>` : ''}
 ${age(s) >= 45 ? '<path d="M466 135l10-4m-6 10l9-5M488 73q15-9 36-8" fill="none" stroke="#9e684e" stroke-width="2.2"/>' : ''}`
}
function locks(s, ref, mask) {
  const { gender, hair, face } = s.person
  const mature = age(s) >= 32,
    grey = age(s) >= 45
  const effect = grey
    ? 'grayscale(.85) brightness(2.35)'
    : hair === 1
      ? 'sepia(.78) saturate(2.25) brightness(1.7)'
      : hair === 2
        ? 'brightness(.8)'
        : ''
  const beard = gender === 0 && face === 2
  return `<g data-layer="hair" style="filter:${effect || 'none'}">
  <use href="#${ref}" clip-path="url(#${mask})"/>
  ${hair === 2 ? (gender ? '<path fill="#30201b" stroke="#140f0b" stroke-width="2.6" d="M418 97Q453 14 496 34Q537 26 547 87L518 80L505 64L509 85L471 89L479 63Q457 97 430 109Z"/><path fill="none" stroke="#6b4c39" stroke-width="3" d="M432 89Q464 36 485 43M502 41Q519 42 530 70M492 49L487 77"/>' : '<path fill="#26211f" stroke="#110e0d" stroke-width="3" d="M397 96Q408 41 471 36Q523 22 544 33Q549 73 491 83L508 69Q481 87 450 95L448 123L428 132Z"/><path fill="#4a423b" d="M403 91Q448 35 524 45Q476 51 403 91M444 81Q496 56 531 48Q510 67 444 81"/>') : ''}
  ${mature ? `<path stroke="${grey ? '#ddd1bb' : '#af9278'}" fill="none" stroke-width="3" d="M416 83Q432 58 469 55M412 97Q425 77 447 73M423 105L440 85M435 62Q455 56 480 36"/>` : ''}</g>
  ${beard ? `<g data-layer="beard" fill="${grey ? '#66605a' : '#392924'}"><path opacity=".95" d="M455 134L468 152Q478 188 510 185L528 177L548 181L568 175L577 146Q590 215 563 221Q537 224 492 206Q465 194 455 134"/><path d="M495 168Q502 150 533 154L548 151Q569 143 574 161L550 157Q517 157 495 168"/><path stroke="#826858" stroke-width="2" d="M485 180l5 8M493 185l6 8M504 190l6 8M547 201l2 8M560 197l2 10M566 194l3 5"/></g>` : ''}`
}

export function avatar(s, id, mood = '', portrait = false) {
  const { gender: g, shirt } = s.person
  const outfit = s.place === 2 ? (uniforms[occupation(s)?.outfit] ?? shirt) : shirt
  const frame = pose(s, outfit, mood)
  if (!portrait && !frame.gesture) return animatedFrame(s, id, outfit, frame)
  if (frame.gesture) mood = 'yay'
  const [atlas, eyeX, eyeY, ex, ey, wx, wy, sole, l, r] = rigs[g][outfit]
  const sex = g ? 'woman' : 'man'
  const base = atlas === 'iran'
  const ref = id + 'Tex',
    mask = id + 'Hair'
  const source = base ? 'iran' + sex : sex + atlas
  const pupil = g ? 478 : 499,
    py = g ? 120 : 119
  const k = base ? 1 : 1.5,
    dx = pupil - eyeX * k,
    dy = py - eyeY * k
  const x = (n) => Math.round(n * k + dx),
    y = (n) => Math.round(n * k + dy)
  const wrist = x(wx),
    hand = y(wy),
    pivot = x(ex),
    pivotY = y(ey)
  const hem = y(sole) - 125
  const masks = []
  function cut(name, d, cls = '', attrs = '') {
    const key = id + name
    masks.push(`<clipPath id="${key}"><path d="${d}"/></clipPath>`)
    return `<g class="${cls}" data-layer="${name}" ${attrs}><use href="#${ref}" clip-path="url(#${key})"/></g>`
  }
  const strip = (a, b) => `M5 ${a}H1020V${b}H5Z`
  const collar = g ? 302 : 228
  const shoes = cut('shoes', strip(hem, 1550))
  const legs = cut('legs', strip(746, hem + 1))
  const elbow = pivot + 15
  const torso = cut(
    'clothes',
    `M5 ${collar - 6}H${elbow + 12}V${pivotY - 74}L${elbow - 14} ${pivotY - 36}L${elbow + 6} ${pivotY + 20}L${elbow + 22} ${pivotY + 77}H1020V756H5Z`,
  )
  // The near hand is anchored in the pocket while the far hand gestures.
  const pocket = cut(
    'pocketHand',
    g
      ? 'M278 521Q317 488 361 521L462 625Q451 675 364 729L270 590Z'
      : 'M251 555Q299 517 355 540L454 686Q443 740 370 755L254 625Z',
  )
  const forearm = cut(
    'forearm',
    `M${elbow - 2} ${pivotY - 78}H${wrist + 5}L${wrist + 16} ${hand + 24}L${wrist + 29} ${pivotY + 75}H${elbow + 7}L${elbow - 12} ${pivotY + 18}L${elbow - 23} ${pivotY - 31}Z`,
  )
  const palm = cut(
    'hand',
    `M${wrist - 10} ${hand - 154}H1020V${hand + 80}H${wrist + 3}L${wrist - 6} ${hand + 5}Z`,
    'palm',
    `style="transform-origin:${wrist}px ${hand}px"`,
  )
  const head = cut('head', strip(-15, collar))
  const watch =
    netWorth(s) >= 35000000 && outfit !== 3 && outfit !== 6
      ? `<g data-layer="watch" transform="translate(${wrist - 13} ${hand + 5}) rotate(-24)"><path stroke="#332519" stroke-width="19" d="M0 -17V23"/><path fill="#c69e68" stroke="#573c27" stroke-width="3" d="M-12 -14H12V9H-12Z"/><path fill="#264038" d="M-8 -10H8V6H-8Z"/><path stroke="#fff0b0" stroke-width="2" d="M0 -7V0H6"/></g>`
      : ''
  const top = portrait ? `${pupil - 178} -10 345 345` : '0 0 1024 1536'
  return `<svg class="rig" viewBox="${top}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
 <defs>
 <clipPath id="${id}Cell"><path d="M${x(l)} -15H${x(r)}V1550H${x(l)}Z"/></clipPath>
 <clipPath id="${mask}"><path d="${hairClip[g]}"/></clipPath>
 <g id="${ref}" clip-path="url(#${id}Cell)"><image x="${dx}" y="${dy}" width="${base ? 1024 : 2304}" height="1536" href="${sceneUrl(source)}"/></g>
 ${masks.join('')}</defs>
 <g data-layer="body">${shoes}${legs}<g class="chest">
 ${torso}${pocket}
 <g class="gesture" style="transform-origin:${pivot}px ${pivotY}px">${forearm}${palm}${watch}</g>
 <g class="face">${head}${locks(s, ref, mask)}${expression(s, mood, pupil, py)}</g>
 </g></g></svg>`
}

// Preserve each illustrated silhouette. Independent upper torso, neck, eyelids,
// foreground hand and grounded leg layers overlap at joints to hide seams.
function animatedFrame(s, id, outfit, { atlas, index, mood, x, y, angle }) {
  const g = s.person.gender,
    source = (g ? 'woman' : 'man') + atlas
  const left = index * 512,
    seat = atlas === 'rest' && index === 1
  const neck = y + 85,
    hip = seat ? 564 : 478
  const eyeX = g ? 478 : 499,
    eyeY = g ? 120 : 119
  const size = atlas === 'street' && index === 0 ? 0.735 : 0.67
  const ref = id + 'Source',
    mask = id + 'Tint',
    local = id + 'Local'
  const layer = (name, d) => `<clipPath id="${id + name}"><path d="${d}"/></clipPath>`
  const strip = (a, b) => `M0 ${a}H512V${b}H0Z`
  const show = (name) =>
    `<g data-layer="${name}" clip-path="url(#${id + name})"><use href="#${ref}"/></g>`
  const bad = ['worried', 'angry', 'stressed', 'down', 'ill', 'sad', 'tired'].includes(mood)
  const noBlink =
    (atlas === 'tasks' && index < 2) ||
    (atlas === 'rest' && index === 0) ||
    (outfit === 3 && g && atlas === 'civil') ||
    (atlas === 'pause' && index === 0)
  const eyes = expression(s, outfit && bad ? 'sad' : '', eyeX, eyeY).replace(
    noBlink ? /class="blink"/g : /a^/g,
    'opacity="0"',
  )
  const hand =
    atlas === 'street' && index === 2
      ? g
        ? 'M303 169H492V328H368Z'
        : 'M64 174H219L241 280L100 374H52Z'
      : atlas === 'tasks' && index === 0
        ? 'M186 272H434V412H187Z'
        : atlas === 'tasks' && index === 1
          ? 'M237 233H453V343H240Z'
          : atlas === 'tasks' && index === 2
            ? 'M26 30H220V155L63 226H18Z'
            : atlas === 'street' && !g
              ? 'M62 404H190V608H51Z'
              : 'M50 390H185V570H50Z'
  const handPivot = atlas === 'tasks' ? '278px 345px' : '156px 407px'
  const hair = locks(s, local, mask)
  const upperTransform = `translate(${x - left} ${y}) rotate(${angle}) scale(${size}) translate(${-eyeX} ${-eyeY})`
  return `<svg class="rig animated" data-pose="${atlas}-${index}" data-feeling="${mood}" viewBox="-85 0 682 1024" aria-hidden="true">
 <defs>
 <image id="${ref}" x="${-left}" width="1536" height="1024" href="${sceneUrl(source)}"/>
 <g id="${local}" transform="translate(${eyeX} ${eyeY}) scale(${1 / size}) rotate(${-angle}) translate(${left - x} ${-y})"><use href="#${ref}"/></g>
 <clipPath id="${mask}"><path d="${hairClip[g]}"/></clipPath>
 ${layer('shoes', strip(928, 1024))}${layer('legs', strip(hip, 929))}${layer('clothes', strip(neck - 3, hip + 5))}
 ${layer('head', strip(0, neck))}${layer('hand', hand)}
 </defs>
 <g data-layer="body">
 ${show('shoes')}${show('legs')}
 <g class="balance" style="transform-origin:256px ${hip}px">
 <g class="chest" style="transform-origin:256px ${hip}px">
 ${show('clothes')}
 <g class="face" style="transform-origin:${x - left}px ${neck}px">
 ${show('head')}<g transform="${upperTransform}">${hair}${eyes}</g>
 </g>
 <g class="hand-detail" style="transform-origin:${handPivot}">${show('hand')}</g>
 </g></g></g></svg>`
}
