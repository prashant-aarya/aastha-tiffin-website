import * as THREE from 'three'
import { clamp, fbm, lerp, noise2, rng, sstep } from '../util.js'

const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

/** Runs `fn(u, v)` per pixel; it returns [r, g, b, height] (0-255, height 0-1). */
function paint(size, fn, { repeat } = {}) {
  const color = new Uint8Array(size * size * 4)
  const bump = new Uint8Array(size * size * 4)
  let k = 0
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++, k += 4) {
      const c = fn((x + 0.5) / size, (y + 0.5) / size)
      color[k] = clamp(c[0], 0, 255)
      color[k + 1] = clamp(c[1], 0, 255)
      color[k + 2] = clamp(c[2], 0, 255)
      color[k + 3] = 255
      bump[k] = bump[k + 1] = bump[k + 2] = clamp(c[3], 0, 1) * 255
      bump[k + 3] = 255
    }
  }
  const make = (data, srgb) => {
    const t = new THREE.DataTexture(data, size, size)
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
    t.magFilter = THREE.LinearFilter
    t.minFilter = THREE.LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.anisotropy = 8
    if (repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.repeat.set(repeat[0], repeat[1])
    }
    t.needsUpdate = true
    return t
  }
  return { map: make(color, true), bumpMap: make(bump, false) }
}

export function rotiTextures(seed) {
  const r = rng(seed)
  const spots = []
  for (let i = 0; i < 64; i++) {
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r()) * 0.45
    const big = i < 13
    spots.push({
      x: 0.5 + Math.cos(a) * d,
      y: 0.5 + Math.sin(a) * d,
      r: big ? 0.032 + r() * 0.045 : 0.007 + r() * 0.017,
      k: big ? 0.45 + r() * 0.55 : 0.25 + r() * 0.5,
      e: 0.65 + r() * 0.7,
    })
  }
  return paint(640, (u, v) => {
    const broad = fbm(u * 6 + seed, v * 6, 3)
    const fine = fbm(u * 60, v * 60 + seed, 3)
    const wx = (noise2(u * 24, v * 24 + 5) - 0.5) * 0.032
    const wy = (noise2(u * 24 + 40, v * 24) - 0.5) * 0.032
    let toast = 0
    let blister = 0
    for (const s of spots) {
      const dx = (u + wx - s.x) * s.e
      const dy = (v + wy - s.y) / s.e
      const d = Math.sqrt(dx * dx + dy * dy) / s.r
      if (d > 1.5) continue
      toast = Math.max(toast, sstep(1.45, 0.1, d) * s.k)
      blister = Math.max(blister, sstep(1.5, 0.4, d) * s.k)
    }
    const rad = Math.hypot(u - 0.5, v - 0.5) * 2
    let c = mix3([196, 150, 90], [226, 188, 130], broad)
    c = mix3(c, [178, 126, 66], sstep(0.55, 0.8, broad) * 0.45)
    c = mix3(c, [142, 76, 28], sstep(0.08, 0.55, toast) * 0.9)
    c = mix3(c, [58, 28, 12], sstep(0.45, 0.95, toast * (0.72 + fine * 0.5)) * 0.85)
    c = mix3(c, [238, 214, 172], sstep(0.62, 0.8, fine) * 0.28 * (1 - toast)) // dry flour
    c = mix3(c, [200, 152, 92], sstep(0.92, 1, rad) * 0.5)
    const g = (fine - 0.5) * 20
    return [c[0] + g, c[1] + g, c[2] + g, 0.35 + broad * 0.3 + blister * 0.3 + (fine - 0.5) * 0.16]
  })
}

export function dalTextures() {
  const r = rng(77)
  // Split lentils: a jittered cell grid gives soft half-dissolved grains.
  const G = 34
  const cells = Array.from({ length: G * G }, () => [r(), r(), 0.5 + r() * 0.5, r()])
  const oil = Array.from({ length: 46 }, () => {
    const a = r() * 6.283
    const d = Math.sqrt(r()) * 0.46
    return [0.5 + Math.cos(a) * d, 0.5 + Math.sin(a) * d, 0.006 + r() * r() * 0.04]
  })
  return paint(512, (u, v) => {
    const gx = u * G
    const gy = v * G
    const ix = Math.floor(gx)
    const iy = Math.floor(gy)
    let lentil = 0
    let tone = 0
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const cx = ix + i
        const cy = iy + j
        if (cx < 0 || cy < 0 || cx >= G || cy >= G) continue
        const c = cells[cy * G + cx]
        const d = Math.hypot(gx - cx - c[0], gy - cy - c[1]) / (0.62 * c[2])
        const s = sstep(1, 0.35, d) * (c[3] > 0.35 ? 1 : 0.3)
        if (s > lentil) {
          lentil = s
          tone = c[3]
        }
      }
    const n = fbm(u * 9, v * 9, 4)
    let c = mix3([204, 132, 4], [230, 168, 16], n)
    c = mix3(c, [242, 192, 52], lentil * (0.25 + tone * 0.4))
    let ghee = 0
    for (const o of oil) {
      const d = Math.hypot(u - o[0], v - o[1]) / o[2]
      if (d < 1.2) ghee = Math.max(ghee, sstep(1.1, 0.85, d))
    }
    c = mix3(c, [186, 92, 0], ghee * 0.6)
    return [c[0], c[1], c[2], 0.3 + lentil * 0.42 * (1 - ghee) + n * 0.25 + ghee * 0.1]
  })
}

