import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { still } from './Delivery.jsx'
import { Stepper } from './Forms.jsx'
import { DISHES, SHOW_PRICES, SINGLES, TIERS, photo, wa } from './data.js'

const N = DISHES.length

/** One loose ingredient: pictures by tools/bits.js, the chilli by tools/vegetables.js. */
export const Bit = ({ kind, className = '' }) => (
  <img decoding="async" src={`${import.meta.env.BASE_URL}stills/${kind === 'chilli' ? 'veg' : 'bit'}-${kind}.webp`} alt="" draggable="false" className={`block h-full w-full object-contain ${className}`} />
)
const SIZE = { chilli: 0.19, jeera: 0.055, curry: 0.12, leaf: 0.15, cashew: 0.13, cube: 0.12, pea: 0.085, tomato: 0.14, chana: 0.1, bean: 0.12, lemon: 0.16, rice: 0.07 }

const Paints = () => (
  <svg width="0" height="0" className="absolute" aria-hidden="true"><defs>
    <pattern id="jali" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M24 2C30 12 36 18 46 24C36 30 30 36 24 46C18 36 12 30 2 24C12 18 18 12 24 2ZM24 14L34 24L24 34L14 24Z" fill="none" stroke="#f6b93b" strokeOpacity=".16" /></pattern>
  </defs></svg>
)

/* How ingredients arrive. `r` is the dish radius; `home` is where each piece comes to rest. */
const fall = (t, els, r, spread, ease) => t.from(els, { y: (i) => -r * (2.6 + (i % 4) * 0.35), rotation: () => gsap.utils.random(-260, 260), duration: 1.05, ease, stagger: spread })
const FX = {
  tadka: (t, els, r, dish) => {
    fall(t, els, r, 0.05, 'power2.in')
    t.fromTo(dish, { scale: 1 }, { scale: 1.035, duration: 0.09, yoyo: true, repeat: 5 }, 0.95)
  },
  orbit: (t, els, r, dish, home) => {
    const o = { a: -Math.PI * 1.6, k: 0 }
    t.to(o, {
      a: 0, k: 1, duration: 2, ease: 'power3.out',
      onUpdate: () => els.forEach((el, i) => { const h = home[i], a = h.a + o.a; gsap.set(el, { x: Math.cos(a) * h.d * o.k, y: Math.sin(a) * h.d * o.k, rotation: h.turn + o.a * 90 }) }),
    })
    t.fromTo(dish, { rotation: -150 }, { rotation: 0, duration: 1.6, ease: 'power3.out' }, 0)
  },
  bounce: (t, els, r) => {
    t.from(els, { y: -r * 2.7, duration: 1.7, ease: 'bounce.out', stagger: 0.07 })
    t.from(els, { x: (i) => (i % 2 ? r : -r) * 0.7, rotation: 320, duration: 1.7, ease: 'power1.out', stagger: 0.07 }, 0)
  },
  burst: (t, els, r, dish) => {
    t.fromTo(dish, { scale: 0.86 }, { scale: 1, duration: 0.9, ease: 'elastic.out(1.1,.4)' })
    t.from(els, { x: 0, y: 0, scale: 0.1, rotation: 0, duration: 1.3, ease: 'elastic.out(1,.55)', stagger: 0.025 }, 0.05)
  },
  swirl: (t, els, r, dish, home) => {
    const o = { a: Math.PI * 2.1, k: 2.6 }
    t.to(o, {
      a: 0, k: 1, duration: 1.9, ease: 'power2.out',
      onUpdate: () => els.forEach((el, i) => { const h = home[i], a = h.a + o.a; gsap.set(el, { x: Math.cos(a) * h.d * o.k, y: Math.sin(a) * h.d * o.k, rotation: h.turn - o.a * 120 }) }),
    })
    t.fromTo(dish, { rotation: 120 }, { rotation: 0, duration: 1.8, ease: 'power2.out' }, 0)
  },
  rain: (t, els, r, dish) => {
    fall(t, els, r, 0.07, 'bounce.out')
    t.fromTo(dish, { y: 0 }, { y: r * 0.05, duration: 0.08, yoyo: true, repeat: 3 }, 0.38)
  },
  shower: (t, els, r) => t.from(els, { x: r * 2.4, y: -r * 2.2, rotation: 200, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: 0.045 }),
  butter: (t, els, r, dish) => {
    t.fromTo(dish, { rotationX: -360, y: 0 }, { rotationX: 0, duration: 1.15, ease: 'power2.inOut', transformPerspective: 900 })
    t.to(dish, { y: -r * 0.55, duration: 0.57, ease: 'power2.out', yoyo: true, repeat: 1 }, 0)
    t.from(els, { x: 0, y: 0, scale: 0, duration: 1, ease: 'back.out(2)', stagger: 0.03 }, 1)
  },
}

