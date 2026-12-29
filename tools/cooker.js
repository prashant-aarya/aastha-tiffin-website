// Dev-server helper: renders the pressure cooker of the opening scene, with alpha, into public/stills.
//   const x = await import('/tools/cooker.js'); await x.cooker()
// Two layers of the same size: cooker.webp, and cooker-weight.webp (the whistle weight, which lifts on its own).
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const W = 1400, H = 1100

export function studio(renderer) {
  const s = new THREE.Scene()
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: 0x3a332c, side: THREE.BackSide })))
  const lamp = (x, y, z, w, h, k, c = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 1, 0)
    s.add(m)
  }
  lamp(-9, 6, 5, 5, 11, 9, 0xfff3e2)
  lamp(9, 5, 2, 2, 11, 8, 0xffe6c4)
  lamp(1, 12, -5, 12, 5, 7, 0xfff8ee)
  lamp(0, 7, 13, 9, 5, 2.4, 0xfff4e6)
  lamp(-3, 5, -11, 6, 5, 3, 0xffd9a8)
  lamp(3, -2, 9, 12, 1.6, 1.6, 0xffa24a) // the glow of the burner
  const g = new THREE.PMREMGenerator(renderer)
  return g.fromScene(s, 0.015).texture
}

const spaced = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal').getSpacedPoints(n).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y))

function label(points, R) {
  const w = 4096, h = 2048
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const x = c.getContext('2d')
  x.fillStyle = '#0b0b0c'
  x.fillRect(0, 0, w, h)
  let len = 0
  for (let i = 1; i < points.length; i++) len += points[i].distanceTo(points[i - 1])
  const at = points.findIndex((p) => p.x > 1.3 && p.y > 0.83) / (points.length - 1)
  x.translate(0.093 * w, (1 - at) * h)
  x.scale(w / (Math.PI * 2 * R), h / len) // now in scene units
  const disc = (r, f) => { x.fillStyle = f; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill() }
  disc(0.5, '#f6b93b'); disc(0.47, '#17492f'); disc(0.435, '#f6b93b'); disc(0.42, '#17492f')
  x.textAlign = 'center'
  x.scale(0.01, 0.01)
  x.fillStyle = '#fff1d6'
  x.font = '21px "Rozha One"'
  x.fillText('Aastha', 0, 4)
  x.fillStyle = '#f6b93b'
  x.font = '600 8.6px Mukta'
  x.fillText('TIFFIN SERVICE', 0, 16)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 16
  return t
}