/** Turmeric-stained, speckled surface shared by every vegetable (tinted per piece). */
export function vegTextures() {
  return paint(
    256,
    (u, v) => {
      const n = fbm(u * 7, v * 7, 4)
      const f = noise2(u * 70, v * 70)
      const masala = sstep(0.56, 0.72, fbm(u * 12 + 30, v * 12, 3))
      const speck = sstep(0.86, 0.95, f)
      let c = mix3([246, 232, 204], [206, 168, 104], n)
      c = mix3(c, [172, 88, 22], masala * 0.7)
      c = mix3(c, [96, 48, 22], speck * 0.6)
      return [c[0], c[1], c[2], n * 0.7 + f * 0.2 + speck * 0.1]
    },
    { repeat: [1, 1] },
  )
}

export function gravyTextures() {
  return paint(256, (u, v) => {
    const n = fbm(u * 12, v * 12, 4)
    const f = noise2(u * 60, v * 60)
    const c = mix3([112, 46, 10], [206, 116, 26], n)
    const g = (f - 0.5) * 50
    return [c[0] + g, c[1] + g * 0.6, c[2] + g * 0.2, n * 0.7 + f * 0.3]
  })
}

export function riceBaseTextures() {
  return paint(256, (u, v) => {
    const n = noise2(u * 46, v * 22)
    const m = noise2(u * 22 + 9, v * 46)
    const h = Math.max(n, m)
    const c = mix3([176, 164, 140], [250, 246, 234], sstep(0.35, 0.8, h))
    return [c[0], c[1], c[2], h]
  })
}

export function woodTextures() {
  const planks = 5
  return paint(1024, (u, v) => {
    const pv = v * planks
    const id = Math.floor(pv)
    const f = pv - id
    const off = id * 13.7
    const warp = fbm(u * 2.2 + off, pv * 1.4, 3)
    const ring = Math.sin((f * 2.2 + warp * 5 + off) * 3.1) * 0.5 + 0.5
    const grain = fbm(u * 9 + off + warp * 0.6, v * 120 + warp * 7, 4)
    const fine = noise2(u * 60 + off, v * 480)
    let t = ring * 0.3 + grain * 0.52 + fine * 0.14
    let c = mix3([54, 31, 18], [140, 90, 53], t)
    c = mix3(c, [164, 108, 66], noise2(id * 7.3, 1) * 0.42)
    const gap = Math.min(f, 1 - f)
    const g = sstep(0.0, 0.014, gap)
    c = mix3([26, 13, 7], c, g)
    return [c[0], c[1], c[2], (0.4 + grain * 0.35 + fine * 0.15) * g]
  })
}

/** Fine circumferential polishing lines for the steel. */
export function steelTextures() {
  return paint(
    256,
    (u, v) => {
      const l = noise2(3, v * 210) * 0.6 + noise2(u * 3, v * 90) * 0.4
      const smudge = fbm(u * 5, v * 5, 4)
      const rough = 120 + smudge * 110 + (l - 0.5) * 50
      return [rough, rough, rough, l]
    },
    { repeat: [4, 1] },
  )
}

export function radialShadow() {
  const s = 128
  const d = new Uint8Array(s * s * 4)
  for (let y = 0; y < s; y++)
    for (let x = 0; x < s; x++) {
      const r = Math.hypot(x + 0.5 - s / 2, y + 0.5 - s / 2) / (s / 2)
      d[(y * s + x) * 4 + 3] = 255 * Math.pow(sstep(1, 0.42, r), 1.5)
    }
  const t = new THREE.DataTexture(d, s, s)
  t.magFilter = t.minFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}

/**
 * Out-of-focus home kitchen, painted small and blurred by repeated resampling
 * (ctx.filter is unavailable in Safari). Behaves like a wide-aperture backdrop.
 */
