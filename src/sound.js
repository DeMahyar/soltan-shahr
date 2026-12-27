// Short non-musical interface cues. Oscillators model impacts and filtered
// noise, no remote voices, tracker or network synthesis at game time.
const cues = {
  tap: [620, 275, 0.068],
  open: [230, 450, 0.13],
  close: [360, 180, 0.12],
  tab: [570, 460, 0.085],
  money: [1140, 1780, 0.25],
  spend: [715, 320, 0.16],
  buy: [940, 1310, 0.18],
  fail: [195, 115, 0.23],
  promotion: [450, 956, 0.31],
  unlock: [700, 1550, 0.24],
  complete: [950, 1830, 0.35],
  message: [1040, 940, 0.16],
  cloth: [330, 205, 0.18],
  day: [370, 285, 0.062],
  month: [580, 1280, 0.28],
  alert: [325, 270, 0.22],
  success: [740, 1330, 0.3],
  loss: [245, 92, 0.34],
}
export function audioBus(read) {
  let ctx,
    fx,
    ambience,
    bed,
    voice,
    unlocked = false
  const level = (key) => (read().muted ? 0 : read().volumes[key] / 100)
  function noise(seconds) {
    const n = Math.floor(seconds * ctx.sampleRate),
      buffer = ctx.createBuffer(1, n, ctx.sampleRate),
      samples = buffer.getChannelData(0)
    for (let i = 0; i < n; i++) samples[i] = Math.random() * 2 - 1
    const source = ctx.createBufferSource()
    source.buffer = buffer
    return source
  }
  function mix() {
    if (voice) voice.volume = level('voice')
    if (!ctx) return
    const s = read(),
      now = ctx.currentTime
    fx.gain.setTargetAtTime(level('fx') * 0.11, now, 0.025)
    ambience.gain.setTargetAtTime(
      level('ambience') * (s.place === 1 ? 0.085 : 0.037) * (voice && !voice.paused ? 0.26 : 1),
      now,
      0.22,
    )
    bed.frequency.setTargetAtTime([500, 960, 1260][s.place] || 710, now, 0.4)
  }
  function unlock() {
    unlocked = true
    try {
      if (!ctx) {
        ctx = new AudioContext()
        fx = ctx.createGain()
        ambience = ctx.createGain()
        fx.gain.value = ambience.gain.value = 0
        fx.connect(ctx.destination)
        ambience.connect(ctx.destination)
        bed = ctx.createBiquadFilter()
        bed.type = 'lowpass'
        const wind = noise(3)
        wind.loop = true
        wind.connect(bed)
        bed.connect(ambience)
        wind.start()
        mix()
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    } catch {}
  }
  function play(id = 'tap') {
    if (!unlocked || !ctx || !level('fx')) return
    const [a, b, d] = cues[id] || cues.tap
    const t = ctx.currentTime
    const gain = ctx.createGain()
    const soft = ['open', 'close', 'cloth'].includes(id)
    const src = soft ? noise(d) : ctx.createOscillator()
    if (soft) {
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(a * 5, t)
      filter.frequency.exponentialRampToValueAtTime(b * 4, t + d)
      src.connect(filter)
      filter.connect(gain)
    } else {
      src.type = ['loss', 'fail', 'tap'].includes(id) ? 'triangle' : 'sine'
      src.frequency.setValueAtTime(a, t)
      src.frequency.exponentialRampToValueAtTime(b, t + d * 0.65)
      src.connect(gain)
    }
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(id === 'day' ? 0.08 : soft ? 0.45 : 0.64, t + 0.009)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + d)
    gain.connect(fx)
    src.start()
    src.stop(t + d)
    src.onended = () => {
      src.disconnect()
      gain.disconnect()
    }
  }
  function stop() {
    if (voice) {
      voice.pause()
      voice = null
      mix()
    }
  }
  function speak(id) {
    stop()
    if (!unlocked || !level('voice') || !id) return
    const clip = new Audio('audio/' + id + '.mp3')
    voice = clip
    clip.volume = level('voice')
    clip.onplaying = mix
    clip.onended = mix
    clip.play().catch(() => {
      if (clip === voice) stop()
    })
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop()
      ctx?.suspend().catch(() => {})
    } else if (unlocked) unlock()
  })
  return { unlock, mix, play, speak, stop }
}
