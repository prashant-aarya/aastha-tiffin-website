import { useEffect, useRef, useState } from 'react'
import { still } from './Delivery.jsx'
import { photo } from './data.js'

/*
 * The kitchen photo, cooking. Two layers (the room, and the arm with the ladle) are drawn by one
 * shader that stirs the ladle, bubbles the pots, and adds flames and steam. Positions are
 * fractions of the square photo, y down. The plain photo stays underneath as the fallback.
 */
const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D room, arm;
uniform float t;

float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = .5, s = 0.;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; }
  return s;
}
float oval(vec2 p, vec2 c, vec2 r) { vec2 d = (p - c) / r; return 1. - smoothstep(.8, 1.05, dot(d, d)); }

const vec2 GRIP = vec2(.412, .578);
float phase() { return t * 2.1 + .5 * sin(t * .7); }
vec2 hand() { float a = phase(); return vec2(.007 + .014 * sin(a), .006 * cos(a)); }
float tilt() { return -.13 - .2 * sin(phase() - .45); }

// How far a point of the arm layer has moved: the wrist most, the elbow not at all.
vec2 stir(vec2 q) {
  vec2 d = hand() * (1. - smoothstep(.43, .565, q.x));
  float k = tilt() * smoothstep(.572, .594, q.y);
  vec2 r = q - GRIP;
  return d + vec2(cos(k) * r.x - sin(k) * r.y, sin(k) * r.x + cos(k) * r.y) - r;
}

// Bubbles that swell and pop on a simmering surface.
float bubbles(vec2 p, vec2 size) {
  vec2 g = p / size, i = floor(g);
  float s = 0., h = hash(i), life = fract(t * (.5 + h * .7) + h * 9.);
  vec2 c = vec2(.3 + .4 * hash(i + 3.1 + floor(t * (.5 + h * .7) + h * 9.)), .5);
  float d = length(fract(g) - c), r = .28 * sqrt(life);
  s = smoothstep(.1, .0, abs(d - r)) * (1. - life) * .5 + smoothstep(.12, 0., length(fract(g) - c + vec2(.09, .12))) * (1. - life);
  return h > .35 ? s : 0.;
}

float plume(vec2 p, vec2 c, float w, float h) {
  float up = (c.y - p.y) / h;
  float x = p.x - c.x + up * .05 + .02 * sin(up * 5. - t * .9 + c.x * 30.) * up;
  float half_ = w * (.75 + up * .9);
  return smoothstep(-.02, .1, up) * pow(max(1. - up, 0.), .95) * smoothstep(half_, half_ * .1, abs(x));
}

vec3 flame(vec2 p, vec2 c, float w) {
  float u = (p.x - c.x) / w;
  float tall = .017 * (1. - u * u) * (.3 + .9 * noise(vec2(p.x * 170., t * 7.))) * (.45 + .55 * abs(sin(p.x * 520.)));
  float up = (c.y - p.y) / max(tall, .0005);
  float on = step(abs(u), 1.) * smoothstep(1., .35, up) * smoothstep(-.5, .1, up);
  return on * mix(vec3(.1, .38, 1.), vec3(.65, .85, 1.), smoothstep(.7, 0., up)) * .85
    + vec3(1., .42, .1) * .13 * exp(-dot((p - c) / vec2(w * 1.5, .022), (p - c) / vec2(w * 1.5, .022))) * (.7 + .6 * noise(vec2(t * 5., c.x * 40.)));
}

