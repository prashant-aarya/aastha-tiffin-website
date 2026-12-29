import * as THREE from 'three'
import { discGrid, lathe, tint } from './geo.js'
import { clamp, lerp, sstep } from '../util.js'

// Proportions measured from the reference photo (1 unit = container radius).
export const H = 0.82 // height of one compartment
export const BASE = 0.07 // thickness of the carrying frame's base
export const RIN = 0.955 // inner radius
export const FLOOR = 0.05
export const RIM = H - 0.012
export const LID_Y = BASE + 4 * H

export function steelMaterials(tex) {
  const common = { metalness: 1, roughnessMap: tex.map, bumpMap: tex.bumpMap, bumpScale: 0.12 }
  return {
    polished: new THREE.MeshStandardMaterial({ color: 0xeeeeec, roughness: 0.15, vertexColors: true, ...common }),
    plain: new THREE.MeshStandardMaterial({ color: 0xe6e5e2, roughness: 0.22, ...common }),
    bakelite: new THREE.MeshPhysicalMaterial({
      color: 0x0b0a0a, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12,
    }),
  }
}

/** glow = [r,g,b] of the food whose reflection warms the polished inner wall. */
function containerGeometry(glow, foodTop) {
  const g = lathe(
    [
      [0, 0.02],
      [0.86, 0.02, 0.01],
      [0.9, 0, 0.02],
      [0.965, 0, 0.035],
      [0.985, 0.045, 0.02],
      [1.0, 0.06, 0.02],
      [1.0, H - 0.075, 0.02],
      [1.028, H - 0.05, 0.02],
      [1.028, H - 0.004, 0.02],
      [0.985, H, 0.015],
      [RIN, H - 0.03, 0.02],
      [RIN, FLOOR, 0.09],
      [0, FLOOR],
    ],
    144,
  )
  return tint(g, (p) => {
    const r = Math.hypot(p.x, p.z)
    const inside = r < 0.975 && p.y > FLOOR - 0.01
    if (!inside) {
      const seam = 0.35 + 0.65 * sstep(0, 0.09, p.y) // occlusion where bodies nest
      const under = 1 - 0.55 * sstep(0.0, 0.02, H - 0.05 - p.y) * sstep(0.05, 0.0, H - 0.05 - p.y)
      const k = Math.min(seam, under)
      return [k, k, k]
    }
    const depth = clamp((H - p.y) / (H - FLOOR))
    const ao = lerp(1, 0.4, Math.pow(depth, 0.8))
    const near = sstep(0.42, 0.0, p.y - foodTop) * 0.8
    return [lerp(ao, glow[0], near), lerp(ao, glow[1], near), lerp(ao, glow[2], near)]
  })
}

export function buildContainer(mats, glow, foodTop) {
  const m = new THREE.Mesh(containerGeometry(glow, foodTop), mats.polished)
  m.castShadow = m.receiveShadow = true
  const g = new THREE.Group()
  g.add(m)
  return g
}

function handleGeometry() {
  // Side view of the moulded bakelite grip with finger scallops underneath.
  const s = new THREE.Shape()
  s.moveTo(-0.72, 0.0)
  s.bezierCurveTo(-0.76, 0.16, -0.74, 0.34, -0.62, 0.42)
  s.bezierCurveTo(-0.5, 0.5, -0.3, 0.5, 0, 0.5)
  s.bezierCurveTo(0.3, 0.5, 0.5, 0.5, 0.62, 0.42)
  s.bezierCurveTo(0.74, 0.34, 0.76, 0.16, 0.72, 0.0)
  s.bezierCurveTo(0.68, -0.05, 0.58, -0.04, 0.555, 0.02)
  s.bezierCurveTo(0.55, 0.14, 0.52, 0.24, 0.42, 0.285)
  const n = 4
  const w = 0.84 / n
  for (let i = 0; i < n; i++) {
    const x = 0.42 - i * w
    s.bezierCurveTo(x - w * 0.2, 0.335, x - w * 0.8, 0.335, x - w, 0.285)
  }
  s.bezierCurveTo(-0.52, 0.24, -0.55, 0.14, -0.555, 0.02)
  s.bezierCurveTo(-0.58, -0.04, -0.68, -0.05, -0.72, 0.0)
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.1, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelOffset: -0.045, bevelSegments: 7, curveSegments: 18,
  })
  g.translate(0, 0, -0.05)
  return g
}

