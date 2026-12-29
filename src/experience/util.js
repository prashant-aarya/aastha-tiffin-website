// Pure maths helpers. Everything here is deterministic so that a given scroll
// position always produces exactly the same picture, forwards or backwards.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const seg = (p, a, b) => clamp((p - a) / (b - a))
export const smooth = (t) => t * t * (3 - 2 * t)
export const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10)
export const sstep = (a, b, v) => smooth(seg(v, a, b))
export const DEG = Math.PI / 180

export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const hash = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export function noise2(x, y) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const u = smooth(x - xi)
  const v = smooth(y - yi)
  return lerp(
    lerp(hash(xi, yi), hash(xi + 1, yi), u),
    lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u),
    v,
  )
}

export function fbm(x, y, oct = 4) {
  let s = 0
  let a = 0.5
  let n = 0
  for (let i = 0; i < oct; i++) {
    s += a * noise2(x, y)
    n += a
    x = x * 2.03 + 17.1
    y = y * 2.03 + 9.7
    a *= 0.5
  }
  return s / n
}

/**
 * Keyframe track with monotone cubic (Fritsch-Carlson) interpolation: motion
 * flows through keys without stopping, never overshoots, and eases to rest at
 * turning points and at both ends.
 * keys: [[p, v0, v1, ...], ...]
 */
export function track(keys) {
  const n = keys.length
  const dim = keys[0].length - 1
  const tan = keys.map(() => new Float64Array(dim))
  for (let c = 0; c < dim; c++) {
    const d = []
    for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][c + 1] - keys[i][c + 1]) / (keys[i + 1][0] - keys[i][0]))
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) continue
      const h0 = keys[i][0] - keys[i - 1][0]
      const h1 = keys[i + 1][0] - keys[i][0]
      const w1 = 2 * h1 + h0
      const w2 = h1 + 2 * h0
      tan[i][c] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    }
  }
  const out = new Array(dim).fill(0)
  return (p, target = out) => {
    if (p <= keys[0][0]) {
      for (let c = 0; c < dim; c++) target[c] = keys[0][c + 1]
      return target
    }
    if (p >= keys[n - 1][0]) {
      for (let c = 0; c < dim; c++) target[c] = keys[n - 1][c + 1]
      return target
    }
    let i = 0
    while (p > keys[i + 1][0]) i++
    const h = keys[i + 1][0] - keys[i][0]
    const t = (p - keys[i][0]) / h
    const t2 = t * t
    const t3 = t2 * t
    for (let c = 0; c < dim; c++) {
      target[c] =
        (2 * t3 - 3 * t2 + 1) * keys[i][c + 1] +
        (t3 - 2 * t2 + t) * h * tan[i][c] +
        (-2 * t3 + 3 * t2) * keys[i + 1][c + 1] +
        (t3 - t2) * h * tan[i + 1][c]
    }
    return target
  }
}