void main() {
  float zoom = 1.035 + .02 * sin(t * .23);
  vec2 p = (v - vec2(.45, .55)) / zoom + vec2(.45, .55);
  vec2 q = p;

  // Leaves by the window, and a small nod of the head.
  float leaf = smoothstep(.2, .12, p.x) * smoothstep(.5, .36, p.y) * smoothstep(.24, .32, p.y);
  q.x += leaf * .0045 * sin(t * 1.3 + p.y * 16. + p.x * 20.);
  vec2 f = (p - vec2(.69, .31)) / vec2(.1, .12);
  q += exp(-dot(f, f)) * vec2(.0016, .0022) * sin(phase() * .5);

  // Food in the kadhai is pushed along by the ladle and simmers.
  vec2 pot = vec2(.423, .672), ladle = vec2(.381, .668);
  vec2 push = stir(ladle);
  vec2 l = (p - ladle - push) / vec2(.05, .022);
  float curry = oval(p, pot, vec2(.103, .021));
  q -= curry * (push * .55 * exp(-dot(l, l)) + .0016 * vec2(sin(t * 3.1 + p.x * 90.), cos(t * 4.3 + p.x * 130. + p.y * 60.)));
  float dal = oval(p, vec2(.205, .664), vec2(.05, .0085)), back = oval(p, vec2(.272, .608), vec2(.046, .0065));
  q += (dal + back) * .0014 * vec2(sin(t * 3.7 + p.x * 160.), cos(t * 4.9 + p.x * 210.));
  vec3 col = texture2D(room, q).rgb;
  col += (curry * bubbles(p, vec2(.017, .0085)) * .5 + (dal + back) * bubbles(p + .37, vec2(.013, .006)) * .55) * vec3(1., .86, .55);

  // Shadow of the ladle, then the arm itself.
  col *= 1. - .3 * curry * exp(-dot(l, l) * 1.6);
  vec2 s = p;
  for (int i = 0; i < 5; i++) s = p - stir(s);
  vec2 a = (s - vec2(.34, .43)) / vec2(.28, .28);
  if (a.x > 0. && a.y > 0. && a.x < 1. && a.y < 1.) {
    vec4 c = texture2D(arm, a);
    float dip = smoothstep(.689, .674, s.y + .003 * sin(t * 5. + s.x * 200.)); // the bowl sits in the gravy
    col = mix(col, c.rgb, c.a * mix(.12, 1., s.y > .64 ? dip : 1.));
  }

  col += flame(p, vec2(.421, .749), .04) + flame(p, vec2(.21, .745), .036);

  // Drops jumping off the hot oil.
  for (int i = 0; i < 9; i++) {
    float n = float(i), rate = .9 + .5 * hash(vec2(n, 1.)), k = t * rate + n * .37, life = fract(k), seed = floor(k);
    vec2 r = vec2(hash(vec2(n, seed)), hash(vec2(seed, n + 5.)));
    vec2 o = vec2(.345 + .15 * r.x + (r.y - .5) * .05 * life, .662 - (.05 + .06 * r.y) * 4. * life * (1. - life));
    col += vec3(1., .66, .22) * smoothstep(.0021, .0006, length(p - o)) * (1. - life) * step(.3, r.y);
  }

  // One field of smoke, let through above each pot.
  vec2 m = vec2(p.x * 9., p.y * 6. + t * .55);
  m += 1.3 * vec2(fbm(m * .8 + t * .12), fbm(m * .8 + 9.));
  float smoke = smoothstep(.27, .66, fbm(m));
  float steam = plume(p, vec2(.43, .665), .1, .4) * 1.25 + plume(p, vec2(.205, .66), .062, .4) * 1.35 + plume(p, vec2(.272, .604), .05, .32);
  steam = clamp(smoke * steam, 0., .72);
  col = mix(col, vec3(1., .965, .9), steam);

  // Morning light from the window.
  float ray = smoothstep(.75, 0., p.x + p.y * .35) * (.55 + .45 * noise(vec2((p.x - p.y * .7) * 9., t * .25)));
  col += vec3(1., .78, .45) * ray * .1;
  gl_FragColor = vec4(col, 1.);
}`

const VERT = 'attribute vec2 a; varying vec2 v; void main() { v = vec2(a.x, -a.y) * .5 + .5; gl_Position = vec4(a, 0, 1); }'

/** A picture that is already unpacked, off the main thread, so that handing it to the graphics chip is quick. */
const load = async (src) => createImageBitmap(await (await fetch(src)).blob(), { premultiplyAlpha: 'none' })

async function build(gl, images) {
  const later = gl.getExtension('KHR_parallel_shader_compile')
  const prog = gl.createProgram()
  const shaders = []
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    gl.attachShader(prog, s)
    shaders.push(s)
  }
  gl.linkProgram(prog)
  // Asking for the result stops the page until the driver is done, so wait for it to say so first.
  while (later && !gl.isContextLost() && !gl.getProgramParameter(prog, later.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 30))
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(shaders.map((s) => gl.getShaderInfoLog(s)).join(' '))
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const at = gl.getAttribLocation(prog, 'a')
  gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  images.forEach((im, i) => {
    gl.activeTexture(gl.TEXTURE0 + i)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im)
    for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val)
    gl.uniform1i(gl.getUniformLocation(prog, i ? 'arm' : 'room'), i)
  })
  const time = gl.getUniformLocation(prog, 't')
  return (s) => {
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
    gl.uniform1f(time, s)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

export function Cooking() {
  const ref = useRef(null)
  const playing = useRef(true)
  const [live, setLive] = useState(false)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (still()) return
    const canvas = ref.current
    let draw, raf, last, gl
    let started = false
    let gone = false
    let clock = 0
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      if (last && now - last < 24) return // 30-40 frames a second is plenty here
      if (playing.current) {
        clock += Math.min((now - (last ?? now)) / 1000, 0.1)
        draw(clock)
      }
      last = now
    }
    const run = (on) => {
      cancelAnimationFrame(raf)
      last = undefined
      if (on && draw) raf = requestAnimationFrame(frame)
    }
    let seen = false
    const start = async () => {
      started = true
      try {
        const images = await Promise.all([load(photo('cook_room')), load(photo('cook_arm'))])
        if (gone) return
        canvas.width = canvas.height = Math.min(760, Math.round((canvas.clientWidth || 600) * Math.min(devicePixelRatio || 1, 1.75))) // steam and flames are soft anyway
        gl = canvas.getContext('webgl', { alpha: false, antialias: false })
        if (!gl) return
        const made = await build(gl, images)
        if (gone) return
        draw = made
        draw(0)
        setLive(true)
        run(seen)
      } catch (e) {
        console.warn('Cooking scene unavailable, showing the photo.', e)
      }
    }
    const io = new IntersectionObserver(([e]) => run((seen = e.isIntersecting)))
    const near = new IntersectionObserver(([e]) => e.isIntersecting && !started && start(), { rootMargin: '1800px' })
    io.observe(canvas)
    near.observe(canvas)
    const lost = () => {
      run(false)
      draw = null
      setLive(false)
    }
    canvas.addEventListener('webglcontextlost', lost)
    return () => {
      gone = true
      io.disconnect()
      near.disconnect()
      run(false)
      canvas.removeEventListener('webglcontextlost', lost)
    }
  }, [])

  const fit = 'absolute inset-0 h-full w-full object-cover'
  return (
    <>
      <img decoding="async" src={photo('about_story')} alt="A woman stirring a vegetable curry on the stove in a home kitchen" loading="lazy" width="1000" height="1000" className={fit} />
      <canvas ref={ref} aria-hidden="true" className={`${fit} transition-opacity duration-700 ${live ? '' : 'opacity-0'}`} />
      {live && (
        <button
          className="absolute right-4 bottom-4 grid h-11 w-11 place-items-center rounded-full bg-night/60 text-malai hover:bg-night/85"
          aria-label={paused ? 'Play the cooking scene' : 'Pause the cooking scene'}
          onClick={() => {
            playing.current = paused
            setPaused(!paused)
          }}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d={paused ? 'M8 5v14l11-7z' : 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z'} /></svg>
        </button>
      )}
    </>
  )
}
