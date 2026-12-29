import * as THREE from 'three'

/** Rounds the corners of a lathe profile. pts: [r, y, filletRadius?] */
export function profile(pts, steps = 5) {
  const out = []
  const v = (p) => new THREE.Vector2(p[0], p[1])
  pts.forEach((p, i) => {
    const f = p[2] || 0
    if (!f || i === 0 || i === pts.length - 1) return out.push(v(p))
    const c = v(p)
    const a = v(pts[i - 1]).sub(c)
    const b = v(pts[i + 1]).sub(c)
    const l = Math.min(f, a.length() * 0.49, b.length() * 0.49)
    a.setLength(l).add(c)
    b.setLength(l).add(c)
    for (let s = 0; s <= steps; s++) {
      const t = s / steps
      out.push(
        new THREE.Vector2(
          (1 - t) * (1 - t) * a.x + 2 * t * (1 - t) * c.x + t * t * b.x,
          (1 - t) * (1 - t) * a.y + 2 * t * (1 - t) * c.y + t * t * b.y,
        ),
      )
    }
  })
  return out
}

export const lathe = (pts, seg = 128, steps) => new THREE.LatheGeometry(profile(pts, steps), seg)

/** Paints vertex colours with fn(position, normal) -> [r, g, b]. */
export function tint(geo, fn) {
  const p = geo.attributes.position
  const n = geo.attributes.normal
  const c = new Float32Array(p.count * 3)
  const pv = new THREE.Vector3()
  const nv = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    c.set(fn(pv.fromBufferAttribute(p, i), nv.fromBufferAttribute(n, i)), i * 3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3))
  return geo
}

/** Flat polar grid of radius 1 in XZ, planar UVs, normals up. */
export function discGrid(rings, segs) {
  const pos = [0, 0, 0]
  const uv = [0.5, 0.5]
  const idx = []
  for (let i = 1; i <= rings; i++) {
    for (let j = 0; j < segs; j++) {
      const a = (j / segs) * Math.PI * 2
      const r = i / rings
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      pos.push(x, 0, z)
      uv.push(0.5 + x * 0.5, 0.5 + z * 0.5)
      const a1 = 1 + (i - 1) * segs + j
      const b1 = 1 + (i - 1) * segs + ((j + 1) % segs)
      if (i === 1) idx.push(0, b1, a1)
      else {
        const a0 = a1 - segs
        const b0 = b1 - segs
        idx.push(a0, b0, a1, b0, b1, a1)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
