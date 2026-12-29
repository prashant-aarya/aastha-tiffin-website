import { CUTS } from './cuts.js'

/*
 * The first screen answers the mouse. The tiffin turns towards it, leans, shines where it is and hops when clicked; the
 * floating spices are pushed aside; letters rise under it. Everything hangs on springs and nothing runs while they rest.
 * The pieces (public/stills/hero*, made by tools/hero.js) put together unmoved are exactly the film's first frame, so
 * this picture lies over the film only while something moves and gives way to it as soon as the page is scrolled.
 */
const BASE = import.meta.env.BASE_URL
const { w: W, h: H } = CUTS.d
const REACH = 190 // how far around the mouse spices are pushed, in frame pixels
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const file = (n) => fetch(`${BASE}stills/${n}`).then((r) => { if (!r.ok) throw new Error(n); return r })

/** A value on a spring: k = stiffness, c = damping. */
class Spring {
  constructor(k, c) { Object.assign(this, { k, c, x: 0, v: 0, to: 0 }) }
  step(dt) {
    this.v += ((this.to - this.x) * this.k - this.v * this.c) * dt
    this.x += this.v * dt
    return Math.abs(this.v) + Math.abs(this.to - this.x) * 4
  }
}

export class Play {
  /** canvas: over the film's, laid out the same. words: the letters and words that move. */
  constructor(canvas, words) {
    this.canvas = canvas
    this.words = words.map((el) => ({ el, big: el.parentElement.classList.contains('letters'), y: new Spring(190, 13), r: new Spring(170, 11) }))
    this.turn = new Spring(70, 11)
    this.lean = new Spring(120, 7)
    this.hop = new Spring(210, 9)
    this.shine = new Spring(90, 18)
    this.p = this.alpha = this.late = this.last = this.raf = 0
    this.mouse = null
  }

  async load() {
    const [info, room, spices, turns] = await Promise.all([file('hero.json').then((r) => r.json()), ...['hero-room.webp', 'hero-spices.webp', 'hero-turn.bin'].map((n) => file(n).then((r) => r.blob()))])
    const cuts = []
    let at = 0
    for (const s of info.sizes) cuts.push(turns.slice(at, at += s, 'image/webp'))
    const pics = await Promise.all([room, spices, ...cuts].map((b) => createImageBitmap(b)))
    if (this.off) return pics.forEach((b) => b.close())
    ;[this.room, this.sheet, ...this.views] = pics
    this.spices = info.spices.map(([kind, z, x, y, dx, dy, sx, sy, bx, by, w, h]) => ({ x, y, dx, dy, sx, sy, bx, by, w, h, front: z >= 0, ease: [0.7, 1.25, 1, 0.85, 1.35][kind], ox: 0, oy: 0, vx: 0, vy: 0, a: 0, va: 0 }))
    this.canvas.width = W
    this.canvas.height = H
    this.x = this.canvas.getContext('2d')
    const [, , w, h] = info.box
    this.pot = Object.assign(document.createElement('canvas'), { width: w, height: h })
    this.px = this.pot.getContext('2d')
    this.info = info
    this.wake()
  }

  /** Mouse at (x, y) on the screen; `box` is the film's frame as laid out there. */
  move(x, y, box) {
    const now = performance.now(), fx = (x - box.x) / box.w * W, fy = (y - box.y) / box.h * H
    const old = this.mouse, dt = old ? clamp(now - old.t, 8, 60) / 1000 : 1
    const m = this.mouse = { x, y, fx, fy, t: now, vx: old ? (fx - old.fx) / dt : 0, vy: old ? (fy - old.fy) / dt : 0 }
    if (this.info && this.p < 0.004) {
      const over = this.over(m)
      if (over && !this.was) this.hop.v += 260 // a small start when it is touched
      if (over) this.lean.v += clamp(m.vx * 0.005, -16, 16)
      this.was = over
      for (const s of this.spices) {
        const dx = s.x + s.ox - fx, dy = s.y + s.oy - fy, d = Math.hypot(dx, dy) || 1
        if (d > REACH) continue
        const k = (1 - d / REACH) ** 2 * s.ease
        s.vx += (dx / d * 330 + clamp(m.vx, -2500, 2500) * 0.16) * k
        s.vy += (dy / d * 330 + clamp(m.vy, -2500, 2500) * 0.16) * k
        s.va += clamp(m.vx - m.vy, -2500, 2500) * 0.0035 * k
      }
    }
    this.wake()
  }

