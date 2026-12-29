// Dev-server helper: renders the vegetables of the contact section, with alpha, into public/stills/veg-*.webp.
//   const x = await import('/tools/vegetables.js'); await x.vegetables()
import * as THREE from 'three'
import { studio } from './cooker.js'

const SIZE = 340
const V = THREE.Vector3
const skin = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12, ...o })
const green = () => skin(0x3f8a2a, { roughness: 0.6, clearcoat: 0.15 })
const lathe = (pts, n = 140) => new THREE.LatheGeometry(new THREE.CatmullRomCurve3(pts.map(([r, y]) => new V(r, y, 0)), false, 'centripetal').getSpacedPoints(n).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 160)

/** Moves every point: fn gets the point, its angle round the stem and its distance from it. */
function shape(geo, fn) {
  const p = geo.attributes.position, v = new V()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    fn(v, Math.atan2(v.z, v.x), Math.hypot(v.x, v.z))
    p.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  return geo
}
/** Closes the shading seam that computeVertexNormals leaves where a surface meets itself. */
function weld(geo, around) {
  const n = geo.attributes.normal, rows = n.count / (around + 1)
  for (let r = 0; r < rows; r++) {
    const a = r * (around + 1), b = a + around
    const m = new V().fromBufferAttribute(n, a).add(new V().fromBufferAttribute(n, b)).normalize()
    n.setXYZ(a, m.x, m.y, m.z)
    n.setXYZ(b, m.x, m.y, m.z)
  }
  return geo
}
function tube(pts, radius, mat) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new V(...p)))
  const seg = 120, round = 28, g = new THREE.TubeGeometry(c, seg, 1, round), p = g.attributes.position, v = new V()
  for (let i = 0; i <= seg; i++) {
    const o = c.getPointAt(i / seg), r = radius(i / seg)
    for (let k = 0; k <= round; k++) {
      const j = i * (round + 1) + k
      v.fromBufferAttribute(p, j).sub(o).multiplyScalar(r).add(o)
      p.setXYZ(j, v.x, v.y, v.z)
    }
  }
  g.computeVertexNormals()
  return new THREE.Mesh(g, mat)
}
function calyx(y, n, len, wide, droop) {
  const g = new THREE.Group()
  for (let i = 0; i < n; i++) {
    const leaf = new THREE.PlaneGeometry(1, 1, 8, 16)
    shape(leaf, (v) => {
      const t = v.y + 0.5
      const x = v.x * wide * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.15)) * (1 - t * 0.6)
      v.set(x, y + 0.05 - droop * t * t + Math.abs(x) * 0.5 + 0.07 * Math.sin(t * 5 + i), t * len)
    })
    const m = new THREE.Mesh(leaf, green())
    m.material.side = THREE.DoubleSide
    m.rotation.y = (i / n) * Math.PI * 2 + 0.3
    g.add(m)
  }
  return g
}
const noise = (v) => Math.sin(v.x * 3.1 + 1) * Math.sin(v.y * 2.7 + 2) * Math.sin(v.z * 3.3 + 0.5)
function stripes(draw) {
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 })
  draw(c.getContext('2d'))
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

