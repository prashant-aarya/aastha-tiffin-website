import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { still } from './Delivery.jsx'

/*
 * The opening: a pressure cooker on the flame whistles twice, its steam fills the screen, and the
 * site is there when it clears. About 4.5 s. Scrolling, Escape or the button skips it.
 */

// Where things are in the cooker picture (from tools/cooker.js), as fractions of it.
const VENT = [0.4018, 0.325]
const FIRE = [0.4115, 0.822]

/** A cooker whistle: rushing steam, and a shrill note that flutters inside it. */
function whistle(ac, seconds) {
  const t = ac.currentTime + 0.02
  const out = ac.createGain()
  out.gain.setValueAtTime(0.0001, t)
  out.gain.exponentialRampToValueAtTime(0.2, t + 0.16)
  out.gain.setValueAtTime(0.2, t + seconds - 0.3)
  out.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
  out.connect(ac.destination)
  const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * (seconds + 0.1)), ac.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const air = ac.createBufferSource()
  air.buffer = buf
  for (const [freq, q, k] of [[5200, 0.8, 0.3], [2950, 16, 2.6]]) {
    const f = ac.createBiquadFilter()
    f.type = 'bandpass'
    f.Q.value = q
    f.frequency.setValueAtTime(freq * 0.72, t)
    f.frequency.exponentialRampToValueAtTime(freq, t + 0.28)
    f.frequency.setValueAtTime(freq, t + seconds - 0.3)
    f.frequency.exponentialRampToValueAtTime(freq * 0.6, t + seconds)
    const g = ac.createGain()
    g.gain.value = k
    air.connect(f).connect(g).connect(out)
  }
  const note = ac.createOscillator()
  note.type = 'triangle'
  note.frequency.setValueAtTime(2050, t)
  note.frequency.exponentialRampToValueAtTime(2950, t + 0.28)
  note.frequency.setValueAtTime(2950, t + seconds - 0.3)
  note.frequency.exponentialRampToValueAtTime(1700, t + seconds)
  const flutter = ac.createOscillator()
  const depth = ac.createGain()
  flutter.frequency.value = 27
  depth.gain.value = 70
  flutter.connect(depth).connect(note.frequency)
  const ng = ac.createGain()
  ng.gain.value = 0.2
  note.connect(ng).connect(out)
  for (const n of [air, note, flutter]) { n.start(t); n.stop(t + seconds + 0.05) }
  return () => {
    out.gain.cancelScheduledValues(0)
    out.gain.setTargetAtTime(0.0001, ac.currentTime, 0.06)
  }
}

function puffs() {
  return [0, 1, 2].map((k) => {
    const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 })
    const x = c.getContext('2d')
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4 + k, d = 30 * Math.sqrt(i / 16), r = 20 + ((i * 7 + k * 5) % 14)
      const px = 64 + Math.cos(a) * d, py = 64 + Math.sin(a) * d
      const g = x.createRadialGradient(px, py, 0, px, py, r)
      g.addColorStop(0, 'rgba(255,249,238,.2)')
      g.addColorStop(1, 'rgba(255,249,238,0)')
      x.fillStyle = g
      x.fillRect(0, 0, 128, 128)
    }
    return c
  })
}

