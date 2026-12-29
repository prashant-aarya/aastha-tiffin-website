import { useEffect, useRef, useState } from 'react'
import { Scooter, still } from './Delivery.jsx'
import { Bit } from './Menu.jsx'
import { DISHES, photo } from './data.js'

/*
 * Six reasons, each shown happening instead of being named beside an icon.
 * A scene runs only while it is on screen (data-live); the motion itself is in index.css under "Why scenes".
 */
const pic = (n) => `${import.meta.env.BASE_URL}stills/${n}.webp`

const LEAVES = [[8, 0, 9, 34], [24, 3.2, 11, 24], [41, 6, 8, 30], [58, 1.6, 12, 40], [74, 4.6, 9, 26], [90, 7.4, 10, 34]]

function Veg() {
  return (
    <>
      <img decoding="async" src={photo('gallery_thali')} alt="केले के पत्ते पर सजी शाकाहारी थाली" loading="lazy" className="w-pan absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(8_26_15/.94),rgb(8_26_15/.5)_38%,transparent_66%)]" />
      {LEAVES.map(([x, delay, time, size], i) => (
        <span key={x} className="w-leaf absolute -top-12" style={{ left: `${x}%`, width: size, height: size, animationDelay: `${-delay}s`, animationDuration: `${time}s` }} aria-hidden="true">
          <Bit kind={i % 2 ? 'curry' : 'leaf'} />
        </span>
      ))}
      <svg viewBox="0 0 120 120" className="w-stamp absolute top-6 right-6 w-24 lg:w-28" aria-hidden="true">
        <rect x="6" y="6" width="108" height="108" rx="16" fill="#fff" />
        <rect className="w-stamp-box" x="22" y="22" width="76" height="76" rx="7" pathLength="1" fill="none" stroke="#12833f" strokeWidth="8" />
        <circle className="w-stamp-dot" cx="60" cy="60" r="21" fill="#12833f" />
      </svg>
    </>
  )
}

function Home() {
  return (
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_52%,#a4531a,#5b2409_45%,#2a1006_85%)]" aria-hidden="true">
      <div className="absolute top-[39%] left-1/2 aspect-[1400/1100] w-[min(31rem,108%)] -translate-x-[45.5%] -translate-y-1/2">
        <svg viewBox="0 0 1400 1100" className="absolute inset-0 h-full w-full">
          {Array.from({ length: 15 }, (_, i) => {
            const a = (i - 7) / 7
            const x = 576 + a * 300
            const y = 985 - a * a * 75
            return <path key={i} className="w-flame" style={{ '--i': i }} d={`M${x - 20} ${y}Q${x - 26 + a * 20} ${y - 60} ${x + a * 60} ${y - 120}Q${x + 26 + a * 30} ${y - 50} ${x + 20} ${y}Z`} fill="url(#w-gas)" />
          })}
          <defs>
            <linearGradient id="w-gas" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#4a95ff" />
              <stop offset=".55" stopColor="#5a7cff" stopOpacity=".7" />
              <stop offset="1" stopColor="#ffa34d" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
        <div className="w-pot absolute inset-0">
          <img decoding="async" src={pic('cooker-weight')} alt="" loading="lazy" className="w-weight absolute inset-0 h-full w-full" />
          <img decoding="async" src={pic('cooker')} alt="" loading="lazy" className="absolute inset-0 h-full w-full" />
        </div>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <i key={i} className="w-puff" style={{ '--i': i, '--x': `${((i * 37) % 60) - 30}%` }} />)}
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(to_top,#2a1006_10%,rgb(42_16_6/.8)_24%,transparent_36%)]" />
    </div>
  )
}

