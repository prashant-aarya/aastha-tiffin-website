// Dev-server helper: renders the loose ingredients round the menu dishes into public/stills/bit-*.webp.
//   const x = await import('/tools/bits.js'); await x.bits()
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { fbm, sstep } from '/src/experience/util.js'
import { lemonFace, tomatoFace } from '/src/experience/scene/garnish.js'
import { studio } from '/tools/cooker.js'

const SIZE = 180
const V = THREE.Vector3
const skin = (color, o) => new THREE.MeshPhysicalMaterial({ color, vertexColors: !!o?.vertexColors, roughness: 0.45, clearcoat: 0.45, clearcoatRoughness: 0.25, ...o })

/** A smooth ball, moved point by point; `tone` gives each point its shade (0-2). */
export function lump(move, tone) {
  let g = new THREE.IcosahedronGeometry(1, 48)
  g.deleteAttribute('uv')
  g.deleteAttribute('normal')
  g = mergeVertices(g, 1e-5)
  const p = g.attributes.position, v = new V(), c = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const k = tone ? tone(v) : 1
    c.set([k, k, k], i * 3)
    move(v)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3))
  g.computeVertexNormals()
  return g
}
export const n = (v, f, s = 0) => fbm(v.x * f + s + 9, v.y * f + v.z * f * 1.7 + 9, 4) - 0.5
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.rotation.set(x, y, z); return m }

/** A leaf blade from its outline: half width at t (0 stem - 1 tip), with a folded midrib and side veins. */
export function blade(width, len, mat) {
  const g = new THREE.PlaneGeometry(1, 1, 60, 120), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, t = p.getY(i) + 0.5, w = width(t, u)
    const vein = Math.abs(Math.sin((t * 9 - Math.abs(u) * 1.6) * Math.PI))
    p.setXYZ(i, u * w, (t - 0.5) * len, Math.abs(u) * w * 0.45 + 0.03 * sstep(0, 0.35, vein) + 0.05 * sstep(0, 0.12, Math.abs(u)) + 0.1 * Math.sin(t * 3))
  }
  g.computeVertexNormals()
  return new THREE.Mesh(g, mat)
}
const green = (c) => skin(c, { roughness: 0.55, clearcoat: 0.3, side: THREE.DoubleSide })

function slice(face, rind, tone) {
  const f = skin(tone, { map: face(), roughness: 0.25, clearcoat: 0.9 })
  return mesh(new THREE.CylinderGeometry(1, 1, 0.2, 90), [skin(rind), f, f], 1.05, 0, 0.25)
}

