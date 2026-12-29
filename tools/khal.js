// Dev-server helper: renders the mortar scene (section "Khal") into public/stills/khal-*.
//   const x = await import('/tools/khal.js'); await x.khal()          // both cuts, about two minutes
//   await x.khal(['d'], 12)                                            // one cut, rough
//   await x.spices()                                                   // the flying spices, bit-*.webp
// Every picture is the average of many renders with the light, the lens and the pixel grid moved a little: that gives soft
// shadows, a real depth of field and clean edges. khal.json holds the camera, so Khal.jsx can place flying spices exactly.
import * as THREE from 'three'
import { fbm, noise2, rng, sstep, lerp, clamp } from '/src/experience/util.js'
import { leafGeometry } from '/src/experience/scene/food.js'
import { woodTextures } from '/src/experience/scene/textures.js'
import { studio } from '/tools/cooker.js'
import { BITS, lump, n } from '/tools/bits.js'

const V = THREE.Vector3
const CUTS = { d: { w: 2000, h: 1100, fov: 27, at: [0.69, 0.545], dist: 15.2 }, m: { w: 1000, h: 1900, fov: 40, at: [0.5, 0.7], dist: 16 } }
export const HEAP = 2.3 // height of the spices inside
const mix = (a, b, t) => a.map((x, i) => lerp(x, b[i], clamp(t)))

/** Smooth outline from [radius, height] points, as evenly spaced points; `r` marks hard corners by repeating a point. */
function outline(pts, count) {
  const c = new THREE.CatmullRomCurve3(pts.map(([r, y]) => new V(r, y, 0)), false, 'centripetal')
  return c.getSpacedPoints(count).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y))
}

/** A turned piece cut from one block: the grain is worked out in 3D, so rings and stripes follow the shape. */
function turned(points, seed, light, dark, sap) {
  const W = 2048, H = 1024, col = new Uint8Array(W * H * 4), bump = new Uint8Array(W * H * 4)
  for (let j = 0; j < H; j++) {
    const f = (j / (H - 1)) * (points.length - 1), i = Math.min(points.length - 2, Math.floor(f)), p = points[i], q = points[i + 1]
    const r = lerp(p.x, q.x, f - i), y = lerp(p.y, q.y, f - i)
    for (let k = 0; k < W; k++) {
      const a = (k / W) * Math.PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r
      const wob = fbm(x * 0.9 + seed, y * 0.55 + z * 0.8, 3)
      const d = Math.hypot(x + 1.1 + wob * 0.55, z * 0.8 - 0.9 + y * 0.1)
      const ring = 0.5 + 0.5 * Math.sin(d * 21 + wob * 9)
      const band = fbm(d * 3.2 + seed, y * 0.25, 3)
      const pore = noise2(d * 95 + seed, y * 3.2 + wob * 3) * 0.6 + noise2(Math.sin(a) * 160 + seed, Math.cos(a) * 160 + y * 5) * 0.4
      let c = mix(dark, light, ring * 0.38 + band * 0.62 - 0.08)
      if (sap) {
        const s = sstep(0.02, -0.02, Math.abs(((a - sap + Math.PI * 3) % (Math.PI * 2)) - Math.PI) - 0.17 - (wob - 0.5) * 0.35 - 0.05 * Math.sin(y * 1.7))
        c = mix(c, mix([196, 142, 82], [224, 178, 116], ring * 0.7), s * 0.92)
      }
      c = mix(c, [c[0] * 0.52, c[1] * 0.46, c[2] * 0.4], sstep(0.7, 0.86, pore) * 0.6)
      const o = (j * W + k) * 4
      col.set([c[0], c[1], c[2], 255], o)
      const b = 255 * (0.75 - 0.5 * sstep(0.68, 0.86, pore))
      bump.set([b, b, b, 255], o)
    }
  }
  const tex = (data, srgb) => {
    const t = new THREE.DataTexture(data, W, H)
    if (srgb) t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = THREE.RepeatWrapping
    t.magFilter = THREE.LinearFilter
    t.minFilter = THREE.LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.anisotropy = 8
    t.needsUpdate = true
    return t
  }
  const g = new THREE.LatheGeometry(points, 220)
  return new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: tex(col, true), bumpMap: tex(bump), bumpScale: 0.6, roughness: 0.42, clearcoat: 0.75, clearcoatRoughness: 0.16, envMapIntensity: 0.75, side: THREE.DoubleSide }))
}

