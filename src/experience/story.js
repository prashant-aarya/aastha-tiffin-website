import { BASE, H, LID_Y } from './scene/tiffin.js'
import { lerp, seg, smooth, track } from './util.js'

// ---------------------------------------------------------------------------
// The storyboard. Every number on the left of a key is scroll progress (0-1).
//   0.00-0.15 hero · 0.15-0.30 lid · 0.30-0.45 separate · 0.45-0.60 reveal
//   0.60-0.80 food leaves the tiffin · 0.80-0.95 thali · 0.95-1.00 final shot
// ---------------------------------------------------------------------------
export const T = {
  latch: [0.155, 0.21],
  roti: [[0.6, 0.645], [0.614, 0.659], [0.628, 0.673]],
  dal: { over: 0.676, start: 0.682, peak: 0.722, done: 0.738 },
  sabzi: { over: 0.768, start: 0.773, peak: 0.81, done: 0.826 },
  rice: { over: 0.856, start: 0.861, peak: 0.902, done: 0.918 },
}

export const TILT = { dal: 30.5, sabzi: 58, rice: 62 }

const seat = (i) => BASE + (3 - i) * H // i = 0 (top) .. 3 (bottom)

/** Two genuinely different compositions: 16:9 landscape and tall portrait. */
export const LAYOUTS = {
  desktop: {
    plate: [-3.4, 1.25],
    plateFrom: [-10.5, 4.6],
    home: [0.55, -2.5, -2.0],
    dalVia: [[0.628, -1.15, 3.75, 0.1], [0.655, -2.6, 3.5, -0.75]],
    wait: { 2: [3.7, 3.3, 1.5], 3: [6.2, 2.9, 1.6] },
    cascade: [[-3.3, 4.0, 2.0], [-1.1, 3.62, 1.55], [1.1, 3.24, 1.55], [3.3, 2.86, 2.0]],
    column: [4.78, 3.42, 2.06, 0.7],
    lidRest: [2.95, 0.05, -1.35],
    rotiRest: [[0.688, -0.3, 3.4, 1.9], [0.715, 1.6, 1.7, 2.1], [0.742, 1.85, 0, 2.05]],
    // p, target xyz, distance, azimuth, elevation, screen shift x/y
    camera: [
      [0, 0, 2.0, 0, 11.2, -9, 7, 0.2, -0.01],
      [0.14, 0, 2.05, 0, 10.7, 5, 10, 0.2, -0.01],
      [0.23, 0, 2.55, 0, 11.0, 9, 19, 0.2, 0],
      [0.3, 0, 2.75, 0, 12.0, 7, 26, 0.2, 0],
      [0.44, 0, 3.4, 0, 15.4, -7, 18, 0.18, 0],
      [0.5, 0, 3.5, 0.8, 15.4, -4, 28, 0.17, 0],
      [0.57, 0, 3.45, 1.6, 14.6, 1, 38, 0.17, 0],
      [0.605, -0.4, 3.1, 1.5, 14.0, 2, 38, 0.17, 0],
      [0.665, -2.9, 1.4, 1.05, 11.6, -5, 36, 0.17, 0],
      [0.72, -3.4, 1.25, 0.8, 10.8, -12, 31, 0.17, 0],
      [0.79, -3.2, 1.25, 0.7, 10.6, 7, 31, 0.17, 0],
      [0.88, -3.05, 1.15, 1.1, 10.4, 13, 32, 0.17, 0],
      [0.955, -2.1, 0.95, 1.0, 13.0, 5, 32, 0.17, -0.03],
      [1, -2.1, 0.95, 1.0, 12.4, 2, 31, 0.17, -0.03],
    ],
  },
  mobile: {
    plate: [0, 4.15],
    plateFrom: [-6.5, 6.5],
    home: [0.4, 1.25, 1.15],
    dalVia: [[0.65, 0.2, 3.9, 0.5]],
    wait: { 2: [3.6, 2.9, 1.6], 3: [5.8, 2.6, 1.8] },
    cascade: [[-1.12, 6.15, 1.7], [1.12, 5.0, 1.7], [-1.12, 3.05, 1.9], [1.12, 1.9, 1.9]],
    column: [4.78, 3.42, 2.06, 0.7],
    lidRest: [1.7, 0.05, -2.5],
    rotiRest: [[0.7, -3.4, 5.4, 1.0], [0.95, -4.2, 5.4, 0.6], [0.975, 0, 4.7, 0], [0.992, 0, BASE + 3 * H, 0]],
    camera: [
      [0, 0, 2.35, 0, 15.6, -9, 8, 0, -0.005],
      [0.14, 0, 2.35, 0, 14.8, 5, 11, 0, -0.005],
      [0.23, 0, 2.7, 0, 13.0, 9, 20, 0, 0],
      [0.3, 0, 2.8, 0, 14.6, 7, 27, 0, -0.03],
      [0.44, 0, 3.3, 0, 18.6, -7, 18, 0, -0.06],
      [0.5, 0, 3.6, 0.8, 17.4, -4, 28, 0, 0],
      [0.57, 0, 3.75, 1.7, 18.8, 0, 36, 0, 0],
      [0.605, 0, 3.4, 1.9, 18.6, 0, 36, 0, 0],
      [0.665, 0, 1.6, 3.3, 17.0, -4, 39, 0, 0],
      [0.72, -0.1, 1.3, 3.3, 15.2, -9, 35, 0, 0],
      [0.79, 0.1, 1.3, 3.3, 15.2, 7, 35, 0, 0],
      [0.88, 0.12, 1.2, 3.5, 15.2, 9, 36, 0, 0],
      [0.955, 0, 1.3, 2.6, 19.4, 6, 31, 0, -0.07],
      [1, 0, 1.3, 2.6, 18.8, 3, 29, 0, -0.07],
    ],
  },
}

