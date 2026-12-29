import { Fragment, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { seg, smooth } from './util.js'
import { CUTS, cutFor } from './cuts.js'
import { Film } from './film.js'
import { Play } from './play.js'
import { jump } from '../site/Site.jsx'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })

const BASE = import.meta.env.BASE_URL
const DISHES = [
  ['रोटी', 'Fresh roti'],
  ['पीली दाल', 'Yellow dal'],
  ['मिक्स सब्ज़ी', 'Mixed vegetables'],
  ['चावल', 'Steamed rice'],
]

/** When the screen is narrower than the frame, crop more of the left: the tiffin lives on the right. */
const SIDE = 0.8

/** Scroll distance, in viewport heights, for the whole film. */
const LENGTH = 6.5

// Captions are a function of scroll too: [in-start, in-end, out-start, out-end]
const TIMING = {
  hero: [-1, -0.5, 0.09, 0.145],
  hint: [-1, -0.5, 0.015, 0.05],
  s0: [0.165, 0.2, 0.275, 0.305],
  s1: [0.32, 0.355, 0.455, 0.49],
  s2: [0.51, 0.54, 0.585, 0.61],
  s3: [0.62, 0.64, 0.662, 0.678],
  s4: [0.685, 0.705, 0.74, 0.758],
  s5: [0.77, 0.79, 0.828, 0.848],
  s6: [0.862, 0.882, 0.904, 0.918],
  s7: [0.922, 0.936, 0.954, 0.964],
  love: [0.966, 0.984, 2, 3],
  sign: [0.974, 0.995, 2, 3],
}

/** What the left side says while the right side cooks. */
const STORY = [
  ['ढक्कन खुला, खुशबू फैली', 'उसी दिन पका, गरमागरम पैक'],
  ['चार डिब्बे, एक पूरा खाना', 'रोटी, दाल, सब्ज़ी और चावल, सब अलग-अलग'],
  ['देखिए, अंदर क्या है', 'आज का ताज़ा खाना, चार डिब्बों में'],
  ['नरम, गरम रोटी', 'हर थाली में चार'],
  ['पीली दाल', 'जीरे और लाल मिर्च का तड़का'],
  ['मिक्स सब्ज़ी', 'मौसम की ताज़ी सब्ज़ियाँ'],
  ['खिले-खिले चावल', 'हर दाना अलग'],
  ['ऊपर से हरा धनिया', 'साथ में सलाद और आम का अचार'],
]

export default function TiffinExperience() {
  const [mode, setMode] = useState(() => {
    const asked = new URLSearchParams(location.search).get('mode') === 'stills' // preview the fallback
    return asked || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'stills' : 'film'
  })
  return mode === 'stills' ? <Stills /> : <Live onFail={() => setMode('stills')} />
}

