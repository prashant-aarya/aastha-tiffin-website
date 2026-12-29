import * as THREE from 'three'
import { buildEnvironment } from './scene/env.js'
import { kitchenBackdrop, radialShadow, steelTextures, woodTextures } from './scene/textures.js'
import { FillSurface, H, RIM, RIN, buildContainer, buildFrame, buildLid, meanLevel, steelMaterials } from './scene/tiffin.js'
import { PLATE_Y, bowlRadius, buildBowl, buildPlate, ceramicMaterial } from './scene/tableware.js'
import {
  Pour, ROTI_T, VEG, buildRotis, buildVegMeshes, chilliGeometry, dalBumps, dalMaterial, grainGeometry, grainMesh, gravyMaterial,
  leafGeometry, pile, riceMaterials, seedGeometry,
} from './scene/food.js'
import { Garnish, SpiceOrbit } from './scene/garnish.js'
import { Steam } from './scene/steam.js'
import { DIR, LAYOUTS, PLATE_SCALE, SPOT, T, cameraTrack, containerTracks, lidTrack, plateTrack, rotiPath } from './story.js'
import { DEG, clamp, fbm, lerp, rng, seg, smooth, smoother, sstep } from './util.js'
import { discGrid } from './scene/geo.js'

const V = () => new THREE.Vector3()
const Q = () => new THREE.Quaternion()
const ONE = new THREE.Vector3(1, 1, 1)
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0)
const N_ROTI = 9
const MOUND = { r: 0.72, h: 0.46 }
// h: fill height, repose: angle (deg) the food holds before it starts to flow
const FILL = { dal: { h: 0.47, repose: 0 }, sabzi: { h: 0.3, repose: 36 }, rice: { h: 0.53, repose: 33 } }

const _m = new THREE.Matrix4()
const _v = V()
const _w = V()
const _to = V()
const _scale = V()
const _q = Q()
const _q2 = Q()
const _axis = V()