function build() {
  const all = new THREE.Group(), weight = new THREE.Group()
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xe9e9ea, metalness: 1, roughness: 0.17 })
  const black = new THREE.MeshPhysicalMaterial({ color: 0x101011, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.35 })
  const add = (geo, mat, to = all) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; to.add(m); return m }

  const body = spaced([[0, 0], [0.7, 0], [1.02, 0.01], [1.2, 0.09], [1.4, 0.32], [1.53, 0.64], [1.56, 0.92], [1.5, 1.2], [1.36, 1.42], [1.24, 1.53], [1.19, 1.56]], 220)
  add(new THREE.LatheGeometry(body, 256), new THREE.MeshPhysicalMaterial({ map: label(body, 1.55), roughness: 0.3, metalness: 0.25, clearcoat: 0.5, clearcoatRoughness: 0.18 }))
  add(new THREE.TorusGeometry(1.185, 0.034, 20, 200).rotateX(Math.PI / 2).translate(0, 1.56, 0), steel)

  // Lid, spun metal: fine rings in the roughness.
  const rc = Object.assign(document.createElement('canvas'), { width: 4, height: 1024 })
  const rx = rc.getContext('2d')
  for (let i = 0; i < 1024; i++) { const g = 120 + Math.random() * 110; rx.fillStyle = `rgb(${g},${g},${g})`; rx.fillRect(0, i, 4, 1) }
  const spun = steel.clone()
  spun.roughnessMap = new THREE.CanvasTexture(rc)
  spun.roughness = 0.34
  add(new THREE.LatheGeometry(spaced([[1.17, 1.5], [1.12, 1.56], [1.03, 1.6], [0.8, 1.665], [0.4, 1.71], [0, 1.72]], 120), 256), spun)

  const dir = Math.PI * 0.155 // long handle: right and a little to the back
  const side = (pts, width, bevel = 0.045) => {
    const s = new THREE.Shape()
    const v = pts.map(([a, b]) => new THREE.Vector2(a, b))
    v.forEach((p, i) => { // round every corner
      const q = v[(i + 1) % v.length], o = v[(i - 1 + v.length) % v.length]
      const k = Math.min(0.09, p.distanceTo(q) / 2.2, p.distanceTo(o) / 2.2)
      const a = p.clone().add(o.clone().sub(p).setLength(k)), b = p.clone().add(q.clone().sub(p).setLength(k))
      if (i) s.lineTo(a.x, a.y); else s.moveTo(a.x, a.y)
      s.quadraticCurveTo(p.x, p.y, b.x, b.y)
    })
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 14 })
    return g.translate(0, 0, -width / 2).rotateY(dir)
  }
  add(side([[0.2, 1.7], [0.24, 1.84], [0.9, 1.98], [1.5, 2.2], [2.7, 2.42], [2.95, 2.34], [2.94, 2.2], [2.5, 2.12], [1.65, 1.92], [1.2, 1.76], [0.7, 1.72]], 0.17), black)
  add(side([[1.3, 1.08], [1.33, 1.4], [1.75, 1.68], [2.75, 1.98], [2.93, 1.9], [2.9, 1.74], [2.3, 1.56], [1.75, 1.25]], 0.2), black)
  add(side([[1.55, 1.5], [1.55, 2.0], [1.66, 2.0], [1.66, 1.5]], 0.07, 0.01), steel)
  add(side([[-0.24, 1.66], [-0.2, 1.8], [0.32, 1.86], [0.36, 1.68]], 0.3), black)

  // Small helper handle, front left.
  const loop = new THREE.Group()
  const bar = (w, h, d, x, y, z, r = 0) => { const m = add(new RoundedBoxGeometry(w, h, d, 6, 0.05), black, loop); m.position.set(x, y, z); m.rotation.y = r }
  bar(0.14, 0.2, 0.95, -1.88, 1.12, 0)
  bar(0.5, 0.2, 0.14, -1.68, 1.12, 0.42, 0.12)
  bar(0.5, 0.2, 0.14, -1.68, 1.12, -0.42, -0.12)
  loop.rotation.y = dir + 0.16
  all.add(loop)

  // Vent pipe stays, the weight on it lifts.
  add(new THREE.CylinderGeometry(0.075, 0.075, 0.5, 40).translate(-0.02, 1.95, 0), steel)
  const w = spaced([[0.09, 2.0], [0.15, 2.0], [0.17, 2.03], [0.17, 2.16]], 20)
    .concat([[0.145, 2.17], [0.145, 2.2], [0.2, 2.215], [0.215, 2.24], [0.215, 2.42], [0.2, 2.45], [0.12, 2.47], [0.09, 2.52], [0, 2.53]].map(([a, b]) => new THREE.Vector2(a, b)))
  add(new THREE.LatheGeometry(w, 96).translate(-0.02, 0, 0), steel, weight)
  const wire = new THREE.CatmullRomCurve3([[-0.13, 2.45], [-0.13, 2.62], [-0.08, 2.68], [0.04, 2.68], [0.09, 2.62], [0.09, 2.45]].map(([a, b]) => new THREE.Vector3(a, b, 0)))
  add(new THREE.TubeGeometry(wire, 60, 0.018, 12).rotateY(0.3), steel, weight)
  return { all, weight }
}

export async function cooker() {
  await Promise.all([document.fonts.load('40px "Rozha One"', 'Aastha'), document.fonts.load('600 40px Mukta', 'TIFFIN')])
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setSize(W * 2, H * 2, false)
  renderer.setClearColor(0, 0)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.35
  renderer.shadowMap.enabled = true
  const scene = new THREE.Scene()
  scene.environment = studio(renderer)
  const sun = new THREE.DirectionalLight(0xfff0dc, 1.6)
  sun.position.set(-4, 8, 5)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 6
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 })
  scene.add(sun)
  const { all, weight } = build()
  scene.add(all, weight)
  const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 50)
  cam.position.set(0.55, 5.0, 10.4)
  cam.lookAt(0.55, 1.2, 0)
  const out = Object.assign(document.createElement('canvas'), { width: W, height: H })
  const x = out.getContext('2d')
  x.imageSmoothingQuality = 'high'
  for (const [name, a, b] of [['cooker', true, false], ['cooker-weight', false, true]]) {
    all.visible = a
    weight.visible = b
    renderer.render(scene, cam)
    x.clearRect(0, 0, W, H)
    x.drawImage(renderer.domElement, 0, 0, W, H)
    const blob = await new Promise((r) => out.toBlob(r, 'image/webp', 0.9))
    const res = await fetch(`/__save?name=stills/${name}.webp`, { method: 'POST', body: blob })
    if (!res.ok) throw new Error(`could not save ${name}`)
  }
  const tip = new THREE.Vector3(-0.02, 2.2, 0).project(cam) // where the steam leaves, as fractions of the picture
  const base = new THREE.Vector3(0, 0, 0).project(cam)
  renderer.dispose()
  renderer.forceContextLoss()
  return [tip, base].map((v) => [(v.x + 1) / 2, (1 - v.y) / 2])
}
