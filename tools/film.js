// Dev-server helper: makes the film of the first screen in public/film. Run `npm run dev`, open
// http://localhost:5188/src/experience/cuts.js (a page that never reloads itself), then in the console:
//   const x = await import('/tools/film.js')
//   for (const c of ['d', 't', 'm']) { await x.render(c); await x.pack(c) }   // about 25 minutes
//   await x.stills()     // the still images for visitors who prefer reduced motion
// The full-quality frames stay in render/check and can be deleted afterwards.
import { Vector3 } from 'three'
import { Engine } from '/src/experience/engine.js'
import { CUTS, GROUP } from '/src/experience/cuts.js'

let engine
function start(w, h) {
  if (!engine) {
    engine = new Engine(document.createElement('canvas'))
    engine.build()
  }
  engine.size(w, h)
  return engine
}

async function put(name, body) {
  const res = await fetch(`/__save?name=${name}`, { method: 'POST', body })
  if (!res.ok) throw new Error(`could not save ${name}`)
}
const picture = (canvas, name, type, quality) => new Promise((r) => canvas.toBlob(r, type, quality)).then((b) => put(name, b))

/** Step 1: renders frames `from` to `to` of a cut into render/check, almost without loss. */
export async function render(cut, from = 0, to = CUTS[cut].n, onFrame = () => {}) {
  const { w, h, n } = CUTS[cut], e = start(w, h)
  for (let i = from; i < to; i++) {
    await picture(e.still(i / (n - 1)), `check/${cut}-${i}.webp`, 'image/webp', 0.96)
    onFrame(i)
  }
}

/** Encodes a list of [number, picture] as one or more groups; returns the pieces in order. */
export async function encode(cut, pictures, quantizer = 24, codec = 'avc1.640033') {
  const { w, h } = CUTS[cut], out = []
  let failed
  const enc = new VideoEncoder({
    output: (c) => { const b = new Uint8Array(c.byteLength); c.copyTo(b); out.push(b) },
    error: (e) => { failed = e },
  })
  const kind = codec.startsWith('avc') ? 'avc' : 'vp9'
  enc.configure({ codec, width: w, height: h, framerate: 30, bitrateMode: 'quantizer', latencyMode: 'realtime', ...(kind === 'avc' && { avc: { format: 'annexb' } }) })
  for (const [i, pic] of pictures) {
    const f = new VideoFrame(pic, { timestamp: i * 33333 })
    enc.encode(f, { keyFrame: i % GROUP === 0, [kind]: { quantizer } })
    f.close()
    while (enc.encodeQueueSize > 4 && !failed) await new Promise((r) => setTimeout(r, 5))
  }
  await enc.flush()
  enc.close()
  if (failed) throw failed
  return out
}

export const master = async (cut, i) => createImageBitmap(await (await fetch(`/render/check/${cut}-${i}.webp`)).blob())

/** Step 2: packs the rendered frames into video pieces, plus every fifth frame as a picture for older browsers. */
export async function pack(cut, quantizer = 24) {
  const { w, h, n } = CUTS[cut], e = start(w, h), v = new Vector3(), spots = {}, sizes = []
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d')
  for (let g = 0; g * GROUP < n; g++) {
    const list = await Promise.all(Array.from({ length: Math.min(GROUP, n - g * GROUP) }, async (_, k) => [g * GROUP + k, await master(cut, g * GROUP + k)]))
    const parts = await encode(cut, list, quantizer)
    if (parts.length !== list.length) throw new Error(`group ${g}: ${parts.length} pieces`)
    sizes.push(parts.map((b) => b.length))
    await put(`film/${cut}-${g}.bin`, new Blob(parts))
    for (const [i, pic] of list) {
      if (i % 5 === 0) x.drawImage(pic, 0, 0), await picture(c, `film/${cut}-${i}.webp`, 'image/webp', 0.72)
      pic.close()
    }
  }
  // Where the four dish names go while the boxes hang open.
  for (let i = 0; i < n; i++) {
    const p = i / (n - 1)
    if (p < 0.505 || p > 0.62) continue
    e.still(p, 1)
    spots[i] = [0, 1, 2, 3].flatMap((k) => e.project(e.stage.anchor(k, v)).map((q) => +q.toFixed(4)))
  }
  await put(`film/${cut}.json`, JSON.stringify({ codec: 'avc1.640033', w, h, sizes, spots }))
}

export async function stills() {
  for (const [w, h, tag] of [[1920, 960, ''], [1080, 2160, '-mobile']]) {
    const e = start(w, h)
    for (const [name, p] of [['poster', 0], ['reveal', 0.57], ['final', 1]]) await picture(e.still(p, 48), `stills/${name}${tag}.webp`, 'image/webp', 0.84)
  }
}
