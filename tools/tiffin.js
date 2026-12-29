// Dev-server helper: renders the steel tiffin of the footer, with alpha, into public/stills.
//   const x = await import('/tools/tiffin.js'); await x.tiffin()
// Two layers of the same size: tiffin.webp (open, full of dal) and tiffin-lid.webp, which lifts off it.
//   await x.order()   // the box and lid of the order section (tier.webp, tier-lid.webp) and its wooden table (wood.webp)
import * as THREE from 'three'
import { dalBumps, dalMaterial, leafGeometry } from '/src/experience/scene/food.js'
import { discGrid } from '/src/experience/scene/geo.js'
import { woodTextures } from '/src/experience/scene/textures.js'

const W = 760, H = 1000, TIER = 0.66, STEP = 0.6, TOP = STEP * 2 + TIER // each box sits a little inside the one below

/** A bright room with dark edges: that is what makes steel read as steel on a light page. */
function room(renderer) {
  const s = new THREE.Scene()
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: 0x666c6d, side: THREE.BackSide })))
  const panel = (x, y, z, w, h, k, c = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 1, 0)
    s.add(m)
  }
  panel(-7, 2, 7, 3, 16, 4.5)
  panel(8, 2, 5, 2, 16, 3.5, 0xfff0d8)
  panel(-2.4, 2, 9, 1.5, 16, 0.09)
  panel(5, 2, 8, 1.6, 16, 0.12)
  panel(-10, 2, 1, 5, 16, 0.12)
  panel(10, 2, -1, 5, 16, 0.14)
  panel(1.4, 2, 10, 1.6, 16, 1.7)
  panel(-6, 3, -9, 4, 18, 2.6)
  panel(6, 3, -9, 3, 18, 2.2, 0xfff0d8)
  panel(0, 9, -8, 9, 3, 3.4)
  panel(0, 13, 2, 5, 5, 3.6)
  panel(0, -5, 8, 16, 3, 0.8, 0xf6b93b) // the yellow cloth it stands on
  return new THREE.PMREMGenerator(renderer).fromScene(s, 0.012).texture
}

function badge() {
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 }), x = c.getContext('2d')
  x.fillStyle = '#a91d12'
  x.beginPath(); x.roundRect(12, 40, 1000, 432, 90); x.fill()
  x.strokeStyle = '#ffd768'; x.lineWidth = 12
  x.beginPath(); x.roundRect(42, 70, 940, 372, 66); x.stroke()
  x.textAlign = 'center'
  x.fillStyle = '#fff1d6'; x.font = '230px "Rozha One"'; x.fillText('Aastha', 512, 290)
  x.fillStyle = '#ffd768'; x.font = '700 82px Mukta'; x.fillText('TIFFIN SERVICE', 512, 392)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 16
  return t
}