export function Intro() {
  const [on, setOn] = useState(() => !still())
  const [muted, setMuted] = useState(true)
  const root = useRef(null)
  const hear = useRef(null)
  const leave = useRef(null)

  useEffect(() => {
    if (!on) {
      document.documentElement.classList.remove('intro')
      return
    }
    const el = root.current
    const $ = (s) => el.querySelector(s)
    const [pot, weight, back, front, scene] = ['.pot', '.weight', '.fire', '.steam', '.intro-scene'].map($)
    const o = { heat: 0, shake: 0, lift: 0, jet: 0, fill: 0 }
    const sprites = puffs()
    const smoke = []
    let w, h, hush, limit, raf
    let last = performance.now()

    const size = () => {
      w = el.clientWidth
      h = el.clientHeight
      for (const c of [back, front]) { c.width = w; c.height = h }
    }
    const watch = new ResizeObserver(size)
    size()
    watch.observe(el)

    let ac = null
    try {
      ac = new AudioContext()
      if (ac.state === 'running') setMuted(false)
      ac.onstatechange = () => setMuted(ac.state !== 'running')
    } catch { /* no sound on this device */ }
    const blow = (s) => { if (ac?.state === 'running') hush = whistle(ac, s) }

    const puff = (x, y, vx, vy, r, grow, life, a) => smoke.push({ x, y, vx, vy, r, grow, life, a, t: 0, s: sprites[smoke.length % 3], turn: Math.random() * 6.3, spin: (Math.random() - 0.5) * 0.8 })
    const R = (a, b) => a + Math.random() * (b - a)
    let due = 0
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const time = now / 1000
      const k = o.shake
      pot.style.transform = `translate(${Math.sin(time * 71) * 2.2 * k}px, ${Math.sin(time * 93) * 1.8 * k}px) rotate(${Math.sin(time * 57) * 0.45 * k}deg)`
      weight.style.transform = `translate(${Math.sin(time * 83) * 0.18 * o.lift}%, ${-o.lift * (2.6 + Math.sin(time * 61) * 0.7)}%) rotate(${Math.sin(time * 77) * 0.7 * o.lift}deg)`

      const b = pot.getBoundingClientRect()
      const u = b.width
      const f = back.getContext('2d')
      f.clearRect(0, 0, w, h)
      if (o.heat > 0.01) {
        const cx = b.left + FIRE[0] * u, cy = b.top + FIRE[1] * b.height
        f.globalCompositeOperation = 'lighter'
        const glow = f.createRadialGradient(cx, cy, 0, cx, cy, u * 0.55)
        glow.addColorStop(0, `rgba(255,140,40,${0.34 * o.heat * (0.9 + 0.1 * Math.sin(time * 17))})`)
        glow.addColorStop(1, 'rgba(255,120,20,0)')
        f.fillStyle = glow
        f.fillRect(0, 0, w, h)
        for (let i = 0; i < 34; i++) {
          const a = (i / 34) * Math.PI * 2
          const x = cx + Math.cos(a) * u * 0.175, y = cy + u * 0.035 + Math.sin(a) * u * 0.05
          const len = u * (0.075 + 0.022 * Math.sin(time * 13 + i * 2.1) + 0.014 * Math.sin(time * 29 + i * 5)) * o.heat
          const out = Math.cos(a) * len * 0.75, ww = u * 0.0125
          const g = f.createLinearGradient(x, y, x + out, y - len)
          g.addColorStop(0, 'rgba(60,130,255,.85)')
          g.addColorStop(0.55, 'rgba(70,110,255,.5)')
          g.addColorStop(1, 'rgba(255,150,60,0)')
          f.fillStyle = g
          f.beginPath()
          f.moveTo(x - ww, y)
          f.quadraticCurveTo(x - ww + out * 0.3, y - len * 0.6, x + out, y - len)
          f.quadraticCurveTo(x + ww + out * 0.5, y - len * 0.5, x + ww, y)
          f.fill()
        }
        f.globalCompositeOperation = 'source-over'
      }

      const vx = b.left + VENT[0] * u, vy = b.top + VENT[1] * b.height
      due += dt
      while (due > 1 / 60) {
        due -= 1 / 60
        if (Math.random() < o.heat * 0.16) puff(vx + R(-3, 3), vy, R(-12, 12), R(-60, -30), u * 0.02, u * 0.05, R(1, 1.7), 0.35)
        if (o.jet > 0.05) {
          // two side jets under the lifted weight, and the plume above it
          for (const d of [-1, 1]) puff(vx, vy, d * u * R(0.5, 0.95) * o.jet, -u * R(0.22, 0.5), u * 0.01, u * 0.085, R(0.3, 0.6), 0.5 * o.jet)
          puff(vx + R(-0.01, 0.01) * u, vy - u * 0.05, u * R(-0.12, 0.12), -u * R(0.6, 1.1) * o.jet, u * 0.03, u * 0.24, R(1, 1.8), 0.55 * o.jet)
        }
        if (o.fill > 0.05) for (let i = 0; i < 2; i++) {
          const m = Math.max(w, h), a = R(0, 6.3)
          puff(vx + Math.cos(a) * m * R(0, 0.45) * o.fill, vy + Math.sin(a) * m * R(0, 0.45) * o.fill, Math.cos(a) * m * 0.3, Math.sin(a) * m * 0.3 - 60, m * 0.1, m * 0.2, R(1.1, 1.7), 0.95 * o.fill)
        }
      }
      const s = front.getContext('2d')
      s.clearRect(0, 0, w, h)
      for (let i = smoke.length - 1; i >= 0; i--) {
        const p = smoke[i]
        p.t += dt
        if (p.t > p.life) { smoke.splice(i, 1); continue }
        const n = p.t / p.life
        p.vx *= 1 - 1.5 * dt
        p.vy *= 1 - 0.9 * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        const r = p.r + p.grow * Math.sqrt(n)
        s.globalAlpha = p.a * Math.min(1, n * 9) * (1 - n) ** 1.2
        s.setTransform(Math.cos(p.turn + p.spin * p.t), Math.sin(p.turn + p.spin * p.t), -Math.sin(p.turn + p.spin * p.t), Math.cos(p.turn + p.spin * p.t), p.x, p.y)
        s.drawImage(p.s, -r, -r, r * 2, r * 2)
      }
      s.setTransform(1, 0, 0, 1, 0, 0)
    }
    raf = requestAnimationFrame(frame)

    let shown = false
    const reveal = () => {
      if (shown) return
      shown = true
      document.documentElement.classList.remove('intro')
      el.style.pointerEvents = 'none'
    }
    const done = () => { reveal(); setOn(false) }
    const tl = gsap.timeline({ onComplete: done })
    tl.fromTo($('.stove'), { opacity: 0, scale: 0.9, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0)
      .to(o, { heat: 1, duration: 0.5, ease: 'power2.out' }, 0.15)
      .to(o, { shake: 0.5, duration: 0.7 }, 0.5)
      .addLabel('whistle', 1.15)
      .call(() => blow(0.95), null, 1.2)
      .to(o, { lift: 1, jet: 1, shake: 1, duration: 0.14, ease: 'power2.out' }, 1.2)
      .to(o, { lift: 0, jet: 0, shake: 0.5, duration: 0.2 }, 1.95)
      .call(() => blow(1.7), null, 2.45)
      .to(o, { lift: 1.15, jet: 1.15, shake: 1.3, duration: 0.14, ease: 'power2.out' }, 2.45)
      .to(o, { fill: 1, duration: 0.7, ease: 'power2.in' }, 2.75)
      .call(reveal, null, 3.65)
      .to([scene, $('.intro-scene-text')], { opacity: 0, duration: 0.55, ease: 'power1.inOut' }, 3.6)
      .to(o, { jet: 0, fill: 0, lift: 0, heat: 0, duration: 0.3 }, 3.7)
      .to({}, { duration: 1.1 }, 3.9)
    const guard = () => { clearTimeout(limit); limit = setTimeout(done, 9000) } // never keep a slow phone waiting
    guard()

    leave.current = () => {
      if (tl.time() > 3.55) return
      hush?.()
      o.fill = 0.6
      tl.time(3.6, true)
      reveal()
    }
    hear.current = async () => {
      if (!ac || shown) return
      await ac.resume()
      if (shown) return
      hush?.()
      guard()
      gsap.set(o, { lift: 0, jet: 0, fill: 0 })
      tl.play('whistle')
    }
    const skip = () => leave.current()
    const key = (e) => e.key === 'Escape' && skip()
    addEventListener('wheel', skip, { passive: true })
    addEventListener('touchmove', skip, { passive: true })
    addEventListener('keydown', key)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(limit)
      tl.kill()
      watch.disconnect()
      removeEventListener('wheel', skip)
      removeEventListener('touchmove', skip)
      removeEventListener('keydown', key)
      if (ac) { ac.onstatechange = null; ac.close() }
    }
  }, [on])

  if (!on) return null
  const src = (n) => `${import.meta.env.BASE_URL}stills/${n}.webp`
  return (
    <div ref={root} className="fixed inset-0 z-[60] overflow-hidden text-malai">
      <div className="intro-scene absolute inset-0 bg-[radial-gradient(circle_at_50%_58%,#4a2a12,#1c0f07_62%)]">
        <canvas className="fire absolute inset-0 h-full w-full" aria-hidden="true" />
        <div className="absolute top-[47%] left-1/2 aspect-[1400/1100] w-[min(112vw,84svh,54rem)] -translate-x-[45.5%] -translate-y-1/2">
          <div className="stove absolute inset-0">
          <div className="pot absolute inset-0">
            <img decoding="async" src={src('cooker-weight')} alt="" className="weight absolute inset-0 h-full w-full" style={{ transformOrigin: '40.2% 33%' }} />
            <img decoding="async" src={src('cooker')} alt="" className="absolute inset-0 h-full w-full" />
          </div>
          </div>
        </div>
      </div>
      <canvas className="steam pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />
      <div className="intro-scene-text absolute inset-x-0 bottom-[max(1.75rem,5svh)] px-5 text-center">
        <p className="font-display text-[clamp(1.7rem,3.4vw,2.8rem)] leading-snug">गरमागरम खाना पक रहा है</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          {muted && <button type="button" className="btn btn-haldi" onClick={() => hear.current?.()}>सीटी सुनें</button>}
          <button type="button" className="btn btn-line" onClick={() => leave.current?.()}>आगे बढ़ें</button>
        </div>
      </div>
    </div>
  )
}