export function kitchenBackdrop() {
  const W = 1024
  const H = 512
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  const g = cv.getContext('2d')
  const r = rng(5)

  const wall = g.createLinearGradient(0, 0, W, 0)
  wall.addColorStop(0, '#a8784a')
  wall.addColorStop(0.3, '#7d5533')
  wall.addColorStop(0.65, '#503422')
  wall.addColorStop(1, '#38241a')
  g.fillStyle = wall
  g.fillRect(0, 0, W, H)
  const vert = g.createLinearGradient(0, 0, 0, H)
  vert.addColorStop(0, 'rgba(20,10,5,.6)')
  vert.addColorStop(0.55, 'rgba(20,10,5,0)')
  g.fillStyle = vert
  g.fillRect(0, 0, W, H)

  // curtained morning window, low and warm so headline text stays readable
  const win = g.createLinearGradient(250, 0, 440, 0)
  win.addColorStop(0, '#f2cd8c')
  win.addColorStop(0.6, '#dcae6c')
  win.addColorStop(1, '#b98950')
  g.fillStyle = win
  g.fillRect(250, 110, 190, 230)
  for (let i = 0; i < 12; i++) {
    g.fillStyle = `rgba(120,78,38,${0.12 + r() * 0.2})`
    g.fillRect(252 + i * 16, 110, 7, 230)
  }
  g.fillStyle = '#3d2415'
  g.fillRect(238, 98, 214, 14)
  g.fillRect(238, 336, 214, 12)
  g.fillRect(238, 98, 13, 246)
  g.fillRect(439, 98, 13, 246)
  g.fillRect(341, 110, 8, 230)

  // herbs on the sill
  for (let i = 0; i < 34; i++) {
    g.fillStyle = `rgba(${66 + r() * 40},${80 + r() * 34},${40 + r() * 16},.85)`
    g.beginPath()
    g.ellipse(262 + r() * 70, 304 + r() * 34, 5, 15, r() * 3, 0, 7)
    g.fill()
  }
  // shelves with brass, copper and steel vessels
  for (const [y, x0, x1] of [[226, 580, 900], [334, 566, 930]]) {
    g.fillStyle = '#24140c'
    g.fillRect(x0, y, x1 - x0, 10)
    let x = x0 + 12
    while (x < x1 - 46) {
      const w = 24 + r() * 30
      const h = 30 + r() * 42
      const cols = ['#c98d32', '#a85c28', '#d6a044', '#84441f', '#b9ab95', '#9a4a24']
      const m = g.createLinearGradient(x, 0, x + w, 0)
      m.addColorStop(0, '#ffe2a4')
      m.addColorStop(0.3, cols[Math.floor(r() * cols.length)])
      m.addColorStop(1, '#321a0e')
      g.fillStyle = m
      g.beginPath()
      g.roundRect(x, y - h, w, h, 9)
      g.fill()
      x += w + 10 + r() * 16
    }
  }
  // ladles and pans on a rail
  g.fillStyle = '#24140c'
  g.fillRect(462, 150, 100, 5)
  for (let i = 0; i < 4; i++) {
    g.fillStyle = ['#b26c30', '#7c4420', '#c08f42', '#5e3018'][i]
    g.fillRect(470 + i * 24, 154, 3, 34)
    g.beginPath()
    g.arc(471 + i * 24, 196 + (i % 2) * 8, 10, 0, 7)
    g.fill()
  }

  // blur
  let src = cv
  for (const w of [512, 256, 128]) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = w / 2
    const x = c.getContext('2d')
    x.imageSmoothingQuality = 'high'
    x.drawImage(src, 0, 0, w, w / 2)
    src = c
  }
  for (const w of [256, 512, 1024]) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = w / 2
    const x = c.getContext('2d')
    x.imageSmoothingQuality = 'high'
    x.drawImage(src, 0, 0, w, w / 2)
    src = c
  }
  // lens bokeh discs from lamps and brass highlights
  const o = src.getContext('2d')
  o.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 26; i++) {
    const x = 380 + r() * 620
    const y = 130 + r() * 190
    const rad = 6 + r() * 11
    const a = 0.05 + r() * 0.13
    const b = o.createRadialGradient(x, y, rad * 0.75, x, y, rad)
    b.addColorStop(0, `rgba(255,${176 + r() * 40},96,${a})`)
    b.addColorStop(0.75, `rgba(255,196,120,${a * 1.35})`)
    b.addColorStop(1, 'rgba(255,190,110,0)')
    o.fillStyle = b
    o.beginPath()
    o.arc(x, y, rad, 0, 7)
    o.fill()
  }
  const t = new THREE.CanvasTexture(src)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
