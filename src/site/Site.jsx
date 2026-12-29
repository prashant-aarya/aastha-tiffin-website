import { useEffect, useMemo, useRef, useState } from 'react'
import { Delivery, ride, still } from './Delivery.jsx'
import { Faq } from './Faq.jsx'
import { Footer } from './Footer.jsx'
import { Contact } from './Contact.jsx'
import { Order } from './Order.jsx'
import { About, Plans, useCardEffects } from './Sections.jsx'
import { Help } from './Help.jsx'
import { Khal } from './Khal.jsx'
import { Place } from './Place.jsx'
import { Reviews } from './Reviews.jsx'
import { Why } from './Why.jsx'
import { Menu } from './Menu.jsx'
import { PRICED, REVIEWS, SHOW_PRICES, openSlots, pretty, tel } from './data.js'

function go(href) {
  const to = document.querySelector(href)
  // From inside the film a smooth scroll would play all of it at once: cut instead.
  const far = Math.abs(href === '#top' ? scrollY : to.getBoundingClientRect().top) > innerHeight * 4 // the film is pinned, so it cannot be measured
  const behavior = far || still() || href === '#order' ? 'instant' : 'smooth'
  if (href === '#top') scrollTo({ top: 0, behavior })
  else to.scrollIntoView({ behavior })
  history.replaceState(null, '', href)
}

/** Click handler for in-page links. Every link to #order sends the scooter off first. */
export function jump(e) {
  const href = e.currentTarget.getAttribute('href')
  e.preventDefault()
  if (href === '#order') ride({ text: 'आपका टिफ़िन तैयार है, चलिए!', behind: () => go(href) })
  else go(href)
}

const LINKS = [
  ['#top', 'Home'], ['#about', 'About'], ['#menu', 'Our Daily Menu'], ['#plans', 'Plans & Pricing'], ['#why', 'Why Choose Us'], ['#reviews', REVIEWS.length ? 'Reviews' : 'Our Promise'],
  ['#contact-order', 'Contact & Order'],
]

