import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { dalTextures, gravyTextures, riceBaseTextures, rotiTextures, vegTextures } from './textures.js'
import { fbm, noise2, rng, sstep } from '../util.js'

export const ROTI_R = 0.84
export const ROTI_T = 0.042

// ---------------------------------------------------------------- roti
function rotiGeometry(seed) {
  const rings = 22
  const segs = 72
  const pos = []
  const uv = []
  const idx = []
  const edge = (a) => 1 + (noise2(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6 + 7) - 0.5) * 0.075
  for (const side of [1, -1]) {
    const off = pos.length / 3
    pos.push(0, side * ROTI_T * 0.5, 0)
    uv.push(0.5, 0.5)
    for (let i = 1; i <= rings; i++)
      for (let j = 0; j < segs; j++) {
        const a = (j / segs) * Math.PI * 2
        const r = i / rings
        const R = r * ROTI_R * edge(a)
        const x = Math.cos(a) * R
        const z = Math.sin(a) * R
        const wave = (fbm(x * 3.2 + seed, z * 3.2, 3) - 0.5) * 0.05 + (fbm(x * 9 + seed, z * 9, 2) - 0.5) * 0.02
        const t = ROTI_T * 0.5 * Math.sqrt(Math.max(0, 1 - Math.pow(r, 14)))
        const curl = 0.03 * Math.pow(r, 5) * (noise2(a * 1.4 + seed, 3) - 0.3)
        pos.push(x, wave + curl + side * t, z)
        uv.push(0.5 + Math.cos(a) * r * 0.5, 0.5 + side * Math.sin(a) * r * 0.5)
        const a1 = off + 1 + (i - 1) * segs + j
        const b1 = off + 1 + (i - 1) * segs + ((j + 1) % segs)
        const tri = (p, q, s) => (side > 0 ? idx.push(p, q, s) : idx.push(p, s, q))
        if (i === 1) tri(off, b1, a1)
        else {
          tri(a1 - segs, b1 - segs, a1)
          tri(b1 - segs, b1, a1)
        }
      }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Soft bread: uniform uBend droops the disc about its Z axis while carried. */
function bendable(mat) {
  const u = { value: 0 }
  mat.onBeforeCompile = (s) => {
    s.uniforms.uBend = u
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uBend;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(objectNormal + vec3(2.0 * uBend * position.x, 0.0, 0.0) * sign(objectNormal.y));')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y -= uBend * position.x * position.x;\ntransformed.x *= 1.0 - 0.35 * uBend * uBend * position.x * position.x;')
  }
  mat.customProgramCacheKey = () => 'bend'
  mat.userData.bend = u
  return mat
}

export function buildRotis(count) {
  const kinds = [3, 11].map((s) => ({ geo: rotiGeometry(s), tex: rotiTextures(s) }))
  return Array.from({ length: count }, (_, i) => {
    const k = kinds[i % 2]
    const mat = bendable(
      new THREE.MeshPhysicalMaterial({
        ...k.tex, bumpScale: 2.2, roughness: 0.78, sheen: 0.35, sheenRoughness: 0.6, sheenColor: 0xffe2b0,
      }),
    )
    const m = new THREE.Mesh(k.geo, mat)
    m.castShadow = m.receiveShadow = true
    return m
  })
}

// ---------------------------------------------------------------- dal
export function dalMaterial() {
  return new THREE.MeshPhysicalMaterial({
    ...dalTextures(), bumpScale: 1.6, roughness: 0.36, clearcoat: 0.85, clearcoatRoughness: 0.14,
    emissive: 0x5a2a00, emissiveIntensity: 0.22, // light scattered inside the dal
  })
}

export const dalBumps = (x, z) => (fbm(x * 5 + 3, z * 5, 3) - 0.5) * 0.022 * sstep(1, 0.9, Math.hypot(x, z))

/** Falling ribbon of dal between two world points. */
export class Pour {
  constructor(material, segs = 40, sides = 14) {
    this.segs = segs
    this.sides = sides
    const g = new THREE.BufferGeometry()
    this.pos = new THREE.BufferAttribute(new Float32Array((segs + 1) * (sides + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage)
    const uv = []
    const idx = []
    for (let i = 0; i <= segs; i++)
      for (let j = 0; j <= sides; j++) {
        uv.push(0.3 + (j / sides) * 0.25, 0.2 + (i / segs) * 0.6)
        if (i < segs && j < sides) {
          const a = i * (sides + 1) + j
          idx.push(a, a + 1, a + sides + 1, a + 1, a + sides + 2, a + sides + 1)
        }
      }
    g.setAttribute('position', this.pos)
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    this.mesh = new THREE.Mesh(g, material)
    this.mesh.castShadow = true
    this.mesh.frustumCulled = false
  }

  /** from/to: Vector3, dir: horizontal pour direction, [a,b]: visible span, r: radius */
  set(from, to, dx, dz, a, b, r, time) {
    this.mesh.visible = b - a > 0.004 && r > 0.001
    if (!this.mesh.visible) return
    const arr = this.pos.array
    const drop = from.y - to.y
    let k = 0
    for (let i = 0; i <= this.segs; i++) {
      const f = i / this.segs
      const s = a + (b - a) * f
      const y = from.y + drop * (0.12 * s - 1.12 * s * s) // leaves the lip almost level, then gravity
      const x = from.x + (to.x - from.x) * s
      const z = from.z + (to.z - from.z) * s
      const fan = 1 + 2.1 * Math.pow(1 - s, 7) // wide sheet at the lip...
      const neck = 1.12 - 0.42 * Math.sqrt(s) // ...thinning as it accelerates
      const splash = 1 + 0.9 * sstep(0.93, 1, s)
      const tail = a < 0.01 ? 1 : Math.sqrt(sstep(0, 0.12, f)) // rounded ends while the ribbon is in the air
      const head = b > 0.99 ? 1 : Math.sqrt(sstep(1, 0.88, f))
      const cap = tail * head
      for (let j = 0; j <= this.sides; j++) {
        const t = (j / this.sides) * Math.PI * 2
        const wob = 1 + (noise2(Math.cos(t) * 1.2 + 5 + s * 3, s * 9 - time * 26 + Math.sin(t)) - 0.5) * 0.42
        const R = r * neck * wob * cap * splash
        const side = Math.cos(t) * R * fan // across the lip
        const thick = Math.sin(t) * R
        arr[k++] = x + side * dz + thick * dx
        arr[k++] = y + Math.sin(t) * R * 0.35 * (1 - s)
        arr[k++] = z - side * dx + thick * dz
      }
    }
    this.pos.needsUpdate = true
    this.mesh.geometry.computeVertexNormals()
  }
}

// ---------------------------------------------------------------- vegetables
function rough(geo, amp, freq, seed) {
  const g = mergeVertices(geo.deleteAttribute ? stripped(geo) : geo, 1e-4)
  const p = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = fbm(v.x * freq + seed, v.y * freq + v.z * freq * 0.8 + seed, 3) - 0.5
    v.multiplyScalar(1 + n * amp)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  // Object-space UVs, so the shared masala texture wraps every shape evenly.
  const uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    uv[i * 2] = 0.5 + v.x * 1.9 + v.y * 1.1
    uv[i * 2 + 1] = 0.5 + v.z * 1.9 + v.y * 0.9
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return g
}
function stripped(g) {
  const c = g.clone()
  c.deleteAttribute('uv')
  c.deleteAttribute('normal')
  return c
}

function floret() {
  const r = rng(9)
  const parts = []
  const stem = new THREE.CylinderGeometry(0.035, 0.055, 0.15, 9, 2)
  stem.translate(0, -0.05, 0)
  parts.push(stripped(stem))
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4
    const d = Math.sqrt(i / 20) * 0.115
    const s = new THREE.IcosahedronGeometry(0.036 + r() * 0.018, 1)
    s.translate(Math.cos(a) * d, 0.075 - d * d * 5 + r() * 0.02, Math.sin(a) * d)
    parts.push(mergeVertices(stripped(s)))
  }
  const m = mergeGeometries(parts)
  return rough(m, 0.1, 22, 4)
}

function capsicum() {
  const c = new THREE.CylinderGeometry(0.17, 0.16, 0.13, 16, 4, true, 0, 1.25)
  const inner = c.clone().scale(0.86, 0.96, 0.86)
  const idx = inner.index.array
  for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]
  const m = mergeGeometries([stripped(c), stripped(inner)])
  m.translate(-0.1, 0, -0.12)
  return rough(m, 0.12, 8, 2)
}

export const VEG = [
  { name: 'potato', geo: () => rough(new RoundedBoxGeometry(0.21, 0.16, 0.19, 3, 0.062), 0.42, 6, 1), size: 0.2, share: 0.19, colors: [0xdb9a22, 0xc98614, 0xe3ac3c] },
  { name: 'carrot', geo: () => rough(new RoundedBoxGeometry(0.15, 0.12, 0.14, 2, 0.036), 0.3, 8, 6), size: 0.15, share: 0.2, colors: [0xe06a08, 0xd45804, 0xea7a14] },
  { name: 'pea', geo: () => rough(new THREE.SphereGeometry(0.06, 12, 9), 0.12, 14, 3), size: 0.105, share: 0.24, colors: [0x4f8a10, 0x64a018, 0x3f760c] },
  { name: 'bean', geo: () => rough(new THREE.CapsuleGeometry(0.042, 0.17, 5, 12).rotateZ(Math.PI / 2), 0.18, 10, 8), size: 0.14, share: 0.2, colors: [0x35690c, 0x447c12, 0x2c5a0a] },
  { name: 'cauliflower', geo: floret, size: 0.21, share: 0.1, colors: [0xecc05e, 0xe0ae46] },
  { name: 'capsicum', geo: capsicum, size: 0.13, share: 0.07, colors: [0xa81c08, 0x931406, 0xb82a0c] },
]

export function buildVegMeshes(n) {
  const tex = vegTextures()
  return VEG.map((v) => {
    const max = Math.ceil(n * v.share) + 3
    const mat = new THREE.MeshPhysicalMaterial({
      map: tex.map, bumpMap: tex.bumpMap, bumpScale: 1.4, roughness: 0.5, clearcoat: 0.28, clearcoatRoughness: 0.3,
      side: v.name === 'capsicum' ? THREE.DoubleSide : THREE.FrontSide,
    })
    const m = new THREE.InstancedMesh(v.geo(), mat, max)
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    m.castShadow = m.receiveShadow = true
    m.frustumCulled = false
    m.count = 0
    return m
  })
}

/** Drops pieces one at a time on a height field, so the heap looks tumbled, not random. */
export function pile(n, radiusAt, floorAt, seed) {
  const r = rng(seed)
  const out = []
  const types = []
  VEG.forEach((v, i) => {
    for (let k = 0; k < Math.round(v.share * n); k++) types.push(i)
  })
  while (types.length < n) types.push(2)
  for (let i = types.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[types[i], types[j]] = [types[j], types[i]]
  }
  for (let i = 0; i < n; i++) {
    const t = types[i]
    const s = VEG[t].size
    let best = null
    for (let k = 0; k < 14; k++) {
      const a = r() * Math.PI * 2
      const d = Math.sqrt(r())
      const R = Math.max(0.05, radiusAt(best ? best.y : 0.3) - s * 0.62)
      const x = Math.cos(a) * d * R
      const z = Math.sin(a) * d * R
      let y = floorAt(x, z) + s * 0.42
      for (const o of out) {
        const q = Math.hypot(o.x - x, o.z - z) / ((s + o.s) * 0.5)
        if (q < 1) y = Math.max(y, o.y + (s + o.s) * 0.5 * Math.sqrt(1 - q * q) * 0.74)
      }
      let cost = y + d * d * 0.05
      if (Math.hypot(x, z) > radiusAt(y) - s * 0.66) cost += 5 // would poke through the wall
      if (!best || cost < best.cost) best = { x, y, z, cost }
    }
    out.push({ ...best, s, t, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6.28, r() * 6.28, r() * 6.28)), c: Math.floor(r() * 9) })
  }
  return out
}