function Clean() {
  return (
    <>
      <img decoding="async" src={photo('gallery_kitchen')} alt="साफ़-सुथरी रसोई" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      <div className="w-fog absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="w-fog-in absolute inset-0">
          <img decoding="async" src={photo('gallery_kitchen')} alt="" loading="lazy" className="h-full w-full scale-110 object-cover blur-[9px]" />
          <div className="absolute inset-0 bg-[#dfe6e2]/60" />
        </div>
      </div>
      <div className="w-cloth absolute top-0 left-0 h-full w-full" aria-hidden="true">
        <svg viewBox="0 0 120 110" className="absolute top-[30%] -left-16 w-32 drop-shadow-[0_14px_12px_rgb(0_0_0/.4)]">
          <path d="M14 22Q34 6 60 14T106 16Q114 40 106 60T108 94Q84 106 60 97T14 96Q4 74 12 56T14 22Z" fill="#f6b93b" />
          <path d="M14 22Q34 6 60 14T106 16L105 28Q82 24 60 27T12 34ZM11 78Q40 88 62 82T106 78L107 88Q84 96 60 91T12 90Z" fill="#fff1d6" opacity=".85" />
          <path d="M34 36Q44 56 32 76M62 32Q54 54 66 78M88 34Q96 54 86 74" fill="none" stroke="#b87a12" strokeWidth="3" strokeLinecap="round" opacity=".6" />
        </svg>
      </div>
      {[[20, 18, 0], [72, 12, 1], [48, 34, 2], [84, 42, 3], [12, 48, 4]].map(([x, y, i]) => (
        <svg key={i} viewBox="0 0 24 24" className="w-spark absolute w-9" style={{ left: `${x}%`, top: `${y}%`, '--i': i }} aria-hidden="true">
          <path d="M12 0Q13 11 24 12Q13 13 12 24Q11 13 0 12Q11 11 12 0Z" fill="#fff" />
        </svg>
      ))}
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(11_33_36/.96),rgb(11_33_36/.72)_26%,transparent_52%)]" />
    </>
  )
}

const STARS = Array.from({ length: 34 }, (_, i) => [(i * 61.8) % 100, (i * 37.3) % 62, 1 + (i % 3) * 0.7])

function Time() {
  return (
    <div className="absolute inset-0 bg-[linear-gradient(#1c5f8c,#3f86a8_60%,#7fb3b8)]" aria-hidden="true">
      <div className="w-night absolute inset-0 bg-[linear-gradient(#070d25,#1a1f4d_62%,#4b2f55)]">
        <svg className="absolute inset-0 h-full w-full">{STARS.map(([x, y, r]) => <circle key={x} cx={`${x}%`} cy={`${y}%`} r={r} fill="#fff" opacity={0.35 + r / 4} />)}</svg>
      </div>
      <div className="w-sun"><i className="block h-full w-full rounded-full bg-[radial-gradient(circle,#fff3c4,#f9c440_62%)] shadow-[0_0_70px_24px_rgb(255_214_102/.55)]" /></div>
      <div className="w-moon"><svg viewBox="0 0 60 60" className="h-full w-full drop-shadow-[0_0_24px_rgb(255_241_214/.7)]"><path d="M40 4A27 27 0 1 0 56 40A23 23 0 0 1 40 4Z" fill="#fff1d6" /></svg></div>
      <svg viewBox="0 0 900 150" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 h-[34%] w-full">
        <path d="M0 150V92H60V70H132V96H170V58L205 34L240 58V98H300V76H372V104H420V62H430Q432 34 458 26Q484 34 486 62H496V104H560V82H640V100H676V54H742V92H800V74H862V96H900V150Z" fill="#0a2230" />
        {[[330, 90], [352, 90], [586, 96], [612, 96], [700, 70], [718, 70], [822, 88]].map(([x, y], i) => <rect key={x} className="w-window" style={{ '--i': i }} x={x} y={y} width="10" height="13" rx="1.5" fill="#f6b93b" />)}
      </svg>
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(6_18_30/.85),rgb(6_18_30/.4)_30%,transparent_55%)]" />
      <svg viewBox="0 0 240 240" className="absolute top-6 right-6 w-40 drop-shadow-[0_22px_24px_rgb(0_0_0/.45)] sm:w-48 lg:top-1/2 lg:right-10 lg:w-72 lg:-translate-y-1/2">
        <defs>
          <linearGradient id="w-brass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffe3a0" /><stop offset=".45" stopColor="#b97a18" /><stop offset=".7" stopColor="#f6c65b" /><stop offset="1" stopColor="#8a560b" />
          </linearGradient>
        </defs>
        <circle cx="120" cy="120" r="116" fill="url(#w-brass)" />
        <circle cx="120" cy="120" r="101" fill="#fff8e8" />
        <path className="w-lunch" d="M120 120V28A92 92 0 0 1 199.7 74Z" fill="#f6b93b" />
        <path className="w-dinner" d="M120 120L74 199.7A92 92 0 0 1 40.3 166Z" fill="#a91d12" />
        {Array.from({ length: 60 }, (_, i) => <path key={i} d={i % 5 ? 'M120 25V30' : 'M120 25V35'} stroke="#2a1b14" strokeWidth={i % 5 ? 1.4 : 3.4} transform={`rotate(${i * 6} 120 120)`} />)}
        {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n, i) => (
          <text key={n} x={120 + Math.sin((i * Math.PI) / 6) * 71} y={120 - Math.cos((i * Math.PI) / 6) * 71 + 8} textAnchor="middle" fontFamily="Rozha One, serif" fontSize="23" fill="#2a1b14">{n}</text>
        ))}
        <path className="w-hour" d="M114 130L116 74L120 66L124 74L126 130Z" fill="#2a1b14" />
        <path className="w-minute" d="M116.500 136L118 44L120 36L122 44L123.500 136Z" fill="#2a1b14" />
        <circle cx="120" cy="120" r="9" fill="url(#w-brass)" stroke="#2a1b14" strokeWidth="2.500" />
      </svg>
    </div>
  )
}