function Live({ onFail }) {
  const root = useRef(null)
  const canvas = useRef(null)
  const live = useRef(null)
  const bar = useRef(null)
  const loader = useRef(null)
  const cues = useRef({})
  const labels = useRef([])
  const cue = (k) => (el) => {
    cues.current[k] = el
  }

  useEffect(() => {
    let off = false
    const el = canvas.current
    const cleanup = []

    const last = {}
    const captions = (p) => {
      for (const id in TIMING) {
        const node = cues.current[id]
        if (!node) continue
        const [a, b, c, d] = TIMING[id]
        const i = smooth(seg(p, a, b))
        const o = smooth(seg(p, c, d))
        const k = i * (1 - o)
        if (last[id] === k + i) continue
        last[id] = k + i
        node.style.opacity = k
        node.style.transform = `translate3d(0, ${(1 - i) * 26 - o * 34}px, 0)`
        node.style.visibility = k > 0.002 ? 'visible' : 'hidden'
      }
    }

    // The film owns its scroll length from the first paint, so nothing below it
    // jumps when the frames arrive; until then a still of the tiffin stands in.
    const state = { p: 0 }
    let box = { w: 1, h: 1, x: 0, y: 0 } // the frame as laid out on screen, like object-fit: cover
    let play
    const film = new Film(el, (p) => {
      captions(p)
      play?.scroll(p)
      labels.current.forEach((node, i) => {
        if (!node) return
        const at = film.spot(i)
        const k = at ? smooth(seg(p, 0.515 + i * 0.012, 0.545 + i * 0.012)) * (1 - smooth(seg(p, 0.592, 0.612))) : 0
        node.style.visibility = k > 0.002 ? 'visible' : 'hidden'
        if (k <= 0.002) return
        node.style.opacity = k
        node.style.transform = `translate3d(${box.x + at[0] * box.w}px, ${box.y + at[1] * box.h + 14 + (1 - k) * 12}px, 0) translateX(-50%)`
      })
    })
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: () => `+=${window.innerHeight * LENGTH}`,
        pin: true,
        invalidateOnRefresh: true,
        onUpdate: (st) => film.seek(state.p = st.progress),
      })
    })
    captions(0)

    const fit = () => {
      const w = el.clientWidth, h = el.clientHeight, cut = cutFor(w / h), c = CUTS[cut]
      const s = Math.max(w / c.w, h / c.h)
      box = { w: c.w * s, h: c.h * s, x: (w - c.w * s) * SIDE, y: (h - c.h * s) / 2 }
      return cut
    }
    const open = (cut) => film.open(cut, (k) => bar.current && (bar.current.style.transform = `scaleX(${Math.min(1, k)})`)).then(() => {
      if (!off && film.n) gsap.to(loader.current, { autoAlpha: 0, duration: 0.5, ease: 'power2.out' })
    }).catch((e) => {
      if (off || e.name === 'AbortError') return
      console.error(e)
      onFail()
    })
    open(fit())
    const ro = new ResizeObserver(() => {
      const cut = fit()
      if (cut !== film.cut) open(cut)
      else film.seek(state.p)
    })
    ro.observe(el)
    cleanup.push(() => ro.disconnect())

    // With a mouse, the first screen answers it. The moving tiffin fits the wide cut only; the letters move in all.
    const start = (e) => {
      if (e.pointerType !== 'mouse' || play) return
      play = new Play(live.current, [...root.current.querySelectorAll('.letters > span, .word')])
      root.current.classList.add('is-live')
      play.scroll(state.p)
      if (film.cut === 'd' && !navigator.connection?.saveData) play.load().catch((err) => console.warn('hero', err))
    }
    const move = (e) => {
      if (e.pointerType !== 'mouse' || !film.n || state.p > 0.02) return
      start(e)
      const r = root.current.getBoundingClientRect()
      play.move(e.clientX - r.left, e.clientY - r.top, box)
    }
    const leave = () => play?.leave()
    const press = (e) => !e.target.closest('a') && play?.press()
    const node = root.current
    node.addEventListener('pointermove', move, { passive: true })
    node.addEventListener('pointerleave', leave)
    node.addEventListener('click', press)
    cleanup.push(() => {
      node.removeEventListener('pointermove', move)
      node.removeEventListener('pointerleave', leave)
      node.removeEventListener('click', press)
      play?.close()
    })
    return () => {
      off = true
      cleanup.forEach((f) => f())
      ctx.revert()
      film.close()
    }
  }, [])

  const big = 'font-display text-[clamp(2rem,3.7vw,4.4rem)] leading-[1.2] text-balance'
  // The words stay on the left (top on phones); the tiffin lives on the right.
  const left = 'absolute left-[var(--gutter)] portrait:inset-x-5 portrait:w-auto portrait:text-center'
  const middle = 'top-1/2 -translate-y-1/2 portrait:top-[10svh] portrait:translate-y-0'
  return (
    <section ref={root} id="top" aria-label="Aastha Tiffin Service" className="relative h-lvh w-full overflow-hidden bg-night text-malai">
      <canvas ref={canvas} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: `${SIDE * 100}% 50%` }} aria-hidden="true" />
      <canvas ref={live} className="invisible absolute inset-0 h-full w-full object-cover" style={{ objectPosition: `${SIDE * 100}% 50%` }} aria-hidden="true" />
      <div ref={loader} className="absolute inset-0">
        <picture>
          <source media="(max-aspect-ratio: 85/100)" srcSet={`${BASE}stills/poster-mobile.webp`} />
          <img decoding="async" src={`${BASE}stills/poster.webp`} alt="" fetchPriority="high" className="h-full w-full object-cover" style={{ objectPosition: `${SIDE * 100}% 50%` }} />
        </picture>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-malai/15">
          <div ref={bar} className="h-full origin-left bg-haldi transition-transform duration-300" style={{ transform: 'scaleX(0)' }} />
        </div>
      </div>
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(rgb(28_15_7/.6),transparent_6rem),linear-gradient(90deg,rgb(28_15_7/.72),rgb(28_15_7/.3)_34%,transparent_52%)] portrait:bg-[linear-gradient(rgb(28_15_7/.72),transparent_36%,transparent_76%,rgb(28_15_7/.6))]" />

      <div className="pointer-events-none absolute inset-0">
        <div>
          <div ref={cue('hero')} className="cue absolute inset-0">
            <div className={`${left} ${middle} landscape:w-[min(38vw,36rem)]`}>
              <h1 aria-label="Aastha Tiffin Service" className="font-display text-[clamp(3rem,6.6vw,7.6rem)] leading-[1.04] portrait:text-[clamp(2.7rem,13.5vw,6rem)]">
                <Letters text="Aastha" from={0} className="text-haldi" />
                <br />
                <Letters text="Tiffin" from={6} />{' '}
                <br className="portrait:hidden" />
                <Letters text="Service" from={12} />
              </h1>
              <div aria-hidden="true" className="rule mt-5 h-[3px] w-28 bg-haldi portrait:hidden" />
              <div className="after mt-5 portrait:mt-3">
                <p className="font-display text-[clamp(1.35rem,2.1vw,2.3rem)] leading-snug"><Words text="घर जैसा स्वाद, हर दिन आपके साथ!" /></p>
                <p className="mt-2 max-w-[42vw] text-lg portrait:hidden"><Words text="Freshly Prepared. Hygienically Packed. Delivered with Love." /></p>
              </div>
              <div className="after pointer-events-auto mt-7 flex flex-wrap gap-3 portrait:hidden"><Actions /></div>
            </div>
            <div className="after pointer-events-auto absolute inset-x-5 bottom-[9svh] flex justify-center gap-3 landscape:hidden"><Actions /></div>
          </div>
        </div>
        <p ref={cue('hint')} className="cue absolute inset-x-0 bottom-[2.5svh] text-center text-sm">
          टिफ़िन खोलने के लिए नीचे स्क्रॉल करें
        </p>

        {STORY.map(([a, b], i) => (
          <div key={a} className={`${left} ${middle} landscape:w-[min(29vw,30rem)]`}>
            <div ref={cue(`s${i}`)} className="cue invisible">
              <p className={big}>{a}</p>
              <p className="mt-2 text-lg sm:text-xl">{b}</p>
            </div>
          </div>
        ))}

        {DISHES.map(([hi, en], i) => (
          <div
            key={en}
            ref={(node) => {
              labels.current[i] = node
            }}
            className="cue invisible absolute top-0 left-0 rounded-xl bg-night/65 px-3 py-1 text-center whitespace-nowrap"
          >
            <p className="font-display text-2xl leading-tight sm:text-[clamp(1.6rem,2.2vw,2.6rem)]">{hi}</p>
            <p className="text-sm sm:text-base">{en}</p>
          </div>
        ))}

        <div className={`cue ${left} ${middle} landscape:w-[min(29vw,30rem)]`}>
          <p ref={cue('love')} className={`invisible ${big}`}>
            हर निवाले में घर का प्यार ❤️
          </p>
          <div ref={cue('sign')} className="invisible mt-3">
            <p className="text-xl font-semibold text-haldi sm:text-2xl">Aastha Tiffin Service</p>
            <p className="mt-1 text-base sm:text-lg">स्वाद भी, सेहत भी, घर जैसा एहसास भी।</p>
            <div className="pointer-events-auto mt-6 flex flex-wrap gap-3 portrait:hidden"><Actions /></div>
          </div>
        </div>
      </div>
    </section>
  )
}

