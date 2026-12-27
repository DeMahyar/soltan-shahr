import { netWorth } from './simulation.js'

export const feelings = {
  worried: 'نگران',
  sad: 'ناراحت',
  angry: 'عصبانی',
  tired: 'خسته',
  ill: 'بیمار',
  stressed: 'مضطرب',
  shocked: 'متعجب',
  down: 'ناامید',
  calm: 'آرام',
  happy: 'خوشحال',
  thrilled: 'هیجان‌زده',
  confident: 'بااعتمادبه‌نفس',
  content: 'راضی',
}
export function feeling(s, cue) {
  if (s.hospital || s.health < 25) return 'ill'
  if (cue === 'fired') return 'down'
  if (cue === 'broke') return 'worried'
  if (cue === 'event' || cue === 'puzzle') return 'shocked'
  if (cue === 'win' || cue === 'promotion') return 'thrilled'
  if (cue === 'pay' || cue === 'yay' || cue === 'buy') return 'happy'
  if (cue === 'rest' || cue === 'yawn' || s.energy < 20) return 'tired'
  if (cue === 'angry' || s.stress >= 94) return 'angry'
  if (cue === 'sad' || s.joy < 25) return 'sad'
  if (s.stress > 70) return 'stressed'
  if (s.cash < 0 || (!s.job && !s.intro && s.cash < 2e6)) return 'worried'
  if (netWorth(s) >= 35e6 && s.joy >= 50) return 'confident'
  if (s.joy > 92) return 'happy'
  return s.joy >= 70 ? 'content' : 'calm'
}

// Eye anchors measured on each 1536 by 1024 sheet, including the rotated
// head plane of the seated and phone frames. Pose selection never spends RNG.
const anchors = [
  [
    [310, 118, 20],
    [753, 85, 6],
    [1238, 92, -4],
    [260, 84, -1],
    [738, 84, 0],
    [1222, 84, 0],
    [248, 86, 0],
    [735, 86, 0],
    [1235, 86, 0],
  ],
  [
    [294, 110, 18],
    [757, 89, 6],
    [1226, 83, -4],
    [253, 82, 0],
    [731, 81, 0],
    [1223, 90, 15],
    [253, 86, 0],
    [730, 85, 0],
    [1224, 83, 8],
  ],
]
const tasks = [
  [
    [280, 117, 20],
    [775, 114, 20],
    [1248, 96, -10],
  ],
  [
    [284, 105, 20],
    [770, 104, 22],
    [1252, 92, -11],
  ],
]
const rest = [
  [
    [229, 80, -12],
    [734, 358, -6],
    [1250, 92, -4],
  ],
  [
    [251, 86, -6],
    [779, 357, -5],
    [1230, 94, -8],
  ],
]
export function pose(s, outfit, cue) {
  const g = s.person.gender,
    mood = feeling(s, cue)
  let index = 1,
    atlas = 'street'
  if (outfit) {
    if (
      ['yay', 'pay', 'buy', 'win', 'promotion', 'explain'].includes(cue) &&
      ['happy', 'thrilled', 'confident', 'content'].includes(mood)
    )
      return { gesture: true, mood }
    atlas = outfit > 3 ? 'trade' : 'civil'
    index = (outfit - 1) % 3
  } else if (cue === 'rest' || mood === 'ill' || mood === 'down') {
    atlas = 'rest'
    index = 1
  } else if (mood === 'angry' || mood === 'stressed' || cue === 'fold') {
    atlas = 'rest'
    index = 2
  } else if (mood === 'tired') {
    atlas = 'rest'
    index = 0
  } else if (cue === 'phone' || cue === 'watch' || mood === 'shocked') {
    atlas = 'tasks'
    index = cue === 'phone' ? 0 : cue === 'watch' ? 1 : 2
  } else if (cue === 'explain') return { gesture: true, mood }
  else if (['sad', 'worried'].includes(mood)) index = 0
  else if (mood === 'thrilled' || (mood === 'happy' && cue)) index = 2
  else if (mood === 'confident' && cue === 'proud') {
    atlas = 'rest'
    index = 2
  }
  if (
    (outfit === 1 && cue === 'phone') ||
    (outfit === 2 && ['puzzle', 'event'].includes(cue)) ||
    (outfit === 3 && cue !== 'watch')
  ) {
    const [x, y, angle] = (
      g
        ? [
            [269, 100, 14],
            [736, 87, -8],
            [1233, 87, 1],
          ]
        : [
            [262, 107, 14],
            [735, 88, -9],
            [1233, 88, 2],
          ]
    )[index]
    return { atlas: 'pause', index, x, y, angle, mood }
  }
  const [x, y, angle] =
    atlas === 'rest'
      ? rest[g][index]
      : atlas === 'tasks'
        ? tasks[g][index]
        : anchors[g][outfit ? 2 + outfit : index]
  return { atlas, index, x, y, angle, mood }
}

export function reactionFor(kind, id, feedback) {
  if (feedback.fired) return 'fired'
  if (feedback.crisis) return 'sad'
  if (feedback.promotion) return 'promotion'
  if (kind === 'act' && id === 'rest') return 'rest'
  if (kind === 'act' && id === 'call') return 'phone'
  if (kind === 'act' && id === 'extra') return 'watch'
  if ((kind === 'claim' && id === 6) || kind === 'award' || feedback.level) return 'win'
  if (kind === 'buy' || kind === 'sort') return 'buy'
  if (kind === 'choose' && feedback.effects?.rep < 0) return 'angry'
  if (feedback.effects?.stress > 0 && !feedback.effects.cash) return 'sad'
  return feedback.amount > 0 || kind === 'hire' ? 'yay' : ''
}