const TOWN = [[0, 150, 118, '#d98a5b'], [170, 110, 150, '#c9b06a'], [300, 170, 104, '#7fa88a'], [500, 120, 140, '#d9785b'], [640, 150, 112, '#e0b265'], [830, 120, 156, '#9a86a8'], [970, 180, 110, '#cf9a6a']]

function Street() {
  return (
    <svg viewBox="0 0 1200 260" className="h-full w-[1200px] shrink-0">
      {TOWN.map(([x, w, h, c], i) => (
        <g key={x} transform={`translate(${x} ${200 - h})`}>
          <rect width={w} height={h} fill={c} />
          <path d={`M-6 0H${w + 6}V9H-6Z`} fill="#fff" opacity=".45" />
          <rect x={w * 0.62} y={h - 58} width="30" height="58" rx="15" fill="#5b2f1a" />
          <rect x={w * 0.62} y={h - 40} width="30" height="40" fill="#5b2f1a" />
          <rect x={w * 0.16} y={h - 60} width="34" height="30" rx="2" fill="#fff3d0" />
          <path d={`M${w * 0.16 + 17} ${h - 60}v30M${w * 0.16} ${h - 45}h34`} stroke="#6b4a2c" strokeWidth="2.500" />
          {h > 135 && <rect x={w * 0.35} y="24" width="34" height="30" rx="2" fill="#fff3d0" />}
          {i % 3 === 0 && <path d={`M${w * 0.12} -26h36v26h-36zM${w * 0.12 - 3} -26h42v5h-42z`} fill="#26323a" />}
        </g>
      ))}
      {[158, 474, 800, 1158].map((x) => (
        <g key={x} transform={`translate(${x} 200)`}>
          <path d="M-4 0L-3 -62H3L4 0Z" fill="#6b4323" />
          <circle cx="0" cy="-88" r="34" fill="#2f7a3f" /><circle cx="-20" cy="-70" r="24" fill="#2a6d38" /><circle cx="20" cy="-72" r="25" fill="#3b8c4b" />
        </g>
      ))}
      <path d="M0 198H1200V260H0Z" fill="#3a4246" />
      <path d="M0 198H1200V206H0Z" fill="#c9b48a" />
      <path d="M0 238H1200" stroke="#f4f7f1" strokeWidth="5" strokeDasharray="60 60" opacity=".8" />
      {[1, 2, 3].map((n) => (
        <g key={n} transform={`translate(${n * 400 - 230} 214)`}>
          <path d="M-31 0V-52Q-31 -84 0 -84T31 -52V0Z" fill="#fffdf4" stroke="#1f2a2e" strokeOpacity=".25" strokeWidth="2" />
          <path d="M-31 -46V-52Q-31 -84 0 -84T31 -52V-46Z" fill="#f6b93b" />
          <text y="-51" textAnchor="middle" fontFamily="Mukta, sans-serif" fontWeight="600" fontSize="17" fill="#14231a">फ्री</text>
          <text y="-15" textAnchor="middle" fontFamily="Mukta, sans-serif" fontWeight="600" fontSize="22" fill="#14231a">{n} किमी</text>
        </g>
      ))}
    </svg>
  )
}

function Road() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[linear-gradient(#fbe3a4,#fdf2d2_55%,#f7d58e)]" aria-hidden="true">
      <div className="absolute top-32 right-[10%] h-16 w-16 sm:top-8 sm:h-20 sm:w-20 rounded-full bg-[radial-gradient(circle,#fff6d6,#f8b93a_70%)] shadow-[0_0_60px_20px_rgb(248_185_58/.4)]" />
      <div className="w-hills absolute bottom-[4.5rem] left-0 flex h-44">
        {[0, 1].map((i) => <svg key={i} viewBox="0 0 1000 176" className="h-full w-[1000px] shrink-0"><path d="M0 176V96Q120 20 260 88T520 70T780 92T1000 96V176Z" fill="#b9cf9a" /><path d="M0 176V128Q160 74 330 126T660 116T1000 128V176Z" fill="#93b87c" /></svg>)}
      </div>
      <div className="w-street absolute bottom-0 left-0 flex h-[260px]"><Street /><Street /></div>
      <svg viewBox="0 0 600 400" className="w-ride absolute bottom-1 left-[8%] w-52 overflow-visible sm:left-[24%] sm:w-60"><Scooter /></svg>
    </div>
  )
}