/** Builds the set and poses it: `update(p)` is a pure function of scroll. */
export class Stage {
  constructor(renderer, quality) {
    this.renderer = renderer
    this.q = quality
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x7a4a1c) // beyond the edge of the kitchen picture: more of its wall
    this.camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.5, 80)
    this.cam = new Array(8).fill(0)
    this.intro = 1 // 0-1, played once when the page opens
    this.buf = { box: [], lid: [], plate: [], vol: [] }
    this._bp = V()
    this._bq = Q()
  }

  /** Generator: each yield is a loading step, so the page never freezes. */
  *build() {
    const { scene, q } = this
    this.envRT = buildEnvironment(this.renderer)
    scene.environment = this.envRT.texture
    scene.environmentIntensity = 0.19
    yield 'studio'

    this.key = new THREE.DirectionalLight(0xffdcae, 3.0)
    this.keyPos = new THREE.Vector3(-6.5, 10.5, -4.2)
    this.key.castShadow = true
    this.key.shadow.mapSize.set(q.shadow, q.shadow)
    Object.assign(this.key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 32 })
    this.key.shadow.bias = -0.0006
    this.key.shadow.normalBias = 0.012
    this.key.shadow.radius = 5
    scene.add(this.key, this.key.target)
    this.dome = new THREE.DirectionalLight(0xfff0dc, 1.5)
    this.dome.target = this.key.target
    this.dome.castShadow = true
    this.dome.shadow.mapSize.set(2048, 2048)
    Object.assign(this.dome.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 34 })
    this.dome.shadow.bias = -0.0008
    this.dome.shadow.normalBias = 0.02
    scene.add(this.dome)
    const fill = new THREE.DirectionalLight(0xffe8cc, 0.4)
    fill.position.set(5, 6, 9)
    scene.add(fill)

    const wood = woodTextures()
    for (const t of Object.values(wood)) {
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping
      t.repeat.set(4, 2.6)
    }
    const table = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 22).rotateX(-Math.PI / 2),
      new THREE.MeshPhysicalMaterial({ ...wood, bumpScale: 2.2, roughness: 0.52, clearcoat: 0.28, clearcoatRoughness: 0.38, envMapIntensity: 0.75 }),
    )
    table.position.z = 4
    table.receiveShadow = true
    scene.add(table)
    yield 'table'

    this.backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 23),
      new THREE.MeshBasicMaterial({ map: kitchenBackdrop(), color: new THREE.Color(1.15, 1.08, 1) }),
    )
    this.backdrop.position.set(0, 3.4, -13)
    scene.add(this.backdrop)
    yield 'kitchen'

    this.buildProps()

    // --- tiffin
    const steel = steelMaterials(steelTextures())
    for (const m of Object.values(steel)) m.envMap = this.envRT.texture
    this.frame = buildFrame(steel)
    this.lid = buildLid(steel)
    const glow = [[0.72, 0.5, 0.28], [0.95, 0.56, 0.08], [0.72, 0.36, 0.1], [0.9, 0.85, 0.74]]
    const top = [0.44, 0.42, 0.42, 0.5]
    this.containers = glow.map((g, i) => buildContainer(steel, g, top[i]))
    this.fills = this.containers.map((c) => {
      const f = new THREE.Group()
      c.add(f)
      return f
    })
    scene.add(this.frame, this.lid, ...this.containers)
    yield 'tiffin'

    // --- tableware
    const cer = ceramicMaterial()
    this.setting = new THREE.Group()
    this.plate = buildPlate(cer)
    this.plate.scale.set(PLATE_SCALE, 1, PLATE_SCALE)
    this.bowls = {}
    this.setting.add(this.plate)
    for (const k of ['dal', 'sabzi']) {
      const b = buildBowl(cer)
      b.position.set(SPOT[k][0], PLATE_Y, SPOT[k][1])
      this.setting.add(b)
      this.bowls[k] = b
    }
    scene.add(this.setting)
    yield 'thali'

    // --- roti
    this.rotis = buildRotis(N_ROTI)
    const r = rng(21)
    this.rotis.forEach((m, i) => {
      const serve = i - (N_ROTI - 3)
      m.userData = {
        x: (r() - 0.5) * 0.07, z: (r() - 0.5) * 0.07, y: 0.085 + i * (ROTI_T + 0.002), a: r() * 6.28,
        serve: serve < 0 ? -1 : 2 - serve, // top one leaves first
      }
      if (serve >= 0) return scene.add(m)
      m.position.set(m.userData.x, m.userData.y, m.userData.z)
      m.rotation.y = m.userData.a
      this.fills[0].add(m)
    })
    yield 'roti'

    // --- dal
    const dm = dalMaterial()
    this.dalFill = new FillSurface(RIN, dm, dalBumps)
    this.fills[1].add(this.dalFill.mesh)
    this.dalBowl = new FillSurface(0.5, dm, (x, z) => dalBumps(x * 0.7 + 0.1, z * 0.7) * 0.8, 24, 64)
    this.bowls.dal.add(this.dalBowl.mesh)
    this.pour = new Pour(dm)
    scene.add(this.pour.mesh)
    this.buildTadka()
    yield 'dal'

    // --- mixed vegetables
    const gravy = gravyMaterial()
    this.sabziFill = new FillSurface(RIN, gravy, (x, z) => (fbm(x * 6, z * 6, 3) - 0.5) * 0.06, 14, 48)
    this.fills[2].add(this.sabziFill.mesh)
    const all = pile(q.veg, () => RIN - 0.02, () => FILL.sabzi.h - 0.09, 4)
    all.sort((a, b) => b.y - a.y)
    const nServe = Math.round(q.veg * 0.5)
    this.vegServed = all.slice(0, nServe)
    this.vegHeap = pile(nServe, (y) => bowlRadius(Math.min(y, 0.44)) * (y > 0.46 ? 0.86 : 1), (x, z) => 0.1 + (x * x + z * z) * 0.5, 13)
    this.vegMeshes = buildVegMeshes(q.veg)
    this.vegLeft = this.vegMeshes.map((m) => {
      const c = new THREE.InstancedMesh(m.geometry, m.material, m.instanceMatrix.count)
      c.castShadow = c.receiveShadow = true
      c.count = 0
      this.fills[2].add(c)
      scene.add(m)
      return c
    })
    const col = new THREE.Color()
    const put = (mesh, o) => {
      const i = mesh.count++
      const v = VEG[o.t]
      mesh.setMatrixAt(i, _m.compose(_v.set(o.x, o.y, o.z), o.q, ONE))
      mesh.setColorAt(i, col.setHex(v.colors[o.c % v.colors.length]))
      return i
    }
    all.slice(nServe).forEach((o) => put(this.vegLeft[o.t], o))
    this.vegServed.forEach((o) => (o.id = put(this.vegMeshes[o.t], o)))
    this.sabziBase = new FillSurface(0.4, gravy, (x, z) => (fbm(x * 5 + 9, z * 5, 3) - 0.5) * 0.05, 12, 40)
    this.bowls.sabzi.add(this.sabziBase.mesh)
    yield 'sabzi'

    // --- rice
    const rm = riceMaterials()
    this.riceFill = new FillSurface(RIN, rm.base, (x, z) => (fbm(x * 4, z * 4, 3) - 0.5) * 0.09, 20, 60)
    this.fills[3].add(this.riceFill.mesh)
    const gg = grainGeometry()
    this.riceTop = grainMesh(gg, rm.grain, q.rice[0], 5)
    this.fills[3].add(this.riceTop)
    this.riceTopData = Array.from({ length: q.rice[0] }, () => {
      const a = r() * 6.283
      const d = Math.sqrt(r()) * 0.925
      const x = Math.cos(a) * d
      const z = Math.sin(a) * d
      return {
        x, z, dy: r() * 0.03 - 0.002 + (fbm((x / RIN) * 4, (z / RIN) * 4, 3) - 0.5) * 0.09,
        q: Q().setFromEuler(new THREE.Euler((r() - 0.5) * 1.1, r() * 6.283, 0, 'YXZ')),
      }
    })
    this.riceServed = grainMesh(gg, rm.grain, q.rice[1], 6)
    scene.add(this.riceServed)

    const dome = discGrid(22, 64)
    const dp = dome.attributes.position
    this.domeY = (x, z) => {
      const d = Math.min(1, Math.hypot(x, z) / MOUND.r)
      return MOUND.h * Math.pow(1 - d * d, 0.72) * (0.86 + 0.3 * fbm(x * 3.4 + 4, z * 3.4, 3))
    }
    for (let i = 0; i < dp.count; i++) {
      const x = dp.getX(i) * MOUND.r
      const z = dp.getZ(i) * MOUND.r
      dp.setXYZ(i, x, this.domeY(x, z) - 0.012, z)
    }
    dome.computeVertexNormals()
    this.mound = new THREE.Mesh(dome, rm.base)
    this.mound.castShadow = this.mound.receiveShadow = true
    this.mound.position.set(SPOT.rice[0], PLATE_Y, SPOT.rice[1])
    this.setting.add(this.mound)
    yield 'rice'

    this.garnish = new Garnish(this.setting, { spot: SPOT, domeY: this.domeY, steel: steel.plain })
    this.spices = new SpiceOrbit(scene)
    yield 'garnish'

    // --- soft contact shadows
    const blobTex = radialShadow()
    const blob = (rad, opacity, parent, x = 0, y = 0.004, z = 0) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(rad * 2, rad * 2).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ map: blobTex, color: 0x120601, opacity, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
      )
      m.position.set(x, y, z)
      m.renderOrder = 1
      parent.add(m)
      return m
    }
    const py = PLATE_Y + 0.004
    blob(1.62, 0.85, scene)
    blob(2.92, 0.7, this.setting)
    blob(0.42, 0.5, this.setting, SPOT.achar[0], py, SPOT.achar[1])
    blob(0.72, 0.5, this.setting, SPOT.dal[0], py, SPOT.dal[1])
    blob(0.72, 0.5, this.setting, SPOT.sabzi[0], py, SPOT.sabzi[1])
    this.riceBlob = blob(0.95, 0, this.setting, SPOT.rice[0], py, SPOT.rice[1])
    this.rotiBlob = blob(1.12, 0, this.setting, SPOT.roti[1][0], py, SPOT.roti[1][1])
    this.boxBlob = blob(1.5, 0, scene)
    this.lidBlob = blob(1.45, 0, scene)

    // --- steam
    const S = (w, h, s, c) => {
      const o = new Steam(w, h, s, c)
      scene.add(o.mesh)
      return o
    }
    this.steamHero = [S(3.4, 6.5, 0.13, 0xffd9a4), S(3.2, 6, 0.71, 0xffd9a4)]
    this.steamHero[0].mesh.position.set(-2.3, 0.6, -2.4)
    this.steamHero[1].mesh.position.set(2.5, 0.4, -2.6)
    this.steamBox = [0.21, 0.37, 0.55, 0.83].map((s, i) => [S(1.6, 2.3, s), S(1.3, 1.8, s + 0.4 + i * 0.03)])
    this.steamDish = {
      roti: [S(1.3, 1.1, 0.91)],
      dal: [S(1.25, 2.5, 0.17), S(1.0, 1.8, 0.47)],
      sabzi: [S(1.25, 2.4, 0.67), S(1.0, 1.7, 0.31)],
      rice: [S(1.1, 1.15, 0.59), S(0.9, 0.9, 0.07)],
    }
    yield 'steam'
  }

  /** Brass spice bowls at the back of the counter, softly out of focus. */
  buildProps() {
    const brass = new THREE.MeshStandardMaterial({ color: 0xd79a3c, metalness: 1, roughness: 0.27, envMap: this.envRT.texture, envMapIntensity: 0.8 })
    const g = new THREE.LatheGeometry(
      [[0, 0.02], [0.3, 0.02], [0.34, 0], [0.36, 0.05], [0.62, 0.2], [0.74, 0.44], [0.72, 0.66], [0.78, 0.72], [0.75, 0.73], [0.68, 0.66], [0.69, 0.45], [0.5, 0.2], [0, 0.12]].map((p) => new THREE.Vector2(...p)),
      64,
    )
    for (const [x, z, s, spice] of [[-4.7, -5.6, 1.1, 0xd98a06], [-6.7, -5.2, 0.95, 0xa8210a], [4.6, -5.7, 1.15, 0xb06a28], [6.6, -5.1, 1.0, 0xd98a06]]) {
      const bowl = new THREE.Mesh(g, brass)
      bowl.position.set(x, 0, z)
      bowl.scale.setScalar(s)
      const heap = new THREE.Mesh(new THREE.SphereGeometry(0.68, 32, 12, 0, 6.3, 0, 1.2).scale(1, 0.34, 1), new THREE.MeshStandardMaterial({ color: spice, roughness: 1 }))
      heap.position.y = 0.5
      bowl.add(heap)
      bowl.castShadow = heap.receiveShadow = true
      this.scene.add(bowl)
    }
  }

  /** Cumin, coriander and red chilli: float on the dal and travel with the pour. */
  buildTadka() {
    const r = rng(33)
    const defs = [
      { geo: seedGeometry(), mat: new THREE.MeshStandardMaterial({ color: 0x3a1c0a, roughness: 0.5 }), n: 46, serve: 17, lift: 0.006, core: 0.34 },
      { geo: leafGeometry(), mat: new THREE.MeshStandardMaterial({ color: 0x3f7a1b, roughness: 0.5, side: THREE.DoubleSide }), n: 20, serve: 8, lift: 0.012, core: 0.34 },
      { geo: chilliGeometry(), mat: new THREE.MeshPhysicalMaterial({ color: 0x8c1206, roughness: 0.3, clearcoat: 0.8 }), n: 4, serve: 1, lift: 0.012, core: 0.12 },
    ]
    this.tadka = defs.map((d) => {
      const mesh = new THREE.InstancedMesh(d.geo, d.mat, d.n)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.frustumCulled = false
      this.scene.add(mesh)
      const items = Array.from({ length: d.n }, (_, i) => {
        const a = r() * 6.283
        const k = d.n === 4 ? 0.4 : Math.pow(r(), 0.6) * 0.8
        const b = r() * 6.283
        const l = Math.sqrt(r()) * d.core
        return {
          x: Math.cos(a) * k, z: Math.sin(a) * k, serve: i < d.serve, u: r(), lift: d.lift, src: V(),
          q: Q().setFromEuler(new THREE.Euler((r() - 0.5) * 0.3, r() * 6.283, (r() - 0.5) * 0.3)),
          dst: V().set(Math.cos(b) * l, 0, Math.sin(b) * l), s: 0.85 + r() * 0.5,
        }
      })
      return { mesh, items }
    })
  }

  // ------------------------------------------------------------ choreography
  setLayout(name) {
    if (this.layoutName === name) return
    this.layoutName = name
    const L = (this.L = LAYOUTS[name])
    this.tracks = { box: containerTracks(L), lid: lidTrack(L), plate: plateTrack(L), cam: cameraTrack(L) }
    this.key.target.position.set(...(name === 'mobile' ? [0, 2.3, 1.6] : [-0.8, 2.2, 0.8]))
    this.ricePhase = -1

    const r = rng(99)
    // Find when each dish actually reaches the lip of its tilting compartment.
    this.flow = {}
    ;['dal', 'sabzi', 'rice'].forEach((k, i) => {
      let a = T[k].peak
      for (let p = T[k].over - 0.02; p < T[k].peak; p += 0.0005) {
        if (this.volume(k, i + 1, p) < FILL[k].h - 1e-4) {
          a = p
          break
        }
      }
      this.flow[k] = [a, T[k].peak + 0.001, this.volume(k, i + 1, T[k].peak)]
    })

    // Fixes where a piece leaves the lip: local lip point and world position then.
    const launch = (o, k, box) => {
      const [dx, dz] = DIR[k]
      const s = (r() - 0.5) * 2 * o.spread
      const c = Math.sqrt(1 - s * s)
      o.lip = V().set(dx * c + dz * s, H + 0.03, dz * c - dx * s)
      this.boxPose(box, o.rel + o.sl)
      o.from = o.lip.clone().applyQuaternion(this._bq).add(this._bp)
    }
    const axis = () => V().set(r() - 0.5, r() - 0.5, r() - 0.5).normalize()

    // Vegetables: whatever lies nearest the lip goes first; the bowl fills
    // bottom-up; and a pea that leaves the tiffin is the pea that lands.
    const key = (o) => o.z + o.y * 0.6
    const order = [...this.vegServed].sort((a, b) => key(b) - key(a))
    const pool = [...this.vegHeap].sort((a, b) => a.y - b.y)
    order.forEach((o, k) => {
      const j = Math.max(0, pool.findIndex((d) => d.t === o.t))
      o.dst = pool.splice(j, 1)[0]
      o.src = V().set(o.x, o.y, o.z)
      o.rel = lerp(T.sabzi.start + 0.012, T.sabzi.peak + 0.002, k / order.length) + (r() - 0.5) * 0.003
      o.sl = 0.007
      o.fl = 0.0085 + r() * 0.002
      o.spread = 0.3
      launch(o, 'sabzi', 2)
      o.to = V().set(o.dst.x + SPOT.sabzi[0] + L.plate[0], o.dst.y + PLATE_Y, o.dst.z + SPOT.sabzi[1] + L.plate[1])
      o.axis = axis()
      o.spin = r() > 0.5 ? 1 : -1
    })

    const fd = this.flow.dal
    for (const { items } of this.tadka)
      for (const o of items) {
        if (!o.serve) continue
        o.rel = lerp(fd[0] + 0.002, fd[1] - 0.012, o.u)
        o.sl = 0.006
        o.fl = 0.008
        o.spread = 0.06
        launch(o, 'dal', 1)
      }

    const fr = this.flow.rice
    const n = this.riceServed.count
    this.riceSpan = [fr[0] + 0.011, fr[1] + 0.009]
    this.grains = Array.from({ length: n }, (_, i) => {
      const a = r() * 6.283
      const stray = i > n - n * 0.02
      const d = stray ? MOUND.r * (1 + r() * 0.14) : Math.sqrt(r()) * MOUND.r
      const x = Math.cos(a) * d
      const z = Math.sin(a) * d
      const e = 0.03
      const nx = stray ? 0 : (this.domeY(x - e, z) - this.domeY(x + e, z)) / (2 * e)
      const nz = stray ? 0 : (this.domeY(x, z - e) - this.domeY(x, z + e)) / (2 * e)
      const normal = V().set(clamp(nx, -1.6, 1.6), 1, clamp(nz, -1.6, 1.6)).normalize()
      const qd = Q().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal)
      qd.multiply(_q.setFromEuler(new THREE.Euler(stray ? 0 : (r() - 0.5) * 0.9, r() * 6.283, 0, 'YXZ')))
      const o = {
        off: V().set(x, stray ? 0.014 : this.domeY(x, z) + r() * 0.034 - 0.006, z),
        qd, spread: 0.42, axis: axis(), src: V(), sx: (r() - 0.5) * 0.7, sz: r() * 0.6,
        rel: lerp(fr[0], fr[1] - 0.004, (i + r()) / n), sl: 0.004, fl: 0.007 + r() * 0.0016,
      }
      launch(o, 'rice', 3)
      const g = this.moundScale(o.rel + o.sl + o.fl)
      o.to = o.off.clone().multiplyScalar(g).add(_v.set(SPOT.rice[0] + L.plate[0], PLATE_Y, SPOT.rice[1] + L.plate[1]))
      return o
    })
  }

  moundScale(p) {
    return Math.cbrt(clamp((p - this.riceSpan[0]) / (this.riceSpan[1] - this.riceSpan[0])))
  }

  boxPose(i, p) {
    const k = this.tracks.box[i](p, this.buf.box)
    const d = [DIR.dal, DIR.dal, DIR.sabzi, DIR.rice][i]
    this._bp.set(k[0], k[1], k[2])
    this._bq.setFromAxisAngle(_axis.set(d[1], 0, -d[0]), k[3] * DEG)
    return k[3]
  }

  /** Mean fill height left at p. Only ever decreases, and depends on p alone. */
  volume(k, i, p) {
    const f = FILL[k]
    if (p < T[k].over - 0.02) return f.h
    const deg = this.tracks.box[i](Math.min(p, T[k].peak), this.buf.vol)[3]
    const s = Math.tan(Math.max(0, deg - f.repose) * DEG)
    const level = RIM - RIN * s
    return level >= f.h ? f.h : Math.min(f.h, meanLevel(level, s))
  }

  /** Centre level that holds volume `vol` when the surface slopes by `slope`. */
  solve(vol, slope) {
    if (slope < 1e-4) return vol
    let a = -0.8
    let b = 1.2
    for (let i = 0; i < 18; i++) {
      const m = (a + b) / 2
      if (meanLevel(m, slope) < vol) a = m
      else b = m
    }
    return (a + b) / 2
  }

  /** Puts a served piece's position in _v. Returns 0 in the tiffin .. 1 landed. */
  fly(o, p, i, to = o.to) {
    if (p <= o.rel + o.sl) {
      _v.lerpVectors(o.src, o.lip, smooth(seg(p, o.rel, o.rel + o.sl))).applyMatrix4(this.containers[i].matrixWorld)
      return 0
    }
    const s = seg(p, o.rel + o.sl, o.rel + o.sl + o.fl)
    _v.lerpVectors(o.from, to, s)
    _v.y = o.from.y + (o.from.y - to.y) * (0.12 * s - 1.12 * s * s) // tips over the lip, then gravity
    return s
  }

  update(p) {
    this.p = p

    // tiffin -----------------------------------------------------------
    this.frame.userData.release(seg(p, ...T.latch))
    const l = this.tracks.lid(p, this.buf.lid)
    this.lid.position.set(l[0], l[1], l[2])
    this.lid.rotation.set(l[3] * DEG, 0, l[3] * -0.4 * DEG)
    this.lidBlob.position.set(l[0], 0.005, l[2])
    this.lidBlob.material.opacity = 0.8 * sstep(1.2, 0.05, l[1])
    const tilt = []
    for (let i = 0; i < 4; i++) {
      const c = this.containers[i]
      tilt[i] = this.boxPose(i, p) * DEG
      c.position.copy(this._bp)
      c.quaternion.copy(this._bq)
      c.updateMatrixWorld()
      this.fills[i].visible = i ? p > 0.3 : p > 0.2
    }
    const b0 = this.containers[0].position
    this.boxBlob.position.set(b0.x, 0.005, b0.z)
    this.boxBlob.material.opacity = p > 0.6 ? 0.85 * sstep(1.3, 0, b0.y) : 0

    const pl = this.tracks.plate(p, this.buf.plate)
    this.setting.position.set(pl[0], 0, pl[1])
    this.setting.visible = p > 0.575

    this.updateRoti(p)
    this.updateDal(p, tilt[1])
    this.updateSabzi(p, tilt[2])
    this.updateRice(p, tilt[3])
    this.updateSteam(p)
    this.garnish.update(p, this.layoutName === 'mobile' ? 9.5 : 7)
    this.spices.update(p, this.intro)

    const c = this.tracks.cam(p, this.cam)
    const aspect = this.camera.aspect
    const dist = c[3] * (this.layoutName === 'mobile' ? clamp(0.5 / aspect, 0.74, 1.25) : Math.max(1, 1.72 / aspect))
    const az = c[4] * DEG
    const el = c[5] * DEG
    this.focus = dist
    this.camera.position.set(c[0] + Math.sin(az) * Math.cos(el) * dist, c[1] + Math.sin(el) * dist, c[2] + Math.cos(az) * Math.cos(el) * dist)
    this.camera.lookAt(c[0], c[1], c[2])
    this.backdrop.position.x = this.camera.position.x * 0.35 + c[0] * 0.4 // gentle parallax
  }

  updateRoti(p) {
    const box = this.containers[0]
    for (const m of this.rotis) {
      const u = m.userData
      if (u.serve < 0) continue
      const s = smoother(seg(p, ...T.roti[u.serve]))
      m.visible = p > 0.2
      const d = SPOT.roti[u.serve]
      const from = _v.set(u.x, u.y, u.z).applyMatrix4(box.matrixWorld)
      const to = _w.set(this.L.plate[0] + d[0], PLATE_Y + 0.05 + u.serve * 0.046, this.L.plate[1] + d[1])
      rotiPath(s, from, to, m.position)
      const air = Math.sin(Math.PI * s)
      m.rotation.set(air * 0.32 - s * 0.025, lerp(u.a, d[2] + u.a, s), air * 0.2 - s * 0.045, 'XZY')
      m.material.userData.bend.value = air * 0.3
    }
    this.rotiBlob.material.opacity = 0.6 * sstep(0.64, 0.665, p)
  }

  updateDal(p, tilt) {
    const f = this.flow.dal
    const slope = Math.tan(tilt)
    const [dx, dz] = DIR.dal
    this.dalFill.set(this.solve(this.volume('dal', 1, p), slope), slope, dx, dz)

    const fall = 0.008
    const done = clamp((FILL.dal.h - this.volume('dal', 1, p - fall)) / (FILL.dal.h - f[2]))
    const level = lerp(0.062, 0.385, Math.pow(done, 0.7))
    const splash = seg(p, f[0] + fall, f[0] + fall + 0.004) * seg(p, f[1] + fall + 0.012, f[1] + fall)
    this.dalBowl.set(level, 0, 0, 1, bowlRadius(level) + 0.008, { k: 0.014 * splash, t: p * 2600, x: 0, z: 0 })
    this.dalBowl.mesh.visible = done > 0

    const box = this.containers[1]
    const from = _v.set(dx * 0.985, H - 0.005, dz * 0.985).applyMatrix4(box.matrixWorld)
    _to.set(this.L.plate[0] + SPOT.dal[0], PLATE_Y + level - 0.02, this.L.plate[1] + SPOT.dal[1])
    const a = Math.pow(seg(p, f[1], f[1] + fall), 0.8)
    const b = Math.pow(seg(p, f[0], f[0] + fall), 0.8)
    const rad = 0.088 * sstep(f[0], f[0] + 0.012, p) * lerp(1, 0.5, sstep(f[1] - 0.012, f[1], p)) + 0.012 * b
    this.pour.set(from, _to, dx, dz, a, b, rad, p * 60)

    for (const { mesh, items } of this.tadka) {
      mesh.visible = p > 0.3
      if (!mesh.visible) continue
      items.forEach((o, i) => {
        o.src.set(o.x, this.dalFill.height(o.x, o.z) + o.lift, o.z)
        if (o.serve && p > o.rel) {
          _w.copy(o.dst).multiplyScalar(0.55 + 0.45 * done).add(_to)
          _w.y = PLATE_Y + level + o.lift
          const s = this.fly(o, p, 1, _w)
          _q.copy(box.quaternion).slerp(_q2.identity(), s).multiply(o.q)
        } else {
          _v.copy(o.src).applyMatrix4(box.matrixWorld)
          _q.copy(box.quaternion).multiply(o.q)
        }
        mesh.setMatrixAt(i, _m.compose(_v, _q, _scale.setScalar(o.s)))
      })
      mesh.instanceMatrix.needsUpdate = true
    }
  }

  updateSabzi(p, tilt) {
    const visible = p > 0.3
    for (const m of this.vegMeshes) m.visible = visible
    if (!visible) return
    const slope = Math.tan(Math.max(0, tilt - 40 * DEG)) * 0.6
    this.sabziFill.set(FILL.sabzi.h - 0.05 - 0.025 * sstep(T.sabzi.start, T.sabzi.peak, p), slope, 0, 1)
    const box = this.containers[2]
    for (const o of this.vegServed) {
      const s = this.fly(o, p, 2)
      _q.copy(box.quaternion).multiply(o.q)
      if (s > 0) {
        _q.slerp(o.dst.q, smooth(s))
        if (s < 1) _q.premultiply(_q2.setFromAxisAngle(o.axis, o.spin * s * Math.PI * 2))
      }
      this.vegMeshes[o.t].setMatrixAt(o.id, _m.compose(_v, _q, ONE))
    }
    for (const m of this.vegMeshes) m.instanceMatrix.needsUpdate = true
    const f = sstep(T.sabzi.start + 0.02, T.sabzi.peak + 0.01, p)
    const level = lerp(0.062, 0.26, f)
    this.sabziBase.mesh.visible = f > 0
    this.sabziBase.set(level, 0, 0, 1, bowlRadius(level) * lerp(0.4, 1, Math.sqrt(f)))
  }

  updateRice(p, tilt) {
    const slope = Math.tan(Math.max(0, tilt - FILL.rice.repose * DEG))
    if (this.riceFill.set(this.solve(this.volume('rice', 3, p), slope) - 0.02, slope, 0, 1)) {
      this.riceTopData.forEach((o, i) => {
        _v.set(o.x, Math.min(this.riceFill.height(o.x, o.z) + o.dy + 0.02, H - 0.02 + Math.max(0, o.dy)), o.z)
        this.riceTop.setMatrixAt(i, _m.compose(_v, o.q, ONE))
      })
      this.riceTop.instanceMatrix.needsUpdate = true
    }

    const g = this.moundScale(p)
    this.mound.visible = g > 0.01
    this.mound.scale.setScalar(Math.max(g, 0.01))
    this.riceBlob.material.opacity = 0.5 * g
    this.riceBlob.scale.setScalar(Math.max(0.01, g))

    const phase = p < this.flow.rice[0] ? 0 : p > this.riceSpan[1] + 0.01 ? 2 : 1
    this.riceServed.visible = phase > 0
    if (phase !== 1 && this.ricePhase === phase) return
    this.ricePhase = phase
    if (!phase) return
    const box = this.containers[3]
    const cx = this.L.plate[0] + SPOT.rice[0]
    const cz = this.L.plate[1] + SPOT.rice[1]
    this.grains.forEach((o, i) => {
      if (p < o.rel) return this.riceServed.setMatrixAt(i, HIDE)
      if (p >= o.rel + o.sl + o.fl) {
        _v.copy(o.off).multiplyScalar(g)
        _v.x += cx
        _v.y += PLATE_Y
        _v.z += cz
        _q.copy(o.qd)
      } else {
        o.src.set(o.sx, this.riceFill.height(o.sx, o.sz) - 0.01, o.sz)
        const s = this.fly(o, p, 3)
        _q.copy(box.quaternion).multiply(o.qd)
        if (s > 0) _q.slerp(o.qd, s).premultiply(_q2.setFromAxisAngle(o.axis, s * Math.PI * 2))
      }
      this.riceServed.setMatrixAt(i, _m.compose(_v, _q, ONE))
    })
    this.riceServed.instanceMatrix.needsUpdate = true
  }

  updateSteam(p) {
    const t = p * 17
    const hero = 0.17 * sstep(0.34, 0.16, p)
    this.steamHero.forEach((s, i) => s.set(t * 0.55 + i, hero))
    const top = [0.42, 0.46, 0.5, 0.52]
    const amount = [0.3, 0.62, 0.52, 0.55]
    this.steamBox.forEach((pair, i) => {
      const c = this.containers[i].position
      const near = i === 0 ? sstep(0.23, 0.33, p) : sstep(0.38, 0.47, p)
      const k = near * lerp(1, 0.32, sstep(0.62, 0.7, p)) * amount[i]
      pair.forEach((s, j) => {
        s.mesh.position.set(c.x + (j ? 0.24 : -0.2), c.y + top[i], c.z + (j ? 0.18 : -0.1))
        s.set(t * (j ? 1.15 : 1), k * (j ? 0.75 : 1))
      })
    })
    const on = {
      roti: sstep(0.66, 0.7, p) * 0.14,
      dal: sstep(0.695, 0.74, p) * 0.72,
      sabzi: sstep(0.795, 0.84, p) * 0.6,
      rice: sstep(0.88, 0.925, p) * 0.3,
    }
    const y = { roti: 0.2, dal: 0.4, sabzi: 0.74, rice: 0.42 }
    for (const k in this.steamDish) {
      const [x, z] = k === 'roti' ? SPOT.roti[1] : SPOT[k]
      this.steamDish[k].forEach((s, j) => {
        s.mesh.position.set(this.L.plate[0] + x + (j ? 0.12 : -0.06), y[k], this.L.plate[1] + z + (j ? -0.05 : -0.22))
        s.set(t * (j ? 1.2 : 1), on[k] * (j ? 0.7 : 1))
      })
    }
  }

  /** World anchor for a dish caption, at the near side of its compartment. */
  anchor(i, out) {
    return out.copy(this.containers[i].position).add(_v.set(i === 2 && this.layoutName === 'desktop' ? 0.4 : 0, 0.02, 1.0))
  }
}
