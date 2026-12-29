import { useCallback, useEffect, useRef, useState } from 'react'
import { Scooter, still } from './Delivery.jsx'
import { Bit } from './Menu.jsx'
import { jump } from './Site.jsx'
import { FAQS, photo, wa } from './data.js'

/*
 * Questions as a chat: tap one, it is sent, and the answer arrives with a small moving picture.
 * Everything here moves once and then rests, so nothing needs a pause button. The answers are the ones in data.js.
 */
const Dial = ({ hour, turns, label }) => (
  <div className="text-center">
    <svg viewBox="0 0 80 80" className="mx-auto w-20">
      <circle cx="40" cy="40" r="38" fill="#f6b93b" /><circle cx="40" cy="40" r="32" fill="#fff8e8" />
      {Array.from({ length: 12 }, (_, i) => <path key={i} d="M40 11V15" stroke="#14231a" strokeWidth="2" transform={`rotate(${i * 30} 40 40)`} />)}
      <path className="f-hand" style={{ '--to': `${hour * 30}deg` }} d="M40 42V24" stroke="#14231a" strokeWidth="5" strokeLinecap="round" />
      <path className="f-hand" style={{ '--to': `${turns * 360}deg` }} d="M40 44V15" stroke="#a91d12" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="40" cy="40" r="4" fill="#14231a" />
    </svg>
    <p className="mt-1 text-sm leading-tight font-semibold">{label}</p>
  </div>
)

const Coin = ({ i }) => (
  <svg viewBox="0 0 60 60" className="f-coin absolute w-12" style={{ '--i': i, left: `${10 + i * 15}%`, bottom: `${8 + (i % 2) * 16}%` }}>
    <circle cx="30" cy="30" r="28" fill="#c9820f" /><circle cx="30" cy="28" r="27" fill="#f6b93b" /><circle cx="30" cy="28" r="21" fill="none" stroke="#fff1d6" strokeWidth="2" />
    <text x="30" y="38" textAnchor="middle" fontFamily="Mukta, sans-serif" fontWeight="600" fontSize="28" fill="#6b3f05">₹</text>
  </svg>
)

