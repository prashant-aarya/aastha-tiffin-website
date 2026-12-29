import { useEffect } from 'react'
import { Cooking } from './Cooking.jsx'
import { still } from './Delivery.jsx'
import { Stepper } from './Forms.jsx'
import { SHOW_PRICES, THALIS, photo, wa } from './data.js'

const Head = ({ title, children, className = '' }) => (
  <div className={`rise max-w-3xl ${className}`}>
    <h2 className="h2">{title}</h2>
    <p className="mt-3 text-xl opacity-85">{children}</p>
  </div>
)

const letters = (text, from = 0) => [...text].map((c, i) => <span key={i} className="ink-letter" style={{ '--i': from + i }}>{c === ' ' ? '\u00a0' : c}</span>)

/** Words that come into focus one after another. Text between *stars* gets a marker stroke. */
function Words({ text, from }) {
  let i = from
  return text.split('*').map((part, k) => {
    const words = part.split(' ').filter(Boolean).map((w) => <span key={i} className="word" style={{ '--i': i++ }}>{w} </span>)
    return k % 2 ? <span key={k} className="marker" style={{ '--i': i }}>{words}</span> : words
  })
}

/** A scalloped window arch, in a 100 x 100 box. The photo is cut to it and the gold line follows it. */
const ARCH = 'M50 0C54 4.5 60 6.5 67 6.5A11 11 0 0 1 83 11A10 10 0 0 1 94 22A9.5 9.5 0 0 1 97.5 37V97Q97.5 100 94.5 100H5.5Q2.5 100 2.5 97V37A9.5 9.5 0 0 1 6 22A10 10 0 0 1 17 11A11 11 0 0 1 33 6.5C40 6.5 46 4.5 50 0Z'

function Jharokha({ children }) {
  return (
    <div className="rise arch relative mx-auto aspect-square w-full max-w-[40rem]">
      <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible">
        <clipPath id="arch" clipPathUnits="objectBoundingBox"><path d={ARCH} transform="scale(.01)" /></clipPath>
        <path d={ARCH} className="arch-line" pathLength="1" fill="none" stroke="var(--color-haldi)" strokeWidth=".7" />
      </svg>
      <div className="arch-photo absolute inset-[3.2%] bg-night" style={{ clipPath: 'url(#arch)' }}>{children}</div>
    </div>
  )
}

export function About() {
  return (
    <section id="about" className="scroll-mt-16 overflow-hidden">
      <div className="wrap grid items-center gap-12 py-20 lg:grid-cols-2 lg:gap-20 lg:py-28">
        <Jharokha><Cooking /></Jharokha>
        <div className="rise ink">
          <h2 className="h2" aria-label="About Us"><span aria-hidden="true">{letters('About Us')}</span></h2>
          <p className="ink-line mt-3 w-fit pb-2 font-display text-2xl leading-snug text-patta">माँ के हाथ का खाना, आपके दरवाज़े तक</p>
          <p className="mt-5 text-lg text-ink/80"><Words from={0} text="आस्था टिफ़िन सर्विस एक सीधी-सी सोच से शुरू हुई: घर से दूर रहने वाले छात्र हों या दिन भर काम करने वाले लोग, सबको रोज़ *घर जैसा खाना* मिलना चाहिए।" /></p>
          <p className="mt-4 text-lg text-ink/80"><Words from={28} text="हर सुबह नकुड़ की हमारी रसोई में *ताज़ी सब्ज़ी* कटती है, दाल चढ़ती है और रोटियाँ हाथ से बेली जाती हैं। खाना *उसी दिन बनता है* और उसी दिन पहुँचता है।" /></p>
        </div>
      </div>
    </section>
  )
}

/** A thali photo cut to its plate. It rolls in on arrival and turns under the pointer. */
function Plate({ t }) {
  return (
    <div className="plate mx-auto -mt-16 w-[min(78%,19rem)]">
      <div className="plate-turn aspect-square overflow-hidden rounded-full shadow-[0_26px_40px_-14px_rgb(0_0_0/.6)]">
        <img decoding="async" src={photo(t.photo)} alt={`${t.name} on a steel plate`} loading="lazy" width="900" height="900" className="h-full w-full object-cover" style={{ transform: t.crop }} />
      </div>
    </div>
  )
}