function Fresh({ live }) {
  const [at, setAt] = useState(0)
  useEffect(() => {
    if (!live) return
    const t = setInterval(() => setAt((n) => (n + 1) % DISHES.length), 2600)
    return () => clearInterval(t)
  }, [live])
  const n = DISHES.length
  return (
    <div className="absolute inset-0 overflow-hidden transition-colors duration-700" style={{ background: DISHES[at].bg }} aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_36%,rgb(255_241_214/.3),transparent_58%)]" />
      {DISHES.map((d, i) => {
        const k = ((i - at + n + 1) % n) - 1 // -1 just left, 0 on show, 1 next, the rest wait behind
        return <img decoding="async" key={d.id} src={photo(`dish_${d.id}`)} alt="" loading="lazy" className="w-dish" style={{ '--k': Math.min(k, 2), opacity: Math.abs(k) < 2 ? 1 : 0, zIndex: k ? 0 : 1 }} />
      })}
      <div className="absolute inset-0 z-[2] bg-[linear-gradient(to_top,rgb(20_9_4/.92),rgb(20_9_4/.62)_26%,transparent_50%)]" />
      <p key={at} className="w-name absolute top-6 left-7 z-[2] font-display text-3xl">{DISHES[at].hi}</p>
    </div>
  )
}

const WHY = [
  ['100% शुद्ध शाकाहारी', 'रसोई में सिर्फ़ और सिर्फ़ वेज खाना बनता है।', Veg, 'md:col-span-2 lg:col-span-7'],
  ['घर का स्वाद', 'घर की रेसिपी और घर जैसे मसाले, कुछ भी भारी नहीं।', Home, 'lg:col-span-5'],
  ['साफ़ रसोई', 'साफ़ बर्तन और साफ़-सुथरी पैकिंग।', Clean, 'lg:col-span-4'],
  ['समय पर डिलीवरी', <><span className="w-slot-lunch">लंच 12 से 2 बजे,</span> <span className="w-slot-dinner">डिनर शाम 7 से 8 बजे।</span></>, Time, 'md:col-span-2 lg:col-span-8'],
  ['3 किमी तक फ्री डिलीवरी', 'मोहल्ला चौधरियान, नकुड़ के आसपास।', Road, 'md:col-span-2 lg:col-span-7', true],
  ['रोज़ नया मेनू', 'दाल और सब्ज़ी हर दिन बदलती है, ताकि मन न भरे।', Fresh, 'md:col-span-2 lg:col-span-5'],
]

function Scene({ title, text, Art, span, light, paused, i }) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.15 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  const live = seen && !paused && !still()
  return (
    <li ref={ref} className={`rise ${span}`} style={{ '--d': `${(i % 2) * 130}ms` }}>
      <div data-live={live || undefined} className="tilt why-scene relative isolate h-[25rem] overflow-hidden rounded-[1.75rem] lg:h-[27rem]">
        <Art live={live} />
        <div className={`absolute inset-x-0 z-[3] p-7 lg:p-8 ${light ? 'top-0 text-ink' : 'bottom-0'}`}>
          <h3 className="font-display text-[clamp(1.7rem,2.5vw,2.3rem)] leading-tight">{title}</h3>
          <p className="mt-1 text-lg text-pretty">{text}</p>
        </div>
      </div>
    </li>
  )
}

export function Why() {
  const [paused, setPaused] = useState(false)
  return (
    <section id="why" className="scroll-mt-10 bg-patta-deep text-malai">
      <div className="wrap py-20 lg:py-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="rise max-w-3xl">
            <h2 className="font-display text-[clamp(2.3rem,5vw,4rem)] leading-[1.15] text-balance">Why Choose Aastha Tiffin Service?</h2>
            <p className="mt-4 text-xl text-malai/85">क्योंकि रोज़ का खाना भरोसे का होना चाहिए।</p>
          </div>
          {!still() && <button type="button" className="btn btn-line" onClick={() => setPaused(!paused)}>{paused ? 'एनिमेशन चलाएँ' : 'एनिमेशन रोकें'}</button>}
        </div>
        <ul className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-12">
          {WHY.map(([title, text, Art, span, light], i) => <Scene key={title} {...{ title, text, Art, span, light, paused, i }} />)}
        </ul>
      </div>
    </section>
  )
}
