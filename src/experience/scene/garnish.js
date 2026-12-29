import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { discGrid, lathe } from './geo.js'
import { chilliGeometry, leafGeometry, seedGeometry } from './food.js'
import { PLATE_Y } from './tableware.js'
import { clamp, fbm, lerp, rng, seg, smooth, sstep } from '../util.js'

const UP = new THREE.Vector3(0, 1, 0)
const euler = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'))
const hex = (c) => new THREE.Color(c)

function canvasTexture(size, draw) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  g.translate(size / 2, size / 2)
  g.scale(size / 2, size / 2)
  draw(g, rng(size))
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
const disc = (g, r, fill) => {
  g.fillStyle = fill
  g.beginPath()
  g.arc(0, 0, r, 0, 7)
  g.fill()
}
const radial = (g, stops) => {
  const f = g.createRadialGradient(0, 0, 0, 0, 0, 1)
  for (const [k, c] of stops) f.addColorStop(k, c)
  return f
}

const cucumberFace = () =>
  canvasTexture(256, (g, r) => {
    disc(g, 1.5, '#2f5a17')
    disc(g, 0.95, radial(g, [[0, '#dbe6b4'], [0.5, '#cbdc9a'], [0.62, '#dfeabd'], [0.9, '#c3d88c'], [1, '#86ad48']]))
    for (let i = 0; i < 27; i++) {
      const a = (i / 27) * 6.283 + r() * 0.1
      const d = 0.34 + (i % 3) * 0.09
      g.save()
      g.rotate(a)
      g.translate(d, 0)
      g.fillStyle = 'rgba(250,248,214,.95)'
      g.strokeStyle = 'rgba(140,160,80,.65)'
      g.lineWidth = 0.012
      g.beginPath()
      g.ellipse(0, 0, 0.07, 0.026, 0, 0, 7)
      g.fill()
      g.stroke()
      g.restore()
    }
  })

export const tomatoFace = () =>
  canvasTexture(256, (g, r) => {
    disc(g, 1.5, '#a81408')
    disc(g, 0.94, radial(g, [[0, '#ee9478'], [0.25, '#db4a30'], [0.8, '#cb2814'], [1, '#b41a0a']]))
    for (let i = 0; i < 5; i++) {
      g.save()
      g.rotate((i / 5) * 6.283)
      g.fillStyle = '#b5300f'
      g.beginPath()
      g.ellipse(0.52, 0, 0.25, 0.22, 0, 0, 7)
      g.fill()
      for (let k = 0; k < 9; k++) {
        g.fillStyle = '#ecc070'
        g.beginPath()
        g.ellipse(0.36 + r() * 0.32, (r() - 0.5) * 0.3, 0.036, 0.021, r() * 3, 0, 7)
        g.fill()
      }
      g.restore()
    }
  })

export const lemonFace = () =>
  canvasTexture(256, (g) => {
    disc(g, 1.5, '#d9ae12')
    disc(g, 0.93, '#f4ecc2')
    for (let i = 0; i < 9; i++) {
      g.save()
      g.rotate((i / 9) * 6.283)
      const f = g.createLinearGradient(0.1, 0, 0.85, 0)
      f.addColorStop(0, '#eedc72')
      f.addColorStop(1, '#dcb928')
      g.fillStyle = f
      g.beginPath()
      g.moveTo(0.1, 0)
      g.lineTo(0.78, -0.25)
      g.quadraticCurveTo(0.9, 0, 0.78, 0.25)
      g.closePath()
      g.fill()
      g.restore()
    }
  })

const wet = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.18, ...o })

function slice(face, skin, r, t) {
  const f = wet({ map: face })
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, t, 48), [wet({ color: skin }), f, f])
  return m
}