// One picture per question, in the order of FAQS.
const CARDS = [
  <div key="order" className="relative h-40 overflow-hidden bg-[#4c1d0c]">
    <img decoding="async" src={photo('thali_60')} alt="" className="f-zoom h-full w-full object-cover" />
    <a href="#order" onClick={jump} className="btn btn-haldi absolute right-3 bottom-3">थाली चुनें</a>
  </div>,
  <div key="free" className="relative h-36 overflow-hidden bg-[linear-gradient(#fbe3a4,#fdf2d2_70%)]">
    <svg viewBox="0 0 320 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-7 h-14 w-full"><path d="M0 60V34Q50 4 110 30T220 22T320 32V60Z" fill="#a9c48d" /></svg>
    <div className="absolute inset-x-0 bottom-0 h-8 bg-[#3a4246]"><i className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-white/70" /></div>
    <p className="absolute top-3 right-4 rounded-full bg-patta px-3 py-0.5 font-semibold text-malai">3 किमी तक फ्री</p>
    <svg viewBox="0 0 600 400" className="f-ride absolute bottom-2 left-[26%] w-36 overflow-visible"><Scooter /></svg>
  </div>,
  <div key="until" className="flex h-36 items-center justify-center gap-8 bg-dhaniya">
    <Dial hour={10} turns={10} label="लंच, सुबह 10 तक" />
    <Dial hour={5} turns={5} label="डिनर, शाम 5 तक" />
  </div>,
  <div key="pay" className="relative h-36 overflow-hidden bg-patta">
    <svg viewBox="0 0 120 64" className="f-note absolute top-4 left-6 w-36"><rect width="120" height="64" rx="5" fill="#a9c9a2" /><rect x="5" y="5" width="110" height="54" rx="3" fill="none" stroke="#2f6a43" strokeWidth="2" /><circle cx="60" cy="32" r="16" fill="#dfe9d8" stroke="#2f6a43" strokeWidth="2" /><text x="60" y="41" textAnchor="middle" fontFamily="Mukta, sans-serif" fontWeight="600" fontSize="24" fill="#17492f">₹</text></svg>
    <div className="f-upi absolute top-3 right-5 grid h-[7.5rem] w-[4.6rem] place-items-center rounded-xl border-4 border-ink bg-white text-center text-ink">
      <span className="text-sm leading-tight font-semibold">UPI<svg viewBox="0 0 40 40" className="mx-auto mt-1 w-9"><circle cx="20" cy="20" r="19" fill="#1d8a4a" /><path className="f-tick" pathLength="1" d="M11 21L18 28L30 13" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
    </div>
    {[0, 1, 2, 3].map((i) => <Coin key={i} i={i} />)}
  </div>,
  <div key="roti" className="relative h-36 overflow-hidden bg-[radial-gradient(circle_at_35%_50%,#a4531a,#5b2409)]">
    {[0, 1, 2, 3, 4].map((i) => <img decoding="async" key={i} src={photo('dish_roti')} alt="" className="f-roti absolute w-[5.5rem]" style={{ '--i': i, left: `${4 + i * 9.5}%`, top: `${26 - (i % 2) * 8}px` }} />)}
    <p className="f-pop absolute top-1/2 right-4 -mt-10 font-display text-7xl text-haldi" style={{ '--i': 6 }}>5</p>
  </div>,
  <div key="month" className="grid h-40 grid-cols-7 content-center gap-1.5 bg-dhaniya px-5">
    {Array.from({ length: 28 }, (_, i) => (
      <i key={i} className={`f-pop grid h-6 place-items-center rounded-md text-xs font-semibold not-italic ${i === 17 ? 'bg-white text-mirch shadow-[inset_0_0_0_2px_#a91d12]' : 'bg-patta text-malai'}`} style={{ '--i': i / 3 + (i === 17 ? 6 : 0) }}>{i === 17 ? '✕' : '✓'}</i>
    ))}
  </div>,
  <div key="week" className="flex h-32 items-center justify-center gap-1 px-2 bg-[linear-gradient(#1c5f8c,#7fb3b8)]">
    {['सो', 'मं', 'बु', 'गु', 'शु', 'श', 'र'].map((d, i) => (
      <i key={d} className={`f-pop grid shrink-0 place-items-center rounded-full font-semibold not-italic ${i === 6 ? 'h-14 w-14 bg-haldi text-2xl text-ink shadow-[0_0_30px_8px_rgb(255_214_102/.6)]' : 'h-7 w-7 bg-malai text-sm text-ink'}`} style={{ '--i': i * 1.4 }}>{d}</i>
    ))}
  </div>,
]

const SPICES = [['leaf', -160, -210], ['chilli', 170, -230], ['tomato', -215, -40], ['lemon', 222, -60], ['curry', -190, 150], ['pea', 205, 130], ['leaf', 150, 240], ['chana', -130, 250]]