const Letters = ({ text, from, className = '' }) => (
  <span aria-hidden="true" className={`letters ${className}`}>
    {[...text].map((c, i) => (
      <span key={i} style={{ '--i': from + i }}>{c}</span>
    ))}
  </span>
)

const Words = ({ text }) => text.split(' ').map((w, i) => <Fragment key={i}>{i > 0 && ' '}<span className="word">{w}</span></Fragment>)

const Actions = () => (
  <>
    <a href="#order" onClick={jump} className="btn btn-haldi [text-shadow:none]">टिफ़िन ऑर्डर करें</a>
    <a href="#menu" onClick={jump} className="btn btn-line">मेनू देखें</a>
  </>
)

function Shot({ name, alt, eager, place = '', children }) {
  return (
    <figure className="relative h-svh overflow-hidden bg-night">
      <picture>
        <source media="(max-aspect-ratio: 85/100)" srcSet={`${BASE}stills/${name}-mobile.webp`} />
        <img decoding="async" src={`${BASE}stills/${name}.webp`} alt={alt} loading={eager ? 'eager' : 'lazy'} className="h-full w-full object-cover" />
      </picture>
      <div className="absolute inset-0 bg-[linear-gradient(rgb(28_15_7/.6),transparent_6rem),linear-gradient(90deg,rgb(28_15_7/.75),rgb(28_15_7/.35)_34%,transparent_52%)] portrait:bg-[linear-gradient(rgb(28_15_7/.72),transparent_36%)]" />
      {children && <figcaption className={`cue absolute inset-x-6 top-[10svh] text-center landscape:right-auto landscape:left-[var(--gutter)] landscape:text-left ${place}`}>{children}</figcaption>}
    </figure>
  )
}