const mortar = () => turned(outline([
  [0, 0], [0.5, 0], [0.86, 0], [0.92, 0.03], [0.95, 0.1], [0.95, 0.22], [0.92, 0.29], [0.875, 0.31], [0.875, 0.335], [0.9, 0.37], [0.89, 0.44], [0.8, 0.52], [0.72, 0.6], [0.7, 0.68],
  [0.73, 0.77], [0.8, 0.9], [0.87, 1.08], [0.915, 1.3], [0.93, 1.42], [0.905, 1.44], [0.905, 1.46], [0.94, 1.48], [0.96, 1.62], [0.975, 1.78], [0.95, 1.8], [0.95, 1.82], [0.985, 1.84],
  [1.0, 2.05], [1.012, 2.3], [1.02, 2.52], [1.01, 2.62], [0.97, 2.665], [0.9, 2.66], [0.855, 2.61], [0.83, 2.5], [0.79, 2.1], [0.72, 1.5], [0.55, 1.05], [0.25, 0.85], [0, 0.82],
], 900), 3, [168, 98, 46], [66, 30, 13], 0.12)

const pestle = () => turned(outline([
  [0, 0], [0.16, 0.012], [0.29, 0.07], [0.355, 0.18], [0.37, 0.34], [0.35, 0.6], [0.31, 0.82], [0.285, 0.9], [0.27, 0.93], [0.29, 0.97], [0.345, 1.06], [0.35, 1.16], [0.3, 1.27], [0.22, 1.36],
  [0.185, 1.5], [0.165, 1.75], [0.16, 2.0], [0.17, 2.25], [0.2, 2.42], [0.235, 2.5], [0.225, 2.54], [0.25, 2.58], [0.315, 2.68], [0.33, 2.8], [0.29, 2.93], [0.215, 3.02], [0.2, 3.08],
  [0.225, 3.2], [0.26, 3.45], [0.28, 3.7], [0.265, 3.72], [0.265, 3.74], [0.285, 3.76], [0.285, 3.92], [0.265, 3.94], [0.265, 3.96], [0.28, 3.98], [0.275, 4.12], [0.23, 4.2], [0.12, 4.235], [0, 4.24],
], 900), 11, [206, 148, 88], [120, 70, 34])

const matte = (color, o) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.8, envMapIntensity: 0.5, ...o })
const put = (g, o, x, y, z, s = 1, ry = 0) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y += ry; g.add(o); return o }

/** A rough mound: radius, height at the middle, colour. */
function mound(rad, high, color, seed, grit = 0.02) {
  const g = new THREE.CircleGeometry(rad, 120, 0, Math.PI * 2)
  const p = []
  const idx = []
  const R = 70, A = 150
  for (let i = 0; i <= R; i++) for (let k = 0; k <= A; k++) {
    const r = (i / R) * rad, a = (k / A) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r
    p.push(x, high * (1 - (i / R) ** 1.7) + (fbm(x * 5 + seed, z * 5, 3) - 0.5) * high * 0.5 + (noise2(x * 60 + seed, z * 60) - 0.5) * grit, z)
    if (i < R && k < A) { const o = i * (A + 1) + k; idx.push(o, o + 1, o + A + 1, o + 1, o + A + 2, o + A + 1) }
  }
  g.dispose()
  const m = new THREE.BufferGeometry()
  m.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  m.setIndex(idx)
  m.computeVertexNormals()
  return new THREE.Mesh(m, matte(color, { roughness: 0.95, side: THREE.DoubleSide }))
}