  over(m) {
    const [x, y, w, h] = this.info.box
    return m.fx > x && m.fx < x + w && m.fy > y && m.fy < y + h
  }

  leave() {
    this.mouse = null
    this.was = false
    this.wake()
  }

  /** A click on the tiffin: it hops and throws the spices up. */
  press() {
    if (!this.info || !this.mouse || !this.over(this.mouse) || this.p > 0.004) return
    this.hop.v += 900
    this.lean.v += this.mouse.fx > this.info.foot[0] ? -50 : 50
    for (const s of this.spices) {
      const dx = s.x - this.info.foot[0], dy = s.y - 500, d = Math.hypot(dx, dy) + 60
      s.vx += dx / d * 620 * s.ease
      s.vy += (dy / d * 420 - 260) * s.ease
      s.va += (Math.random() - 0.5) * 14
    }
    this.wake()
  }

  /** Scroll position of the film, 0-1. */
  scroll(p) {
    if (p === this.p) return
    this.p = p
    if (this.alpha || p < 0.02) this.wake()
  }

  wake() {
    if (this.raf || this.off) return
    if (!this.busy) for (const o of this.words) if (!o.el.style.translate) { // at rest, so this is where it belongs
      const r = o.el.getBoundingClientRect()
      o.cx = r.left + r.width / 2
      o.cy = r.top + r.height / 2
    }
    this.last = 0
    this.raf = requestAnimationFrame(this.frame)
  }

  frame = (now) => {
    this.raf = 0
    this.late = Math.min(0.05, this.late + (this.last ? (now - this.last) / 1000 : 1 / 60))
    this.last = now
    let stir = 0
    while (this.late >= 1 / 120) { stir = this.step(1 / 120); this.late -= 1 / 120 }
    this.type()
    this.busy = stir > 0.5
    // The film shows by itself when all is still, and from the first bit of scrolling on.
    const show = this.info && this.p < 0.012 && (this.busy || Math.abs(this.turn.x) > 0.05)
    this.alpha = clamp(this.alpha + (show ? 0.2 : -0.12), 0, 1) * (this.p < 0.012 ? 1 : 0)
    if (this.info) {
      this.canvas.style.opacity = this.alpha * (1 - clamp((this.p - 0.004) / 0.007, 0, 1))
      this.canvas.style.visibility = this.alpha ? 'visible' : 'hidden'
      if (this.alpha) this.draw()
    }
    if (this.busy || (this.alpha && !show) || (show && this.alpha < 1)) this.raf = requestAnimationFrame(this.frame)
  }

