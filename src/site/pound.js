import SCENE from './khal.json' // camera and picture places, written by tools/khal.js

/*
 * The mortar at work. The room, the mortar and the pestle are pictures; the spices are simulated in the same 3D space
 * (x right, y up, z to the viewer, mortar in the middle) and drawn through the camera that took the pictures.
 */
const RIM = 2.66, MOUTH = 0.82, HEAP = 2.3
const AXIS = [0.407, 0.909, -0.091] // the way the pestle points
const FOOT = [-0.12, HEAP - 0.03, 0.02]
const KIND = { // size, bounce, share of the mix
  jeera: [0.14, 0.3, 5], dhania: [0.1, 0.5, 5], mirch: [0.09, 0.5, 4], lal: [0.27, 0.2, 1.3], curry: [0.23, 0.1, 0.9], haldi: [0.17, 0.35, 0.5],
}
const NAMES = Object.keys(KIND)
const DUST = { warm: '214,140,46', red: '190,62,24', gold: '255,196,84' }
const BOWLS = [[-2.75, 0.35], [2.45, 0.75], [3.75, -0.75]], GARLIC = [[2.05, -1.55], [2.95, -2.2]] // on the table, see tools/khal.js
const HITS = 12 // blows from whole spices to powder
const rnd = (a, b) => a + Math.random() * (b - a)
const any = () => {
  let k = Math.random() * 16.7
  return NAMES.find((n) => (k -= KIND[n][2]) < 0) || 'jeera'
}

export class Pound {
  constructor(canvas, base) {
    this.x = canvas.getContext('2d')
    this.canvas = canvas
    this.base = base
    this.pics = {}
    this.bits = []
    this.dust = []
    this.clock = 0.2
    this.ground = 0.1 // 0 whole, 1 powder
    this.fast = 0
    this.away = 0 // pestle held clear while spices fall in
    this.shake = 0
    this.lift = 0
    this.turn = 0
  }

  async load(id) {
    const get = async (n, key = n) => { this.pics[key] = await createImageBitmap(await (await fetch(`${this.base}stills/${n}.webp`)).blob()) }
    if (!this.pics.jeera) {
      for (const k in DUST) {
        const c = Object.assign(document.createElement('canvas'), { width: 96, height: 96 }), g = c.getContext('2d'), r = g.createRadialGradient(48, 48, 0, 48, 48, 48)
        r.addColorStop(0, `rgba(${DUST[k]},.8)`); r.addColorStop(0.45, `rgba(${DUST[k]},.32)`); r.addColorStop(1, `rgba(${DUST[k]},0)`)
        g.fillStyle = r; g.fillRect(0, 0, 96, 96)
        this.pics[k] = c
      }
      await Promise.all(NAMES.map((n) => get(`bit-${n}`, n)))
    }
    if (!this.pics[`${id}-stick`]) await Promise.all(['whole', 'fine', 'stick'].map((n) => get(`khal-${id}-${n}`, `${id}-${n}`)))
  }

  /** Box size in CSS pixels, and which picture fills it from where. */
  size(W, H, id, k, ox, oy) {
    const dpr = Math.min(devicePixelRatio || 1, W > 900 ? 1.25 : 2)
    Object.assign(this, { id, k: k * dpr, ox: ox * dpr, oy: oy * dpr, cam: SCENE[id] })
    this.canvas.width = Math.round(W * dpr)
    this.canvas.height = Math.round(H * dpr)
  }

  /** World point to canvas pixels: [x, y, pixels per unit]. */
  at(x, y, z) {
    const { m, w, h } = this.cam, q = m[3] * x + m[7] * y + m[11] * z + m[15]
    return [this.ox + ((m[0] * x + m[4] * y + m[8] * z + m[12]) / q * 0.5 + 0.5) * w * this.k, this.oy + (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / q * 0.5) * h * this.k, m[0] / q * w * 0.5 * this.k]
  }

  puff(kind, x, y, z, size, power = 1) {
    if (this.dust.length < 46) this.dust.push({ kind, x, y, z, s: size, vx: rnd(-0.5, 0.5) * power, vy: rnd(0.5, 1.4) * power, vz: rnd(-0.3, 0.4) * power, t: 0, life: rnd(1.1, 2) })
  }