const SEED = {
  dhania: () => new THREE.Mesh(lump((v) => { const a = Math.atan2(v.z, v.x); v.multiplyScalar(1 + 0.035 * Math.cos(a * 14) * (1 - v.y * v.y)); if (v.y > 0.9) v.y += 0.25 * (v.y - 0.9) }, (v) => 0.86 + 0.24 * Math.cos(Math.atan2(v.z, v.x) * 14)), matte(0xc49a55, { vertexColors: true })),
  mirch: () => new THREE.Mesh(lump((v) => v.multiplyScalar(1 - 0.16 * Math.abs(n(v, 2.6)) * 2.4), (v) => 0.6 + Math.abs(n(v, 2.6)) * 3.4), matte(0x2c211a, { vertexColors: true, roughness: 0.6 })),
  rai: () => new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), matte(0x33191a, { roughness: 0.5 })),
}
function chilli(dry) {
  const c = new THREE.CatmullRomCurve3([[-1.1, 0, 0.1], [-0.5, 0.05, -0.12], [0.2, 0.02, -0.08], [0.75, 0.02, 0.12], [1.15, 0.0, 0.42]].map((q) => new V(...q)))
  const g = new THREE.TubeGeometry(c, 150, 1, 28), p = g.attributes.position, v = new V(), S = 29
  for (let i = 0; i <= 150; i++) for (let k = 0; k < S; k++) {
    const t = i / 150, o = c.getPointAt(t), j = i * S + k
    v.fromBufferAttribute(p, j).sub(o)
    const w = 0.19 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.13 + t * 0.87)), 0.75) + 0.006
    v.multiplyScalar(w * (1 + (dry ? 0.4 : 0.05) * (fbm(t * 9, k * 0.5 * (k < S - 1 ? 1 : 0), 3) - 0.5))).add(o)
    p.setXYZ(j, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  const h = new THREE.Group()
  h.add(new THREE.Mesh(g, new THREE.MeshPhysicalMaterial(dry ? { color: 0x8f0f08, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.3 } : { color: 0x3d7d1c, roughness: 0.3, clearcoat: 0.7 })))
  const stalk = new THREE.CatmullRomCurve3([[-1.06, 0, 0.09], [-1.25, 0.03, 0.18], [-1.5, 0.12, 0.2]].map((q) => new V(...q)))
  h.add(new THREE.Mesh(new THREE.TubeGeometry(stalk, 20, 0.035, 10), matte(dry ? 0x8a7a3a : 0x4f8a2a)))
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), matte(dry ? 0x7d7034 : 0x4f8a2a))
  cap.position.set(-1.07, 0, 0.09)
  h.add(cap)
  return h
}
function garlic() {
  const g = new THREE.LatheGeometry(outline([[0, 0], [0.45, 0.02], [0.8, 0.2], [0.92, 0.5], [0.8, 0.85], [0.45, 1.12], [0.2, 1.32], [0.13, 1.6], [0.12, 1.85], [0, 1.88]], 160), 180), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 - 0.13 * Math.pow(Math.abs(Math.cos(a * 4)), 6) * sstep(0, 0.3, y) * sstep(1.4, 0.9, y) + (noise2(a * 14 + 20, y) - 0.5) * 0.02
    p.setXYZ(i, x * k, y, z * k)
  }
  g.computeVertexNormals()
  return new THREE.Mesh(g, matte(0xf0e4d4, { roughness: 0.5, sheen: 0.4 }))
}
function bowl(fill, seed) {
  const g = new THREE.Group()
  g.add(new THREE.Mesh(new THREE.LatheGeometry(outline([[0, 0.03], [0.4, 0.03], [0.46, 0], [0.5, 0.05], [0.48, 0.1], [0.72, 0.24], [0.94, 0.48], [1.02, 0.72], [1.05, 0.76], [1.02, 0.79], [0.98, 0.74], [0.9, 0.5], [0.68, 0.28], [0, 0.18]], 200), 140),
    new THREE.MeshPhysicalMaterial({ color: 0xd9a050, metalness: 1, roughness: 0.4, envMapIntensity: 2.2, side: THREE.DoubleSide })))
  const m = mound(0.96, 0.2, fill, seed)
  m.position.y = 0.6
  g.add(m)
  return g
}
function sprig(r) {
  const g = new THREE.Group()
  const geo = leafGeometry()
  for (let i = 0; i < 46; i++) {
    const l = new THREE.Mesh(geo, matte([0x2f6f1c, 0x3f8424, 0x275f18][i % 3], { side: THREE.DoubleSide, roughness: 0.6 }))
    const t = r()
    l.rotation.set((r() - 0.5) * 1.3, r() * 6.3, (r() - 0.5) * 1.3)
    put(g, l, -0.9 + t * 2, 0.06 + r() * 0.42 * (1 - t * 0.5), (r() - 0.5) * (1.15 - t * 0.5), 3 + r() * 1.6)
  }
  for (let k = 0; k < 4; k++) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V(-0.6 + k * 0.2, 0.12, (k - 1.5) * 0.15), new V(1, 0.1, (k - 1.5) * 0.1), new V(2.5, 0.05, (k - 1.5) * 0.28)]), 40, 0.028, 10), matte(0x4d8a2c)))
  return g
}
/** Many copies of one thing. where(i) gives position; size is its half-length. */
function scatter(make, count, size, where, seed) {
  const r = rng(seed), src = make(), o = new THREE.Object3D(), c = new THREE.Color()
  const im = new THREE.InstancedMesh(src.geometry, src.material, count)
  for (let i = 0; i < count; i++) {
    o.position.copy(where(r, i))
    o.rotation.set(r() * 6.3, r() * 6.3, r() * 6.3)
    o.scale.setScalar(size * (0.8 + r() * 0.4))
    o.updateMatrix()
    im.setMatrixAt(i, o.matrix)
    im.setColorAt(i, c.setScalar(0.7 + r() * 0.5))
  }
  return im
}
const small = (make, d) => () => { // light copies for the crowds
  const m = make()
  if (m.geometry.index && m.geometry.attributes.position.count > 6000) {
    const g = new THREE.IcosahedronGeometry(1, d ?? 5)
    if (make === BITS.jeera) g.scale(1.25, 0.25, 0.25)
    m.material = m.material.clone()
    m.material.vertexColors = false
    m.geometry = g
  }
  return m
}