/** Pieces around the chosen dish. Remounted for every dish, so each arrival plays from the start. */
function Ingredients({ dish, item }) {
  const ref = useRef(null)
  const count = 14
  useEffect(() => {
    const box = ref.current
    const els = [...box.children]
    const r = box.offsetWidth / 2
    const home = els.map((_, i) => ({ a: (i / count) * Math.PI * 2 + 0.25 * Math.sin(i * 7.3), d: r * (1.13 + 0.2 * Math.abs(Math.sin(i * 4.1))), turn: (i * 67) % 360 }))
    els.forEach((el, i) => gsap.set(el, { xPercent: -50, yPercent: -50, x: Math.cos(home[i].a) * home[i].d, y: Math.sin(home[i].a) * home[i].d, rotation: home[i].turn }))
    if (still()) return
    const pic = item.current?.querySelector('.act')
    gsap.set(box, { opacity: 0 })
    const t = gsap.timeline({ delay: 0.45 })
    t.set(box, { opacity: 1 }, 0)
    FX[dish.fx](t, els, r, pic, home)
    // Then everything drifts, very slightly.
    const idle = els.map((el, i) => gsap.to(el.firstChild, { y: (i % 2 ? 1 : -1) * r * 0.045, rotation: (i % 3) * 9 - 9, duration: 2.2 + (i % 5) * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1 }))
    return () => {
      t.kill()
      idle.forEach((x) => x.kill())
      if (pic) gsap.set(pic, { clearProps: 'all' })
    }
  }, [dish, item])
  return (
    <div ref={ref} className="wheel-fx">
      {Array.from({ length: count }, (_, i) => {
        const kind = dish.bits[i % dish.bits.length]
        return (
          <span key={i} className="absolute top-1/2 left-1/2 block aspect-square" style={{ width: `${SIZE[kind] * 100 * (0.85 + 0.3 * Math.abs(Math.sin(i * 3.7)))}%` }}>
            <Bit kind={kind} />
          </span>
        )
      })}
    </div>
  )
}

const rel = (i, at) => ((((i - at + N / 2) % N) + N) % N) - N / 2