  /** A handful dropped in from above; every kind when none is named. */
  pour(kind, count) {
    this.away = 1.5
    this.ground = Math.max(0, this.ground - (kind ? 0.35 : 1))
    for (let i = 0; i < count; i++) {
      const a = rnd(0, 6.3), d = Math.sqrt(Math.random()) * 0.42
      this.bits.push({ kind: kind || any(), x: Math.cos(a) * d - 0.1, y: rnd(5.2, 5.6) + i * 0.09, z: Math.sin(a) * d, vx: 0, vy: -2, vz: 0, a: rnd(0, 6.3), va: rnd(-8, 8), falling: true, rest: 0 })
    }
  }

  hit(hard) {
    this.shake = 1
    this.ground = Math.min(1, this.ground + 1 / HITS)
    const n = Math.round(rnd(8, 12) * (hard ? 1.7 : 1))
    for (let i = 0; i < n && this.bits.length < 130; i++) {
      const a = rnd(0, 6.3), out = Math.random() < 0.55 ? rnd(1.1, 2.5) : rnd(0.1, 0.8)
      this.bits.push({ kind: any(), x: Math.cos(a) * 0.4, y: HEAP + 0.08, z: Math.sin(a) * 0.4, vx: Math.cos(a) * out, vy: rnd(4.2, 7) * (hard ? 1.12 : 1), vz: Math.sin(a) * out * 0.9 + 0.2, a: rnd(0, 6.3), va: rnd(-14, 14), rest: 0 })
    }
    for (let i = 0; i < 5 + this.ground * 5; i++) this.puff(Math.random() < 0.3 ? 'red' : 'warm', rnd(-0.4, 0.4), HEAP + 0.2, rnd(-0.3, 0.4), rnd(0.6, 1.1), hard ? 1.5 : 1)
  }

  /** Someone taps: the next blows come quickly and hard. */
  urge() {
    this.fast = 3
    this.away = 0
  }