  step(dt) {
    const m = this.p < 0.004 ? this.mouse : null, { turn, lean, hop, shine } = this
    if (m && this.info) {
      const d = (m.fx - this.info.foot[0]) / 380
      turn.to = clamp(d / (1 + Math.abs(d) * 0.35), -1, 1) * this.info.side * this.info.step * 0.97
      lean.to = clamp(d, -1, 1) * 1.5
      shine.to = this.over(m) ? 1 : 0
    } else turn.to = lean.to = shine.to = 0
    let stir = turn.step(dt) + lean.step(dt) + hop.step(dt) + shine.step(dt)
    if (hop.x < 0) { hop.x = 0; hop.v *= -0.3 } // lands on the table
    for (const o of this.words) {
      let k = 0, side = 0
      if (m) {
        const dx = m.x - o.cx, dy = m.y - o.cy, reach = o.big ? 150 : 110
        k = Math.exp(-((dx / reach) ** 2 + (dy / (reach * 0.8)) ** 2) * 1.6)
        side = clamp(dx / reach, -1, 1)
      }
      o.y.to = k
      o.r.to = -k * side
      stir += o.y.step(dt) + o.r.step(dt)
    }
    if (this.spices) for (const s of this.spices) {
      s.vx += (-s.ox * 26 - s.vx * 4.2) * dt
      s.vy += (-s.oy * 26 - s.vy * 4.2) * dt
      s.va += (-s.a * 16 - s.va * 3) * dt
      s.ox += s.vx * dt
      s.oy += s.vy * dt
      s.a += s.va * dt
      stir = Math.max(stir, (Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.ox) + Math.abs(s.oy)) * 0.12, Math.abs(s.a) * 6)
    }
    return stir
  }

  type() {
    for (const { el, big, y, r } of this.words) {
      const k = y.x, on = Math.abs(k) > 0.003 || Math.abs(y.v) > 0.01 || Math.abs(r.x) > 0.003
      if (!on && !el.style.translate) continue
      el.style.translate = on ? `0 ${(-k * (big ? 0.2 : 0.26)).toFixed(4)}em` : ''
      el.style.rotate = on ? `${(r.x * (big ? 11 : 5)).toFixed(2)}deg` : ''
      el.style.scale = on ? (1 + k * (big ? 0.13 : 0.1)).toFixed(4) : ''
      el.style.setProperty('--near', on ? `${clamp(k * 115, 0, 100).toFixed(0)}%` : '0%')
    }
  }

  spice(s, calm, drift) {
    const g = this.x, x = s.x + s.ox * calm + s.dx * drift, y = s.y + s.oy * calm + s.dy * drift
    if (Math.abs(s.a) < 0.004) return g.drawImage(this.sheet, s.sx, s.sy, s.w, s.h, s.bx + x - s.x, s.by + y - s.y, s.w, s.h)
    const c = Math.cos(s.a * calm), n = Math.sin(s.a * calm)
    g.setTransform(c, n, -n, c, x, y)
    g.drawImage(this.sheet, s.sx, s.sy, s.w, s.h, s.bx - s.x, s.by - s.y, s.w, s.h)
    g.setTransform(1, 0, 0, 1, 0, 0)
  }

  draw() {
    const { x: g, px, pot, info, views } = this, [bx, by, bw, bh] = info.box, [fx, fy] = info.foot
    const calm = 1 - clamp(this.p / 0.006, 0, 1), drift = this.p / 0.01 // all in place again before the film takes over
    g.drawImage(this.room, 0, 0)
    for (const s of this.spices) if (!s.front) this.spice(s, calm, drift)

    // Two neighbouring views, mixed, make the turn even.
    const at = clamp(this.turn.x * calm / info.step + info.side, 0, views.length - 1), i = Math.floor(at), mix = at - i
    px.globalCompositeOperation = 'source-over'
    px.clearRect(0, 0, bw, bh)
    px.drawImage(views[i], 0, 0)
    px.globalCompositeOperation = 'source-atop'
    if (mix > 0.02) {
      px.globalCompositeOperation = 'source-over'
      px.globalAlpha = mix
      px.drawImage(views[i + 1], 0, 0)
      px.globalAlpha = 1
      px.globalCompositeOperation = 'source-atop'
    }
    const glow = this.shine.x * calm
    if (glow > 0.01) {
      this.gx = this.mouse?.fx ?? this.gx
      this.gy = this.mouse?.fy ?? this.gy
      const x = this.gx - bx, y = this.gy - by, r = px.createRadialGradient(x, y, 0, x, y, 210)
      r.addColorStop(0, `rgba(255,214,130,${0.62 * glow})`)
      r.addColorStop(0.35, `rgba(255,186,84,${0.3 * glow})`)
      r.addColorStop(1, 'rgba(255,170,60,0)')
      px.fillStyle = r
      px.fillRect(0, 0, bw, bh)
    }
    const a = this.lean.x * calm * Math.PI / 180, up = this.hop.x * calm
    if (up > 1) {
      g.fillStyle = `rgba(20,8,2,${Math.min(0.4, up / 90)})`
      g.beginPath()
      g.ellipse(fx, fy + 4, 172, 34, 0, 0, 7)
      g.fill()
    }
    const c = Math.cos(a), n = Math.sin(a)
    g.setTransform(c, n, -n, c, fx, fy - up)
    g.drawImage(pot, bx - fx, by - fy)
    g.setTransform(1, 0, 0, 1, 0, 0)
    for (const s of this.spices) if (s.front) this.spice(s, calm, drift)
  }

  close() {
    this.off = true
    cancelAnimationFrame(this.raf)
    for (const b of [this.room, this.sheet, ...(this.views || [])]) b?.close()
  }
}
