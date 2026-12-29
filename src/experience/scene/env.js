import * as THREE from 'three'
import { DEG, clamp, lerp, sstep } from '../util.js'

// Soft-edged rectangle in (azimuth, elevation) degrees.
const box = (az, el, a0, a1, e0, e1, s = 5) =>
  sstep(a0 - s, a0 + s, az) * sstep(a1 + s, a1 - s, az) * sstep(e0 - s, e0 + s, el) * sstep(e1 + s, e1 - s, el)

/**
 * Photographic HDR light tent, matched to the reference product photo: tall
 * white softboxes either side and a black flag behind the camera, which is what
 * gives polished steel its bright edges and dark central stripe.
 * Azimuth 0 faces the camera.
 */
function studio(az, el, out) {
  let r, g, b
  const up = clamp(el / 90, -1, 1)
  if (up < 0) {
    // Pale bounce card under the set: keeps steel silver from high angles.
    const t = Math.pow(-up, 0.6)
    r = lerp(0.46, 0.3, t)
    g = lerp(0.41, 0.25, t)
    b = lerp(0.36, 0.2, t)
  } else {
    r = lerp(0.4, 0.62, up)
    g = lerp(0.37, 0.59, up)
    b = lerp(0.34, 0.55, up)
  }
  const add = (k, cr, cg, cb) => {
    r += k * cr
    g += k * cg
    b += k * cb
  }
  const flag = box(az, el, -32, 25, -66, 58, 3)
  r *= 1 - 0.9 * flag
  g *= 1 - 0.9 * flag
  b *= 1 - 0.9 * flag
  const low = lerp(0.42, 1, sstep(-50, 0, el)) // boxes fade towards the floor
  add(box(az, el, -132, -60, -72, 62, 3) * 4.4 * low, 1, 0.97, 0.92) // window side
  add(box(az, el, -52, -44, -70, 60, 1.5) * 1.5 * low, 1, 0.97, 0.93)
  add(box(az, el, 44, 90, -70, 58, 3) * 2.7 * low, 1, 0.94, 0.85) // warm fill
  add(box(az, el, 110, 122, -70, 66, 1.5) * 4.6 * low, 1, 0.95, 0.88) // rim strip
  add(sstep(60, 76, el) * 1.5, 1, 0.95, 0.88) // overhead silk
  add(box(az, el, 140, 180, 0, 40, 8) * 0.6, 1, 0.68, 0.36)
  // Below the horizon steel sees the wooden table: warm brown, with the lamps shining softly on it.
  const wood = 0.72 * sstep(-3, -16, el)
  const plank = 0.86 + 0.14 * Math.sin(1 / Math.tan(Math.max(3, -el) * DEG) * 5 * Math.cos(az * DEG))
  out[0] = lerp(r, (0.1 + r * 0.6) * plank, wood)
  out[1] = lerp(g, (0.052 + g * 0.4) * plank, wood)
  out[2] = lerp(b, (0.024 + b * 0.25) * plank, wood)
}

export function buildEnvironment(renderer) {
  const W = 1024
  const H = 512
  const data = new Uint16Array(W * H * 4)
  const half = THREE.DataUtils.toHalfFloat
  const c = [0, 0, 0]
  const one = half(1)
  const d = new THREE.Vector3()
  let k = 0
  for (let y = 0; y < H; y++) {
    const el = ((y + 0.5) / H - 0.5) * Math.PI
    for (let x = 0; x < W; x++, k += 4) {
      const a = ((x + 0.5) / W - 0.5) * Math.PI * 2 // three: u = atan(z, x)
      d.set(Math.cos(el) * Math.cos(a), Math.sin(el), Math.cos(el) * Math.sin(a))
      studio(Math.atan2(d.x, d.z) / DEG, el / DEG, c)
      data[k] = half(c[0])
      data[k + 1] = half(c[1])
      data[k + 2] = half(c[2])
      data[k + 3] = one
    }
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType)
  tex.mapping = THREE.EquirectangularReflectionMapping
  tex.magFilter = tex.minFilter = THREE.LinearFilter
  tex.needsUpdate = true
  const pmrem = new THREE.PMREMGenerator(renderer)
  const rt = pmrem.fromEquirectangular(tex)
  tex.dispose()
  pmrem.dispose()
  return rt
}
