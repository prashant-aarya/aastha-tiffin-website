import { useEffect, useRef } from 'react'
import gsap from 'gsap'

let play = null
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The order moment: a tiffin drops into the scooter's box and the scooter leaves.
 * `behind` runs while the page is covered, `after` once the scooter is gone.
 */
export function ride({ text, behind, after }) {
  if (play && !still()) return play({ text, behind, after })
  behind?.()
  after?.()
}

function Wheel({ x }) {
  return (
    <g transform={`translate(${x} 338)`}>
      <g className="wheel">
        <circle r="43" fill="#16191a" />
        <circle r="35" fill="none" stroke="#2f3536" strokeWidth="2" strokeDasharray="9 6" />
        <circle r="26" fill="#cdd4d1" />
        <circle r="22" fill="#8c9693" />
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} d="M-4.5 0L-3 -23H3L4.5 0Z" fill="#edf1ef" transform={`rotate(${a})`} />
        ))}
        <circle r="8" fill="#3b4442" />
        <circle r="3" fill="#cdd4d1" />
      </g>
    </g>
  )
}

/** Side view, facing right. Drawn in a 600 x 400 box, wheels on y = 381. */
export function Scooter({ empty = false }) {
  return (
    <>
      <defs>
        <linearGradient id="sc-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd77d" />
          <stop offset=".45" stopColor="#f6b93b" />
          <stop offset="1" stopColor="#c9820f" />
        </linearGradient>
        <linearGradient id="sc-steel" x1="0" x2="1">
          <stop offset="0" stopColor="#8d9693" />
          <stop offset=".22" stopColor="#fbfdfc" />
          <stop offset=".45" stopColor="#7d8784" />
          <stop offset=".62" stopColor="#eef2f0" />
          <stop offset="1" stopColor="#99a29f" />
        </linearGradient>
        <linearGradient id="sc-box" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b8301f" />
          <stop offset="1" stopColor="#8d1c10" />
        </linearGradient>
        <clipPath id="sc-in"><path d="M-40 -900H240V216H-40Z" /></clipPath>
      </defs>
      <ellipse className="shade" cx="300" cy="384" rx="235" ry="9" fill="#000" opacity=".35" />
      <g className="lean">
      <Wheel x={158} />
      <Wheel x={470} />
      <g className="body">
        {/* box, back wall */}
        <path d="M50 116H170V224H50Z" fill="#4a0f08" />
        {!empty && (
          <g clipPath="url(#sc-in)">
            <g className="drop">
              <path d="M88 138V126Q88 116 98 116H122Q132 116 132 126V138" fill="none" stroke="#141414" strokeWidth="7" strokeLinecap="round" />
              <path d="M76 142Q76 134 86 134H134Q144 134 144 142V146H76Z" fill="url(#sc-steel)" />
              {[146, 163, 180, 197].map((y) => (
                <g key={y}>
                  <rect x="77" y={y} width="66" height="17" rx="2" fill="url(#sc-steel)" />
                  <rect x="75" y={y} width="70" height="3.2" rx="1.6" fill="#f7faf8" />
                  <path d={`M77 ${y + 16}H143`} stroke="#59625f" strokeWidth="1.4" />
                </g>
              ))}
              <path d="M73 142V212M147 142V212" stroke="#6d7673" strokeWidth="2.6" />
            </g>
          </g>
        )}
        {/* box, front wall */}
        <path d="M46 132H174V216Q174 226 164 226H56Q46 226 46 216Z" fill="url(#sc-box)" />
        <path d="M46 146H174" stroke="#fff" strokeOpacity=".22" strokeWidth="2" />
        <text x="110" y="182" textAnchor="middle" fill="#fff1d6" fontFamily="Rozha One, serif" fontSize="27">Aastha</text>
        <text x="110" y="203" textAnchor="middle" fill="#f6b93b" fontFamily="Mukta, sans-serif" fontWeight="600" fontSize="13.5">Tiffin Service</text>
        <g className="lid">
          <path d="M42 134V122Q42 112 52 112H168Q178 112 178 122V134Z" fill="#c93a27" />
          <path d="M52 117H168" stroke="#fff" strokeOpacity=".4" strokeWidth="2.5" strokeLinecap="round" />
        </g>
        <path d="M58 226H176L196 246H92Z" fill="#2b3130" />

        {/* engine, stand and exhaust */}
        <path d="M150 318L270 296L292 322L250 340H168Z" fill="#59625f" />
        <path d="M66 340H150Q160 340 160 348T150 356H66Q58 356 58 348T66 340Z" fill="url(#sc-steel)" />
        {/* front fork and mudguard */}
        <path d="M428 214L470 336" stroke="#aab3b0" strokeWidth="13" strokeLinecap="round" />
        <path d="M414 318Q420 280 470 280Q524 282 530 326L508 318Q494 304 470 304Q440 304 432 322Z" fill="url(#sc-body)" />
        {/* tail, side panel, floor, leg shield */}
        <path d="M84 292Q80 240 142 236H300Q314 262 302 296Q296 318 318 320H392Q408 316 402 288L388 196Q386 178 402 172L432 166Q444 170 446 186L456 262Q460 322 424 342H262Q226 342 214 318Q196 288 158 288Q122 288 106 314Q88 310 84 292Z" fill="url(#sc-body)" />
        <path d="M398 188L414 300Q416 322 396 326H300" fill="none" stroke="#8d5605" strokeOpacity=".5" strokeWidth="4" />
        <path d="M118 262Q190 246 284 260Q290 284 268 302Q240 300 222 284Q196 262 150 264Q132 266 118 262Z" fill="#fff" fillOpacity=".25" />
        <path d="M82 268L100 262V282L84 286Z" fill="#c22a1a" />
        <path d="M456 214Q476 214 478 230T460 248Z" fill="#fff6d8" stroke="#c9820f" strokeWidth="3" />
        {/* seat */}
        <path d="M160 238Q158 218 186 218H262Q304 214 314 234Q314 242 300 242H168Z" fill="#2a1b14" />
        {/* handlebar and mirror */}
        <path d="M424 176L404 140" stroke="#30383a" strokeWidth="11" strokeLinecap="round" />
        <path d="M412 142L384 148" stroke="#1b2021" strokeWidth="12" strokeLinecap="round" />
        <path d="M410 140L420 108" stroke="#30383a" strokeWidth="4" />
        <ellipse cx="422" cy="101" rx="9" ry="13" fill="#30383a" />

        {/* rider */}
        <path d="M250 222Q300 206 350 226Q364 234 362 250L354 308" fill="none" stroke="#25364d" strokeWidth="33" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M338 304H372Q396 308 396 321H338Z" fill="#f4f7f1" />
        <path d="M338 318H396V324H338Z" fill="#a91d12" />
        <path d="M216 222Q210 168 240 130Q256 112 284 118Q306 126 304 156L294 226Q254 238 216 222Z" fill="#1d6a42" />
        <path d="M226 206Q222 166 246 136" fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="6" strokeLinecap="round" />
        <path d="M278 146Q302 186 330 182L386 152" fill="none" stroke="#17573a" strokeWidth="25" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M352 170L388 150" stroke="#a9693f" strokeWidth="17" strokeLinecap="round" />
        <g className="head">
          <path d="M270 122V98H298V122Q284 132 270 122Z" fill="#99592f" />
          <path d="M272 66H318Q326 84 320 100Q314 112 296 112Q276 110 272 92Z" fill="#b87445" />
          <path d="M302 98Q311 103 318 97" fill="none" stroke="#5d2e14" strokeWidth="3" strokeLinecap="round" />
          <circle cx="313" cy="82" r="3" fill="#2a1409" />
          <path d="M250 82Q246 34 290 32Q326 32 330 70L298 72Q292 74 290 84L286 106Q258 106 250 82Z" fill="#f4f7f1" />
          <path d="M252 62Q268 50 326 56" fill="none" stroke="#a91d12" strokeWidth="7" />
          <path d="M288 104L300 114" stroke="#222" strokeWidth="3.5" />
        </g>
      </g>
      </g>
    </>
  )
}

