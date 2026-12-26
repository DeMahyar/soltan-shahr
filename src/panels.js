import { icon as i } from './icons.js'
import { stats, places, sceneFor, jobs, goals, months, assets, actions, meals } from './content.js'
import { events } from './events.js'
import { avatar, hairNames, faceNames, shirtNames } from './avatar.js'
import {
  age,
  level,
  daysIn,
  finances,
  creditLimit,
  occupation,
  canHire,
  milestone,
  actionEffects,
  actionBlock,
  netWorth,
} from './simulation.js'
import {
  format as n,
  cash,
  sign,
  dateText,
  yearText,
  safe,
  sceneUrl,
  landscape,
  speedButton,
  btn,
  effects,
  statIcons,
} from './ui.js'

// Coordinate boxes keep each hand-painted item separate in the shared sheet.
const goods = {
  suit: [62, 0, 290, 406],
  laptop: [420, 33, 410, 364],
  bike: [837, 7, 417, 394],
  stand: [0, 412, 396, 444],
  car: [400, 480, 441, 293],
  apartment: [845, 405, 409, 450],
  store: [0, 858, 426, 396],
  tower: [432, 823, 386, 431],
  villa: [821, 855, 433, 399],
}
function picture(id) {
  const box = goods[id]
  return `<svg class="merch" viewBox="${box.join(' ')}" aria-hidden="true"><clipPath id="crop-${id}"><rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}"/></clipPath><use href="#catalog" clip-path="url(#crop-${id})"/></svg>`
}
const catalog = () =>
  `<svg aria-hidden="true" class="defs"><defs><image id="catalog" width="1254" height="1254" href="${sceneUrl('goods')}"/></defs></svg>`
const row = (icon, title, sub, button = '', css = '') =>
  `<div class="row ${css}">${icon?.startsWith('$') ? picture(icon.slice(1)) : icon ? i(icon) : ''}<div class="info"><strong>${title}</strong>${sub ? `<div class="desc">${sub}</div>` : ''}</div>${button}</div>`
const note = (t) => `<p class="note">${t}</p>`
const sub = (t) => `<h3>${t}</h3>`
const link = (page, name, icon) => btn('open:' + page, (icon ? i(icon) : '') + name + i('left'), 'link')
const tabs = (current, items) =>
  `<div class="tabs">${items.map(([page, title]) => btn('tab:' + page, title, page === current ? 'selected' : '')).join('')}</div>`
const entry = (title, value, cls = '') =>
  `<div class="entry"><span>${title}</span><b class="${cls}">${value}</b></div>`
const actionList = (s, keys) =>
  keys
    .map((k) => {
      const a = actions[k],
        block = actionBlock(s, k)
      return row(
        a.icon,
        a.name,
        effects(actionEffects(s, k)) +
          (a.tip ? '<br>' + a.tip : '') +
          (block ? `<br><b class="neg">${block}</b>` : ''),
        btn('act:' + k, 'انجام', 'primary', !!block),
      )
    })
    .join('')
const budget = (s) => `<div class="budget">${i('cash')}موجودی <strong>${cash(s.cash)}</strong></div>`
const description = {
  health: 'زیر ۳۵، بخشی از حقوقت کم می‌شود. از درمانگاه یا پارک کمک بگیر.',
  energy: 'زیر ۱۵، از درآمد و سلامتی کم می‌شود. برای بازیابی، استراحت کن.',
  joy: 'زیر ۲۵، استرس بالاتر می‌رود و بازده افت می‌کند. با خانواده تماس بگیر.',
  stress: 'بالای ۸۰، سلامت و درآمد آسیب می‌بیند. چای، قدم زدن و استراحت کمک می‌کند.',
  skill: 'با کار، تمرین و تحصیل فرصت‌های شغلی بهتر پیدا کن.',
  rep: 'خوش‌نامی در محله شرط شغل‌های بهتر است و درآمد پروژه را بالا می‌برد.',
}
const timeHelp =
  'هر روز عادی ۴ ثانیه طول می‌کشد. هنگام باز بودن پنل‌ها یا خروج از بازی، زمان خودکار می‌ایستد. هر فعالیت، حتی در حالت مکث، یک روز جلو می‌رود.'
