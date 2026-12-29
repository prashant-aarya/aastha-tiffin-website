import { useEffect, useRef, useState } from 'react'
import { still } from './Delivery.jsx'
import { jump } from './Site.jsx'
import { Pound, SCENE } from './pound.js'

const BASE = import.meta.env.BASE_URL
const SPICES = [['jeera', 'जीरा', 22], ['dhania', 'धनिया', 22], ['mirch', 'काली मिर्च', 18], ['lal', 'लाल मिर्च', 7], ['haldi', 'हल्दी', 8]]
const FOCUS = { d: [0.69, 0.6], m: [0.5, 1] } // the part of the picture that stays in view when it has to be cut

/** Spices being pounded in a wooden mortar, live. A tap on it pounds harder, a spice button throws that spice in. */
export function Khal() {
  const box = useRef(null)
  const canvas = useRef(null)
  const room = useRef(null)
  const work = useRef(null)
  const hold = useRef(false)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const el = box.current, p = new Pound(canvas.current, BASE)
    work.current = p
    let raf = 0, last = 0, late = 0, seen = false, near = false, off = false
    const place = () => {
      const W = el.clientWidth, H = el.clientHeight, id = W / H > 0.95 ? 'd' : 'm', { w, h } = SCENE[id]
      const k = id === 'd' ? Math.max(W / w, H / h) : W / w, [fx, fy] = FOCUS[id]
      const ox = Math.min(0, Math.max(W - w * k, W * (id === 'd' ? 0.71 : 0.5) - w * k * fx)), oy = (H - h * k) * fy
      p.size(W, H, id, k, ox, oy)
      Object.assign(room.current.style, { width: `${w * k}px`, height: `${h * k}px`, transform: `translate(${ox}px, ${oy}px)` })
      if (near) {
        room.current.src = `${BASE}stills/khal-${id}-room.webp`
        p.load(id).then(() => { if (!off && !raf) p.draw() })
      }
    }
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      late = Math.min(late + (now - (last || now)) / 1000, 0.05)
      last = now
      while (late >= 1 / 60) { p.step(1 / 60); late -= 1 / 60 }
      p.draw()
    }
    p.run = () => {
      const go = seen && !hold.current && !still() && !document.hidden
      if (go && !raf) { last = 0; raf = requestAnimationFrame(frame) }
      if (!go && raf) { cancelAnimationFrame(raf); raf = 0 }
    }
    const watch = new ResizeObserver(place)
    watch.observe(el)
    const early = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      early.disconnect()
      near = true
      place()
    }, { rootMargin: '1800px' })
    early.observe(el)
    const eyes = new IntersectionObserver(([e]) => { seen = e.isIntersecting; p.run() }, { threshold: 0.12 })
    eyes.observe(el)
    document.addEventListener('visibilitychange', p.run)
    return () => {
      off = true
      cancelAnimationFrame(raf)
      watch.disconnect()
      early.disconnect()
      eyes.disconnect()
      document.removeEventListener('visibilitychange', p.run)
    }
  }, [])

  const pause = (to) => {
    hold.current = to
    setPaused(to)
    work.current.run()
  }
  return (
    <section ref={box} id="masala" className="m-room relative isolate overflow-hidden bg-night text-malai" onClick={(e) => { if (!e.target.closest('a, button') && !hold.current) work.current.urge() }}>
      <img ref={room} alt="" decoding="async" className="absolute top-0 left-0 -z-20 max-w-none origin-top-left" />
      <canvas ref={canvas} className="absolute inset-0 -z-10 h-full w-full" role="img" aria-label="लकड़ी के खल में मूसल से खड़े मसाले कूटे जा रहे हैं" />
      <div className="m-shade" />
      <div className="wrap relative flex h-full flex-col justify-start pt-20 sm:justify-center sm:pt-0">
        <div className="sm:max-w-[20rem] md:max-w-[25rem] lg:max-w-[31rem]">
          <h2 className="h2 rise">घर के मसालों से बना खाना</h2>
          <p className="rise mt-4 text-xl">खड़े मसाले, घर पर कुटे हुए। इसीलिए हर दाल और सब्ज़ी में वही घर वाली ख़ुशबू।</p>
          {!still() && (
            <div className="rise mt-6 flex flex-wrap gap-2" role="group" aria-label="खल में मसाला डालिए">
              {SPICES.map(([id, hi, n]) => (
                <button key={id} type="button" className="m-spice" aria-label={`${hi} डालें`} onClick={() => { if (hold.current) pause(false); work.current.pour(id, n) }}>
                  <img decoding="async" loading="lazy" src={`${BASE}stills/bit-${id}.webp`} alt="" width="40" height="40" />{hi}
                </button>
              ))}
            </div>
          )}
          <div className="rise mt-6 flex flex-wrap gap-3">
            <a href="#order" onClick={jump} className="btn btn-haldi">टिफ़िन ऑर्डर करें</a>
            {!still() && <button type="button" className="btn btn-line" onClick={() => pause(!paused)}>{paused ? 'कूटना शुरू करें' : 'कूटना रोकें'}</button>}
          </div>
        </div>
      </div>
    </section>
  )
}