function build() {
  const body = new THREE.Group(), lid = new THREE.Group()
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xf1f1ef, metalness: 1, roughness: 0.16, side: THREE.DoubleSide })
  const satin = new THREE.MeshPhysicalMaterial({ color: 0xdcdcda, metalness: 1, roughness: 0.34, side: THREE.DoubleSide })
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m }
  const v = (pts) => pts.map(([a, b]) => new THREE.Vector2(a, b))
  for (let i = 0; i < 3; i++) {
    add(body, new THREE.LatheGeometry(v([[0, 0], [0.9, 0], [0.94, 0.012], [0.965, 0.05], [0.975, 0.1], [0.98, TIER - 0.1], [0.985, TIER - 0.075], [1.02, TIER - 0.06], [1.03, TIER - 0.035], [1.02, TIER - 0.008], [0.99, TIER], [0.965, TIER - 0.01], [0.955, TIER - 0.05], [0.95, 0.08]]), 160), steel, 0, i * STEP)
    for (const y of [0.16, 0.2]) add(body, new THREE.TorusGeometry(0.977, 0.008, 10, 160), satin, 0, i * STEP + y).rotation.x = Math.PI / 2
  }
  // side straps that hold the boxes together
  for (const s of [-1, 1]) {
    add(body, new THREE.BoxGeometry(0.035, TOP - 0.1, 0.2), satin, s * 1.05, TOP / 2 - 0.05, 0)
    add(body, new THREE.CylinderGeometry(0.05, 0.05, 0.27, 24), steel, s * 1.07, TOP - 0.1, 0).rotation.x = Math.PI / 2
  }
  add(body, new THREE.CylinderGeometry(0.992, 0.992, 0.44, 80, 1, true, -0.46, 0.92), new THREE.MeshPhysicalMaterial({ map: badge(), transparent: true, roughness: 0.4, clearcoat: 0.6 }), 0, STEP + 0.36)
  const top = discGrid(60, 160), p = top.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setXYZ(i, x * 0.955, dalBumps(x, z) * 1.6, z * 0.955) }
  top.computeVertexNormals()
  const dal = dalMaterial()
  dal.color.set(0xffc400)
  dal.emissive.set(0x7a4200)
  dal.envMapIntensity = 0.3
  dal.clearcoat = 0.35
  add(body, top, dal, 0, TOP - 0.1)
  const leaf = new THREE.MeshPhysicalMaterial({ color: 0x1f6a12, roughness: 0.6, envMapIntensity: 0.5, side: THREE.DoubleSide })
  const chilli = new THREE.MeshPhysicalMaterial({ color: 0xb3160c, roughness: 0.25, clearcoat: 0.7 })
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, r = 0.62 * Math.sqrt((i + 0.5) / 26)
    const m = add(body, leafGeometry(), leaf, Math.cos(a) * r, TOP - 0.07, Math.sin(a) * r)
    m.scale.setScalar(1.25)
    m.rotation.set((i % 3) * 0.12, i * 1.9, (i % 4) * 0.1)
  }
  for (const [x, z, a] of [[-0.42, 0.2, 0.5], [0.4, -0.12, -0.7]]) {
    const m = add(body, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.24, 0, 0], [-0.05, 0.03, 0.05], [0.24, 0, -0.02]].map((q) => new THREE.Vector3(...q))), 40, 0.034, 14), chilli, x, TOP - 0.06, z)
    m.rotation.y = a
  }
  const y = TOP
  add(lid, new THREE.LatheGeometry(v([[1.0, -0.09], [1.045, -0.085], [1.05, 0.02], [1.035, 0.05], [0.98, 0.075], [0.86, 0.085], [0.82, 0.12], [0.78, 0.135], [0, 0.15]]), 160), steel, 0, y)
  for (const r of [0.6, 0.42]) add(lid, new THREE.TorusGeometry(r, 0.008, 10, 120), satin, 0, y + 0.145).rotation.x = Math.PI / 2
  const arch = new THREE.CatmullRomCurve3([[-0.5, 0.12, 0], [-0.5, 0.36, 0], [-0.4, 0.5, 0], [0, 0.53, 0], [0.4, 0.5, 0], [0.5, 0.36, 0], [0.5, 0.12, 0]].map((q) => new THREE.Vector3(...q)), false, 'centripetal')
  add(lid, new THREE.TubeGeometry(arch, 120, 0.042, 18), steel, 0, y)
  add(lid, new THREE.CapsuleGeometry(0.082, 0.44, 12, 28), new THREE.MeshPhysicalMaterial({ color: 0x8f150c, roughness: 0.35, clearcoat: 0.6 }), 0, y + 0.527).rotation.z = Math.PI / 2
  for (const s of [-1, 1]) add(lid, new THREE.CylinderGeometry(0.1, 0.11, 0.04, 32), satin, s * 0.5, y + 0.15)
  return { body, lid }
}

export async function tiffin() {
  await Promise.all([document.fonts.load('40px "Rozha One"', 'Aastha'), document.fonts.load('700 40px Mukta', 'TIFFIN')])
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  r.setSize(W * 2, H * 2, false)
  r.toneMapping = THREE.ACESFilmicToneMapping
  r.toneMappingExposure = 0.95
  const s = new THREE.Scene()
  s.environment = room(r)
  const sun = new THREE.DirectionalLight(0xfff0d8, 2)
  sun.position.set(-4, 7, 5)
  s.add(sun)
  const { body, lid } = build()
  const cam = new THREE.PerspectiveCamera(19, W / H, 0.1, 60)
  cam.position.set(0, 4.1, 8.9)
  cam.lookAt(0, 1.13, 0)
  for (const [name, g] of [['tiffin', body], ['tiffin-lid', lid]]) {
    s.add(g)
    r.render(s, cam)
    s.remove(g)
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d')
    x.imageSmoothingQuality = 'high'
    x.drawImage(r.domElement, 0, 0, W, H)
    const b = await new Promise((ok) => c.toBlob(ok, 'image/webp', 0.86))
    await fetch(`/__save?name=stills/${name}.webp`, { method: 'POST', body: b })
  }
  r.dispose()
  return 'ok'
}

