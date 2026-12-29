/*
 * The water of the contact section, on a 2D canvas: a spring surface that waves and splashes, and vegetables that fall
 * in, float and knock into each other. Above the surface the canvas paints air; below it the section's own colour shows.
 */
export const VEG = ['tomato', 'capsicum', 'lemon', 'carrot', 'onion', 'brinjal', 'potato', 'chilli']
const FIT = { tomato: 1, capsicum: 1.02, lemon: 0.82, carrot: 1.25, onion: 0.98, brinjal: 1.22, potato: 0.98, chilli: 1.12 } // size beside a tomato
const GAP = 8 // px between surface points
const DEEP = 300 // how far below the surface the canvas reaches

export class Water {
  constructor(canvas, base) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.items = []
    this.drops = []
    this.bubbles = []
    this.time = 0
    this.next = 0
    this.base = base
    this.pictures = {}
  }

  ready() {
    return (this.loading ??= Promise.all(VEG.map(async (n) => {
      try {
        this.pictures[n] = await createImageBitmap(await (await fetch(`${this.base}stills/veg-${n}.webp`)).blob())
      } catch { /* that vegetable stays away */ }
    })))
  }

  /** `level` is where the surface rests; vegetables stay between x = 0 and `wall`. */
  size(w, level, wall) {
    const dpr = Math.min(devicePixelRatio || 1, w > 900 ? 1.15 : 1.5)
    this.w = w
    this.level = level
    this.wall = wall
    this.h = level + DEEP
    this.canvas.width = Math.round(w * dpr)
    this.canvas.height = Math.round(this.h * dpr)
    this.canvas.style.height = `${this.h}px`
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const n = Math.ceil(w / GAP) + 2
    if (n !== this.y?.length) {
      this.y = new Float32Array(n)
      this.v = new Float32Array(n)
    }
    this.unit = Math.max(74, Math.min(118, wall * 0.15))
    this.air = this.ctx.createLinearGradient(0, 0, 0, level)
    this.air.addColorStop(0, '#17492f')
    this.air.addColorStop(1, '#2c7350')
    this.tint = this.ctx.createLinearGradient(0, level - 20, 0, this.h)
    this.tint.addColorStop(0, 'rgba(34,150,160,.5)')
    this.tint.addColorStop(0.4, 'rgba(14,96,110,.5)')
    this.tint.addColorStop(1, 'rgba(10,80,94,0)')
  }

  surface(x) {
    const i = Math.max(0, Math.min(this.y.length - 2, x / GAP)), k = Math.floor(i), f = i - k
    const t = this.time
    return this.level + this.y[k] * (1 - f) + this.y[k + 1] * f + Math.sin(x * 0.011 + t * 1.1) * 5 + Math.sin(x * 0.023 - t * 1.7) * 2.6
  }

  push(x, force, wide = 3) {
    const c = Math.round(x / GAP)
    for (let i = -wide; i <= wide; i++) if (this.v[c + i] !== undefined) this.v[c + i] += force * (1 - Math.abs(i) / (wide + 1))
  }

  splash(x, speed) {
    this.push(x, Math.min(16, speed / 70), 4)
    const y = this.surface(x)
    for (let i = 0; i < Math.min(26, speed / 32); i++) this.drops.push({ x: x + (Math.random() - 0.5) * 50, y, vx: (Math.random() - 0.5) * speed * 0.62, vy: -speed * (0.25 + Math.random() * 0.6), r: 1.5 + Math.random() * 4 })
    for (let i = 0; i < 9; i++) this.bubbles.push({ x: x + (Math.random() - 0.5) * 60, y: y + 30 + Math.random() * 110, r: 1.5 + Math.random() * 4.5 })
  }

  drop(name = VEG[this.next++ % VEG.length], x = this.wall * (0.12 + Math.random() * 0.76), y = -80) {
    const size = this.unit * FIT[name]
    this.items.push({ name, size, r: size * 0.37, x, y, vx: (Math.random() - 0.5) * 120, vy: 60, a: Math.random() * 6.3, spin: (Math.random() - 0.5) * 5, wet: false })
    // The oldest one makes room by sinking away.
    const live = this.items.filter((i) => !i.sink)
    if (live.length > Math.max(6, Math.min(12, Math.round(this.wall / 72)))) live[0].sink = 1
  }

  burst() {
    for (const i of this.items) {
      i.vy = -420 - Math.random() * 380
      i.vx += (Math.random() - 0.5) * 260
      i.spin = (Math.random() - 0.5) * 12
      this.splash(i.x, 420)
    }
    this.push(this.wall, 26, 14)
  }

  stir(x, y, vx, vy) {
    if (Math.abs(y - this.surface(x)) < 70) this.push(x, Math.max(-5, Math.min(5, vy * 0.006 + Math.abs(vx) * 0.0016)), 3)
    for (const i of this.items) if (Math.hypot(i.x - x, i.y - y) < i.r + 26) {
      i.vx += Math.max(-90, Math.min(90, vx * 0.12))
      i.vy += Math.max(-90, Math.min(90, vy * 0.12))
      i.spin += vx * 0.002
    }
  }

  step(dt) {
    this.time += dt
    const { y, v, items } = this
    const n = y.length
    for (let i = 0; i < n; i++) v[i] = (v[i] + ((y[Math.max(0, i - 1)] + y[Math.min(n - 1, i + 1)]) / 2 - y[i]) * 0.42 - y[i] * 0.006) * 0.978
    for (let i = 0; i < n; i++) y[i] = Math.max(-70, Math.min(70, y[i] + v[i]))

    for (const i of items) {
      const s = this.surface(i.x)
      const under = Math.max(0, Math.min(1, (i.y + i.r - s) / (2 * i.r)))
      if (under > 0.1 && !i.wet) {
        i.wet = true
        if (i.vy > 120) this.splash(i.x, i.vy)
      } else if (under === 0) i.wet = false
      if (i.sink) i.sink += dt
      i.vy += (1500 - under * (i.sink ? 1250 : 2450)) * dt
      const drag = Math.exp(-(0.1 + under * 3.4) * dt)
      i.vx *= drag
      i.vy *= drag
      const slope = this.surface(i.x + 18) - this.surface(i.x - 18)
      i.vx += slope * under * 7 * dt
      i.spin = (i.spin + slope * 0.06 * under * dt) * Math.exp(-(0.1 + under * 1.6) * dt)
      i.x += i.vx * dt
      i.y += i.vy * dt
      i.a += i.spin * dt
      if (i.x < i.r) { i.x = i.r; i.vx = Math.abs(i.vx) * 0.5 }
      if (i.x > this.wall - i.r) { i.x = this.wall - i.r; i.vx = -Math.abs(i.vx) * 0.5 }
    }
    for (let a = 0; a < items.length; a++) for (let b = a + 1; b < items.length; b++) {
      const p = items[a], q = items[b], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, over = p.r + q.r - d
      if (over <= 0 || p.sink || q.sink) continue
      const f = over * 9 * dt, nx = dx / d, ny = (dy / d) * 0.4 // mostly sideways, or they would pile up
      p.x -= nx * f * 0.5; p.y -= ny * f * 0.5; q.x += nx * f * 0.5; q.y += ny * f * 0.5
      const rel = (q.vx - p.vx) * nx
      if (rel < 0) { p.vx += rel * nx * 0.4; q.vx -= rel * nx * 0.4 }
    }
    this.items = items.filter((i) => i.y < this.h + i.size)
    for (const d of this.drops) { d.vy += 1500 * dt; d.x += d.vx * dt; d.y += d.vy * dt }
    this.drops = this.drops.filter((d) => {
      if (d.vy < 0 || d.y < this.surface(d.x)) return true
      this.push(d.x, d.r * 0.12, 1)
      return false
    })
    if (Math.random() < dt * 2.2) this.bubbles.push({ x: Math.random() * this.w, y: this.h, r: 1.2 + Math.random() * 3.4 })
    for (const b of this.bubbles) { b.y -= (34 + b.r * 16) * dt; b.x += Math.sin(this.time * 3 + b.r * 9) * 12 * dt }
    this.bubbles = this.bubbles.filter((b) => b.y > this.surface(b.x) + 3)
  }

  line(shift, lift) {
    const c = this.ctx
    for (let x = 0; x <= this.w + GAP; x += GAP) {
      const y = this.surface(x + shift) + lift
      if (x) c.lineTo(x, y)
      else c.moveTo(x, y)
    }
  }

  draw() {
    const c = this.ctx, { w, h } = this
    c.clearRect(0, 0, w, h)
    c.fillStyle = this.air
    c.beginPath()
    this.line(120, -13)
    c.lineTo(w, 0)
    c.lineTo(0, 0)
    c.fill()
    for (const i of this.items) {
      c.save()
      c.translate(i.x, i.y)
      c.rotate(i.a)
      c.globalAlpha = i.sink ? Math.max(0, 1 - i.sink * 0.7) : 1
      if (this.pictures[i.name]) c.drawImage(this.pictures[i.name], -i.size / 2, -i.size / 2, i.size, i.size)
      c.restore()
    }
    c.fillStyle = this.tint
    c.beginPath()
    this.line(0, 0)
    c.lineTo(w, h)
    c.lineTo(0, h)
    c.fill()
    c.beginPath()
    this.line(0, 0)
    c.lineWidth = 2.5
    c.strokeStyle = 'rgba(214,250,248,.75)'
    c.stroke()
    c.beginPath()
    this.line(40, 9)
    c.lineWidth = 7
    c.strokeStyle = 'rgba(190,244,240,.13)'
    c.stroke()
    c.lineWidth = 1.2
    c.strokeStyle = 'rgba(225,252,250,.6)'
    c.fillStyle = 'rgba(225,252,250,.14)'
    for (const b of this.bubbles) {
      c.beginPath()
      c.arc(b.x, b.y, b.r, 0, 7)
      c.fill()
      c.stroke()
    }
    c.fillStyle = 'rgba(205,246,246,.9)'
    for (const d of this.drops) {
      const s = Math.min(2.2, 1 + Math.hypot(d.vx, d.vy) / 600)
      c.beginPath()
      c.ellipse(d.x, d.y, d.r * s, d.r / Math.sqrt(s), Math.atan2(d.vy, d.vx), 0, 7)
      c.fill()
    }
  }
}