function props() {
  const g = new THREE.Group(), r = rng(8)
  put(g, bowl(0xb3200c, 1), -2.75, 0, 0.35, 0.72)
  put(g, bowl(0xe08a00, 5), 2.45, 0, 0.75, 0.74)
  put(g, bowl(0x8a5f2c, 9), 3.75, 0, -0.75, 0.7)
  g.add(scatter(small(BITS.jeera), 260, 0.075, (q) => { const a = q() * 6.3, d = Math.sqrt(q()) * 0.6; return new V(3.75 + Math.cos(a) * d, 0.57 - d * 0.12 + q() * 0.04, -0.75 + Math.sin(a) * d) }, 4))
  for (const [x, z, a, dry, s] of [[-2.5, 1.75, 0.5, 1, 0.62], [-2.1, 2.0, 0.15, 1, 0.66], [-2.85, 2.15, 0.9, 1, 0.58], [-1.35, 1.75, 1.0, 0, 0.55], [-1.05, 1.95, 0.75, 0, 0.6]]) put(g, chilli(dry), x, 0.11, z, s, a)
  put(g, garlic(), 2.05, 0, -1.55, 0.62, 0.4)
  const lying = put(g, garlic(), 2.95, 0.5, -2.2, 0.6)
  lying.rotation.set(1.2, 0.5, 0.6)
  put(g, sprig(r), -3.3, 0, -1.3, 1.1, 0.5)
  put(g, sprig(r), -2.5, 0, -1.9, 1.1, 2.6)
  put(g, sprig(r), 1.7, 0, 2.15, 0.95, 0.25)
  put(g, sprig(r), 3.6, 0, -2.6, 1.3, 2.9)
  put(g, sprig(r), 4.6, 0, -2.3, 1.3, 0.3)
  const near = (x, z, sx, sz) => (q) => new V(x + (q() + q() - 1) * sx, 0.05, z + (q() + q() - 1) * sz)
  g.add(scatter(small(SEED.mirch), 60, 0.06, near(-0.9, 1.6, 1.1, 0.8), 1))
  g.add(scatter(small(SEED.rai), 130, 0.035, near(-1.5, 2.7, 0.7, 0.35), 2))
  g.add(scatter(small(SEED.dhania), 46, 0.065, near(1.2, 2.9, 1.3, 0.4), 3))
  g.add(scatter(small(BITS.jeera), 60, 0.08, near(1.3, 1.3, 1, 0.6), 5))
  for (const [x, z, a] of [[-3.6, 1.3, 0.3], [-0.2, 2.5, 2], [3.4, 1.9, 4]]) { const c = BITS.curry(); c.rotation.set(-1.45, 0, a); put(g, c, x, 0.07, z, 0.27) }
  return g
}

