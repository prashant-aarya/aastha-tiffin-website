/**
 * The film is rendered in three shapes: landscape, portrait tablet and phone. n = number of frames. They are stored in
 * groups of GROUP frames that can each be unpacked alone, so the film can jump anywhere and run backwards.
 */
export const CUTS = {
  d: { w: 2048, h: 1024, n: 480 },
  t: { w: 1024, h: 1360, n: 320 },
  m: { w: 864, h: 1728, n: 400 },
}
export const GROUP = 10
export const cutFor = (aspect) => (aspect > 0.85 ? 'd' : aspect > 0.6 ? 't' : 'm')