const VEG = {
  tomato(g) {
    const s = shape(new THREE.SphereGeometry(1, 160, 120), (v, a, r) => {
      const k = 1 + 0.035 * Math.cos(5 * a) * r * r
      v.set(v.x * k, v.y * 0.84 - (v.y > 0 ? 0.24 * Math.exp(-((r / 0.34) ** 2)) : -0.06 * Math.exp(-((r / 0.3) ** 2))), v.z * k)
    })
    g.add(new THREE.Mesh(weld(s, 160), skin(0xd81f0c)), calyx(0.66, 6, 0.72, 0.3, 0.05), tube([[0, 0.6, 0], [0.03, 0.85, 0], [0.14, 1.05, 0.04]], (t) => 0.06 + t * 0.02, green()))
    g.rotation.set(0.42, 0, -0.28)
  },
  capsicum(g) {
    const s = shape(new THREE.SphereGeometry(1, 160, 120), (v, a, r) => {
      const k = (1 + 0.12 * Math.cos(4 * a) * Math.sqrt(r)) * (0.87 + 0.13 * v.y)
      v.set(v.x * k, v.y * 1.12 - (v.y > 0 ? 0.42 * Math.exp(-((r / 0.38) ** 2)) : -0.2 * Math.exp(-((r / 0.3) ** 2))), v.z * k)
    })
    g.add(new THREE.Mesh(weld(s, 160), skin(0x2f8f16, { roughness: 0.22 })), tube([[0, 0.66, 0], [0.02, 1.0, 0], [0.16, 1.32, 0.05]], (t) => 0.17 - t * 0.07, green()))
    g.rotation.set(0.42, 0.45, 0.24)
  },
  brinjal(g) {
    const body = lathe([[0, -1.5], [0.4, -1.44], [0.74, -1.1], [0.82, -0.6], [0.66, 0], [0.42, 0.62], [0.3, 1.0], [0.2, 1.14]])
    g.add(new THREE.Mesh(body, skin(0x35104a, { roughness: 0.16, clearcoat: 1 })), calyx(1.12, 6, 0.62, 0.44, 0.5), tube([[0, 1.05, 0], [0, 1.35, 0], [0.12, 1.62, 0]], (t) => 0.13 - t * 0.03, green()))
    g.rotation.set(0.2, 0, -0.95)
  },
  carrot(g) {
    const body = shape(lathe([[0, -1.75], [0.07, -1.68], [0.2, -1.1], [0.34, -0.3], [0.46, 0.5], [0.5, 0.82], [0.4, 0.98], [0, 1.0]], 260), (v, a, r) => {
      const ring = Math.sin(v.y * 11 + Math.sin(v.y * 4) * 2) ** 12 * 0.024 * (0.6 + 0.4 * Math.sin(a * 2 + v.y * 5))
      if (r > 0.02) v.set(v.x * (1 - ring / r), v.y, v.z * (1 - ring / r))
    })
    g.add(new THREE.Mesh(body, skin(0xf0650c, { roughness: 0.42, clearcoat: 0.45 })))
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, d = 0.12 + (i % 3) * 0.13, h = 1.75 + (i % 4) * 0.16
      g.add(tube([[Math.cos(a) * 0.06, 0.95, Math.sin(a) * 0.06], [Math.cos(a) * d * 0.7, 1.35, Math.sin(a) * d * 0.7], [Math.cos(a) * d * 1.9, h, Math.sin(a) * d * 1.9]], (t) => 0.045 + 0.05 * Math.sin(t * 3.1) + 0.012 * Math.sin(t * 50), green()))
    }
    g.rotation.set(0.15, 0, -0.85)
  },
  lemon(g) {
    const body = shape(lathe([[0, -1.2], [0.1, -1.16], [0.2, -1.0], [0.62, -0.7], [0.82, -0.1], [0.78, 0.3], [0.5, 0.78], [0.18, 1.0], [0.1, 1.1], [0, 1.12]], 220), (v, a, r) => {
      const k = 1 + 0.006 * Math.sin(a * 31 + v.y * 9) * Math.sin(v.y * 34)
      if (r > 0.1) v.set(v.x * k, v.y, v.z * k)
    })
    g.add(new THREE.Mesh(body, skin(0xf6c90a, { roughness: 0.4, clearcoat: 0.5 })))
    g.rotation.set(0.3, 0, -1.1)
  },
  onion(g) {
    const map = stripes((x) => {
      x.fillStyle = '#9b2a58'
      x.fillRect(0, 0, 1024, 512)
      for (let i = 0; i < 150; i++) {
        x.strokeStyle = i % 3 ? 'rgba(70,8,40,.32)' : 'rgba(255,190,210,.28)'
        x.lineWidth = 1 + (i % 4)
        x.beginPath()
        x.moveTo(i * 6.83, 0)
        x.quadraticCurveTo(i * 6.83 + 12, 250, i * 6.83, 512)
        x.stroke()
      }
    })
    g.add(new THREE.Mesh(lathe([[0, -0.86], [0.18, -0.86], [0.7, -0.68], [1.02, -0.16], [0.94, 0.3], [0.5, 0.68], [0.2, 0.95], [0.13, 1.25], [0.17, 1.42], [0, 1.4]]), skin(0xffffff, { map, roughness: 0.28 })))
    g.rotation.set(0.35, 0, 0.36)
  },
  chilli(g) {
    g.add(tube([[-1.35, 0.3, 0], [-0.8, 0.34, 0.05], [0, 0.1, 0], [0.8, -0.34, 0], [1.4, -0.42, 0]], (t) => 0.235 * Math.min(1, 0.55 + t * 5) * (1 - t ** 2.2) + 0.012, skin(0xc4140a, { roughness: 0.18, clearcoat: 1 })))
    g.add(tube([[-1.3, 0.3, 0], [-1.5, 0.3, 0], [-1.85, 0.52, 0]], (t) => 0.2 * (1 - t) ** 2 + 0.05, green()))
    g.rotation.set(0.3, 0, 0.1)
  },
  potato(g) {
    const s = shape(new THREE.SphereGeometry(1, 160, 120), (v) => {
      const k = 1 + 0.09 * noise(v) + 0.03 * noise(v.clone().multiplyScalar(2.6))
      v.set(v.x * 1.22 * k, v.y * 0.84 * k, v.z * 0.9 * k)
    })
    const map = stripes((x) => {
      x.fillStyle = '#c08a48'
      x.fillRect(0, 0, 1024, 512)
      for (let i = 0; i < 1500; i++) {
        x.fillStyle = `rgba(${i % 2 ? '92,56,20' : '235,196,130'},${Math.random() * 0.28})`
        x.beginPath()
        x.arc(Math.random() * 1024, Math.random() * 512, Math.random() * (i % 40 ? 3 : 9), 0, 7)
        x.fill()
      }
    })
    g.add(new THREE.Mesh(weld(s, 160), skin(0xffffff, { map, roughness: 0.6, clearcoat: 0.25 })))
    g.rotation.set(0.2, 0.3, 0.2)
  },
}