/** Salad, a steel katori of mango achar, and coriander: all children of the plate. */
export class Garnish {
  constructor(setting, { spot, domeY, steel }) {
    this.group = new THREE.Group()
    setting.add(this.group)
    this.salad = []
    const r = rng(71)
    const add = (mesh, x, y, z, q) => {
      mesh.traverse((o) => (o.castShadow = o.receiveShadow = true))
      this.group.add(mesh)
      const spin = new THREE.Vector3(r() - 0.5, (r() - 0.5) * 0.4, r() - 0.5).normalize()
      this.salad.push({ mesh, to: new THREE.Vector3(x, PLATE_Y + y, z), q, spin })
    }

    // Overlapping slices along the front of the plate, each leaning on the last.
    const cf = cucumberFace()
    for (let i = 0; i < 5; i++) {
      const x = -0.62 + i * 0.145
      add(slice(cf, 0x24480f, 0.2, 0.042), x, 0.062 + (i ? 0.012 : 0), 1.42 + 0.1 * Math.sin(i * 0.8), euler(0.05, r() * 6, 0).premultiply(euler(0, 0, i ? 0.25 : 0.12)))
    }
    const tf = tomatoFace()
    for (let i = 0; i < 4; i++) {
      const x = 0.68 - i * 0.16
      add(slice(tf, 0xa81408, 0.215, 0.046), x, 0.066 + (i ? 0.012 : 0), 1.4 + 0.08 * Math.sin(i + 0.6), euler(0, r() * 6, 0).premultiply(euler(0.04, 0, i ? -0.25 : -0.12)))
    }
    const onion = wet({ color: 0xead3da, roughness: 0.3 })
    const onionSkin = wet({ color: 0x9c3768, roughness: 0.3 })
    for (const [x, y, z, R, a, b] of [[0.03, 0.14, 1.47, 0.17, 0.1, 0.06], [-0.13, 0.155, 1.4, 0.125, -0.12, 0.16], [0.16, 0.16, 1.38, 0.105, 0.16, -0.12]]) {
      const g = new THREE.Group()
      g.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.017, 10, 56).rotateX(Math.PI / 2).scale(1, 1.5, 1), onion))
      g.add(new THREE.Mesh(new THREE.TorusGeometry(R + 0.012, 0.009, 8, 56).rotateX(Math.PI / 2).scale(1, 2.2, 1), onionSkin))
      add(g, x, y, z, euler(a, 0, b))
    }
    const lemon = new THREE.Group()
    lemon.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 36, 18, 0, 6.2832, Math.PI / 2, Math.PI / 2), wet({ color: 0xd2a60e })))
    const lf = new THREE.Mesh(new THREE.CircleGeometry(0.17, 40).rotateX(-Math.PI / 2), wet({ map: lemonFace() }))
    lemon.add(lf)
    add(lemon, 0.03, 0.155, 1.03, euler(0.42, 0.4, 0))
    const chilli = new THREE.Group()
    chilli.add(new THREE.Mesh(chilliGeometry().scale(1.75, 1.7, 1.5), wet({ color: 0x3c7a10, roughness: 0.24 })))
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.015, 0.09, 8).rotateZ(1.3), wet({ color: 0x4f7a26 }))
    stem.position.set(-0.26, 0.012, 0)
    chilli.add(stem)
    add(chilli, 0.02, 0.045, 1.69, euler(0, 0.12, 0))

    // Order in which they land, left to right with a little shuffle.
    this.salad.forEach((o, i) => (o.at = 0.916 + (i / this.salad.length) * 0.026))

    this.buildAchar(spot.achar, steel)

    // Coriander, sprinkled over the finished rice.
    const n = 44
    this.leaves = new THREE.InstancedMesh(leafGeometry(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, side: THREE.DoubleSide }), n)
    this.leaves.castShadow = this.leaves.receiveShadow = true
    this.leaves.frustumCulled = false
    this.group.add(this.leaves)
    const c = new THREE.Color()
    this.leaf = Array.from({ length: n }, (_, i) => {
      const a = r() * 6.283
      const d = Math.pow(r(), 0.7) * 0.52
      const x = Math.cos(a) * d
      const z = Math.sin(a) * d
      const e = 0.05
      const nrm = new THREE.Vector3(clamp((domeY(x - e, z) - domeY(x + e, z)) / (2 * e), -1, 1), 1, clamp((domeY(x, z - e) - domeY(x, z + e)) / (2 * e), -1, 1)).normalize()
      const q = new THREE.Quaternion().setFromUnitVectors(UP, nrm).multiply(euler((r() - 0.5) * 0.7, r() * 6.283, (r() - 0.5) * 0.7))
      this.leaves.setColorAt(i, c.setHex([0x2f7a12, 0x3f8f1a, 0x256410, 0x54a024][i % 4]))
      return {
        to: new THREE.Vector3(x + spot.rice[0], PLATE_Y + domeY(x, z) + 0.032, z + spot.rice[1]),
        q, s: 0.95 + r() * 0.85, at: 0.922 + r() * 0.026, ph: r() * 6.28, spin: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(),
      }
    })
  }

  buildAchar([x, z], steel) {
    const g = new THREE.Group()
    g.position.set(x, PLATE_Y, z)
    this.group.add(g)
    const katori = new THREE.Mesh(
      lathe([[0, 0.012], [0.2, 0.012, 0.01], [0.22, 0, 0.01], [0.25, 0.012, 0.03], [0.315, 0.2, 0.03], [0.335, 0.27, 0.01], [0.325, 0.28, 0.01], [0.305, 0.265, 0.01], [0.285, 0.19, 0.03], [0.21, 0.035, 0.04], [0, 0.03]], 96),
      steel,
    )
    const oil = discGrid(10, 40)
    const p = oil.attributes.position
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 0.285, 0.185 + (fbm(p.getX(i) * 4, p.getZ(i) * 4, 3) - 0.5) * 0.04, p.getZ(i) * 0.285)
    oil.computeVertexNormals()
    const masala = new THREE.Mesh(oil, wet({ color: 0x6a1802, roughness: 0.25, clearcoat: 1 }))
    const r = rng(17)
    const chunk = new RoundedBoxGeometry(0.115, 0.07, 0.085, 3, 0.024)
    const cp = chunk.attributes.position
    for (let i = 0; i < cp.count; i++) {
      const k = 1 + (fbm(cp.getX(i) * 22 + 3, cp.getY(i) * 22 + cp.getZ(i) * 18, 2) - 0.5) * 0.5
      cp.setXYZ(i, cp.getX(i) * k, cp.getY(i) * k, cp.getZ(i) * k)
    }
    chunk.computeVertexNormals()
    const n = 17
    const pieces = new THREE.InstancedMesh(chunk, wet({ color: 0xffffff, roughness: 0.22, clearcoat: 1 }), n)
    const m = new THREE.Matrix4()
    const one = new THREE.Vector3()
    for (let i = 0; i < n; i++) {
      const a = i * 2.4
      const d = Math.sqrt(i / n) * 0.215
      m.compose(new THREE.Vector3(Math.cos(a) * d, 0.235 - d * 0.16 + (i % 3) * 0.012, Math.sin(a) * d), euler(r() * 1.2 - 0.6, r() * 6, r() * 1.2 - 0.6), one.setScalar(0.85 + r() * 0.4))
      pieces.setMatrixAt(i, m)
      pieces.setColorAt(i, hex([0x8f3404, 0x7c1c03, 0xa04e08, 0x5a5a0c][i % 4]))
    }
    const seeds = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0095, 8, 6), wet({ color: 0x2b1206 }), 46)
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.283
      const d = Math.sqrt(r()) * 0.25
      seeds.setMatrixAt(i, m.compose(new THREE.Vector3(Math.cos(a) * d, 0.205 + r() * 0.075, Math.sin(a) * d), euler(0, 0, 0), one.setScalar(1)))
    }
    g.add(katori, masala, pieces, seeds)
    g.traverse((o) => (o.castShadow = o.receiveShadow = true))
  }

  /** Everything falls from above the frame and lands where it belongs. */
  update(p, height) {
    for (const o of this.salad) {
      const s = seg(p, o.at, o.at + 0.017)
      o.mesh.visible = s > 0
      if (!s) continue
      const bounce = s < 1 ? 0 : 0.05 * Math.sin(Math.PI * seg(p, o.at + 0.017, o.at + 0.022))
      o.mesh.position.copy(o.to)
      o.mesh.position.y += height * (1 - s * s) + bounce
      o.mesh.quaternion.setFromAxisAngle(o.spin, (1 - s) * 3.2).multiply(o.q)
    }
    this.leaves.visible = p > 0.922
    if (!this.leaves.visible) return
    this.leaf.forEach((o, i) => {
      const s = seg(p, o.at, o.at + 0.026)
      const k = 1 - s
      _v.copy(o.to)
      _v.x += Math.sin(s * 9 + o.ph) * 0.34 * k
      _v.z += Math.cos(s * 8 + o.ph) * 0.3 * k
      _v.y += height * (1 - s * (0.55 + 0.45 * s))
      _q.setFromAxisAngle(o.spin, k * 7).multiply(o.q)
      this.leaves.setMatrixAt(i, _m.compose(_v, _q, _s.setScalar(s > 0 ? o.s : 0)))
    })
    this.leaves.instanceMatrix.needsUpdate = true
  }
}

