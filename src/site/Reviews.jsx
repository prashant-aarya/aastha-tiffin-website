import { useEffect, useRef, useState } from 'react'
import { still } from './Delivery.jsx'
import { Field, Sent, bad, needName, read } from './Forms.jsx'
import { REVIEWS, SHOP, SPECIALS, photo, wa } from './data.js'

/*
 * Sliding review cards: a food photo with the review in a speech bubble. Reviews come from REVIEWS in data.js; while that
 * list is empty the shop's own promises (SPECIALS) stand in, signed by the kitchen and without stars. A sent review goes to the shop's WhatsApp and shows only in the
 * writer's own browser until it is added to data.js.
 */
const PHOTOS = ['gallery_sabzi', 'thali_80', 'gallery_dal_chawal', 'gallery_thali', 'aloo_paratha', 'thali_60']
const BUBBLE = 'M67 340A275 205 0 1 1 185 402C140 445 80 462 30 466C15 467 18 450 28 447C60 432 72 390 67 340Z'
const KEY = 'aastha-review'
const STAR = 'M12 1.8L15.1 8.3L22.2 9.2L17 14.1L18.3 21.2L12 17.7L5.7 21.2L7 14.1L1.8 9.2L8.9 8.3Z'
const FIVE = [1, 2, 3, 4, 5]

const Star = ({ on }) => <svg viewBox="0 0 24 24" className={`r-star ${on ? 'is-on' : ''}`} aria-hidden="true"><path d={STAR} /></svg>
const Stars = ({ n }) => <span role="img" aria-label={`5 में से ${n} तारे`} className="flex">{FIVE.map((i) => <Star key={i} on={i <= n} />)}</span>

function Card({ r, i }) {
  return (
    <figure className="r-card" style={{ '--i': i }}>
      <img decoding="async" draggable="false" src={photo(r.photo || PHOTOS[i % PHOTOS.length])} alt="" width="900" height="900" className="r-photo" />
      <div className="r-bubble">
        <svg viewBox="0 0 575 485" preserveAspectRatio="none" className={i % 2 ? '-scale-x-100' : ''} aria-hidden="true"><path d={BUBBLE} fill="#8d8f8a" transform="translate(9 13)" /><path d={BUBBLE} fill="#fff" /></svg>
        <div className="r-say" data-long={r.text.length > 70 || undefined}>
          {r.stars && <Stars n={r.stars} />}
          <svg viewBox="0 0 60 42" className="r-quote" aria-hidden="true"><path id="r-q" d="M25 1C10 5 1 15 1 28C1 36 6 41 13 41C20 41 25 36 25 29C25 22 20 18 13 18C13 12 18 7 26 4Z" /><use href="#r-q" x="32" /></svg>
          {r.stars ? <blockquote>{r.text}</blockquote> : <><h3 className="r-title">{r.title}</h3><p className="r-text">{r.text}</p></>}
          <figcaption><b>{r.name}</b>{r.place && <span>{r.place}</span>}</figcaption>
        </div>
      </div>
      <p className="r-strip" aria-hidden="true">{SHOP.name}, नकुड़</p>
    </figure>
  )
}

/**
 * The cards move only while the page is scrolled: down slides them left, up brings them back. They can also be dragged.
 * They ease to a stop, lean a little with the speed, and nothing runs while they rest.
 */
const PER_PIXEL = 1.5
function Slider({ items }) {
  const copies = Math.ceil(10 / items.length) + 1 // always wider than the widest screen
  const box = useRef(null)
  const track = useRef(null)
  useEffect(() => {
    if (still()) return // then the row is an ordinary sideways scroller
    const el = box.current
    let pos = 0, to = 0, raf = 0, last = 0, y = scrollY, seen = false, drag = null
    const frame = (now) => {
      const dt = Math.min(50, now - (last || now - 16))
      last = now
      const step = (to - pos) * (1 - Math.exp(-dt / 110))
      pos += step
      const rest = Math.abs(to - pos) < 0.3
      if (rest) pos = to
      const loop = track.current.offsetWidth / copies
      track.current.style.transform = `translate3d(${-(((pos % loop) + loop) % loop)}px, 0, 0)`
      el.style.setProperty('--lean', `${rest ? 0 : Math.max(-5, Math.min(5, (step / dt) * 2.2)).toFixed(2)}deg`)
      raf = rest ? 0 : requestAnimationFrame(frame)
      if (rest) last = 0
    }
    const move = (d) => {
      to += d
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const scroll = () => {
      const d = scrollY - y
      y = scrollY
      if (seen && d && Math.abs(d) < innerHeight) move(d * PER_PIXEL) // a jump from a menu link is not scrolling
    }
    const down = (e) => { drag = e.button ? null : e.clientX }
    const pull = (e) => {
      if (drag === null) return
      move((drag - e.clientX) * 1.2)
      drag = e.clientX
    }
    const up = () => { drag = null }
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting })
    io.observe(el)
    addEventListener('scroll', scroll, { passive: true })
    el.addEventListener('pointerdown', down)
    addEventListener('pointermove', pull, { passive: true })
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      removeEventListener('scroll', scroll)
      el.removeEventListener('pointerdown', down)
      removeEventListener('pointermove', pull)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
    }
  }, [copies])
  return (
    <div ref={box} className="r-slider">
      <ul ref={track} className="r-track">
        {Array.from({ length: copies }, (_, c) => items.map((r, k) => <li key={`${c}-${k}`} aria-hidden={c > 0 || undefined}><Card r={r} i={k} /></li>))}
      </ul>
    </div>
  )
}