  step(dt) {
    this.turn += dt * 1.7
    this.shake *= 0.86
    if (this.away > 0) {
      this.away -= dt
      this.lift += (1.75 - this.lift) * Math.min(1, dt * 6)
      this.clock = 0.42 // it comes down from the top
    } else {
      const before = this.clock
      this.clock += (dt / 1.02) * (this.fast ? 2 : 1)
      const t = this.clock % 1
      if (Math.floor(this.clock) > Math.floor(before)) {
        this.hit(this.fast > 0)
        if (this.fast) this.fast--
        if (this.ground >= 1) {
          for (let i = 0; i < 16; i++) this.puff('gold', rnd(-0.6, 0.6), RIM - 0.1, rnd(-0.5, 0.6), rnd(0.7, 1.3), 1.7)
          this.pour(null, 34)
        }
      }
      // rest on the spices, rise, fall
      const goal = t < 0.14 ? 0 : t < 0.72 ? (1 - Math.cos(((t - 0.14) / 0.58) * Math.PI)) / 2 : 1 - ((t - 0.72) / 0.28) ** 2
      this.lift += (goal * 0.78 - this.lift) * (t > 0.72 || t < 0.1 ? 1 : Math.min(1, dt * 14))
    }
    for (const b of this.bits) {
      if (b.rest) { b.rest += dt; continue }
      b.vy -= 13 * dt
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.va * dt
      const r = Math.hypot(b.x, b.z)
      if (b.y > HEAP && b.y < RIM && r > MOUTH - 0.06 && r < 0.93) { // the wall, from inside or over the edge
        const s = r < 0.88 ? MOUTH - 0.07 : 0.95, c = -0.4 * Math.sign(0.88 - r) * Math.hypot(b.vx, b.vz)
        b.x *= s / r; b.z *= s / r; b.vx = (b.x / s) * c; b.vz = (b.z / s) * c
      } else if (r < MOUTH && b.y < HEAP + 0.05 && b.vy < 0) {
        b.gone = true
        if (b.falling && Math.random() < 0.3) this.puff('warm', b.x, HEAP + 0.2, b.z, 0.4, 0.6)
      } else if (r < 1 && b.y < RIM && r >= 0.93) { b.x *= 1.02 / r; b.z *= 1.02 / r }
      for (const [x, z] of GARLIC) {
        const dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz) || 1
        if (d < 0.62 && b.y < 0.85) { b.x = x + dx / d * 0.64; b.z = z + dz / d * 0.64; b.vx = dx / d * 1.2; b.vz = dz / d * 1.2 + 0.6 }
      }
      const floor = KIND[b.kind][0] * 0.4 + (BOWLS.some(([x, z]) => Math.hypot(b.x - x, b.z - z) < 0.66) ? 0.52 : 0)
      if (b.y < floor) {
        b.y = floor
        const k = KIND[b.kind][1]
        b.vy = Math.abs(b.vy) * k * rnd(0.6, 1)
        b.vx *= 0.6; b.vz *= 0.6; b.va *= 0.5
        if (b.vy < 0.7) b.rest = 0.001
      }
    }
    this.bits = this.bits.filter((b) => !b.gone && b.rest < 3.4)
    for (const p of this.dust) { p.t += dt; const k = Math.exp(-dt * 1.4); p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt }
    this.dust = this.dust.filter((p) => p.t < p.life)
  }

  bit(b) {
    const { x: g } = this, [size] = KIND[b.kind], [x, y, u] = this.at(b.x, b.y, b.z), r = size * u
    g.globalAlpha = b.rest > 2.6 ? Math.max(0, (3.4 - b.rest) / 0.8) : 1
    if (b.y < 1.4 && Math.hypot(b.x, b.z) > 0.95) {
      const [sx, sy] = this.at(b.x + b.y * 0.35, 0.01, b.z), keep = g.globalAlpha
      g.globalAlpha = keep * 0.42 * (1 - b.y / 1.5)
      g.fillStyle = '#1c0a02'
      g.beginPath(); g.ellipse(sx, sy, r * 0.95, r * 0.42, 0, 0, 7); g.fill()
      g.globalAlpha = keep
    }
    g.translate(x, y); g.rotate(b.a)
    g.drawImage(this.pics[b.kind], -r, -r, r * 2, r * 2)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalAlpha = 1
  }

  layer(name, dx = 0, dy = 0) {
    const [bx, by, bw, bh] = this.cam.box[name], k = this.k
    this.x.drawImage(this.pics[`${this.id}-${name}`], this.ox + bx * k + dx, this.oy + by * k + dy, bw * k, bh * k)
  }

  draw() {
    if (!this.cam || !this.pics[`${this.id}-stick`]) return
    const g = this.x, inside = (b) => Math.hypot(b.x, b.z) < 0.93
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, this.canvas.width, this.canvas.height)
    for (const b of this.bits) if (!inside(b) && b.z < 0) this.bit(b)
    const jolt = Math.sin(this.shake * 18) * this.shake * 0.012 * this.at(0, 0, 0)[2]
    const pot = () => {
      this.layer('whole', 0, jolt)
      if (this.ground > 0.01) { g.globalAlpha = Math.min(1, this.ground); this.layer('fine', 0, jolt); g.globalAlpha = 1 }
    }
    pot()
    for (const b of this.bits) if (inside(b) && b.z < 0) this.bit(b)
    // the pestle slides along its own length and leans round a little, foot in the spices
    const l = this.lift, [fx, fy] = this.at(...FOOT), sway = Math.sin(this.turn) * 0.05 * (1 - l * 0.3)
    const [px, py] = this.at(FOOT[0] + AXIS[0] * l + sway, FOOT[1] + AXIS[1] * l, FOOT[2] + AXIS[2] * l + Math.cos(this.turn) * 0.05)
    g.translate(px, py); g.rotate(Math.sin(this.turn) * 0.035); g.translate(-fx, -fy)
    this.layer('stick')
    g.setTransform(1, 0, 0, 1, 0, 0)
    for (const b of this.bits) if (inside(b) && b.z >= 0) this.bit(b)
    // the front wall again, over whatever is still inside
    g.save()
    g.beginPath()
    for (let i = 0; i <= 24; i++) { const a = Math.PI - (i / 24) * Math.PI, [x, y] = this.at(Math.cos(a) * 0.9, RIM, Math.sin(a) * 0.9); i ? g.lineTo(x, y + jolt) : g.moveTo(x, y + jolt) }
    const [x1, y1, u] = this.at(1.3, RIM, 0), [x0, y0] = this.at(-1.3, 0, 0)
    g.lineTo(x1, y1); g.lineTo(x1, y0 + u); g.lineTo(x0, y0 + u); g.lineTo(x0, y1)
    g.clip()
    pot()
    g.restore()
    for (const b of this.bits) if (!inside(b) && b.z >= 0) this.bit(b)
    for (const p of this.dust) {
      const [x, y, k] = this.at(p.x, p.y, p.z), f = p.t / p.life, r = p.s * (0.45 + f * 1.1) * k
      g.globalAlpha = Math.min(1, p.t * 9) * (1 - f) ** 1.3 * 0.85
      g.drawImage(this.pics[p.kind], x - r, y - r, r * 2, r * 2)
    }
    g.globalAlpha = 1
  }
}
export { SCENE }
