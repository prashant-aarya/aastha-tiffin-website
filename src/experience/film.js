import { CUTS, GROUP } from './cuts.js'

const BASE = import.meta.env.BASE_URL
const GLIDE = 75 // ms: how closely the film follows the scroll; rounds off the steps of a mouse wheel

/**
 * Plays the rendered film (public/film) at any position, forwards and backwards. It always shows one whole, sharp frame.
 * Frames are stored as short pieces of video, GROUP frames each, unpacked by the video chip shortly before they are needed.
 * Browsers that cannot do that, and slow connections, get every fifth or tenth frame as a picture instead.
 */
export class Film {
  constructor(canvas, onFrame) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d', { alpha: false })
    this.onFrame = onFrame
    this.p = 0
    this.at = 0
    this.way = 1
  }

  /** Loads a cut. Resolves once the frame at the current position is on screen. */
  async open(cut, onProgress) {
    this.close()
    const run = (this.run = { data: [], asked: new Set(), pics: new Map(), stop: new AbortController() })
    this.cut = cut
    const { w, h, n } = CUTS[cut], net = navigator.connection
    run.n = n
    run.get = (name) => fetch(`${BASE}film/${cut}${name}`, { signal: run.stop.signal }).then((r) => {
      if (!r.ok) throw new Error(`film: ${r.status}`)
      return r
    })
    const info = (run.info = await run.get('.json').then((r) => r.json()))
    if (net?.saveData || /2g|3g/.test(net?.effectiveType)) run.step = 10
    else if (!(await playable(info))) run.step = 5
    if (this.run !== run) return
    this.at = this.p * (n - 1)
    const g = this.group(this.at)
    let done = 0
    await Promise.all([g, g + 1, g + 2].filter((i) => i * GROUP < n).map((i) => this.load(run, i).then(() => onProgress?.(++done / 3))))
    await this.unpack(run, g)
    if (this.run !== run) return
    this.canvas.width = w
    this.canvas.height = h
    this.n = n
    this.shown = undefined
    this.draw()
    this.want()
    for (let i = 0; i < 4; i++) this.lane(run)
  }

  close() {
    const { run } = this
    run?.stop.abort()
    run?.pics.forEach((b) => b.close())
    if (run?.decoder?.state === 'configured') run.decoder.close()
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.run = this.n = undefined
  }

  group(at) {
    return Math.floor(Math.round(at) / GROUP)
  }

  async load(run, g) {
    run.asked.add(g)
    if (run.step) {
      const list = []
      for (let i = g * GROUP; i < Math.min(run.n, (g + 1) * GROUP); i += run.step) list.push(run.get(`-${i}.webp`).then((r) => r.blob()).then((b) => [i, b]))
      run.data[g] = await Promise.all(list)
    } else run.data[g] = await run.get(`-${g}.bin`).then((r) => r.arrayBuffer())
  }

  /** Keeps fetching the missing piece that is nearest to where the visitor is, a little more eagerly ahead than behind. */
  async lane(run) {
    const last = Math.ceil(run.n / GROUP) - 1
    while (this.run === run) {
      const c = this.group(this.at)
      let best, cost = Infinity
      for (let g = 0; g <= last; g++) {
        const d = g < c ? (c - g) * 3 : g - c
        if (!run.asked.has(g) && d < cost) cost = d, best = g
      }
      if (best === undefined) return
      try {
        await this.load(run, best)
        this.want()
      } catch {
        if (run.stop.signal.aborted) return
        await new Promise((r) => setTimeout(r, 1500))
        run.asked.delete(best)
      }
    }
  }

  seek(p) {
    this.p = p
    if (!this.n) return this.onFrame(p)
    this.raf ||= requestAnimationFrame(this.tick)
  }

  tick = (now) => {
    this.raf = 0
    if (!this.n) return
    const to = this.p * (this.n - 1), left = to - this.at
    const dt = Math.min(50, now - (this.last || now - 16))
    if (Math.abs(left) > 0.01) this.way = Math.sign(left)
    // Far jumps (a menu link) go straight there.
    this.at = Math.abs(left) < 0.02 || Math.abs(left) > 90 ? to : this.at + left * (1 - Math.exp(-dt / GLIDE))
    this.draw()
    this.want()
    this.last = now
    if (this.at !== to) this.raf = requestAnimationFrame(this.tick)
    else this.last = 0
  }

  /** Whether frame i is too far ahead or behind to keep. */
  far(i) {
    const d = (i - this.at) * this.way
    return d < -9 || d > 23
  }

  /** Unpacks the pieces that are about to be needed, one at a time, and lets go of the far frames. */
  async want() {
    const { run } = this
    if (!this.n || run.working) return
    run.working = true
    try {
      for (let next; this.run === run && (next = this.next(run)) !== undefined;) {
        await this.unpack(run, next)
        if (this.run === run) this.raf ||= requestAnimationFrame(this.tick)
      }
    } catch (e) {
      if (this.run !== run) return
      if (run.step) return console.warn('film', e)
      // The video chip gave up: go on with the pictures.
      run.step = 5
      run.data = []
      run.asked.clear()
      for (let i = 0; i < 4; i++) this.lane(run)
    } finally {
      run.working = false
    }
  }

  next(run) {
    for (const [i, b] of run.pics) if (this.far(i)) b.close(), run.pics.delete(i)
    const step = run.step || 1, c = Math.round(this.at)
    for (const d of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, -1, -2, -3, -4]) {
      const i = c + d * this.way
      if (i < 0 || i >= run.n || i % step || run.pics.has(i)) continue
      const g = this.group(i)
      if (run.data[g]) return g
    }
  }

  async unpack(run, g) {
    const from = g * GROUP, keep = async (i, source) => {
      if (this.run !== run || run.pics.has(i) || (this.n && this.far(i))) return
      const b = await createImageBitmap(source)
      if (this.run === run && !run.pics.has(i)) run.pics.set(i, b)
      else b.close()
    }
    if (run.step) return Promise.all(run.data[g].map(([i, blob]) => keep(i, blob)))
    const sizes = run.info.sizes[g], jobs = []
    if (run.decoder?.state !== 'configured') {
      run.decoder = new VideoDecoder({ output: (f) => run.out(f), error: (e) => run.fail(e) })
      run.decoder.configure(setup(run.info))
    }
    // All frames come out by themselves. flush() would make the video chip start over each time (a stutter), so it is
    // only for decoders that hold frames back.
    const all = new Promise((done, fail) => {
      run.fail = fail
      run.out = (f) => {
        jobs.push(keep(f.timestamp, f).finally(() => f.close()))
        if (jobs.length === sizes.length) done()
      }
    })
    let at = 0
    for (let k = 0; k < sizes.length; k++) {
      // A few per screen refresh, so that the graphics chip never gets one big lump of work.
      if (k && k % 4 === 0 && this.shown !== undefined) await new Promise((r) => setTimeout(r, 12))
      if (this.run !== run) return
      run.decoder.decode(new EncodedVideoChunk({ type: k ? 'delta' : 'key', timestamp: from + k, data: new Uint8Array(run.data[g], at, sizes[k]) }))
      at += sizes[k]
    }
    const hurry = setTimeout(() => {
      run.holds = true
      run.decoder.flush().catch(run.fail)
    }, run.holds ? 0 : 400)
    try {
      await all
    } finally {
      clearTimeout(hurry)
    }
    await Promise.all(jobs)
  }

  draw() {
    const { pics } = this.run
    let best
    for (const i of pics.keys()) if (best === undefined || Math.abs(i - this.at) < Math.abs(best - this.at)) best = i
    if (best !== undefined && best !== this.shown) {
      this.ctx.drawImage(pics.get(best), 0, 0, this.canvas.width, this.canvas.height)
      this.shown = best
    }
    this.onFrame(this.at / (this.n - 1))
  }

  /** Where dish i is, 0-1 in the frame, while the boxes hang open. */
  spot(i) {
    const { spots } = this.run?.info || {}, a = spots?.[this.shown]
    return a && [a[i * 2], a[i * 2 + 1]]
  }
}

const setup = (info) => ({ codec: info.codec, codedWidth: info.w, codedHeight: info.h, hardwareAcceleration: 'prefer-hardware', optimizeForLatency: true })
async function playable(info) {
  try {
    return (await VideoDecoder.isConfigSupported(setup(info))).supported
  } catch {
    return false
  }
}