/** The frames cannot be loaded, or the visitor prefers reduced motion: the same story in three stills. */
function Stills() {
  const big = 'font-display text-[clamp(2.1rem,3.9vw,4.6rem)] leading-tight text-balance'
  const side = 'landscape:top-[30%] landscape:w-[33vw]'
  return (
    <section id="top" aria-label="Aastha Tiffin Service" className="text-malai">
      <Shot eager name="poster" place={side} alt="Closed four-tier stainless-steel tiffin with a black handle">
        <h1 className="font-display text-[clamp(2.8rem,6vw,7rem)] leading-[1.04]">Aastha Tiffin Service</h1>
        <p className="mt-3 text-xl">घर जैसा स्वाद, हर दिन आपके साथ!</p>
        <div className="mt-6 flex flex-wrap gap-3 portrait:hidden"><Actions /></div>
      </Shot>
      <Shot name="reveal" place={side} alt="Four open compartments holding roti, yellow dal, mixed vegetables and rice">
        <p className={big}>चार डिब्बे, एक पूरा खाना</p>
      </Shot>
      <Shot name="final" place={side} alt="Vegetarian thali with salad and achar beside the open steel tiffin">
        <p className={big}>हर निवाले में घर का प्यार ❤️</p>
        <p className="mt-2 text-lg">स्वाद भी, सेहत भी, घर जैसा एहसास भी।</p>
      </Shot>
    </section>
  )
}
