// Walks the whole timeline and reports steel passing through steel.
//   node tools/collisions.mjs
import { Quaternion, Vector3 } from 'three'
import { BASE, H, LID_Y } from '../src/experience/scene/tiffin.js'
import { DIR, LAYOUTS, SPOT, T, containerTracks, lidTrack, rotiPath } from '../src/experience/story.js'
import { seg, smoother } from '../src/experience/util.js'

const R = 1.028
const ring = Array.from({ length: 48 }, (_, i) => (i / 48) * Math.PI * 2)
const inside = (pt, box, r, y0, y1, slack = 0.02) => {
  const q = pt.clone().sub(box.p).applyQuaternion(box.q.clone().invert())
  return Math.hypot(q.x, q.z) < r - slack && q.y > y0 + slack && q.y < y1 - slack
}
for (const [name, L] of Object.entries(LAYOUTS)) {
  const tracks = containerTracks(L)
  const lid = lidTrack(L)
  const hits = {}
  const note = (k, p) => {
    hits[k] ??= [p, p]
    hits[k][1] = p
  }
  for (let p = 0.2; p <= 1; p += 0.001) {
    const box = tracks.map((t, i) => {
      const k = [...t(p)]
      const d = [DIR.dal, DIR.dal, DIR.sabzi, DIR.rice][i]
      return { p: new Vector3(k[0], k[1], k[2]), q: new Quaternion().setFromAxisAngle(new Vector3(d[1], 0, -d[0]), (k[3] * Math.PI) / 180) }
    })
    const shell = (b) => ring.flatMap((a) => [0, H / 2, H].map((y) => new Vector3(Math.cos(a) * R, y, Math.sin(a) * R).applyQuaternion(b.q).add(b.p)))
    const l = lid(p)
    const lb = { p: new Vector3(l[0], l[1], l[2]), q: new Quaternion() }
    box.forEach((a, i) => {
      const pts = shell(a)
      box.forEach((b, j) => i !== j && pts.some((v) => inside(v, b, R, 0, H)) && note(`box${i + 1} x box${j + 1}`, p))
      if (pts.some((v) => inside(v, lb, R, 0, 0.9, 0.05))) note(`box${i + 1} x lid`, p)
      if (pts.some((v) => v.y < 0)) note(`box${i + 1} x table`, p)
      for (const s of [-1, 1]) for (let y = 0.1; y < LID_Y - 0.12; y += 0.1) if (inside(new Vector3(s * 1.082, y, 0), a, R, 0, H)) note(`box${i + 1} x frame`, p)
      if (p > 0.632) for (const k of ['dal', 'sabzi']) if (pts.some((v) => Math.hypot(v.x - L.plate[0] - SPOT[k][0], v.z - L.plate[1] - SPOT[k][1]) < 0.62 && v.y < 0.57)) note(`box${i + 1} x ${k} bowl`, p)
    })
    T.roti.forEach(([a, b], k) => {
      const s = smoother(seg(p, a, b))
      if (s <= 0 || s >= 1) return
      const from = box[0].p.clone().add(new Vector3(0, 0.44, 0))
      const c = rotiPath(s, from, { x: L.plate[0] + SPOT.roti[k][0], y: 0.15, z: L.plate[1] + SPOT.roti[k][1] }, new Vector3())
      const pts = ring.map((t) => new Vector3(c.x + Math.cos(t) * 0.84, c.y, c.z + Math.sin(t) * 0.84))
      box.forEach((bx, j) => pts.some((v) => { const q = v.clone().sub(bx.p); const r = Math.hypot(q.x, q.z); return j ? r < R && q.y > 0 && q.y < H : r > 0.95 && r < R && q.y > 0 && q.y < H - 0.02 || (r < 0.95 && q.y > -0.02 && q.y < 0.05) }) && note(`roti${k + 1} x box${j + 1}`, p))
    })
  }
  console.log(name, Object.keys(hits).length ? Object.entries(hits).map(([k, v]) => `${k} @ ${v.map((x) => x.toFixed(3)).join('-')}`) : 'clear')
}