const oneDay = note(
  'هر فعالیت یک روز زمان می‌برد. کار ثابت هم خودکار انجام می‌شود، مگر در مرخصی یا باربری.',
)
const careerTabs = (key) =>
  tabs(key, [
    ['jobs', 'مشاغل'],
    ['learn', 'آموزش'],
  ])
const assetTabs = (key) =>
  tabs(key, [
    ['assets', 'بازار'],
    ['owned', 'دارایی من'],
    ['gold', 'طلا'],
  ])
const moneyTabs = (key) =>
  tabs(key, [
    ['finance', 'حساب ماه'],
    ['diet', 'خوراک'],
    ['diary', 'دفترچه'],
  ])
const tag = (t, c = '') => `<b class="tag ${c}">${t}</b>`
const nextJob = (s, j) =>
  [
    j.skill ? 'مهارت ' + n(j.skill) : '',
    j.rep ? 'اعتبار ' + n(j.rep) : '',
    j.item ? assets[j.item].name : '',
  ]
    .filter(Boolean)
    .join('، ') || 'بدون پیش‌نیاز'
function listing(s, j) {
  const scene = sceneFor({ ...s, job: j.id }, 2)
  const active = s.job === j.id,
    open = canHire(s, j)
  return row(
    '',
    `<span class="job-art">${landscape(scene.photo)}</span>` + j.name + ' ' + tag(n(j.hours) + ' ساعت'),
    `<b class="pos">${cash(j.salary)} در ماه</b><br>${nextJob(s, j)}<br>${effects({ energy: -j.energy, stress: j.stress, joy: j.joy })}`,
    active
      ? tag('شغل من', 'green')
      : btn('hire:' + j.id, open ? 'استخدام' : i('lock') + 'بسته', 'primary', !open),
    active ? 'job active' : 'job',
  )
}
function custom(s, d) {
  const select = (key, label, values) =>
    `<div class="picker"><span>${label}</span>${btn('pick:' + key + ':-1', i('right'), 'arrow-btn', false, label + ' قبلی')}<b>${values[d[key]]}</b>${btn('pick:' + key + ':1', i('left'), 'arrow-btn', false, label + ' بعدی')}</div>`
  return `<div class="stylist">
    <div id="previewActor">${avatar({ ...s, person: d, place: 0 }, 'demo')}</div>
    <div class="form"><label>نام شخصیت<input dir="auto" id="username" maxlength="16" value="${safe(d.name)}" placeholder="نام تو"></label>
    <div class="tabs">${['مرد', 'زن'].map((t, index) => btn('gender:' + index, t, d.gender === index ? 'selected' : '')).join('')}</div>
    </div></div>
    ${select('hair', 'مو', hairNames[d.gender])}${select('face', 'چهره', faceNames[d.gender])}
    ${select('shirt', 'لباس', shirtNames.slice(0, s.owned.suit ? 4 : 3))}
    ${note('در محل کار لباس شغلت را می‌پوشی.')}
    ${btn('saveperson', 'تأیید و ادامه', 'primary full')}`
}
const activityTitle = 'فعالیت‌های امروز'
function body(page, s, { draft, receipt, confirm }) {
  const j = occupation(s),
    loc = places[s.place],
    g = goals[s.goal],
    f = finances(s)
  const pending = Math.round(s.account.wage) + Math.round(s.account.profit) - Math.round(s.account.cost)
  switch (page) {
    case 'map':
      return [
        'گشت در شهر',
        'pin',
        '<div class="city">' +
          places
            .map((p, id) =>
              btn(
                'place:' + id,
                `${landscape(sceneFor(s, id).photo)}<b>${id === 0 ? sceneFor(s, id).title : p.name}</b>${s.place === id ? i('check') : ''}`,
                'place-card',
              ),
            )
            .join('') +
          '</div>' +
          note('تغییر مکان رایگان است و روی قرارداد کاری اثر ندارد.'),
      ]
    case 'life':
    case 'quick':
      return [
        page === 'life' ? 'زندگی من' : activityTitle,
        page === 'life' ? 'home' : 'tea',
        `<button type="button" class="panorama" data-do="open:map">${landscape(sceneFor(s).photo)}<b>${i('pin')} ${sceneFor(s).title}</b><small>گشت در شهر ${i('left')}</small></button>` +
          (page === 'life'
            ? `<div class="tile-links">${link('stats', 'حال من', 'heart')}${link('goals', 'هدف‌ها', 'trophy')}${link('bonus', s.days >= s.bonusAt ? 'هدیه آماده است' : 'هدیه هفتگی', 'gift')}${link('custom', 'ظاهر من', 'shirt')}${link('finance', 'دخل و خرج', 'cash')}${link('quick', 'فعالیت‌ها', 'tea')}</div>`
            : '') +
          tabs(
            'location' + s.place,
            places.slice(0, 3).map((p, idx) => ['location' + idx, p.name]),
          ) +
          (s.place === 4
            ? link('custom', 'اتاق پرو', 'shirt') + link('assets', 'خرید پوشاک', 'shop')
            : s.place === 5
              ? link('assets', 'خرید وسیلهٔ نقلیه', 'car')
              : s.place === 8
                ? link('diet', 'برنامهٔ خوراک', 'tea')
                : '') +
          oneDay +
          actionList(s, loc.actions) +
          (!s.job ? link('jobs', 'پیدا کردن شغل', 'case') : ''),
      ]
    case 'profile':
      return [
        'پروفایل',
        'profile',
        `<div class="bio-card"><div>${avatar(s, 'bio', '', true)}</div><section><h2>${safe(s.person.name)}</h2>${n(age(s))} ساله • سطح ${n(level(s))}<br>${j?.name || 'جویای کار'}${s.goal === goals.length ? ' • سلطان شهر' : ''}</section></div>` +
          btn('open:custom', i('shirt') + ' ساخت و ویرایش شخصیت', 'primary full') +
          entry('ارزش خالص دارایی‌ها', cash(netWorth(s))) +
          entry('مهارت', n(s.skill) + ' از ۱۰۰') +
          entry('اعتبار محله', n(s.rep) + ' از ۱۰۰') +
          link('stats', 'وضعیت زندگی', 'heart') +
          link('goals', 'مسیر سلطان شدن', 'crown') +
          link('settings', 'تنظیمات', 'gear'),
      ]
    case 'custom':
      return ['شخصیت من', 'shirt', custom(s, draft)]
    case 'stats':
      return [
        'حال و احوال',
        'heart',
        note(
          'هر شاخص بحرانی از چهار مورد اول، ۱۵٪ از دستمزد همان روز کم می‌کند. بازده فعلی ' +
            n(f.factor) +
            '٪ است.',
        ) +
          Object.keys(statIcons)
            .map((k) => row(statIcons[k], stats[k] + ' ' + n(s[k]) + ' از ۱۰۰', description[k]))
            .join('') +
          link('life', 'رسیدگی به خودم', 'tea'),
      ]
    case 'jobs':
      return [
        'شغل و مهارت',
        'case',
        careerTabs(page) +
          row(
            'star',
            'مهارت ' + n(s.skill) + '  •  اعتبار ' + n(s.rep),
            j ? 'شغل فعلی • ' + j.name : 'فعلاً شغلی نداری',
            j ? btn('open:quit', 'استعفا', 'secondary') : '',
          ) +
          note(
            'هر شغل خودکار است. اثرها برای یک روز کاری‌اند. جمعه تعطیل با حقوق است. با استخدام جدید، شغل قبلی عوض می‌شود.',
          ) +
          jobs.map((job) => listing(s, job)).join(''),
      ]
    case 'quit':
      return [
        'استعفا',
        'case',
        note('از شغل ' + j?.name + ' استعفا می‌دهی؟ حقوق روزهای کارکردت در پایان ماه پرداخت می‌شود.') +
          btn('quit', 'تأیید استعفا', 'danger full') +
          btn('back', 'انصراف', 'secondary full'),
      ]
    case 'learn':
      return [
        'شغل و مهارت',
        'book',
        careerTabs(page) +
          budget(s) +
          entry('مهارت فعلی', n(s.skill) + ' از ۱۰۰') +
          oneDay +
          actionList(s, ['study', 'apprentice', 'course', 'college']),
      ]
    case 'assets':
      return [
        'دارایی‌ها',
        'cash',
        catalog() +
          assetTabs(page) +
          budget(s) +
          Object.entries(assets)
            .map(([k, a]) =>
              row(
                '$' + k,
                a.name,
                a.tip + (a.income ? ' ' + cash(a.income) : '') + '<br><b>' + cash(a.price) + '</b>',
                s.owned[k]
                  ? tag('خریده‌ای', 'green')
                  : btn('buy:' + k, s.cash >= a.price ? 'خرید' : 'کسری', 'primary', s.cash < a.price),
              ),
            )
            .join('') +
          link('finance', 'مدیریت هزینه‌ها', 'tasks'),
      ]
    case 'owned': {
      const items = Object.keys(s.owned)
      return [
        'دارایی‌ها',
        'cash',
        catalog() +
          assetTabs(page) +
          entry('ثروت خالص', cash(netWorth(s))) +
          (s.debt ? entry('بدهی صندوق', cash(s.debt)) : '') +
          entry('طلا', n(s.gold) + ' گرم') +
          (items.length
            ? note('قیمت فروش ۸۰٪ قیمت خرید است. با فروش، مزایا و اعتبار آن هم از دست می‌رود.') +
              items
                .map((k) =>
                  row(
                    '$' + k,
                    assets[k].name,
                    'فروش به قیمت ' + cash(assets[k].price * 0.8),
                    btn('sell:' + k, j?.item === k ? 'ابزار کار' : 'فروش', 'secondary', j?.item === k),
                  ),
                )
                .join('')
            : note('هنوز وسیله‌ای نخریده‌ای. در بازار می‌توانی اولین خریدت را انجام بدهی.')),
      ]
    }
    case 'gold':
      return [
        'دارایی‌ها',
        'coin',
        assetTabs(page) +
          budget(s) +
          row('coin', 'هر گرم طلا', cash(s.price)) +
          entry('دارایی تو', n(s.gold) + ' گرم') +
          entry('ارزش امروز', cash(s.gold * s.price)) +
          note(
            'نرخ شبیه‌سازی‌شده هر ۷ روز بالا یا پایین می‌رود. تغییر بعدی تا ' +
              n(7 - (s.days % 7)) +
              ' روز دیگر است.',
          ) +
          btn('gold:1', 'خرید یک گرم', 'primary full', s.cash < s.price) +
          btn('gold:-1', 'فروش یک گرم', 'secondary full', !s.gold),
      ]
    case 'fund': {
      const limit = creditLimit(s)
      return [
        'صندوق محله',
        'cash',
        budget(s) +
          row('star', 'اعتبار تو ' + n(s.rep) + ' از ۱۰۰', 'وام بدون سود با ضمانت اعتبار محله') +
          (s.debt
            ? entry('بدهی باقی‌مانده', cash(s.debt)) +
              entry('قسط پایان هر ماه', cash(s.installment)) +
              entry('تعداد قسط باقی‌مانده', n(s.debt / s.installment)) +
              btn(
                'repay',
                s.cash >= s.debt ? 'تسویه کامل وام' : 'موجودی تسویه کافی نیست',
                'secondary full',
                s.cash < s.debt,
              )
            : entry('وام در دسترس', cash(limit)) +
              entry('هر قسط از ۴ قسط', cash(limit / 4)) +
              note(
                'اولین قسط از پایان همین ماه خودکار کم می‌شود. در صورت کسری، موجودی منفی می‌شود. اصل بدهی از ثروت خالص کسر می‌شود.',
              ) +
              btn(
                'borrow',
                limit ? 'دریافت ' + cash(limit) : 'حداقل ۶ اعتبار لازم است',
                'primary full',
                !limit,
              )) +
          sub('سقف وام با اعتبار محله') +
          entry('اعتبار ۶', cash(4000000)) +
          entry('اعتبار ۱۵', cash(12000000)) +
          entry('اعتبار ۴۰', cash(24000000)) +
          link('phone', 'کمک به همسایه‌ها', 'phone'),
      ]
    }
    case 'finance':
      return [
        'دخل و خرج',
        'tasks',
        moneyTabs(page) +
          budget(s) +
          sub('نرخ ماهانه با شرایط امروز') +
          entry('درآمد ماهانه', cash(f.income), 'pos') +
          entry('هزینه ماهانه', cash(f.cost + s.installment), 'neg') +
          entry(
            'تراز ماهانه',
            cash(f.income - f.cost - s.installment),
            f.income >= f.cost + s.installment ? 'pos' : 'neg',
          ) +
          note(
            'حقوق با بازده ' +
              n(f.factor) +
              '٪ برابر ' +
              cash(f.wage) +
              ' و سود کسب‌وکار ' +
              cash(f.profit) +
              ' است.',
          ) +
          entry('اجاره', cash(f.rent)) +
          entry('خوراک', cash(f.food)) +
          entry('قبض و رفت‌وآمد', cash(f.utilities)) +
          (s.debt ? entry('قسط پایان ماه', cash(s.installment)) : '') +
          link('fund', 'صندوق قرض‌الحسنه محله', 'cash') +
          sub('صورت‌حساب تا پایان دیروز') +
          entry('حقوق و سود انباشته', cash(Math.round(s.account.wage) + Math.round(s.account.profit))) +
          entry('هزینه ثبت‌شده', cash(s.account.cost)) +
          entry('خالص تسویه تا امروز', cash(pending), pending >= 0 ? 'pos' : 'neg') +
          note(
            'تسویه در پایان روز ' +
              n(daysIn(s.date)) +
              ' ' +
              months[s.date.m - 1] +
              ' است. روزهای باقی‌مانده جداگانه اضافه می‌شوند.',
          ) +
          (s.cash < 0 ? note('در محله باربری کن یا دارایی بفروش. استراحت رایگان است.') : '') +
          link('jobs', j ? 'بررسی شغل‌ها' : 'پیدا کردن شغل', 'case') +
          link('diet', 'تغییر هزینه خوراک', 'tea'),
      ]
    case 'diet':
      return [
        'خرج خوراک',
        'tea',
        moneyTabs(page) +
          note('برنامهٔ انتخابی از امروز در هزینه هر روز حساب می‌شود.') +
          meals
            .map((m, k) =>
              row(
                'tea',
                m.name,
                cash(m.cost) + ' در ماه<br>' + m.tip,
                k === s.meal ? tag('فعلی', 'green') : btn('meal:' + k, 'انتخاب'),
              ),
            )
            .join(''),
      ]
    case 'diary':
      return [
        'دفترچه',
        'tasks',
        moneyTabs(page) +
          (!s.journal.length
            ? note('هنوز چیزی ثبت نشده. اینجا ۴۸ اتفاق آخر را می‌بینی.')
            : s.journal
                .map((r) =>
                  row(
                    '',
                    safe(r.text),
                    dateText(r.date),
                    r.cash
                      ? `<bdi dir="ltr" class="${r.cash > 0 ? 'pos' : 'neg'}">${sign(r.cash)}</bdi>`
                      : '',
                  ),
                )
                .join('')),
      ]
    case 'phone':
      return [
        'گوشی همراه',
        'phone',
        `<div class="phone-face">${landscape('tower')}<b>${dateText(s.date)}</b><div>${[
          ['finance', 'بانک', 'wallet'],
          ['jobs', 'کاریابی', 'case'],
          ['gold', 'طلا', 'coin'],
          ['learn', 'آموزش', 'book'],
          ['diary', 'یادداشت', 'tasks'],
          ['fund', 'صندوق محله', 'home'],
        ]
          .map(([page, t, icon]) => btn('open:' + page, i(icon) + t, 'app'))
          .join('')}</div></div>` +
          sub('دوستان و کار آزاد') +
          oneDay +
          actionList(s, ['call', 'help', 'order']),
      ]
    case 'goals':
      return [
        'مسیر سلطان شدن',
        'trophy',
        `<div class="goal">${i('crown')}<h2>${g?.name || 'سلطان شهر شدی!'}</h2><p>${g?.tip || 'محله به تو افتخار می‌کند. می‌توانی برای رکورد ثروت به بازی ادامه بدهی.'}</p>${g ? '<strong>پاداش ' + cash(g.reward) + '</strong>' + btn(milestone(s) ? 'claim:' + s.goal : 'open:' + g.target, milestone(s) ? 'دریافت پاداش' : 'رفتن به بخش مربوط', 'primary full') : ''}</div>` +
          goals
            .map((t, idx) =>
              row(
                idx < s.goal ? 'star' : idx === s.goal ? 'trophy' : 'lock',
                n(idx + 1) + ' • ' + t.name,
                t.tip,
                idx < s.goal ? tag('گرفتی', 'green') : '',
              ),
            )
            .join(''),
      ]
    case 'bonus':
      return [
        'هدیه هفتگی',
        'gift',
        `<div class="goal">${i('gift')}<h2>${cash(250000 + Math.min(s.paid, 12) * 50000)}</h2>۵ واحد شادی<small>هر ۷ روز بازی یک هدیه داری.</small>${btn('bonus', s.days >= s.bonusAt ? 'دریافت هدیه' : n(s.bonusAt - s.days) + ' روز دیگر', 'primary full', s.days < s.bonusAt)}</div>`,
      ]
    case 'time':
      return [
        'تقویم',
        'calendar',
        entry('امروز', dateText(s.date)) +
          `<div class="speeds" dir="ltr">${[0, 1, 2, 5].map((v) => speedButton(v).replace('class="speed"', v === s.speed ? 'class="speed selected"' : 'class="speed"')).join('')}</div>` +
          entry('سن تو', n(age(s)) + ' سال') +
          entry('تا تسویه ماهانه', n(daysIn(s.date) - s.date.d + 1) + ' روز') +
          note(timeHelp) +
          link('finance', 'صورت‌حساب ماه', 'tasks'),
      ]
    case 'receipt':
      return [
        'تسویه ' + months[receipt.month - 1] + ' ' + yearText(receipt.year),
        'cash',
        (receipt.month === 12 ? note('سال نو و تولد ' + n(age(s)) + ' سالگی‌ات مبارک!') : '') +
          entry('حقوق', cash(receipt.pay), 'pos') +
          entry('درآمد سرمایه', cash(receipt.dividend), 'pos') +
          entry('مخارج', cash(receipt.rent), 'neg') +
          (receipt.installment ? entry('قسط صندوق محله', cash(receipt.installment), 'neg') : '') +
          entry('خالص', cash(receipt.pay + receipt.dividend - receipt.rent - receipt.installment)) +
          budget(s) +
          (s.cash < 0 ? note('در محله کار روزمزد بگیر، دارایی بفروش یا هزینه خوراک را کمتر کن.') : '') +
          btn('close', 'ادامه بازی', 'primary full'),
      ]
    case 'event': {
      const e = events.find((v) => v.id === s.event)
      return [
        e.name,
        e.icon,
        `<div class="scene-head">${landscape({ bread: 'bakery', wedding: 'villa', water: 'home', parking: 'showroom', food: 'work', boss: 'office', power: 'home', repair: 'garage', sale: 'boutique', newyear: 'apartment', order: 'office' }[e.id] || 'street')}</div><div class="story">${i(e.icon)}<p>${e.body}</p></div>` +
          e.choices
            .map(({ text, e }, k) =>
              btn(
                'choose:' + k,
                `<b>${text}</b><div class="desc">${effects(e)}</div>`,
                'choice',
                e.cash < 0 && s.cash + e.cash < 0,
              ),
            )
            .join(''),
      ]
    }
    case 'settings':
      return [
        'تنظیمات',
        'gear',
        row(
          'phone',
          'صدای بازی',
          'جلوه‌های صوتی',
          btn('sound', s.muted ? 'خاموش' : 'روشن', s.muted ? 'secondary' : 'primary'),
        ) +
          row(
            'star',
            'حرکت‌های تزئینی',
            'برای دستگاه ضعیف خاموش کن',
            btn('motion', s.quiet ? 'خاموش' : 'روشن', s.quiet ? 'secondary' : 'primary'),
          ) +
          link('guide', 'راهنمای بازی', 'book') +
          btn('save', 'ذخیره بازی', 'primary full') +
          note(
            'ذخیره خودکار روی همین دستگاه فعال است. پاک کردن داده‌های برنامه، ذخیره را هم حذف می‌کند.',
          ) +
          btn('open:reset', 'شروع زندگی تازه', 'secondary full'),
      ]
    case 'guide':
      return [
        'راهنمای سلطان شهر',
        'book',
        sub('از اتاق اجاره‌ای تا صاحب‌خانه شدن') +
          note(
            'از پروفایل، نام و چهره‌ات را بساز. در «شغل» کار پیدا کن. با دکمهٔ پخش پایین صفحه، زمان را راه بینداز. برای افزایش سرعت دوباره همان دکمه را بزن. در پایان ماه حقوق می‌گیری و خرج زندگی از آن کم می‌شود.',
          ) +
          note(timeHelp) +
          note(
            'روی نوارهای حال و احوال بزن. مراقب انرژی و شادی باش و استرس را کم کن. با کشیدن انگشت روی صحنه یا رفتن به نقشه در «زندگی»، مکان و فعالیت‌های تازه می‌بینی. برای پول فوری در محله باربری کن و برای اعتبار به همسایه کمک کن.',
          ) +
          note(
            'با هر ۱۲ امتیاز از مجموع مهارت و اعتبار و دو امتیاز به ازای هر ماه حقوق، یک سطح بالاتر می‌روی. هر نوروز یک سال بزرگ‌تر می‌شوی. پس از ۴۵ سالگی کار یک انرژی بیشتر می‌برد.',
          ) +
          link('goals', 'هدف بعدی من', 'trophy'),
      ]
    case 'reset':
      return [
        'زندگی تازه',
        'profile',
        note('با این کار شخصیت، پول و همهٔ پیشرفت فعلی برای همیشه پاک می‌شود.') +
          btn('reset', 'پاک کردن و شروع دوباره', 'danger full') +
          btn('back', 'برگشت', 'secondary full'),
      ]
    case 'trade': {
      const a = assets[confirm.id],
        sell = confirm.kind === 'sell'
      return [
        sell ? 'تأیید فروش' : 'تأیید خرید',
        a.icon,
        catalog() +
          `<div class="product-view">${picture(confirm.id)}<h3>${a.name}</h3>${a.tip}</div>` +
          budget(s) +
          entry(sell ? 'دریافت می‌کنی' : 'می‌پردازی', cash(a.price * (sell ? 0.8 : 1))) +
          btn('confirm', sell ? 'تأیید فروش' : 'تأیید خرید', 'primary full') +
          btn('back', 'انصراف', 'secondary full'),
      ]
    }
  }
}
export function panel(page, s, ctx, canBack) {
  const [title, icon, view] = body(page, s, ctx)
  const required = page === 'event'
  return `<div class="sheet-head">${canBack ? btn('back', i('right'), 'go-back', false, 'بازگشت') : '<span></span>'}<h2 id="heading">${i(icon)}${title}</h2>${required ? '<span></span>' : btn('close', i('close'), 'exit', false, 'بستن')}</div><div class="sheet-body">${view}</div>`
}