const rod = (pts, r, mat, seg = 40) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.35)
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, seg, r, 10), mat)
  m.castShadow = true
  return m
}

const block = (w, h, d, mat, x = 0, y = 0, z = 0) => {
  const s = new THREE.Shape()
  const b = Math.min(w, h) * 0.18
  s.moveTo(-w / 2 + b, -h / 2)
  s.lineTo(w / 2 - b, -h / 2)
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + b)
  s.lineTo(w / 2, h / 2 - b)
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - b, h / 2)
  s.lineTo(-w / 2 + b, h / 2)
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - b)
  s.lineTo(-w / 2, -h / 2 + b)
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + b, -h / 2)
  const bev = Math.min(w, h, d) * 0.16
  const g = new THREE.ExtrudeGeometry(s, { depth: d - bev * 2, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 3 })
  g.translate(0, 0, -d / 2 + bev)
  const m = new THREE.Mesh(g, mat)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  return m
}

/** Lid with the black handle carried on two steel wires. Origin = lid seat. */
export function buildLid(mats) {
  const g = new THREE.Group()
  const geo = lathe(
    [
      [0, 0.17],
      [0.34, 0.165, 0.03],
      [0.4, 0.125, 0.03],
      [0.8, 0.105, 0.04],
      [0.86, 0.14, 0.03],
      [0.95, 0.135, 0.04],
      [1.035, 0.07, 0.04],
      [1.045, 0.0, 0.015],
      [1.03, -0.05, 0.01],
      [1.018, -0.05, 0.01],
      [1.018, 0.03, 0.02],
      [0.9, 0.09, 0.03],
      [0, 0.1],
    ],
    144,
  )
  tint(geo, (p, n) => (n.y < -0.3 ? [0.55, 0.52, 0.48] : [1, 1, 1]))
  const top = new THREE.Mesh(geo, mats.polished)
  top.castShadow = top.receiveShadow = true
  g.add(top)

  const handle = new THREE.Mesh(handleGeometry(), mats.bakelite)
  handle.position.y = 0.42
  handle.castShadow = handle.receiveShadow = true
  g.add(handle)
  for (const s of [-1, 1]) {
    g.add(rod([[s * 0.64, 0.5, 0], [s * 0.645, 0.3, 0], [s * 0.6, 0.16, 0], [s * 0.46, 0.145, 0]], 0.02, mats.plain))
    g.add(block(0.2, 0.05, 0.16, mats.plain, s * 0.5, 0.145, 0)) // welded foot
    g.add(block(0.13, 0.05, 0.2, mats.plain, s * 1.085, 0.035, 0)) // ear gripped by the latch
  }
  return g
}

