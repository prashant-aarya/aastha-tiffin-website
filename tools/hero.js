// Dev-server helper: takes the first frame of the wide film apart, so that src/experience/play.js can move its pieces
// with the mouse. Open http://localhost:5188/src/experience/cuts.js, then in the console:
//   const x = await import('/tools/hero.js'); await x.hero()      // about a minute; run it again after a new film render
// Result in public/stills: hero-room.webp (no tiffin, no spices), hero-turn.bin (the tiffin turned step by step),
// hero-spices.webp (every spice, cut out), hero.json (where everything goes). Put together unmoved they give frame 0.
import * as THREE from 'three'
import { Engine } from '/src/experience/engine.js'
import { CUTS } from '/src/experience/cuts.js'

const STEP = 2, SIDE = 16 // degrees per picture, pictures to each side
const put = async (name, body) => { const r = await fetch(`/__save?name=stills/${name}`, { method: 'POST', body }); if (!r.ok) throw new Error(name) }
const blob = (c, q) => new Promise((r) => c.toBlob(r, 'image/webp', q))
const sheet = (w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); return [c, c.getContext('2d', { willReadFrequently: true })] }

export async function hero(samples = 40) {
  const { w, h } = CUTS.d, e = new Engine(document.createElement('canvas'))
  e.build()
  e.size(w, h)
  const { stage } = e, tiffin = [stage.frame, stage.lid, ...stage.containers], spices = stage.spices.sets
  stage.update(0)
  const lidY = stage.lid.rotation.y, white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false })
  const raw = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 u; void main(){ gl_FragColor = vec4(texture2D(t, u).rgb, 1.); }', uniforms: { t: { value: null } }, depthTest: false, toneMapped: false })
  const [, x] = sheet(w, h)
  const ghosts = new Set()
  const ghost = (list, on) => { for (const o of list) o.traverse((m) => { if (m.isMesh) for (const q of [m.material].flat()) { q.colorWrite = q.depthWrite = !on; on ? ghosts.add(q) : ghosts.delete(q) } }) }
  const shot = (n = samples) => {
    e.sample = 0
    for (let i = 0; i < n; i++) e.refine()
    e.present(e.rtAccum)
    x.drawImage(e.renderer.domElement, 0, 0)
    return x.getImageData(0, 0, w, h).data
  }
  /** Coverage 0-255 of the objects in `list` alone. */
  const cover = (list) => {
    const seen = stage.scene.children.map((o) => [o, o.visible]), { background } = stage.scene
    for (const [o] of seen) if (!o.isLight) o.visible = list.includes(o)
    stage.scene.background = new THREE.Color(0)
    stage.scene.overrideMaterial = white
    e.sample = 0
    for (let i = 0; i < samples; i++) e.refine()
    raw.uniforms.t.value = e.rtAccum.texture
    e.pass(raw, null)
    x.drawImage(e.renderer.domElement, 0, 0)
    for (const [o, v] of seen) o.visible = v
    stage.scene.background = background
    stage.scene.overrideMaterial = null
    return x.getImageData(0, 0, w, h).data
  }
  /** The colour that gives `full` again when laid over `back` with this coverage. */
  const cut = (full, back, mask, X, Y, W, H) => {
    const out = new ImageData(W, H)
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const s = ((Y + j) * w + X + i) * 4, d = (j * W + i) * 4, a = mask[s] / 255
      if (a < 0.012) continue
      for (let k = 0; k < 3; k++) out.data[d + k] = (full[s + k] - (1 - a) * back[s + k]) / a
      out.data[d + 3] = a * 255
    }
    return out
  }
  const bounds = (mask, X = 0, Y = 0, X1 = w, Y1 = h) => {
    let a = X1, b = Y1, c = -1, d = -1
    for (let j = Y; j < Y1; j++) for (let i = X; i < X1; i++) if (mask[(j * w + i) * 4] > 3) { a = Math.min(a, i); c = Math.max(c, i); b = Math.min(b, j); d = Math.max(d, j) }
    return c < 0 ? null : [a, b, c - a + 1, d - b + 1]
  }

  // 1. The room, with the shadows of what is not there.
  const flying = spices.map((s) => s.mesh)
  ghost([...tiffin, ...flying], true)
  const room = shot().slice()
  await put('hero-room.webp', await (async () => { const [c, y] = sheet(w, h); y.putImageData(new ImageData(new Uint8ClampedArray(room), w, h), 0, 0); return blob(c, 0.86) })())

  // 2. The tiffin, turned about its own axis.
  ghost(tiffin, false)
  const turn = (deg) => { const a = deg * Math.PI / 180; for (const o of tiffin) { o.rotation.y = a + (o === stage.lid ? lidY : 0); o.updateMatrixWorld(true) } }
  const views = []
  let box
  for (let i = -SIDE; i <= SIDE; i++) {
    turn(i * STEP)
    const mask = cover(tiffin).slice(), b = bounds(mask)
    views.push([shot().slice(), mask])
    box = box ? [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[0] + b[2]), Math.max(box[3], b[1] + b[3])] : [b[0], b[1], b[0] + b[2], b[1] + b[3]]
    await new Promise((r) => setTimeout(r))
  }
  turn(0)
  const [X, Y] = box, W = box[2] - X, H = box[3] - Y, blobs = []
  for (const [full, mask] of views) { const [c, y] = sheet(W, H); y.putImageData(cut(full, room, mask, X, Y, W, H), 0, 0); blobs.push(await blob(c, 0.88)) }
  await put('hero-turn.bin', new Blob(blobs))
  ghost(tiffin, true)

  // 3. The spices, in rounds of pieces that do not touch each other on screen.
  const v = new THREE.Vector3(), m = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0), all = []
  const place = () => spices.flatMap(({ mesh, items }) => items.map((_, i) => { mesh.getMatrixAt(i, m); v.setFromMatrixPosition(m); const z = v.z; return [...e.project(v), z] }))
  stage.update(0.01)
  const later = place()
  stage.update(0)
  const now = place()
  let k = 0
  spices.forEach(({ mesh, items }, set) => {
    mesh.geometry.computeBoundingSphere()
    items.forEach((o, i) => {
      const [px, py, z] = now[k], [qx, qy] = later[k++]
      mesh.getMatrixAt(i, m)
      const size = Math.ceil((mesh.geometry.boundingSphere.radius + mesh.geometry.boundingSphere.center.length()) * o.s * 200 + 6)
      const r = [Math.max(0, Math.floor(px * w - size)), Math.max(0, Math.floor(py * h - size)), Math.min(w, Math.ceil(px * w + size)), Math.min(h, Math.ceil(py * h + size))]
      if (r[2] - r[0] > 2 && r[3] - r[1] > 2) all.push({ mesh, set, i, m: m.clone(), z, r, x: px * w, y: py * h, dx: (qx - px) * w, dy: (qy - py) * h })
    })
  })
  const rounds = []
  for (const o of all) {
    const free = rounds.find((l) => l.every(({ r }) => r[0] >= o.r[2] || r[2] <= o.r[0] || r[1] >= o.r[3] || r[3] <= o.r[1]))
    free ? free.push(o) : rounds.push([o])
  }
  ghost(flying, false)
  const SW = 1024, [c, y] = sheet(SW, 1024), list = []
  let sx = 0, sy = 0, row = 0
  for (const round of rounds) {
    for (const o of all) o.mesh.setMatrixAt(o.i, round.includes(o) ? o.m : none)
    for (const f of flying) f.instanceMatrix.needsUpdate = true
    const mask = cover(flying).slice(), full = shot()
    for (const o of round) {
      const b = bounds(mask, ...o.r)
      if (!b) continue
      if (sx + b[2] + 2 > SW) { sx = 0; sy += row; row = 0 }
      y.putImageData(cut(full, room, mask, ...b), sx, sy)
      list.push([o.set, o.z, o.x, o.y, o.dx, o.dy, sx, sy, ...b].map((q) => +q.toFixed(2)))
      sx += b[2] + 2
      row = Math.max(row, b[3] + 2)
    }
    await new Promise((r) => setTimeout(r))
  }
  const [c2, y2] = sheet(SW, sy + row)
  y2.drawImage(c, 0, 0)
  await put('hero-spices.webp', await blob(c2, 0.92))
  const foot = e.project(v.set(0, 0, 0))
  const info = { step: STEP, side: SIDE, box: [X, Y, W, H], foot: [foot[0] * w, foot[1] * h], sizes: blobs.map((b) => b.size), spices: list.sort((a, b) => a[1] - b[1]) }
  await put('hero.json', JSON.stringify(info))
  e.renderer.dispose()
  return [info.box, info.foot, list.length, rounds.length, sy + row]
}