function Ticks({ on }) {
  return <svg viewBox="0 0 22 12" className={`mb-1.5 ml-2 w-5 shrink-0 transition-colors duration-300 ${on ? 'text-[#1678b8]' : 'text-ink/40'}`} aria-hidden="true"><path d="M1 6.5L5 10.5L13 1.5M8.5 9.5L9.5 10.5L18 1.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

export function Faq() {
  const [chat, setChat] = useState([]) // { id, i, step }: 0 sent, 1 typing, 2 answered
  const box = useRef(null)
  const timers = useRef([])
  const count = useRef(0)

  const ask = useCallback((i) => {
    timers.current.forEach(clearTimeout)
    const id = ++count.current
    const step = (n) => setChat((c) => c.map((m) => (m.id === id ? { ...m, step: n } : m)))
    setChat((c) => [...c.map((m) => ({ ...m, step: 2 })), { id, i, step: still() ? 2 : 0 }].slice(-8))
    timers.current = still() ? [] : [setTimeout(step, 450, 1), setTimeout(step, 1500, 2)]
  }, [])

  // The first question asks itself when the phone comes into view, to show how this works.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      if (!count.current) ask(0)
    }, { threshold: 0.35 })
    io.observe(box.current)
    return () => {
      io.disconnect()
      timers.current.forEach(clearTimeout)
    }
  }, [ask])

  useEffect(() => {
    const b = box.current
    b.scrollTo({ top: b.scrollHeight, behavior: still() ? 'auto' : 'smooth' })
  }, [chat])

  const asked = new Set(chat.map((m) => m.i))
  const answered = Math.max(0, ...chat.filter((m) => m.step === 2).map((m) => m.id))
  return (
    <section id="faq" className="scroll-mt-16 overflow-hidden bg-haldi text-ink">
      <div className="wrap grid grid-cols-1 items-center gap-12 py-20 lg:grid-cols-[1.25fr_1fr] lg:gap-16 lg:py-28">
        <div>
          <h2 className="h2 rise">अक्सर पूछे जाने वाले सवाल</h2>
          <p className="rise mt-4 text-xl">सवाल दबाइए, जवाब फ़ोन पर आएगा।</p>
          <ul className="mt-10 hidden flex-col items-start gap-3.5 lg:flex">
            {FAQS.map(([q], i) => (
              <li key={q} className="rise" style={{ '--d': `${i * 70}ms`, marginLeft: `${[0, 3.5, 1.2, 5, 2.2, 0.4, 3][i % 7]}rem` }}>
                <button type="button" onClick={() => ask(i)} className={`f-ask ${asked.has(i) ? 'bg-patta text-malai' : 'bg-malai'}`}>{q}</button>
              </li>
            ))}
          </ul>
        </div>

        <div className="rise relative mx-auto w-full max-w-[24rem]">
          {answered > 0 && (
            <div key={answered} className="pointer-events-none absolute top-1/2 left-1/2" aria-hidden="true">
              {SPICES.map(([kind, x, y], i) => <span key={i} className="f-spice absolute -m-6 h-12 w-12" style={{ '--x': `${x}px`, '--y': `${y}px`, '--i': i }}><Bit kind={kind} /></span>)}
            </div>
          )}
          <div className="relative flex h-[41rem] flex-col overflow-hidden rounded-[2.6rem] border-[10px] border-ink bg-[#f3e6cc] shadow-[0_50px_70px_-30px_rgb(70_35_0/.75)] lg:rotate-2">
            <div className="flex items-center gap-3 bg-patta px-5 py-3.5 text-malai">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-haldi font-display text-2xl text-ink" aria-hidden="true">A</span>
              <p className="leading-tight"><b className="block text-lg font-semibold">Aastha Tiffin Service</b><span className="text-malai/85">सवाल और जवाब</span></p>
            </div>
            <div ref={box} role="log" tabIndex={0} aria-label="सवाल और जवाब" className="f-wall min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
              {chat.map((m) => (
                <div key={m.id} className="space-y-3">
                  <p className="f-in f-mine ml-auto flex w-fit items-end max-w-[88%] rounded-2xl rounded-br-sm bg-[#cfeebc] px-4 py-2 text-lg shadow-sm">{FAQS[m.i][0]}<Ticks on={m.step > 0} /></p>
                  {m.step === 1 && <p className="f-in f-dots flex w-fit gap-1.5 rounded-2xl rounded-bl-sm bg-white px-4 py-4 shadow-sm" aria-hidden="true"><i /><i /><i /></p>}
                  {m.step === 2 && (
                    <div className="f-in w-[92%] overflow-hidden rounded-2xl rounded-bl-sm bg-white shadow-sm">
                      <div aria-hidden={m.i ? true : undefined}>{CARDS[m.i]}</div>
                      <p className="px-4 py-3 text-lg leading-snug">{FAQS[m.i][1]}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="border-t border-ink/10 bg-white p-3">
              <ul className="f-strip -mx-3 mb-3 flex gap-2 overflow-x-auto px-3 lg:hidden">
                {FAQS.map(([q], i) => (
                  <li key={q} className="shrink-0">
                    <button type="button" onClick={() => ask(i)} className={`min-h-11 cursor-pointer rounded-full px-4 font-semibold ${asked.has(i) ? 'bg-patta text-malai' : 'bg-haldi'}`}>{q}</button>
                  </li>
                ))}
              </ul>
              <a href={wa('नमस्ते, मुझे टिफ़िन के बारे में कुछ पूछना है।')} target="_blank" rel="noreferrer" className="btn btn-patta w-full">कुछ और पूछना है? WhatsApp करें</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
