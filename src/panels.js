import { icon as i } from './icons.js'
import { stats, places, sceneFor, jobs, goals, months, assets, actions, meals } from './content.js'
import { contracts, contractBlock } from './contracts.js'
import { route, groups, firstOrder } from './path.js'
import { options, business, sources } from './city.js'
import { jobStrain, goldBid, monthId, bonusValue, grant } from './economy.js'
import { availableChoice, storyEffects } from './simulation.js'
import { events, narrative } from './events.js'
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
  if (id === 'phone') return i('phone')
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
const readyBonus = (s) => s.days >= s.bonusAt && (!s.bonusAt || s.record.work - s.record.bonusWork >= 4)
const benefit = (s, a) => (a.effects?.rep ? ' · اعتبار فعلی خرید +' + n(grant(s, a)) : '')
const qualitative = (s, e) =>
  Object.entries(storyEffects(s, { e }))
    .filter(([, v]) => v)
    .map(([k, v]) =>
      k === 'cash' && v < 0
        ? cash(-v) + ' هزینه'
        : k === 'energy' && v < 0
          ? 'نیاز به ' + n(-e.energy) + ' انرژی'
          : (k === 'cash' ? 'درآمد' : stats[k]) + (v > 0 ? ' بیشتر' : ' کمتر'),
    )
    .join('، ') || 'بدون تغییر'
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
    `<b class="pos">${cash(j.salary)} در ماه</b><br>${nextJob(s, j)}<br>${effects({ energy: -jobStrain(s, j), stress: j.stress, joy: j.joy })}${j.id === 'barista' ? '<br>چای رایگان' : j.id === 'clerk' ? '<br>۸٪ سود بیشتر برای دارایی‌ها' : ''}`,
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
function milestones(s) {
  const items = route(s, netWorth(s))
  return groups
    .map((group, i) => {
      const area = items
        .filter((m) => m.group === i)
        .sort((a, b) => Number(b.ready) - Number(a.ready) || Number(a.claimed) - Number(b.claimed))
      return (
        sub(group + ' · ' + n(area.filter((m) => m.claimed).length) + ' از ' + n(area.length)) +
        area
          .map((m) => {
            const main = typeof m.id === 'number'
            const progress = m.requirements
              .map(
                ([name, total, goal]) =>
                  `<div class="count">${name} · ${n(total)} از ${n(goal)}<progress value="${Math.max(0, total)}" max="${goal}"></progress></div>`,
              )
              .join('')
            const lock =
              main && m.id > s.goal
                ? 'پیش‌نیاز دریافت · ' + goals[m.id - 1].name
                : i === 3 && s.goal !== 7
                  ? 'پس از سلطان شهر'
                  : ''
            const reward = 'پاداش ' + cash(m.reward)
            if (m.claimed) return row('check', m.name, 'گرفته شد · ' + cash(m.reward))
            return row(
              m.ready ? 'trophy' : 'tasks',
              m.name,
              m.tip + progress + reward + (lock ? '<br>' + lock : ''),
              btn(
                m.ready ? (main ? 'claim:' : 'award:') + m.id : 'open:' + m.target,
                m.ready ? 'دریافت' : 'برو',
                m.ready ? 'primary' : 'secondary',
              ),
            )
          })
          .join('')
      )
    })
    .join('')
}
function cityBook(s) {
  const c = s.city,
    v = business(s)
  const opts = options(s)
  return (
    budget(s) +
    entry('نفوذ اجتماعی', n(c.influence) + ' از ۱۰۰') +
    entry('ثروت تو', cash(netWorth(s))) +
    entry('رقیب · گروه البرز', cash(c.rival)) +
    entry('رقیب · هلدینگ دریا', cash(c.rival * 2)) +
    entry(
      'رتبهٔ بازار',
      n(1 + Number(netWorth(s) < c.rival) + Number(netWorth(s) < c.rival * 2)) + ' از ۳',
    ) +
    note(
      netWorth(s) >= c.rival
        ? 'از البرز پیش افتادی. درآمد پایدار بساز.'
        : 'البرز هر ماه سرمایه‌گذاری می‌کند. تا پیشتازی ' + cash(c.rival - netWorth(s)) + ' فاصله داری.',
    ) +
    entry('منابع درآمد', n(sources(s))) +
    entry('شعبه • همکار • سطح برند', [c.branches, c.staff, c.brand].map(n).join(' • ')) +
    entry('سهام • املاک اجاره‌ای', n(c.shares) + ' • ' + n(c.homes)) +
    entry('فروش با شاخص بازار ' + n(c.market) + '٪', cash(v.trade)) +
    entry('حقوق کارکنان', cash(v.payroll)) +
    entry('اجاره و سود سهام', cash(v.leases + v.dividends)) +
    note(
      'فروش شرکت و ارزش سهام هر ماه نوسان دارند. ارزش فروش شعبه ۸۰٪ است. برای توسعه از دکه یا مغازه شروع کن.',
    ) +
    Object.entries(opts)
      .map(
        ([k, a]) =>
          (k === 'park'
            ? sub('پروژه‌های عمومی پس از تاج')
            : k === 'shares'
              ? sub('سهام و اجاره')
              : k === 'branch'
                ? sub('شرکت و برند')
                : '') +
          row(
            a.rep ? 'tree' : a.cost < 0 ? 'coin' : 'case',
            a.name,
            a.tip +
              '<br>' +
              cash(Math.abs(a.cost)) +
              (a.rep ? ' · ' + n(a.rep) + ' اعتبار برای ' + n(a.points) + ' نفوذ' : '') +
              (a.need ? '<br>' + a.need : ''),
            btn(
              'plan:' + k,
              a.need ? 'بسته' : a.cost > 0 && a.cost > s.cash ? 'کسری' : 'بررسی',
              'secondary',
              !!a.need || (a.cost > 0 && a.cost > s.cash),
            ),
          ),
      )
      .join('') +
    link('goals', 'پاداش‌های مسیر', 'trophy')
  )
}
const activityTitle = 'فعالیت‌های امروز'
function body(page, s, { draft, receipt, confirm }) {
  const j = occupation(s),
    loc = places[s.place],
    g = goals[s.goal],
    f = finances(s)
  const due = s.due <= monthId(s) ? s.installment : 0
  const pending = Math.round(s.account.wage) + Math.round(s.account.profit) - Math.round(s.account.cost)
  switch (page) {
    case 'first':
      return [
        'سفارش اول',
        'tasks',
        note(firstOrder.text) +
          btn('invoice:100', '۱۰۰٬۰۰۰ تومان', 'secondary full') +
          btn('invoice:150', '۱۵۰٬۰۰۰ تومان', 'primary full') +
          btn('invoice:200', '۲۰۰٬۰۰۰ تومان', 'secondary full'),
      ]
    case 'voucher':
      return [
        'اولین دستمزد',
        'wallet',
        row('coin', '۳۵۰٬۰۰۰ تومان و یک مهارت', 'همراه دستمزد یک بن هم داری. انتخاب کن کجا خرجش کنی.') +
          '<div class="voucher">' +
          btn('sort:coat', i('shirt') + ' خرید کت جین با بن · ۲ اعتبار', 'primary full') +
          btn('sort:fund', i('cash') + ' نقد کردن بن · ۲۵۰٬۰۰۰ تومان', 'secondary full') +
          '</div>',
      ]
    case 'city':
      return ['اقتصاد شهر', 'case', cityBook(s)]
    case 'invest': {
      const a = options(s)[confirm.id]
      return [
        a.name,
        'case',
        note(a.tip) +
          entry(a.cost < 0 ? 'مبلغ دریافتی' : 'هزینه', cash(Math.abs(a.cost))) +
          (a.rep ? entry('هزینهٔ اعتبار', n(a.rep)) : '') +
          entry('موجودی پس از تصمیم', cash(s.cash - a.cost)) +
          btn('city:' + confirm.id, 'تأیید تصمیم', 'primary full') +
          btn('back', 'برگشت', 'secondary full'),
      ]
    }
    case 'map':
      return [
        'گشت در شهر',
        'pin',
        '<div class="city">' +
          places
            .map((p, id) =>
              p.project && !s.city.projects[p.id]
                ? ''
                : btn(
                    'place:' + id,
                    `${landscape(sceneFor(s, id).photo)}<b>${id === 0 ? sceneFor(s, id).title : p.name}</b>${s.place === id ? i('check') : ''}`,
                    'place-card',
                    id === 2 && !s.job,
                  ),
            )
            .join('') +
          '</div>' +
          note(
            'رفتن به هر محل رایگان است. نان در نانوایی ارزان‌تر است و باربری در تعمیرگاه دستمزد بیشتری دارد.',
          ),
      ]
    case 'life':
    case 'quick':
      return [
        page === 'life' ? 'زندگی من' : activityTitle,
        page === 'life' ? 'home' : 'tea',
        `<button type="button" class="panorama" data-do="open:map">${landscape(sceneFor(s).photo)}<b>${i('pin')} ${sceneFor(s).title}</b><small>گشت در شهر ${i('left')}</small></button>` +
          (page === 'life'
            ? `<div class="tile-links">${link('stats', 'حال من', 'heart')}${link('goals', 'هدف‌ها', 'trophy')}${link('bonus', readyBonus(s) ? 'هدیه آماده است' : 'هدیه هفتگی', 'gift')}${link('custom', 'ظاهر من', 'shirt')}${link('finance', 'دخل‌وخرج', 'cash')}${link('quick', 'فعالیت‌ها', 'tea')}</div>`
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
          link('city', 'نفوذ و رقابت در شهر', 'star') +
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
          (s.job && !s.intro ? link('first', 'سفارش اول و دستمزد فوری', 'cash') : '') +
          row(
            'star',
            'مهارت ' + n(s.skill) + '  •  اعتبار ' + n(s.rep),
            j
              ? 'شغل فعلی • ' +
                  j.name +
                  '<br>غیبت ' +
                  n(s.absences) +
                  ' از ۶ · کارکرد ' +
                  n(s.record.paidDays) +
                  ' روز'
              : 'فعلاً شغلی نداری',
            j ? btn('open:quit', 'استعفا', 'secondary') : '',
          ) +
          note(
            'جمعه تعطیل با حقوق است. پس از ساعت هشتم، هر ساعت یک انرژی بیشتر می‌گیرد. خودرو و سن بالای ۴۵ در اعداد لحاظ شده‌اند. بازده امروز ' +
              n(f.factor) +
              '٪ است.' +
              (s.jobDay === s.days ? ' تغییر قرارداد از فردا ممکن است.' : '') +
              (s.hospital ? ' سه روز برای بهبود فرصت بده.' : ''),
          ) +
          jobs.map((job) => listing(s, job)).join('') +
          (j ? sub('کار و درآمد بیشتر') + actionList(s, ['extra', 'order']) : ''),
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
          link('city', 'شرکت، سهام و محله', 'case') +
          Object.entries(assets)
            .map(([k, a]) =>
              row(
                '$' + k,
                a.name,
                a.tip +
                  benefit(s, a) +
                  (a.income ? ' ' + cash(a.income) : '') +
                  '<br><b>' +
                  cash(a.price) +
                  '</b>',
                s.owned[k]
                  ? tag('خریده‌ای', 'green')
                  : s.cash >= a.price
                    ? btn('buy:' + k, 'خرید')
                    : btn('short:' + k, 'کسری', 'secondary'),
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
          row('coin', 'خرید هر گرم', cash(s.price)) +
          entry('فروش هر گرم با کسر ۲٪', cash(goldBid(s))) +
          entry('دارایی تو', n(s.gold) + ' گرم') +
          entry('ارزش امروز', cash(s.gold * goldBid(s))) +
          note(
            'نرخ شبیه‌سازی‌شده هر ۷ روز بالا یا پایین می‌رود. تغییر بعدی تا ' +
              n(7 - (s.days % 7)) +
              ' روز دیگر است.',
          ) +
          btn('gold:1', 'خرید یک گرم', 'primary full', s.cash < s.price) +
          btn('gold:10', 'خرید ۱۰ گرم', 'primary full', s.cash < s.price * 10 || s.gold > 9990) +
          btn(
            'gold:max',
            'خرید حداکثر · ' +
              n(Math.max(0, Math.min(10000 - s.gold, Math.floor(s.cash / s.price)))) +
              ' گرم',
            'primary full',
            s.cash < s.price || s.gold >= 10000,
          ) +
          btn('gold:-1', 'فروش یک گرم', 'secondary full', !s.gold) +
          btn('gold:all', 'فروش همه', 'secondary full', !s.gold),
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
              entry(
                s.due > monthId(s) ? 'اولین قسط پایان ماه آینده' : 'قسط پایان ماه',
                cash(s.installment),
              ) +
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
                'قسط اول پایان ماه آینده است. هر نکول ۶ اعتبار کم می‌کند. پس از تسویه دست‌کم ۱۴ روز تا وام بعدی فاصله داری.',
              ) +
              btn(
                'borrow',
                limit
                  ? 'دریافت ' + cash(limit)
                  : s.days < s.cooldown
                    ? n(s.cooldown - s.days) + ' روز محدودیت وام'
                    : s.cash < 0
                      ? 'حسابت منفی است'
                      : 'حداقل ۶ اعتبار لازم است',
                'primary full',
                !limit,
              )) +
          entry('اقساط پرداختی', n(s.record.good)) +
          entry('دفعات نکول', n(s.record.defaults)) +
          note('اگر نکول‌ها بیشتر از اقساط پرداختی باشد سقف وام ۴٬۰۰۰٬۰۰۰ تومان است.') +
          sub('سقف وام با اعتبار محله') +
          entry('اعتبار ۶', cash(4000000)) +
          entry('اعتبار ۱۵', cash(12000000)) +
          entry('اعتبار ۴۰', cash(24000000)) +
          link('phone', 'کمک به همسایه‌ها', 'phone'),
      ]
    }
    case 'finance':
      return [
        'دخل‌وخرج',
        'tasks',
        moneyTabs(page) +
          budget(s) +
          sub('نرخ ماهانه با شرایط امروز') +
          entry('درآمد ماهانه', cash(f.income), 'pos') +
          entry('هزینه ماهانه', cash(f.cost + due), 'neg') +
          entry('تراز ماهانه', cash(f.income - f.cost - due), f.income >= f.cost + due ? 'pos' : 'neg') +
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
          (s.debt ? entry('قسط این ماه', cash(due)) : '') +
          (f.payroll ? entry('حقوق کارکنان', cash(f.payroll)) : '') +
          (s.owned.car ? note('از این هزینه ۶۵۰٬۰۰۰ تومان برای خودرو است.') : '') +
          link('fund', 'صندوق قرض‌الحسنه محله', 'cash') +
          sub('صورت‌حساب تا پایان دیروز') +
          entry('حقوق و سود انباشته', cash(Math.round(s.account.wage) + Math.round(s.account.profit))) +
          entry('هزینه ثبت‌شده', cash(s.account.cost)) +
          entry('خالص پیش از قسط', cash(pending), pending >= 0 ? 'pos' : 'neg') +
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
    case 'contracts': {
      const left = daysIn(s.date) - s.date.d + 1
      return [
        'تابلوی سفارش محله',
        'tasks',
        entry('تا تسویهٔ قرارداد', n(left) + ' روز') +
          entry('تحویل موفق / تأخیر', n(s.contract.completed) + ' / ' + n(s.contract.missed)) +
          note(
            'هر ماه فقط یک قرارداد می‌گیری. دستمزد اضافه و اعتبار آخر ماه واریز می‌شوند. بدقولی تا ۲ اعتبار کم می‌کند.',
          ) +
          Object.entries(contracts)
            .map(([id, c]) => {
              const active = s.contract.key === id,
                reason = contractBlock(s, id, left)
              return row(
                active ? 'tasks' : 'case',
                c.name,
                n(c.days) +
                  ' روز · ' +
                  c.text +
                  '<br>' +
                  cash(c.bonus) +
                  ' و ' +
                  n(c.rep) +
                  ' اعتبار' +
                  (active
                    ? `<div class="count">${n(s.contract.count)} از ${n(c.days)}<progress value="${s.contract.count}" max="${c.days}"></progress></div>`
                    : reason
                      ? '<br>' + reason
                      : ''),
                active ? tag('فعال', 'green') : btn('contract:' + id, 'قبول', 'primary', !!reason),
              )
            })
            .join('') +
          link('life', 'فعالیت‌های امروز', 'tea'),
      ]
    }
    case 'phone':
      return [
        'گوشی همراه',
        'phone',
        `<div class="phone-face">${landscape(sceneFor(s, 0).photo)}<b>${dateText(s.date)}</b><div>${[
          ['finance', 'بانک', 'wallet'],
          ['jobs', 'کاریابی', 'case'],
          ['gold', 'طلا', 'coin'],
          ['learn', 'آموزش', 'book'],
          ['diary', 'یادداشت', 'tasks'],
          ['fund', 'صندوق محله', 'home'],
        ]
          .map(([page, t, icon]) => btn('open:' + page, i(icon) + t, 'app'))
          .join('')}</div></div>` +
          link(
            'contracts',
            s.contract.key
              ? contracts[s.contract.key].name +
                  ' · ' +
                  n(s.contract.count) +
                  ' از ' +
                  n(contracts[s.contract.key].days)
              : 'قراردادهای این ماه',
            'tasks',
          ) +
          (s.cash < -6000000
            ? note(
                'با فروش دارایی و خروج از شغل زیان‌ده، صندوق می‌تواند کسری حساب را صفر کند. اعتبار صفر می‌شود و بدهی صندوق باقی می‌ماند.',
              ) + btn('open:rescue', 'طرح بازگشت', 'secondary full')
            : '') +
          sub(s.owned.phone ? 'سفارش‌های ویژهٔ گوشی جدید' : 'دوستان و کار آزاد') +
          entry('پروژهٔ باقی‌مانده تا جمعه', n((s.owned.phone ? 3 : 2) - s.week.order)) +
          oneDay +
          actionList(s, ['call', 'help', 'order']),
      ]
    case 'rescue':
      return [
        'بازگشت به کار',
        'heart',
        note(
          'برای حمایت محله باید بیکار و بدون دارایی قابل فروش باشی. اعتبار صفر می‌شود، کسری پاک می‌شود و تا ۶۰ روز نمی‌توانی وام بگیری.',
        ) + btn('restart', 'پذیرفتن حمایت', 'primary full'),
      ]
    case 'goals':
      return [
        'مسیر سلطان شدن',
        'trophy',
        `<div class="goal">${i('crown')}<h2>${g?.name || 'سلطان شهر شدی!'}</h2><p>${g?.tip || 'در رقابت با البرز و ساخت مدرسه، پارک و بیمارستان نقش بگیر.'}</p>${g ? '<strong>پاداش ' + cash(g.reward) + '</strong>' + btn(milestone(s) ? 'claim:' + s.goal : 'open:' + g.target, milestone(s) ? 'دریافت پاداش' : 'رفتن به بخش مربوط', 'primary full') : ''}</div>` +
          link('city', 'پروژه‌ها و شرکت‌ها', 'case') +
          milestones(s),
      ]
    case 'bonus':
      return [
        'هدیه هفتگی',
        'gift',
        `<div class="goal">${i('gift')}<h2>${cash(bonusValue(s))}</h2>تا ۵ واحد شادی<small>پس از هدیهٔ اول، ۴ نوبت کار تازه و ۷ روز فاصله لازم است.</small>${btn('bonus', readyBonus(s) ? 'دریافت هدیه' : s.days < s.bonusAt ? n(s.bonusAt - s.days) + ' روز دیگر' : 'کار بیشتری لازم است', 'primary full', !readyBonus(s))}</div>`,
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
          (receipt.level ? tag('ارتقا به سطح ' + n(receipt.level), 'green') : '') +
          (receipt.crisis ? note(receipt.crisis) : '') +
          (receipt.contract
            ? row(
                'case',
                receipt.contract.message,
                effects({ cash: receipt.contract.pay, rep: receipt.contract.rep }),
              )
            : '') +
          entry('حقوق', cash(receipt.pay), 'pos') +
          entry('درآمد سرمایه', cash(receipt.dividend), 'pos') +
          entry('مخارج', cash(receipt.rent), 'neg') +
          (receipt.installment ? entry('قسط صندوق محله', cash(receipt.installment), 'neg') : '') +
          entry(
            'خالص',
            cash(
              receipt.pay +
                receipt.dividend +
                (receipt.contract?.pay || 0) -
                receipt.rent -
                receipt.installment,
            ),
          ) +
          budget(s) +
          (s.cash < 0 ? note('در محله کار روزمزد بگیر، دارایی بفروش یا هزینه خوراک را کمتر کن.') : '') +
          btn('close', 'ادامه بازی', 'primary full'),
      ]
    case 'event': {
      const e = events.find((v) => v.id === s.event)
      return [
        e.name,
        e.icon,
        `<div class="scene-head">${landscape(['water', 'food', 'cat', 'tree', 'power', 'newyear', 'bill', 'wedding'].includes(e.id) ? sceneFor(s, 0).photo : e.id === 'boss' ? sceneFor(s, 2).photo : { bread: 'bakery', repair: 'garage', sale: 'boutique', order: 'office', rivals: 'office', stocks: 'office' }[e.id] || 'street')}</div><div class="story">${i(e.icon)}<p>${narrative(s, e)}</p></div>` +
          e.choices
            .map(({ text, e }, k) =>
              btn(
                'choose:' + k,
                `<b>${text}</b><div class="desc">${qualitative(s, e)}${!availableChoice(s, { e }) ? ' · موجودی یا انرژی کم است' : ''}</div>`,
                'choice',
                !availableChoice(s, { e }),
              ),
            )
            .join('') +
          btn('sound', s.muted ? 'فعال کردن صدا' : 'قطع صدا', 'secondary full') +
          (milestone(s) ? btn('claim:' + s.goal, 'گرفتن پاداش هدف', 'secondary full') : '') +
          (readyBonus(s) ? btn('bonus', 'دریافت هدیه', 'secondary full') : ''),
      ]
    }
    case 'settings':
      return [
        'تنظیمات',
        'gear',
        row(
          'phone',
          'صدای بازی',
          'گفتار، محیط و جلوه‌ها',
          btn('sound', s.muted ? 'خاموش' : 'روشن', s.muted ? 'secondary' : 'primary'),
        ) +
          row(
            'star',
            'حرکت‌های تزئینی',
            'برای دستگاه ضعیف خاموش کن',
            btn('motion', s.quiet ? 'خاموش' : 'روشن', s.quiet ? 'secondary' : 'primary'),
          ) +
          [
            ['voice', 'دیالوگ'],
            ['fx', 'جلوه‌های صوتی'],
            ['ambience', 'محیط'],
          ]
            .map(
              ([key, title]) =>
                `<label class="volume">${title}<input type="range" min="0" max="100" step="1" data-volume="${key}" value="${s.volumes[key]}" aria-label="${title}"><output>${n(s.volumes[key])}٪</output></label>`,
            )
            .join('') +
          note(
            'دو واکنش کوتاه با ElevenLabs، فقط برای آزمایش غیرتجاری. باقی گفتارها با پایپر تهیه شده‌اند.',
          ) +
          row(
            'gear',
            'کیفیت گرافیک',
            'حالت سبک برای گوشی ضعیف',
            btn('quality', s.low ? 'سبک' : 'کامل', 'secondary'),
          ) +
          btn('tutorial', 'راهنمای تعاملی با عمو ناصر', 'primary full') +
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
          `<div class="product-view">${picture(confirm.id)}<h3>${a.name}</h3>${a.tip}${sell ? (s.grants[confirm.id] ? ' · کاهش اعتبار ' + n(s.grants[confirm.id]) : '') : benefit(s, a)}</div>` +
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