export function gravyMaterial() {
  return new THREE.MeshPhysicalMaterial({ ...gravyTextures(), bumpScale: 3, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25 })
}

// ---------------------------------------------------------------- rice
export function riceMaterials() {
  const tex = riceBaseTextures()
  return {
    base: new THREE.MeshStandardMaterial({ map: tex.map, bumpMap: tex.bumpMap, bumpScale: 5, roughness: 0.7 }),
    grain: new THREE.MeshPhysicalMaterial({
      color: 0xf4ecda, roughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.4, emissive: 0x6a5f4c, emissiveIntensity: 0.3,
    }),
  }
}

export function grainGeometry() {
  // Long, slim, faintly curved cooked basmati.
  const g = new THREE.SphereGeometry(1, 5, 6)
  g.rotateX(Math.PI / 2)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i)
    const w = Math.pow(Math.max(0, 1 - z * z), -0.12)
    p.setXYZ(i, p.getX(i) * 0.0185 * Math.min(w, 1.6), p.getY(i) * 0.0165 * Math.min(w, 1.6) - z * z * 0.009, z * 0.074)
  }
  const m = mergeVertices(stripped(g))
  m.computeVertexNormals()
  return m
}

export function grainMesh(geo, mat, n, seed) {
  const m = new THREE.InstancedMesh(geo, mat, n)
  const r = rng(seed)
  const c = new THREE.Color()
  for (let i = 0; i < n; i++) {
    const k = 0.86 + r() * 0.14
    m.setColorAt(i, c.setRGB(k, k * (0.975 + r() * 0.02), k * (0.9 + r() * 0.07)))
  }
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  m.castShadow = m.receiveShadow = true
  m.frustumCulled = false
  return m
}