export function Delivery() {
  const root = useRef(null)
  useEffect(() => {
    const el = root.current
    const $ = (s) => el.querySelectorAll(s)
    let tl
    let limit
    const skip = () => tl?.progress(1)
    play = ({ text, behind, after }) => {
      if (tl) return
      $('.say')[0].textContent = text
      let covered = false
      const cover = () => {
        if (!covered) behind?.()
        covered = true
      }
      tl = gsap.timeline({
        onComplete: () => {
          clearTimeout(limit)
          cover()
          gsap.set(el, { autoAlpha: 0 })
          tl = null
          after?.()
        },
      })
      limit = setTimeout(skip, 3600) // a slow phone must not hold up the order
      // Pivots are set once, up front: changing them mid-flight shifts SVG parts.
      gsap.set(el, { autoAlpha: 1, clipPath: 'inset(0% 0% 0% 0%)' })
      gsap.set($('.wheel'), { svgOrigin: '0 0', rotation: 0 })
      gsap.set($('.lean'), { svgOrigin: '158 381', rotation: 0 })
      gsap.set($('.head'), { svgOrigin: '284 116', rotation: 0 })
      gsap.set($('.lid'), { svgOrigin: '46 134', rotation: -118 })
      gsap.set($('.drop'), { svgOrigin: '110 165', y: -760, rotation: -14 })
      gsap.set($('.body'), { y: 0 })
      gsap.set($('.puff'), { opacity: 0, transformOrigin: '50% 50%' })
      tl
        .fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.18 }, 0)
        .fromTo($('.say'), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, 0.1)
        .fromTo($('.scooter'), { x: -1100 }, { x: 0, duration: 0.6, ease: 'power3.out' }, 0)
        .fromTo($('.wheel'), { rotation: -520 }, { rotation: 0, duration: 0.6, ease: 'power3.out' }, 0)
        .fromTo($('.road'), { strokeDashoffset: -700 }, { strokeDashoffset: 0, duration: 0.6, ease: 'power3.out' }, 0)
        .call(cover, null, 0.35)
        // the drop, the weight of it, the lid
        .to($('.drop'), { y: 0, rotation: 0, duration: 0.5, ease: 'power2.in' }, 0.5)
        .to($('.body'), { y: 11, duration: 0.07, ease: 'power1.out' }, 1.0)
        .to($('.body'), { y: 0, duration: 0.55, ease: 'elastic.out(1.1,.35)' }, 1.07)
        .to($('.lid'), { rotation: 0, duration: 0.24, ease: 'power2.in' }, 1.12)
        .to($('.head'), { rotation: 5, duration: 0.12, yoyo: true, repeat: 1 }, 1.36)
        // and away
        .to($('.puff'), { opacity: 0.75, duration: 0.08, stagger: 0.07 }, 1.42)
        .fromTo($('.puff'), { scale: 0.3, x: 0 }, { scale: 1.9, x: -90, duration: 0.6, stagger: 0.07 }, 1.42)
        .to($('.puff'), { opacity: 0, duration: 0.35, stagger: 0.07 }, 1.65)
        .to($('.lean'), { rotation: -7, duration: 0.22, ease: 'power2.out' }, 1.5)
        .to($('.lean'), { rotation: 0, duration: 0.3 }, 1.78)
        .to($('.scooter'), { x: 2100, duration: 0.85, ease: 'power2.in' }, 1.5)
        .to($('.wheel'), { rotation: 1500, duration: 0.85, ease: 'power2.in' }, 1.5)
        .to($('.road'), { strokeDashoffset: 1500, duration: 0.85, ease: 'power2.in' }, 1.5)
        .to(el, { clipPath: 'inset(0% 0% 0% 100%)', duration: 0.5, ease: 'power2.inOut' }, 1.95)
    }
    const key = (e) => e.key === 'Escape' && skip()
    el.addEventListener('click', skip)
    addEventListener('keydown', key)
    return () => {
      play = null
      clearTimeout(limit)
      tl?.kill()
      el.removeEventListener('click', skip)
      removeEventListener('keydown', key)
    }
  }, [])
  return (
    <div ref={root} aria-hidden="true" className="invisible fixed inset-0 z-50 overflow-hidden bg-patta text-malai">
      <p className="say absolute inset-x-5 top-[13svh] text-center font-display text-[clamp(1.9rem,4.6vw,3.8rem)] leading-tight" />
      <svg viewBox="0 0 600 400" className="absolute top-[56%] left-1/2 w-[min(88vw,40rem)] -translate-x-1/2 -translate-y-1/2 overflow-visible">
        <path className="road" d="M-1500 384H2100" stroke="#fff1d6" strokeOpacity=".55" strokeWidth="4" strokeDasharray="70 46" />
        {[[40, 346, 13], [22, 338, 17], [2, 348, 12]].map(([x, y, r]) => <circle key={x} className="puff" cx={x} cy={y} r={r} fill="#dfe9d8" opacity="0" />)}
        <g className="scooter"><Scooter /></g>
      </svg>
    </div>
  )
}