const _v = new THREE.Vector3()
const _s = new THREE.Vector3()
const _q = new THREE.Quaternion()
const _m = new THREE.Matrix4()

/** Whole spices circling the closed tiffin; scroll turns them and sends them off. */
export class SpiceOrbit {
  constructor(scene) {
    const r = rng(5)
    const std = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...extra })
    const defs = [
      [chilliGeometry(), wet({ color: 0xa31507, roughness: 0.25 }), 9, 1.5, 0.5],
      [leafGeometry(), std(0x3c861a, { side: THREE.DoubleSide }), 20, 2.2, 1.2],
      [seedGeometry(), std(0x8a5424), 34, 1.8, 0.8],
      [new THREE.IcosahedronGeometry(0.034, 2), std(0x2a1a12, { roughness: 0.8 }), 18, 0.9, 0.6],
      [new THREE.IcosahedronGeometry(0.011, 1), std(0xf0a010, { emissive: 0xd97a00, emissiveIntensity: 1.6 }), 110, 0.7, 1],
    ]
    this.sets = defs.map(([geo, mat, n, base, vary]) => {
      const mesh = new THREE.InstancedMesh(geo, mat, n)
      mesh.frustumCulled = false
      mesh.castShadow = n < 60
      scene.add(mesh)
      const items = Array.from({ length: n }, () => ({
        a: r() * 6.283, r: 1.5 + Math.pow(r(), 1.4) * 1.0, y: 0.35 + r() * 4.5, w: 0.75 + r() * 0.5,
        s: base + r() * vary, axis: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), t: r() * 6.283, late: r() * 0.35,
      }))
      return { mesh, items }
    })
  }

  update(p, intro) {
    const on = p < 0.32
    const away = sstep(0.17, 0.31, p)
    for (const { mesh, items } of this.sets) {
      mesh.visible = on && intro > 0
      if (!mesh.visible) continue
      items.forEach((o, i) => {
        const k = smooth(seg(intro, o.late, o.late + 0.65))
        const a = o.a + (p * 11 + (k - 1) * 2.6) * o.w
        const rad = lerp(o.r * lerp(0.72, 1, k), o.r + 2.6, away)
        _v.set(Math.cos(a) * rad, lerp(0.2, o.y, k) + p * 1.6 + Math.sin(a * 2 + o.t) * 0.14 + away * 1.2, Math.sin(a) * rad * 0.85)
        _q.setFromAxisAngle(o.axis, o.t + a * 1.7)
        mesh.setMatrixAt(i, _m.compose(_v, _q, _s.setScalar(o.s * k * (1 - away))))
      })
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}