export function Menu({ cart, set, onOrder }) {
  const [at, setAt] = useState(0) // runs on without wrapping, so the thali always turns the short way
  const [from, setFrom] = useState(DISHES[0].bg)
  const [auto, setAuto] = useState(() => !still())
  const [seen, setSeen] = useState(false)
  const room = useRef(null)
  const active = useRef(null)
  const drag = useRef(null)
  const dish = DISHES[((at % N) + N) % N]
  const extra = SINGLES.find((s) => s.id === dish.buy)

  const turn = (by, self) => {
    if (!self) setAuto(false)
    if (!by) return
    setFrom(dish.bg)
    setAt(at + by)
  }
  const show = (id) => {
    turn(rel(DISHES.findIndex((d) => d.id === id), at))
    room.current.scrollIntoView({ behavior: still() ? 'instant' : 'smooth' })
  }

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 })
    io.observe(room.current)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!auto || !seen) return
    const id = setTimeout(() => turn(1, true), 5500)
    return () => clearTimeout(id)
  })

  const swipe = {
    onPointerDown: (e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false } },
    onPointerMove: (e) => {
      const d = drag.current
      if (!d || !e.buttons) return
      const wide = matchMedia('(width >= 64rem)').matches
      const by = wide ? d.y - e.clientY : d.x - e.clientX
      if (Math.abs(by) < 70) return
      drag.current = { x: e.clientX, y: e.clientY, moved: true }
      turn(Math.sign(by))
    },
    onClickCapture: (e) => {
      if (drag.current?.moved) e.stopPropagation()
      drag.current = null
    },
  }

  return (
    <section id="menu" className="relative scroll-mt-10 text-malai">
      <Paints />
      <div ref={room} className="menu-room relative scroll-mt-16 overflow-hidden" style={{ backgroundColor: from }}>
        <div key={at} aria-hidden="true" className="flood absolute inset-0" style={{ background: `radial-gradient(circle at var(--fx) var(--fy), color-mix(in oklab, ${dish.bg}, #fff 14%), ${dish.bg} 62%)` }} />
        <div className="wrap relative flex flex-col pt-20 pb-16 lg:min-h-[min(54rem,calc(100svh-4rem))] lg:justify-center lg:py-14">
          <div className="rise relative z-10 lg:max-w-[42%]">
            <h2 className="h2">Our Daily Menu</h2>
            <p className="mt-3 text-xl text-malai/85">थाली घुमाइए, आज का मन चुनिए। दाल और सब्ज़ी रोज़ बदलती है।</p>
          </div>

          <div className="wheel-box relative -mx-[var(--gutter)] mt-2 cursor-grab touch-pan-y overflow-hidden select-none active:cursor-grabbing lg:mx-0 lg:mt-0" {...swipe}>
            <div className="wheel absolute">
              <div className="wheel-disc wheel-steel" />
              <svg viewBox="0 0 400 400" aria-hidden="true" className="wheel-disc wheel-rim" style={{ rotate: `${at * 46}deg` }}>
                <g fill="none" stroke="#4d5856" strokeOpacity=".5" strokeWidth=".7">
                  {Array.from({ length: 60 }, (_, i) => <path key={i} d="M200 13Q207 20 200 29Q193 20 200 13Z" transform={`rotate(${i * 6} 200 200)`} />)}
                  <circle cx="200" cy="200" r="169" /><circle cx="200" cy="200" r="167.4" stroke="#fff" />
                </g>
              </svg>
              {DISHES.map((d, i) => {
                const k = rel(i, at)
                const on = k === 0
                return (
                  <button
                    key={d.id}
                    ref={on ? active : undefined}
                    type="button"
                    aria-label={d.en}
                    aria-current={on || undefined}
                    tabIndex={Math.abs(k) > 1 ? -1 : 0}
                    onClick={() => turn(k)}
                    className={`wheel-item cursor-pointer rounded-full ${on ? 'z-[2]' : 'z-[1]'}`}
                    style={{ '--k': k, '--s': on ? 1 : 0.46, opacity: Math.abs(k) > 2 ? 0 : 1, pointerEvents: Math.abs(k) > 1 ? 'none' : undefined }}
                  >
                    <span className="act block h-full w-full">
                      <img decoding="async" src={photo(`dish_${d.id}`)} alt="" draggable="false" width="760" height="760" className="h-full w-full drop-shadow-[0_24px_22px_rgb(0_0_0/.5)]" style={{ scale: d.zoom ?? 1, rotate: d.turns ? `${k * 70}deg` : undefined }} />
                    </span>
                  </button>
                )
              })}
              <div className="wheel-fx z-[3]">
                {[0, 1, 2, 3].map((i) => <span key={i} className="wisp absolute top-[12%] h-[46%] w-[24%] rounded-full bg-[radial-gradient(closest-side,rgb(255_250_240/.55),transparent)] blur-md" style={{ '--i': i, left: `${20 + ((i * 37) % 48)}%` }} />)}
              </div>
              <div className="relative z-[4]"><Ingredients key={at} dish={dish} item={active} /></div>
            </div>
          </div>

          <div className="relative z-10 mt-4 lg:mt-10 lg:max-w-[41%]">
            <div key={at} aria-live={auto ? 'off' : 'polite'}>
              <h3 className="slot overflow-hidden pt-2 font-display text-[clamp(2.9rem,5.6vw,5.6rem)] leading-[1.18] text-haldi"><span className="block">{dish.hi}</span></h3>
              <p className="slot overflow-hidden text-xl font-semibold"><span className="block" style={{ '--i': 1 }}>{dish.en}</span></p>
              <p className="slot mt-2 overflow-hidden text-xl text-malai/90"><span className="block" style={{ '--i': 2 }}>{dish.line}</span></p>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {extra ? <Stepper item={extra} cart={cart} set={set} dark /> : <button type="button" className="btn btn-haldi" onClick={() => onOrder('veg')}>थाली ऑर्डर करें</button>}
              <a href={wa(`नमस्ते! क्या आज ${dish.en} बना है?`)} target="_blank" rel="noreferrer" className="btn btn-line">आज बना है? पूछें</a>
            </div>
            <div className="mt-7 flex items-center gap-2">
              {[['पिछली डिश', 'M15 5l-7 7 7 7', () => turn(-1)], ['अगली डिश', 'M9 5l7 7-7 7', () => turn(1)], auto ? ['रोकें', 'M9 6v12M15 6v12', () => setAuto(false)] : ['अपने आप घुमाएँ', 'M8 5.5v13l10-6.5z', () => setAuto(true)]].map(([label, d, on], i) => (
                <button key={i} type="button" aria-label={label} onClick={on} className="grid h-12 w-12 cursor-pointer place-items-center rounded-full border border-malai/40 transition-colors hover:bg-malai hover:text-ink">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Doors cart={cart} set={set} show={show} />
    </section>
  )
}

const LOOK = Object.fromEntries(DISHES.map((d) => [d.id, d]))

/** The whole menu behind four arched doors. One is open at a time; its bowls drop in when it opens. */
function Doors({ cart, set, show }) {
  const [open, setOpen] = useState('sabzi')
  const pick = (id, door) => {
    setOpen(id)
    // Stacked on phones: the door above closes and pulls this one up, so follow it.
    if (!matchMedia('(width >= 64rem)').matches) setTimeout(() => door.scrollIntoView({ behavior: still() ? 'instant' : 'smooth' }), still() ? 0 : 950)
  }
  return (
    <div className="bg-patta-deep">
      <div className="wrap py-20 lg:py-28">
        <div className="rise max-w-3xl">
          <h3 className="font-display text-4xl leading-tight lg:text-5xl">चार दरवाज़े, पूरा मेनू</h3>
          <p className="mt-3 text-xl text-malai/85">दरवाज़ा खोलिए, देखिए अंदर क्या पकता है।</p>
        </div>
        <div className="rise doors mt-10">
          {TIERS.map((t, i) => {
            const on = t.id === open
            const items = t.buy ? SINGLES.map((s) => [s.name, `${SHOW_PRICES ? `₹${s.price} ` : ''}${s.note}`, s.pic, s]) : t.dishes
            return (
              <div key={t.id} className="door" data-open={on || undefined} style={{ '--i': i, '--door': t.bg }}>
                <svg className="door-jali" aria-hidden="true"><rect width="100%" height="100%" fill="url(#jali)" /></svg>
                <button type="button" id={`door-${t.id}`} aria-expanded={on} aria-controls={`in-${t.id}`} onClick={(e) => pick(t.id, e.currentTarget.parentElement)} className="door-face">
                  <span className="door-name font-display">{t.hi}</span>
                  <img decoding="async" src={photo(`dish_${t.face}`)} alt="" loading="lazy" width="480" height="480" className="door-dish" style={{ scale: LOOK[t.face]?.zoom }} />
                </button>
                <div id={`in-${t.id}`} role="region" aria-labelledby={`door-${t.id}`} inert={!on} className="door-in">
                  <div className="door-body">
                    <p className="font-display text-[clamp(2.6rem,4.4vw,4.4rem)] leading-[1.2] text-haldi" aria-hidden="true">{t.hi}</p>
                    <p className="text-xl text-malai/90">{t.text}</p>
                    <ul className={`door-list ${t.buy ? 'is-buy' : items.length > 4 ? 'is-many' : ''}`}>
                      {items.map(([name, note, pic, single], k) => {
                        const Tag = LOOK[pic] && !single ? 'button' : 'div'
                        return (
                          <li key={name} style={{ '--k': k }}>
                            <Tag {...(Tag === 'button' ? { type: 'button', onClick: () => show(pic) } : {})} className="bowl">
                              <span className="bowl-pic"><img decoding="async" src={photo(`dish_${pic}`)} alt="" loading="lazy" width="480" height="480" style={{ scale: LOOK[pic]?.zoom }} /></span>
                              <span className="bowl-text">
                                <span className="block text-lg leading-snug font-semibold">{name}</span>
                                <span className="block leading-snug text-malai/85">{note}</span>
                                {single && <span className="mt-2.5 block"><Stepper item={single} cart={cart} set={set} dark /></span>}
                              </span>
                            </Tag>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