function Nav({ count }) {
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const f = () => setSolid(document.getElementById('site').getBoundingClientRect().top < 90)
    addEventListener('scroll', f, { passive: true })
    f()
    return () => removeEventListener('scroll', f)
  }, [])
  useEffect(() => {
    if (!open) return
    const k = (e) => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [open])
  return (
    <header className={`fixed inset-x-0 top-0 z-40 text-malai transition-colors duration-300 ${solid || open ? 'bg-patta-deep shadow-lg shadow-black/20' : ''}`}>
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <a href="#top" onClick={jump} className="font-display text-xl whitespace-nowrap">Aastha Tiffin</a>
        <nav aria-label="Main" className="hidden items-center gap-5 whitespace-nowrap xl:flex">
          {LINKS.map(([h, t]) => (
            <a key={h} href={h} onClick={jump} className="link">{t}</a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a href={tel} className="hidden px-3 py-2 font-semibold whitespace-nowrap sm:block xl:hidden 2xl:block">{pretty}</a>
          <a href="#order" onClick={jump} className="btn btn-haldi px-4">
            ऑर्डर करें{count > 0 && <span className="ml-1 tabular-nums">({count})</span>}
          </a>
          <button className="grid h-11 w-11 place-items-center xl:hidden" aria-expanded={open} aria-controls="mnav" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d={open ? 'M5 5l14 14M19 5L5 19' : 'M3 7h18M3 12h18M3 17h18'} />
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <nav id="mnav" aria-label="Mobile" className="wrap grid max-h-[calc(100svh-4rem)] overflow-y-auto pb-5 text-lg xl:hidden">
          {LINKS.map(([h, t]) => (
            <a key={h} href={h} onClick={(e) => { jump(e); setOpen(false) }} className="border-t border-malai/15 py-3">{t}</a>
          ))}
        </nav>
      )}
    </header>
  )
}

const span = (m) => (m >= 60 ? `${Math.floor(m / 60)} घंटे ${m % 60} मिनट` : `${m} मिनट`)

/** What can be ordered right now, and how long that stays open. */
function Now({ slot }) {
  return (
    <section aria-label="Order timings" className="bg-patta-deep text-malai">
      <div className="wrap grid gap-x-12 gap-y-8 py-12 md:grid-cols-[1.6fr_1fr_1fr] md:items-center">
        <div>
          <p className="font-display text-[clamp(1.7rem,3vw,2.6rem)] leading-tight">{slot.day} का {slot.hi} अभी बुक हो सकता है</p>
          <p className="mt-2 text-lg text-haldi tabular-nums">ऑर्डर बंद होने में {span(slot.left)} बाकी</p>
        </div>
        <div>
          <p className="text-lg font-semibold">लंच: 12 से 2 बजे</p>
          <p className="text-malai/80">ऑर्डर सुबह 10 बजे तक</p>
        </div>
        <div>
          <p className="text-lg font-semibold">डिनर: शाम 7 से 8 बजे</p>
          <p className="text-malai/80">ऑर्डर शाम 5 बजे तक</p>
        </div>
      </div>
    </section>
  )
}

/** Phones: call and order stay under the thumb once the film is over. */
function Dock({ total }) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const seen = { film: true }
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (seen[e.target.id] = e.isIntersecting))
      setOn(seen.site && !seen.film && !seen.order && !seen.contact)
    })
    for (const id of ['film', 'site', 'order', 'contact']) io.observe(document.getElementById(id))
    return () => io.disconnect()
  }, [])
  return (
    <div data-up={on || undefined} className={`c-under fixed inset-x-0 bottom-0 z-30 flex gap-2 bg-patta-deep p-3 text-malai transition-[translate,visibility] duration-300 lg:hidden ${on ? '' : 'invisible translate-y-full'}`}>
      <a href={tel} className="btn btn-line flex-1">कॉल करें</a>
      <a href="#order" onClick={jump} className="btn btn-haldi flex-[1.6]">{SHOW_PRICES && total ? `₹${total}, ऑर्डर करें` : 'ऑर्डर करें'}</a>
    </div>
  )
}

export default function Site({ film }) {
  const [cart, setCart] = useState({})
  const [now, setNow] = useState(Date.now)
  const set = (id, n) => setCart((c) => ({ ...c, [id]: Math.max(0, n) }))
  const slots = useMemo(() => openSlots(now), [now])
  const total = PRICED.reduce((s, i) => s + i.price * (cart[i.id] || 0), 0)
  const count = Object.values(cart).reduce((a, b) => a + b, 0)

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 20000)
    return () => clearInterval(t)
  }, [])
  useCardEffects()
  const order = (id) =>
    ride({
      text: 'टिफ़िन स्कूटर पर रख दिया, चलिए!',
      behind: () => {
        setCart((c) => ({ ...c, [id]: c[id] || 1 }))
        go('#order')
      },
    })
  useEffect(() => {
    if (still()) return
    const all = document.querySelectorAll('.rise, .reveal')
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (!e.isIntersecting && e.boundingClientRect.top > 0) return
        e.target.dataset.rise = 'up'
        io.unobserve(e.target)
      }),
      { rootMargin: '0px 0px -10% 0px' },
    )
    all.forEach((n) => {
      n.dataset.rise = 'wait'
      io.observe(n)
    })
    return () => io.disconnect()
  }, [])

  return (
    <>
      <Nav count={count} />
      <main>
        <div id="film">{film}</div>
        <div id="site" className="relative z-10 bg-paper text-ink">
          <Now slot={slots[0]} />
          <About />
          <Menu cart={cart} set={set} onOrder={order} />
          <Khal />
          <Plans cart={cart} set={set} onOrder={order} />
          <Why />
          <Reviews />
          <Faq />
          <div id="contact-order">
            <Order cart={cart} set={set} />
            <Contact />
            <Place />
          </div>
        </div>
      </main>
      <Footer />
      <Dock total={total} />
      <Help cart={cart} set={set} slots={slots} />
      <Delivery />
    </>
  )
}