const saved = () => {
  try {
    const r = JSON.parse(localStorage.getItem(KEY))
    return r?.text && r?.name ? r : null
  } catch { return null }
}

export function Reviews() {
  const dialog = useRef(null)
  const [mine, setMine] = useState(saved)
  const [stars, setStars] = useState(5)
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState('')

  const open = () => {
    setStars(5)
    setErrors({})
    dialog.current.showModal()
  }
  const submit = (e) => {
    e.preventDefault()
    const v = read(e.currentTarget, { text: (x) => x.length < 2 && 'दो शब्द ज़रूर लिखें', name: needName }, setErrors)
    if (!v) return
    const r = { stars, name: v.name, place: v.place, text: v.text }
    const url = wa(['*Review*', `${'⭐'.repeat(stars)} (${stars}/5)`, `Name: ${v.name}`, v.place && `Place: ${v.place}`, '', v.text].filter((x) => x || x === '').join('\n'))
    try { localStorage.setItem(KEY, JSON.stringify(r)) } catch { /* private window: it is still sent */ }
    setMine(r)
    setSent(url)
    dialog.current.close()
    const w = window.open(url, '_blank')
    if (w) w.opener = null
    else location.href = url
  }

  return (
    <section id="reviews" className="r-wall scroll-mt-10 overflow-hidden text-ink">
      <div className="wrap flex flex-wrap items-end justify-between gap-x-10 gap-y-7 pt-20 pb-12 lg:pt-24">
        <div>
          <h2 className="h2 rise">{REVIEWS.length ? 'ग्राहक क्या कहते हैं' : 'आपसे हमारा वादा'}</h2>
          <p className="rise mt-2 text-xl text-ink/80">खाना पसंद आया? दो लाइन आप भी लिख दीजिए।</p>
        </div>
        <div className="rise flex flex-wrap gap-3">
          <button type="button" className="btn btn-patta text-lg" onClick={open}>अपना रिव्यू लिखें</button>
        </div>
      </div>
      {mine && (
        <div key={mine.text} className="r-mine wrap flex flex-wrap items-center gap-x-10 gap-y-4 pb-14" role={sent ? 'status' : undefined}>
          <Card r={mine} i={0} />
          <div className="max-w-md text-xl"><p>यह आपका रिव्यू है। अभी सिर्फ़ आपको दिख रहा है।</p>{sent && <Sent url={sent} what="रिव्यू" />}</div>
        </div>
      )}
      <Slider items={REVIEWS.length ? REVIEWS : SPECIALS} />

      <dialog ref={dialog} aria-labelledby="r-title" className="r-dialog" onClick={(e) => e.target === dialog.current && dialog.current.close()}>
        <form onSubmit={submit} onInput={(e) => errors[e.target.name] && setErrors(({ [e.target.name]: _, ...rest }) => rest)} noValidate className="o-slip grid gap-5 text-ink">
          <div className="flex items-start justify-between gap-4">
            <h3 id="r-title" className="font-display text-3xl">अपना रिव्यू लिखें</h3>
            <button type="button" aria-label="बंद करें" className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center" onClick={() => dialog.current.close()}>
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
            </button>
          </div>
          <fieldset className="r-rate">
            <legend className="sr-only">तारे</legend>
            {FIVE.map((i) => (
              <label key={i}><input type="radio" name="stars" value={i} checked={stars === i} onChange={() => setStars(i)} className="sr-only" aria-label={`${i} तारे`} /><Star on={i <= stars} /></label>
            ))}
          </fieldset>
          <Field label="खाना कैसा लगा?" id="r-text" error={errors.text}><textarea id="r-text" name="text" rows="2" maxLength={150} className="o-line o-lines" {...bad(errors, 'text', 'r-text')} /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="नाम" id="r-name" error={errors.name}><input id="r-name" name="name" autoComplete="name" maxLength={40} className="o-line" {...bad(errors, 'name', 'r-name')} /></Field>
            <Field label="मोहल्ला" hint="(ज़रूरी नहीं)" id="r-place"><input id="r-place" name="place" maxLength={40} className="o-line" /></Field>
          </div>
          <button className="btn btn-patta w-full rounded-full py-3 text-xl">WhatsApp पर भेजें</button>
        </form>
      </dialog>
    </section>
  )
}
