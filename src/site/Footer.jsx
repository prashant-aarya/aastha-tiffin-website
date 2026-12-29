import { useEffect, useRef } from 'react'
import { jump } from './Site.jsx'
import { SHOP, phones, wa } from './data.js'

/*
 * A short footer: a turmeric-yellow cloth with one hot tiffin on it. When it comes into view the lid lifts, steam rises
 * and the lid settles again. Pointing at the tiffin opens it too. Pictures: tools/tiffin.js.
 */
const still = (n) => `${import.meta.env.BASE_URL}stills/${n}.webp`
let k = 0
const NAME = SHOP.name.split(' ').map((w) => [w, [...w].map((c) => [c, k++])])

export function Footer() {
  const root = useRef(null)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= 0.4) root.current.dataset.on = ''
      else if (!e.isIntersecting) delete root.current.dataset.on
    }, { threshold: [0, 0.4] })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])
  return (
    <footer ref={root} className="k-cloth relative z-10 text-ink">
      <div className="wrap grid grid-cols-[7rem_1fr] items-center gap-x-5 gap-y-6 pt-8 pb-5 sm:grid-cols-[9rem_1fr] md:grid-cols-[8.5rem_1fr_auto] lg:grid-cols-[13rem_1fr_auto] lg:gap-x-10 lg:pt-9">
        <div className="k-tiffin" aria-hidden="true">
          <i className="k-shade" />
          <img decoding="async" src={still('tiffin')} alt="" width="760" height="1000" loading="lazy" />
          <span className="k-steam">{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ '--i': i }} />)}</span>
          <img decoding="async" src={still('tiffin-lid')} alt="" width="760" height="1000" loading="lazy" className="k-lid" />
        </div>
        <div>
          <p aria-label={SHOP.name} className="font-display text-[clamp(2rem,4.3vw,4rem)] leading-[1.08] text-mirch">
            {NAME.map(([w, cs]) => <span key={w} aria-hidden="true"><span className="inline-block whitespace-nowrap">{cs.map(([c, i]) => <span key={i} className="k-letter" style={{ '--i': i }}>{c}</span>)}</span>{' '}</span>)}
          </p>
          <p className="mt-2 text-lg font-semibold text-balance lg:text-xl">स्वाद भी, सेहत भी, घर जैसा एहसास भी।</p>
        </div>
        <div className="col-span-2 md:col-span-1">
          {phones.map(({ tel, pretty }) => <a key={tel} href={tel} className="block w-fit font-display text-3xl leading-tight whitespace-nowrap tabular-nums">{pretty}</a>)}
          <address className="mt-1 text-lg leading-snug not-italic">{SHOP.address[0]},<br />{SHOP.address[1]}, Saharanpur</address>
          <div className="mt-4 flex flex-wrap gap-3">
            <a href="#order" onClick={jump} className="btn btn-patta">ऑर्डर करें</a>
            <a href={wa('नमस्ते! मुझे टिफ़िन के बारे में जानकारी चाहिए।')} target="_blank" rel="noreferrer" className="btn shadow-[inset_0_0_0_1.5px_var(--color-ink)] hover:bg-ink hover:text-malai">WhatsApp करें</a>
          </div>
        </div>
      </div>
      <p className="wrap pb-24 lg:pb-4 lg:text-right">© {new Date().getFullYear()} {SHOP.name}, Nakur</p>
    </footer>
  )
}