/** Seen as the order section draws them: a rim 284 wide and 56 high in a 300-wide picture. */
export async function order() {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  r.toneMapping = THREE.ACESFilmicToneMapping
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xf1f1ef, metalness: 1, roughness: 0.17, side: THREE.DoubleSide })
  const satin = new THREE.MeshPhysicalMaterial({ color: 0xdcdcda, metalness: 1, roughness: 0.32 })
  const s = new THREE.Scene()
  s.environment = room(r)
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.6)
  sun.position.set(-4, 7, 5)
  s.add(sun)
  const v = (pts) => pts.map(([a, b]) => new THREE.Vector2(a, b)), tilt = Math.asin(28 / 142)
  const shot = async (name, g, h, rim) => { // rim: where the middle of the rim (y = 0) sits, in picture units
    const k = 1 / 142, cam = new THREE.OrthographicCamera(-150 * k, 150 * k, rim * k, (rim - h) * k, 0.1, 40)
    cam.position.set(0, Math.sin(tilt) * 12, Math.cos(tilt) * 12)
    cam.lookAt(0, 0, 0)
    r.setSize(1800, h * 6, false)
    s.add(g)
    r.render(s, cam)
    s.remove(g)
    const c = Object.assign(document.createElement('canvas'), { width: 900, height: h * 3 }), x = c.getContext('2d')
    x.imageSmoothingQuality = 'high'
    x.drawImage(r.domElement, 0, 0, 900, h * 3)
    await save(name, c)
  }
  const box = new THREE.Group(), lid = new THREE.Group()
  box.add(new THREE.Mesh(new THREE.LatheGeometry(v([[0, -0.47], [0.86, -0.47], [0.93, -0.45], [0.95, -0.4], [0.955, -0.08], [0.96, -0.06], [0.99, -0.045], [1, -0.02], [0.99, 0], [0.965, 0.005], [0.945, -0.01], [0.935, -0.06], [0.92, -0.42], [0, -0.44]]), 200), steel))
  for (const y of [-0.34, -0.31]) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.955, 0.006, 8, 200), satin); m.position.y = y; m.rotation.x = Math.PI / 2; box.add(m) }
  await shot('tier', box, 124, 30)
  lid.add(new THREE.Mesh(new THREE.LatheGeometry(v([[0.99, -0.13], [1.01, -0.12], [1.015, -0.03], [1, 0], [0.95, 0.015], [0.8, 0.02], [0.76, 0.05], [0.72, 0.06], [0.5, 0.082], [0.25, 0.096], [0, 0.1]]), 200), steel))
  const arch = new THREE.CatmullRomCurve3([[-0.52, 0.04, 0], [-0.52, 0.34, 0], [-0.42, 0.5, 0], [0, 0.53, 0], [0.42, 0.5, 0], [0.52, 0.34, 0], [0.52, 0.04, 0]].map((q) => new THREE.Vector3(...q)), false, 'centripetal')
  lid.add(new THREE.Mesh(new THREE.TubeGeometry(arch, 120, 0.036, 18), steel))
  const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.5, 12, 28), new THREE.MeshPhysicalMaterial({ color: 0x15110f, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 }))
  grip.rotation.z = Math.PI / 2
  grip.position.y = 0.53
  lid.add(grip)
  for (const q of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.04, 32), satin); m.position.set(q * 0.52, 0.08, 0); lid.add(m) }
  await shot('tier-lid', lid, 146, 96)

  // The table, darkened a little for text, and mirrored both ways so that it repeats without a seam.
  const { image } = woodTextures().map, n = image.width, one = Object.assign(document.createElement('canvas'), { width: n, height: n })
  one.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(image.data), n, n), 0, 0)
  const t = Object.assign(document.createElement('canvas'), { width: 2000, height: 1400 }), x = t.getContext('2d')
  for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { x.setTransform(a, 0, 0, b, 1000, 700); x.drawImage(one, 0, 0, 1000, 700) }
  await save('wood', t, 0.6)
  r.dispose()
  return 'ok'
}

async function save(name, canvas, quality = 0.88) {
  const b = await new Promise((ok) => canvas.toBlob(ok, 'image/webp', quality))
  const res = await fetch(`/__save?name=stills/${name}.webp`, { method: 'POST', body: b })
  if (!res.ok) throw new Error(name)
}