// ---------------------------------------------------------------- garnish
export function leafGeometry() {
  const parts = []
  for (const [a, s] of [[0, 1], [0.95, 0.8], [-0.95, 0.8]]) {
    const sh = new THREE.Shape()
    sh.moveTo(0, 0)
    const n = 16
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 1.5 - Math.PI * 0.25
      const R = 0.042 * s * (1 + 0.2 * Math.cos(t * 7))
      sh.lineTo(Math.cos(t) * R, 0.052 * s + Math.sin(t) * R)
    }
    const g = new THREE.ShapeGeometry(sh, 2)
    g.rotateZ(a)
    parts.push(g)
  }
  const g = mergeGeometries(parts)
  g.rotateX(-Math.PI / 2)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * 38) * 0.006 + p.getZ(i) * p.getZ(i) * 0.9)
  g.computeVertexNormals()
  return g
}

export const seedGeometry = () => new THREE.CapsuleGeometry(0.0075, 0.034, 3, 7).rotateZ(Math.PI / 2)
export const chilliGeometry = () => {
  const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.13, 0, 0), new THREE.Vector3(0, 0.02, 0.08), new THREE.Vector3(0.14, 0, -0.01))
  const g = new THREE.TubeGeometry(c, 18, 0.026, 10)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = g.attributes.uv.getX(i)
    const o = c.getPoint(t)
    const k = Math.pow(Math.sin(Math.PI * Math.min(0.98, 0.16 + t * 0.84)), 0.6)
    p.setXYZ(i, o.x + (p.getX(i) - o.x) * k, o.y + (p.getY(i) - o.y) * k * 0.7, o.z + (p.getZ(i) - o.z) * k)
  }
  g.computeVertexNormals()
  return g
}
