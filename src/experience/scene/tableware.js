import * as THREE from 'three'
import { lathe, tint } from './geo.js'
import { clamp, sstep } from '../util.js'

export const BOWL_H = 0.5
export const PLATE_Y = 0.075 // eating surface height
const INNER = [[0, 0.055], [0.3, 0.06], [0.47, 0.14], [0.555, 0.28], [0.59, 0.47]]

export function bowlRadius(y) {
  for (let i = 1; i < INNER.length; i++) {
    if (y <= INNER[i][1]) {
      const [r0, y0] = INNER[i - 1]
      const [r1, y1] = INNER[i]
      return r0 + (r1 - r0) * clamp((y - y0) / (y1 - y0))
    }
  }
  return INNER.at(-1)[0]
}

export function ceramicMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: 0xe6dfd2, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.07, vertexColors: true,
  })
}

export function buildPlate(mat) {
  const g = lathe(
    [
      [0, 0.02], [1.2, 0.02, 0.02], [1.24, 0.0, 0.01], [1.34, 0.0, 0.02], [1.5, 0.035, 0.1], [2.1, 0.17, 0.1],
      [2.28, 0.235, 0.02], [2.3, 0.265, 0.02], [2.265, 0.275, 0.02], [2.02, 0.2, 0.12], [1.86, 0.085, 0.13], [1.6, PLATE_Y, 0.1], [0, PLATE_Y],
    ],
    192, 7,
  )
  tint(g, (p, n) => {
    const r = Math.hypot(p.x, p.z)
    const k = n.y < 0 ? 0.6 : 1 - 0.3 * sstep(1.6, 1.86, r) * sstep(2.12, 1.9, r)
    if (r > 2.262 && p.y > 0.22) return [0.62, 0.36, 0.13] // hand-painted ochre edge
    return [k, k * 0.985, k * 0.96]
  })
  const m = new THREE.Mesh(g, mat)
  m.castShadow = m.receiveShadow = true
  return m
}

export function buildBowl(mat) {
  const g = lathe(
    [
      [0, 0.01], [0.27, 0.01, 0.01], [0.29, 0, 0.01], [0.33, 0, 0.02], [0.35, 0.03, 0.03], [0.5, 0.09, 0.12], [0.6, 0.27, 0.12],
      [0.635, 0.47, 0.02], [0.63, BOWL_H, 0.02], [0.6, BOWL_H, 0.02], ...INNER.slice().reverse().map(([r, y]) => [r, y, 0.1]),
    ],
    112,
  )
  tint(g, (p) => {
    const r = Math.hypot(p.x, p.z)
    const inside = r <= bowlRadius(p.y) + 0.012 && p.y > 0.05
    const k = inside ? 0.62 + 0.38 * sstep(0.1, BOWL_H, p.y) : 0.55 + 0.45 * sstep(0, 0.2, p.y)
    return [k, k * 0.98, k * 0.95]
  })
  const m = new THREE.Mesh(g, mat)
  m.castShadow = m.receiveShadow = true
  return m
}