export function Plans({ cart, set, onOrder }) {
  return (
    <section id="plans" className="scroll-mt-16">
      <div className="wrap py-20 lg:py-28">
        <Head title="Tiffin Plans & Pricing">एक दिन का टिफ़िन लीजिए या पूरे महीने का। 3 किमी तक डिलीवरी फ्री।</Head>
        <div className="mt-32 grid gap-x-8 gap-y-28 lg:grid-cols-3">
          {THALIS.map((t, i) => (
            <article key={t.id} className="rise" style={{ '--d': `${i * 120}ms` }}>
              <div className="tilt glow flex h-full flex-col rounded-2xl bg-patta px-7 pb-7 text-malai">
                <Plate t={t} />
                <h3 className="mt-6 font-display text-3xl">{t.hi}</h3>
                <p className="text-malai/80">{t.line}</p>
                <ul className="mt-5 grid grid-cols-2 gap-x-5">
                  {t.has.map((x) => <li key={x} className="border-t border-malai/20 py-2.5">{x}</li>)}
                </ul>
                <Price text={SHOW_PRICES ? `₹${t.price}` : 'Price on Request'} ask={!SHOW_PRICES && `नमस्ते! ${t.name} का दाम बताइए।`} />
                <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                  <button className="btn btn-haldi" onClick={() => onOrder(t.id)}>ऑर्डर करें</button>
                  <Stepper item={t} cart={cart} set={set} dark />
                </div>
              </div>
            </article>
          ))}
          <article className="rise" style={{ '--d': '240ms' }}>
            <div className="tilt glow glow-dark flex h-full flex-col rounded-2xl bg-haldi px-7 pb-7">
              <Calendar />
              <h3 className="mt-6 font-display text-3xl">मंथली प्लान</h3>
              <p className="text-ink/80">महीने भर, खाने की चिंता नहीं</p>
              <ul className="mt-5">
                {['रोज़ ऑर्डर करने की ज़रूरत नहीं', 'हफ़्ते के सातों दिन', 'एक दिन पहले बताकर छुट्टी'].map((x) => <li key={x} className="border-t border-ink/20 py-2.5">{x}</li>)}
              </ul>
              <Price text="Price on Request" ask="नमस्ते! मुझे महीने के टिफ़िन प्लान का दाम जानना है।" dark />
              <div className="mt-auto pt-5">
                <a href={wa('नमस्ते! मुझे महीने का टिफ़िन शुरू करना है। दाम और जानकारी दीजिए।')} target="_blank" rel="noreferrer" className="btn btn-patta">मंथली टिफ़िन पूछें</a>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}

const Price = ({ text, ask, dark }) => ask ? (
  <a href={wa(ask)} target="_blank" rel="noreferrer" className={`mt-4 flex items-baseline justify-between gap-3 border-t pt-4 ${dark ? 'border-ink/20' : 'border-malai/20'}`}>
    <span className={`font-display text-2xl whitespace-nowrap ${dark ? '' : 'text-haldi'}`}>{text}</span>
    <span className="font-semibold underline underline-offset-4">दाम पूछें</span>
  </a>
) : (
  <p className="mt-4 flex items-baseline gap-3 border-t border-malai/20 pt-3"><span className="font-display text-5xl text-haldi">{text}</span>एक थाली</p>
)

/** Thirty days that fill up one by one when the card arrives. */
function Calendar() {
  return (
    <div aria-hidden="true" className="cal mx-auto -mt-16 aspect-square w-[min(78%,19rem)] rounded-2xl bg-paper p-5 shadow-[0_26px_40px_-14px_rgb(0_0_0/.45)]">
      <p className="font-display text-xl">पूरे 30 दिन</p>
      <div className="mt-3 grid grid-cols-6 gap-1.5">
        {Array.from({ length: 30 }, (_, i) => (
          <span key={i} style={{ '--i': i }} className="day grid aspect-square place-items-center rounded-md bg-patta text-sm font-semibold text-malai">{i + 1}</span>
        ))}
      </div>
    </div>
  )
}

/** Cards lean toward the pointer and carry a soft light with it. */
export function useCardEffects() {
  useEffect(() => {
    if (still() || !matchMedia('(hover: hover)').matches) return
    let last
    const clear = () => last?.style.removeProperty('transform')
    const move = (e) => {
      const c = e.target.closest?.('.tilt')
      if (last && last !== c) clear()
      last = c
      if (!c) return
      const r = c.parentElement.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width
      const y = (e.clientY - r.top) / r.height
      c.style.setProperty('--mx', `${x * 100}%`)
      c.style.setProperty('--my', `${y * 100}%`)
      c.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 9}deg) rotateY(${(x - 0.5) * 9}deg) translateY(-6px)`
    }
    addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerleave', clear)
    return () => {
      removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', clear)
    }
  }, [])
}