/** The plate is widened by this much to seat salad and achar. */
export const PLATE_SCALE = 1.15

// Dish positions on the plate, relative to its centre.
export const SPOT = {
  dal: [-0.98, -0.98],
  sabzi: [0.5, -1.2],
  achar: [1.44, -0.66],
  rice: [1.0, 0.5],
  roti: [[-1.16, 0.34, 0.0], [-1.04, 0.45, 1.9], [-0.92, 0.55, 4.1]],
}

export function lidTrack(L) {
  const [x, y, z] = L.lidRest
  return track([
    [0.205, 0, LID_Y, 0, 0],
    [0.25, 0, LID_Y + 0.38, 0, -3],
    [0.3, 0, LID_Y + 1.15, -0.1, -7],
    [0.44, 0, LID_Y + 2.72, -0.2, -8],
    [0.5, x * 0.55, LID_Y + 3.0, z - 0.6, -12],
    [0.57, x, y + 1.6, z, -6],
    [0.605, x, y, z, 0],
  ])
}

/** Position keys that hold the pouring lip over `spot` while tilting. */
function pourKeys(times, tiltPeak, lip, dir, r = 1.0) {
  const at = (p, deg) => {
    const a = (deg * Math.PI) / 180
    // lip in local space is (r along dir, H up); rotate it by the tilt
    const along = r * Math.cos(a) + H * Math.sin(a)
    const up = -r * Math.sin(a) + H * Math.cos(a)
    return [p, lip[0] - dir[0] * along, lip[1] - up, lip[2] - dir[1] * along, deg]
  }
  const { over, start, peak, done } = times
  const keys = [at(over, 6)]
  for (const f of [0.0, 0.33, 0.66, 1]) keys.push(at(start + (peak - start) * f, 12 + (tiltPeak - 12) * Math.sqrt(f * 0.999 + 0.001)))
  keys.push(at(done, 5))
  return keys
}

export const DIR = { dal: [0, 1], sabzi: [0, 1], rice: [0, 1] }

export function containerTracks(L) {
  const [px, pz] = L.plate
  const first = (i) => [
    [0.3 + (3 - i) * 0.006, 0, seat(i), 0, 0],
    [0.44, 0, L.column[i], 0, 0],
    [0.478, L.cascade[i][0] * 0.06, L.column[i], L.cascade[i][2], 0],
    [0.52, L.cascade[i][0] * 0.95, L.cascade[i][1] * 0.5 + L.column[i] * 0.5, L.cascade[i][2], 0],
    [0.56, ...L.cascade[i], 0],
  ]
  const lip = (s, y) => [px + SPOT[s][0], y, pz + SPOT[s][1]]
  // Back into the open side of the frame, so the next box can come in overhead.
  const home = (p, y, d) => [
    [p + 0.013, d[1] * L.home[0], y + 0.75, L.home[1], 0],
    [p + 0.028, 0, y + 0.03, L.home[2], 0],
    [p + 0.045, 0, y, 0, 0],
  ]
  const roti = track([...first(0), [0.6, ...L.cascade[0], 0], [0.66, L.cascade[0][0], L.cascade[0][1] - 0.1, L.cascade[0][2], 0], ...L.rotiRest.map((k) => [...k, 0])])
  const mk = (i, s, y, level) => {
    const l = lip(s, y)
    const keys = pourKeys(T[s], TILT[s], l, DIR[s])
    const wait = L.wait[i]
    const pre = wait
      ? [[0.6, ...L.cascade[i], 0], [0.66, ...wait, 0], [T[s].over - 0.044, ...wait, 0], [T[s].over - 0.012, lerp(wait[0], keys[0][1], 0.86), 4.5, lerp(wait[2], keys[0][3], 0.6), 2]]
      : [[0.605, ...L.cascade[i], 0], ...L.dalVia.map((k) => [...k, 0])]
    return track([...first(i), ...pre, ...keys, ...home(T[s].done, level, keys.at(-1))])
  }
  return [roti, mk(1, 'dal', 1.6, BASE), mk(2, 'sabzi', 1.7, BASE + H), mk(3, 'rice', 1.55, BASE + 2 * H)]
}

/** A roti rises clear of the rim, swings round the front of its box, then settles straight down. */
export function rotiPath(s, from, to, out) {
  const i = 1 - s
  const b0 = i * i * i
  const b1 = 3 * i * i * s
  const b2 = 3 * i * s * s
  const b3 = s * s * s
  const round = 2.25 * smooth(seg(s, 0.1, 0.36)) * (1 - smooth(seg(s, 0.62, 1)))
  out.x = from.x * (b0 + b1) + to.x * (b2 + b3) + round * 0.2
  out.y = from.y * b0 + (from.y + 3.1) * b1 + (to.y + 2.0) * b2 + to.y * b3
  out.z = from.z * (b0 + b1) + to.z * (b2 + b3) + round
  return out
}

export const plateTrack = (L) => track([[0.575, ...L.plateFrom], [0.632, ...L.plate]])
export const cameraTrack = (L) => track(L.camera)