/** Carrying frame: base ring, two side straps, front clip and the two latches. */
export function buildFrame(mats) {
  const g = new THREE.Group()
  const base = new THREE.Mesh(
    lathe([[0, 0.0], [1.07, 0.0, 0.02], [1.09, 0.03, 0.02], [1.07, 0.085, 0.02], [1.045, 0.085, 0.01], [1.03, 0.055, 0.01], [0.9, 0.05, 0.02], [0.86, 0.03, 0.02], [0.52, 0.026, 0.02], [0.48, 0.04, 0.02], [0, 0.044]], 128),
    mats.plain,
  )
  base.castShadow = base.receiveShadow = true
  g.add(base)
  g.add(block(0.24, 0.17, 0.05, mats.plain, 0.0, 0.085, 1.095))
  const top = LID_Y - 0.12
  for (const s of [-1, 1]) {
    const strap = block(0.028, top - 0.02, 0.17, mats.plain, s * 1.082, top / 2 + 0.01, 0)
    g.add(strap)
  }

  // Over-centre toggle: wire bail hooks over the lid ear, lever folds down.
  const latches = []
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group()
    pivot.position.set(s * 1.13, top - 0.07, 0)
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 16).rotateX(Math.PI / 2), mats.plain)
    pin.castShadow = true
    pivot.add(pin)
    const bail = new THREE.Group()
    for (const z of [-0.085, 0.085]) {
      bail.add(rod([[0, 0, z], [s * 0.05, 0.13, z], [s * 0.02, 0.24, z], [-s * 0.05, 0.27, z]], 0.014, mats.plain, 20))
    }
    bail.add(rod([[-s * 0.05, 0.27, -0.085], [-s * 0.052, 0.27, 0], [-s * 0.05, 0.27, 0.085]], 0.014, mats.plain, 8))
    pivot.add(bail)
    const lever = new THREE.Group()
    lever.add(block(0.032, 0.32, 0.15, mats.plain, s * 0.035, -0.15, 0))
    const lip = block(0.11, 0.03, 0.15, mats.plain, s * 0.075, -0.3, 0)
    lip.rotation.z = -s * 0.5
    lever.add(lip)
    pivot.add(lever)
    g.add(pivot)
    latches.push({ s, bail, lever })
  }

  g.userData.release = (t) => {
    for (const { s, bail, lever } of latches) {
      const a = sstep(0, 0.6, t)
      const b = sstep(0.4, 1, t)
      lever.rotation.z = s * a * 1.75 * (1 - 0.35 * b) // lever swings up and out...
      bail.rotation.z = -s * (a * 0.1 + b * 1.9) // ...which throws the bail off the ear
    }
  }
  return g
}

/**
 * The top surface of whatever fills a compartment. `set(level, slope, dir)`
 * tilts it in local space so liquids stay level with the world while pouring.
 */
export class FillSurface {
  constructor(radius, material, bumps, rings = 26, segs = 72) {
    const geo = discGrid(rings, segs)
    this.p = geo.attributes.position
    this.unit = this.p.array.slice()
    this.radius = radius
    this.bump = new Float32Array(this.p.count)
    for (let i = 0; i < this.p.count; i++) this.bump[i] = bumps ? bumps(this.unit[i * 3], this.unit[i * 3 + 2]) : 0
    this.p.setUsage(THREE.DynamicDrawUsage)
    this.mesh = new THREE.Mesh(geo, material)
    this.mesh.receiveShadow = true
    this.mesh.frustumCulled = false
    this.key = ''
  }

  height(x, z) {
    const y = this.level + (x * this.dx + z * this.dz) * this.slope
    return clamp(y, FLOOR + 0.004, RIM)
  }

  set(level, slope = 0, dx = 0, dz = 1, radius = this.radius, ripple) {
    this.level = level
    this.slope = slope
    this.dx = dx
    this.dz = dz
    const key = `${level.toFixed(5)}|${slope.toFixed(5)}|${radius.toFixed(4)}|${ripple ? ripple.k.toFixed(4) + ripple.t.toFixed(4) : ''}`
    if (key === this.key) return false
    this.key = key
    const a = this.p.array
    for (let i = 0; i < this.p.count; i++) {
      const x = this.unit[i * 3] * radius
      const z = this.unit[i * 3 + 2] * radius
      let y = this.height(x, z) + this.bump[i]
      if (ripple && ripple.k > 0) {
        const d = Math.hypot(x - ripple.x, z - ripple.z)
        y += ripple.k * Math.sin(d * 34 - ripple.t) * Math.exp(-d * 4.5) * sstep(1, 0.85, d / radius)
      }
      a[i * 3] = x
      a[i * 3 + 1] = y
      a[i * 3 + 2] = z
    }
    this.p.needsUpdate = true
    this.mesh.geometry.computeVertexNormals()
    return true
  }
}

/** Mean surface height of a tilted fill: used to conserve volume. */
export function meanLevel(level, slope) {
  let s = 0
  let w = 0
  for (let i = 0; i < 48; i++) {
    const x = ((i + 0.5) / 48) * 2 - 1
    const c = Math.sqrt(1 - x * x)
    s += c * clamp(level + x * RIN * slope, FLOOR, RIM)
    w += c
  }
  return s / w
}
