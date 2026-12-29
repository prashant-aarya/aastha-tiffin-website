import { useEffect, useRef, useState } from 'react'
import { still } from './Delivery.jsx'
import { Field, Sent, bad, needName, needPhone, read } from './Forms.jsx'
import { SHOP, cleanPhone, phones, wa } from './data.js'
import { Water } from './water.js'

const BASE = import.meta.env.BASE_URL
const TOPICS = [
  ['Question', 'कोई सवाल', 'lemon'],
  ['Monthly tiffin plan', 'मंथली प्लान', 'tomato'],
  ['Bulk or party order', 'ज़्यादा लोगों का ऑर्डर', 'capsicum'],
  ['Feedback', 'सुझाव या तारीफ़', 'carrot'],
  ['Complaint', 'शिकायत', 'chilli'],
]

export function Contact() {
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState('')
  const [shut, setShut] = useState(false)
  const [paused, setPaused] = useState(false)
  const section = useRef(null)
  const canvas = useRef(null)
  const gap = useRef(null)
  const box = useRef(null)
  const water = useRef(null)
  const hold = useRef(false)

  useEffect(() => {
    const el = section.current
    const sea = new Water(canvas.current, BASE)
    water.current = sea
    let raf = 0, last = 0, late = 0, started = false, seen = false, off = false
    const timers = []
    const measure = () => {
      const s = el.getBoundingClientRect(), g = gap.current.getBoundingClientRect(), b = box.current.parentElement.getBoundingClientRect()
      const beside = b.top < g.top // the form stands beside the text, not below it
      sea.size(el.clientWidth, Math.round(g.top - s.top + g.height * 0.56), beside ? b.left - s.left - 8 : el.clientWidth)
      if (!raf && started) sea.draw()
    }
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      late = Math.min(late + (now - (last || now)) / 1000, 0.05)
      last = now
      while (late >= 1 / 60) { sea.step(1 / 60); late -= 1 / 60 }
      sea.draw()
      // The tiffin box rides the waves, but holds still while someone writes in it.
      const x = sea.wall + 260, calm = sea.wall >= sea.w || box.current.contains(document.activeElement)
      const lift = calm ? 0 : (sea.surface(x) - sea.level) * 0.5, tip = calm ? 0 : (sea.surface(x + 160) - sea.surface(x - 160)) * 0.03
      box.current.style.transform = `translateY(${lift.toFixed(2)}px) rotate(${tip.toFixed(3)}deg)`
    }
    const run = () => {
      const go = seen && !hold.current && !still() && !document.hidden
      if (go && !raf) { last = 0; raf = requestAnimationFrame(frame) }
      if (!go && raf) { cancelAnimationFrame(raf); raf = 0 }
    }
    sea.run = run
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    const near = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      run()
      if (!seen || started) return
      started = true
      sea.ready().then(() => {
        if (off) return
        const n = Math.max(6, Math.min(11, Math.round(sea.wall / 80)))
        if (still()) { // no motion: show the water with everything already afloat
          for (let i = 0; i < n; i++) sea.drop(undefined, sea.wall * ((i + 0.5) / n), sea.level)
          for (let i = 0; i < 400; i++) sea.step(1 / 60)
          sea.drops = []
          sea.draw()
        } else for (let i = 0; i < n; i++) timers.push(setTimeout(() => sea.drop(), 250 + i * 260))
      })
    }, { rootMargin: '0px 0px -25% 0px' })
    near.observe(el)
    // Unpack the vegetables and paint the water once well before anyone gets here.
    const early = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      early.disconnect()
      sea.ready().then(() => !off && !started && sea.draw())
    }, { rootMargin: '1800px' })
    early.observe(el)

    let px = 0, py = 0, pt = 0
    const at = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
    const move = (e) => {
      const [x, y] = at(e), dt = Math.max(8, e.timeStamp - pt) / 1000
      if (raf && dt < 0.2) sea.stir(x, y, (x - px) / dt, (y - py) / dt)
      px = x; py = y; pt = e.timeStamp
    }
    const tap = (e) => {
      if (!raf || e.target.closest('a, button, form, input, label')) return
      const [x] = at(e)
      if (x < sea.wall) sea.drop(undefined, x)
    }
    el.addEventListener('pointermove', move, { passive: true })
    el.addEventListener('click', tap)
    document.addEventListener('visibilitychange', run)
    return () => {
      off = true
      early.disconnect()
      cancelAnimationFrame(raf)
      timers.forEach(clearTimeout)
      watch.disconnect()
      near.disconnect()
      el.removeEventListener('pointermove', move)
      el.removeEventListener('click', tap)
      document.removeEventListener('visibilitychange', run)
    }
  }, [])

  const pause = () => {
    hold.current = !paused
    setPaused(!paused)
    water.current.run()
  }
  const clear = (e) => {
    const k = e.target.name
    if (errors[k]) setErrors(({ [k]: _, ...rest }) => rest)
  }
  const submit = (e) => {
    e.preventDefault()
    if (shut) return
    const v = read(e.currentTarget, { name: needName, phone: needPhone, message: (x) => !x && 'अपना संदेश लिखें' }, setErrors)
    if (!v) return
    const url = wa([`*${v.topic}*`, `Name: ${v.name}`, `Mobile: ${cleanPhone(v.phone)}`, '', v.message].join('\n'))
    document.activeElement?.blur()
    setShut(true)
    setTimeout(() => water.current.burst(), still() ? 0 : 450)
    setTimeout(() => {
      setShut(false)
      setSent(url)
      const w = window.open(url, '_blank')
      if (w) w.opener = null
      else location.href = url // the browser blocked a new tab: go there directly
    }, still() ? 0 : 1700)
  }

  return (
    <section ref={section} id="contact" className="t-sea relative isolate scroll-mt-10 overflow-hidden text-malai">
      <canvas ref={canvas} className="pointer-events-none absolute top-0 left-0 -z-10 w-full" aria-hidden="true" />
      <div className="wrap grid grid-cols-1 items-center gap-14 py-20 lg:grid-cols-[1fr_1.1fr] lg:gap-20 lg:py-28">
        <div>
          <h2 className="h2 rise">बात कीजिए, हम यहीं हैं</h2>
          {phones.map(({ tel, pretty }, k) => (
          <a key={tel} href={tel} aria-label={pretty} className="rise mt-6 block w-fit leading-tight [&+a]:mt-2 font-display text-[clamp(2rem,4vw,3.2rem)] whitespace-nowrap text-haldi tabular-nums">
            {[...pretty].map((d, i) => <span key={i} className="t-digit" style={{ '--i': i + k * 6 }} aria-hidden="true">{d === ' ' ? '\u00a0' : d}</span>)}
          </a>
          ))}
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={wa('नमस्ते! मुझे टिफ़िन के बारे में जानकारी चाहिए।')} target="_blank" rel="noreferrer" className="btn btn-haldi">WhatsApp करें</a>
            <a href={SHOP.map} target="_blank" rel="noreferrer" className="btn btn-line">रास्ता देखें</a>
          </div>
          <div ref={gap} className="h-60" />
          <address className="text-xl not-italic">{SHOP.address.map((l) => <span key={l} className="block">{l}</span>)}</address>
          <a href={`mailto:${SHOP.email}`} className="mt-3 inline-block text-lg break-all underline underline-offset-4">{SHOP.email}</a>
          {!still() && (
            <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
              <button type="button" className="btn btn-line" onClick={pause}>{paused ? 'पानी चलाएँ' : 'पानी रोकें'}</button>
              पानी के ऊपर दबाइए, सब्ज़ी गिरेगी।
            </p>
          )}
        </div>
        <div className="rise t-stand">
          <div ref={box} className="t-box" data-shut={shut || undefined}>
            <i className="t-clamp left-0" /><i className="t-clamp right-0" />
            <form onSubmit={submit} onInput={clear} noValidate className="relative grid gap-3 text-ink sm:grid-cols-2">
              <h3 className="px-2 pt-1 font-display text-3xl sm:col-span-2">संदेश का डिब्बा</h3>
              <div className="t-cell"><Field label="नाम" id="c-name" error={errors.name}><input id="c-name" name="name" autoComplete="name" className="t-line" {...bad(errors, 'name', 'c-name')} /></Field></div>
              <div className="t-cell"><Field label="मोबाइल नंबर" id="c-phone" error={errors.phone}><input id="c-phone" name="phone" type="tel" autoComplete="tel" className="t-line" {...bad(errors, 'phone', 'c-phone')} /></Field></div>
              <fieldset className="t-cell sm:col-span-2">
                <legend className="float-left mb-2 w-full font-semibold">किस बारे में?</legend>
                <div className="clear-both flex flex-wrap justify-center gap-1.5">
                  {TOPICS.map(([v, hi, veg], i) => (
                    <label key={v} className="t-veg">
                      <input type="radio" name="topic" value={v} defaultChecked={!i} className="sr-only" onChange={() => !hold.current && !still() && water.current.drop(veg)} />
                      <img decoding="async" src={`${BASE}stills/veg-${veg}.webp`} alt="" loading="lazy" width="64" height="64" />
                      <span>{hi}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="t-cell sm:col-span-2"><Field label="संदेश" id="c-message" error={errors.message}><textarea id="c-message" name="message" rows="3" className="t-line resize-none" {...bad(errors, 'message', 'c-message')} /></Field></div>
              <div className="sm:col-span-2">
                <button className="btn btn-patta w-full rounded-full py-4 text-xl">WhatsApp पर भेजें</button>
                {sent && <Sent url={sent} what="संदेश" />}
              </div>
            </form>
            <div className="t-lid" aria-hidden="true"><span className="font-display text-5xl">Aastha</span><span className="text-xl font-semibold">Tiffin Service</span></div>
          </div>
        </div>
      </div>
    </section>
  )
}