/** What lies in the mortar: whole spices, or the powder they become. */
function inside(powder) {
  const g = new THREE.Group()
  const m = mound(0.82, powder ? 0.16 : 0.1, powder ? 0xa8571a : 0x8a5a2a, powder ? 3 : 7, powder ? 0.012 : 0.03)
  m.position.y = HEAP - 0.12
  g.add(m)
  if (powder) {
    const r = rng(6)
    for (let i = 0; i < 3; i++) { const q = mound(0.3, 0.07, [0xd98a10, 0xa92a10, 0x7a4a20][i], i * 5, 0.012); put(g, q, (r() - 0.5) * 0.7, HEAP - 0.02, (r() - 0.5) * 0.6) }
  }
  const at = (q) => { const a = q() * 6.3, d = Math.sqrt(q()) * 0.75; return new V(Math.cos(a) * d, HEAP + 0.02 - d * 0.1 + q() * 0.05, Math.sin(a) * d) }
  const k = powder ? 0.1 : 1
  g.add(scatter(small(SEED.dhania), Math.round(190 * k), 0.066, at, 11), scatter(small(BITS.jeera), Math.round(230 * k), 0.078, at, 12), scatter(small(SEED.mirch), Math.round(80 * k), 0.06, at, 13), scatter(small(SEED.rai), Math.round(120 * k), 0.034, at, 14))
  if (!powder) for (const [x, z, a] of [[-0.35, 0.25, 0.4], [0.3, 0.42, 2.2], [0.1, -0.4, 1.2]]) put(g, chilli(1), x, HEAP + 0.05, z, 0.26, a)
  return g
}