export const BITS = {
  jeera: () => {
    const m = mesh(lump((v) => { const a = Math.atan2(v.z, v.y), r = 0.25 * (1 + 0.13 * Math.cos(a * 7)); v.set(v.x * 1.25, v.y * r + 0.12 * v.x * v.x, v.z * r) }, (v) => 0.75 + 0.5 * Math.cos(Math.atan2(v.z, v.y) * 7)), skin(0x8a5a26, { vertexColors: true, roughness: 0.75, clearcoat: 0 }), 0, 0, 0.5)
    return m
  },
  curry: () => { const m = blade((t) => 0.5 * Math.sin(Math.PI * Math.pow(t, 0.8)) ** 0.85 + 0.01, 2.3, green(0x2f7420)); m.rotation.set(-0.5, 0.35, -0.6); return m },
  leaf: () => {
    const g = new THREE.Group(), mat = green(0x4a9a2a)
    for (const [a, s, y] of [[0, 1, 0.25], [1.0, 0.85, 0], [-1.0, 0.85, 0]]) {
      const h = new THREE.Group(), m = blade((t, u) => (0.62 * sstep(0, 0.55, t) + 0.02) * (1 - 0.75 * sstep(0.62, 1, t)) * (1 - 0.2 * Math.abs(Math.sin(t * 11))) + 0 * u, 1.15, mat)
      m.position.y = 0.55
      h.add(m); h.scale.setScalar(s); h.rotation.z = a; h.position.y = y
      g.add(h)
    }
    g.add(mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.3, 14).translate(0, -0.5, 0), mat))
    g.rotation.set(-0.35, 0.3, 0.15)
    return g
  },
  cashew: () => {
    const c = new THREE.CatmullRomCurve3([[0.55, 0.85, 0], [-0.25, 0.8, 0], [-0.72, 0.1, 0], [-0.3, -0.65, 0], [0.5, -0.75, 0]].map((q) => new V(...q)))
    const g = new THREE.TubeGeometry(c, 160, 1, 48), p = g.attributes.position, v = new V()
    for (let i = 0; i <= 160; i++) for (let k = 0; k <= 48; k++) {
      const j = i * 49 + k, t = i / 160, o = c.getPointAt(t)
      v.fromBufferAttribute(p, j).sub(o)
      v.multiplyScalar((0.3 + 0.12 * Math.sin(t * Math.PI)) * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 6)) * (1 - 0.1 * Math.exp(-((k - 24) ** 2) / 8))).add(o)
      p.setXYZ(j, v.x, v.y, v.z)
    }
    g.computeVertexNormals()
    return mesh(g, skin(0xe9c88e, { roughness: 0.55, clearcoat: 0.2 }), 0.3, -0.4, 0)
  },
  cube: () => {
    const g = new RoundedBoxGeometry(1.5, 1.05, 1.5, 24, 0.13), p = g.attributes.position, c = new Float32Array(p.count * 3), v = new V()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      const e = [Math.abs(v.x) / 0.75, Math.abs(v.y) / 0.525, Math.abs(v.z) / 0.75].sort()[1], toast = sstep(0.78, 1, e + n(v, 3) * 0.5)
      c.set([1 - toast * 0.16, 0.95 - toast * 0.42, 0.82 - toast * 0.62], i * 3)
      v.addScaledVector(v.clone().normalize(), n(v, 4, 3) * 0.06)
      p.setXYZ(i, v.x, v.y, v.z)
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3))
    return mesh(g, skin(0xfff4dc, { vertexColors: true, roughness: 0.6, clearcoat: 0.2 }), 0.55, 0.7, 0)
  },
  pea: () => mesh(lump((v) => v.multiplyScalar(1 + n(v, 1.6) * 0.09 - 0.12 * Math.exp(-((v.x - 0.5) ** 2 + (v.y - 0.5) ** 2) * 22))), skin(0x5f9c22, { clearcoat: 0.7 })),
  tomato: () => slice(tomatoFace, 0xb8200f, 0xb06a60),
  lemon: () => slice(lemonFace, 0xd9ae12, 0xc8bc98),
  chana: () => mesh(lump((v) => {
    const beak = Math.max(0, v.y) ** 7, crease = Math.exp(-(v.x ** 2) * 30) * sstep(-0.2, 0.7, v.z)
    v.multiplyScalar(1 + n(v, 2.4) * 0.12 - crease * 0.16)
    v.y += beak * 0.42
    v.z += beak * 0.3
  }, (v) => 0.82 + n(v, 3) * 0.7), skin(0xc98f45, { vertexColors: true }), 0.2, 0.35, -0.3),
  bean: () => mesh(lump((v) => { const x = v.x; v.set(x * 1.15, v.y * 0.62 + 0.32 * x * x, v.z * 0.55) }, (v) => 0.85 + n(v, 2) * 0.6), skin(0x6f1a14, { vertexColors: true, clearcoat: 1, clearcoatRoughness: 0.1, roughness: 0.3 }), 0.3, 0.2, 0.3),
  rice: () => mesh(lump((v) => { const x = v.x; v.set(x * 1.3, v.y * 0.24 * (1 - 0.35 * x * x) + 0.08 * x * x, v.z * 0.24 * (1 - 0.35 * x * x)) }), skin(0xf6efdd, { emissive: 0x4a4436, clearcoat: 0.4 }), 0, 0, 0.5),
}

export async function bits(names = Object.keys(BITS)) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  r.setSize(SIZE * 3, SIZE * 3, false)
  r.toneMapping = THREE.ACESFilmicToneMapping
  r.toneMappingExposure = 1.25
  const env = studio(r), out = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }), x = out.getContext('2d')
  x.imageSmoothingQuality = 'high'
  for (const name of names) {
    const s = new THREE.Scene(), hold = new THREE.Group()
    s.environment = env
    const sun = new THREE.DirectionalLight(0xfff2de, 2.6)
    sun.position.set(-3, 6, 6)
    s.add(sun, hold)
    hold.add(BITS[name]())
    const b = new THREE.Box3().setFromObject(hold, true), c = b.getCenter(new V()), d = b.getSize(new V())
    hold.position.sub(c)
    const half = Math.max(d.x, d.y) / 2 * 1.05, cam = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 40)
    cam.position.set(0, 0, 10)
    r.render(s, cam)
    x.clearRect(0, 0, SIZE, SIZE)
    x.drawImage(r.domElement, 0, 0, SIZE, SIZE)
    const blob = await new Promise((k) => out.toBlob(k, 'image/webp', 0.88))
    const res = await fetch(`/__save?name=stills/bit-${name}.webp`, { method: 'POST', body: blob })
    if (!res.ok) throw new Error(name)
  }
  r.dispose()
  return names
}