export async function vegetables() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setSize(SIZE * 2, SIZE * 2, false)
  renderer.setClearColor(0, 0)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  const env = studio(renderer)
  const out = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE })
  const x = out.getContext('2d')
  x.imageSmoothingQuality = 'high'
  for (const name in VEG) {
    const scene = new THREE.Scene(), g = new THREE.Group(), hold = new THREE.Group()
    scene.environment = env
    const sun = new THREE.DirectionalLight(0xfff4e4, 2.4)
    sun.position.set(-3, 6, 5)
    scene.add(sun, hold)
    VEG[name](g)
    hold.add(g)
    const b = new THREE.Box3().setFromObject(g, true), c = b.getCenter(new V()), s = b.getSize(new V())
    g.position.sub(c)
    const cam = new THREE.PerspectiveCamera(22, 1, 0.1, 50)
    cam.position.set(0, 0.6, (Math.max(s.x, s.y) * 1.14) / 2 / Math.tan((11 * Math.PI) / 180) + s.z / 2)
    cam.lookAt(0, 0, 0)
    renderer.render(scene, cam)
    x.clearRect(0, 0, SIZE, SIZE)
    x.drawImage(renderer.domElement, 0, 0, SIZE, SIZE)
    const blob = await new Promise((r) => out.toBlob(r, 'image/webp', 0.9))
    const res = await fetch(`/__save?name=stills/veg-${name}.webp`, { method: 'POST', body: blob })
    if (!res.ok) throw new Error(`could not save ${name}`)
  }
  renderer.dispose()
  renderer.forceContextLoss()
  return Object.keys(VEG)
}