export const LEAN = 24 * Math.PI / 180
export async function khal(which = ['d', 'm'], samples = 72) {
  const r = new THREE.WebGLRenderer({ alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true })
  r.shadowMap.enabled = true
  r.shadowMap.type = THREE.PCFShadowMap
  const env = studio(r)
  const pot = mortar(), stick = pestle(), whole = inside(false), fine = inside(true), extra = props()
  stick.rotation.set(-0.1, 0, -LEAN)
  stick.scale.setScalar(0.88)
  stick.position.set(-0.12, HEAP - 0.03, 0.02)
  const wood = woodTextures()
  for (const t of [wood.map, wood.bumpMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.6, 1.15) }
  const table = new THREE.Mesh(new THREE.PlaneGeometry(26, 11.5).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ ...wood, color: 0xf3dcc2, bumpScale: 1.4, roughness: 0.55, clearcoat: 0.12, clearcoatRoughness: 0.4, envMapIntensity: 0.5 }))
  table.position.z = 1.2
  const pic = new Image()
  pic.src = '/photos/gallery_kitchen.webp'
  await pic.decode()
  const soft = Object.assign(document.createElement('canvas'), { width: 1400, height: 900 }), sx = soft.getContext('2d')
  sx.filter = 'blur(6px)'
  sx.drawImage(pic, 0, 60, 900, 560, -40, -40, 1480, 980)
  const photo = new THREE.CanvasTexture(soft)
  photo.colorSpace = THREE.SRGBColorSpace
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(46, 27), new THREE.MeshBasicMaterial({ map: photo, color: 0x8f7c66 }))
  wall.position.set(-4, 3.5, -12)
  const lit = [pot, stick, whole, fine, extra]
  for (const o of lit) o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true })
  table.receiveShadow = true

  const s = new THREE.Scene()
  s.environment = env
  s.environmentIntensity = 0.55
  const lamp = (k, c) => { const l = new THREE.DirectionalLight(c, k); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 }); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.012; s.add(l, l.target); return l }
  const key = lamp(3.4, 0xffe2b8), dome = lamp(1.5, 0xfff0e0)
  s.add(table, wall, ...lit)
  const ghost = (o, on) => o.traverse((m) => { if (m.isMesh) { m.material.colorWrite = !on; m.material.depthWrite = !on } })

  const cv = Object.assign(document.createElement('canvas')), x = cv.getContext('2d')
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new THREE.Scene()
  qs.add(quad)
  const vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }'
  const sum = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 u; void main(){ gl_FragColor = texture2D(t, u) * k; }', uniforms: { t: { value: null }, k: { value: 1 / samples } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false })
  const show = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'uniform sampler2D t; varying vec2 u; void main(){ vec4 c = texture2D(t, u); float a = min(1., c.a); gl_FragColor = vec4(c.rgb / max(a, 1e-4), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * a, a); }', uniforms: { t: { value: null } }, blending: THREE.NoBlending, depthTest: false })
  const info = {}
  for (const id of which) {
    const c = CUTS[id], { w, h } = c
    r.setSize(w, h, false)
    const one = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }), all = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, depthBuffer: false })
    const cam = new THREE.PerspectiveCamera(c.fov, w / h, 1, 60)
    const eye = new V(0, 0, 0).setFromSphericalCoords(c.dist, Math.PI / 2 - 0.45, 0).add(new V(0, 2.3, 0)), focus = new V(0, 2.3, 0)
    const aim = (dx, dy, px, py) => {
      cam.position.copy(eye).add(new V(dx, dy, 0))
      cam.lookAt(focus.x, focus.y, focus.z)
      cam.setViewOffset(w, h, (0.5 - c.at[0]) * w + px, (0.5 - c.at[1]) * h + py, w, h)
      cam.updateMatrixWorld()
    }
    aim(0, 0, 0, 0)
    const m = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    info[id] = { w, h, m: m.elements.map((v) => +v.toFixed(5)), box: {} }
    const shoot = async (name, solo, ghosts) => {
      const list = [table, wall, ...lit]
      for (const o of list) { o.visible = solo.includes(o) || ghosts.includes(o); if (o !== table && o !== wall) ghost(o, ghosts.includes(o)) }
      r.setRenderTarget(all); r.setClearColor(0, 0); r.clear()
      const q = rng(21)
      for (let i = 0; i < samples; i++) {
        const a = q() * 6.283, d = Math.sqrt(q()) * 0.2
        aim(Math.cos(a) * d, Math.sin(a) * d, q() - 0.5, q() - 0.5)
        key.position.set(-6 + (q() - 0.5) * 3.2, 7.5 + (q() - 0.5) * 2.4, 4 + (q() - 0.5) * 3.2)
        const b = q() * 6.283, e = Math.sqrt(q()) * 0.96
        dome.position.set(Math.cos(b) * e, Math.sqrt(1 - e * e), Math.sin(b) * e).multiplyScalar(14)
        r.toneMapping = THREE.NoToneMapping
        r.setRenderTarget(one); r.setClearColor(0, 0); r.clear(); r.render(s, cam)
        sum.uniforms.t.value = one.texture; quad.material = sum
        r.autoClear = false; r.setRenderTarget(all); r.render(qs, flat); r.autoClear = true
        if (i % 6 === 5) await new Promise((k) => setTimeout(k))
      }
      r.setRenderTarget(null); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05
      show.uniforms.t.value = all.texture; quad.material = show
      r.clear(); r.render(qs, flat)
      let [bx, by, bw, bh] = [0, 0, w, h]
      cv.width = w; cv.height = h
      x.drawImage(r.domElement, 0, 0)
      if (!solo.includes(table)) {
        const px = x.getImageData(0, 0, w, h).data
        let x0 = w, y0 = h, x1 = 0, y1 = 0
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (px[(j * w + i) * 4 + 3] > 2) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j) }
        ;[bx, by, bw, bh] = [x0, y0, x1 - x0 + 1, y1 - y0 + 1]
        cv.width = bw; cv.height = bh
        x.drawImage(r.domElement, -bx, -by)
        info[id].box[name] = [bx, by, bw, bh]
      }
      const blob = await new Promise((k) => cv.toBlob(k, 'image/webp', name === 'room' ? 0.86 : 0.9))
      const res = await fetch(`/__save?name=stills/khal-${id}-${name}.webp`, { method: 'POST', body: blob })
      if (!res.ok) throw new Error(name)
    }
    await shoot('room', [table, wall, extra], [pot])
    await shoot('whole', [pot, whole], [stick])
    await shoot('fine', [pot, fine], [stick])
    await shoot('stick', [stick], [])
    one.dispose(); all.dispose()
  }
  r.dispose()
  return info
}
export async function spices() {
  const extra = { dhania: SEED.dhania, mirch: SEED.mirch, lal: () => { const c = chilli(1); c.rotation.set(0.9, 0, 0.5); return c }, haldi: () => { const m = new THREE.Mesh(lump((v) => { v.x *= 1.5; v.multiplyScalar(1 + n(v, 1.7) * 0.5 + 0.03 * Math.sin(v.x * 22)) }, (v) => 0.8 + n(v, 3) * 0.8), matte(0xd98a12, { vertexColors: true })); m.rotation.set(0.4, 0.3, 0.4); return m } }
  for (const k in extra) BITS[k] = extra[k]
  const { bits } = await import('/tools/bits.js')
  return bits(Object.keys(extra))
}
