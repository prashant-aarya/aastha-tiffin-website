import { useEffect, useRef, useState } from 'react'
import { ride, still } from './Delivery.jsx'
import { Field, Sent, Stepper, bad, needName, needPhone, read } from './Forms.jsx'
import { PRICED, SHOP, SHOW_PRICES, THALIS, cleanPhone, days, phoneOk, photo, wa } from './data.js'
import { Street } from './Street.jsx'

/*
 * Ordering is packing a tiffin: every dish picked from the table flies over and becomes one more tier.
 * Above the form the scooter comes nearer to the customer's door with every field filled in. On sending, the tiers close, the lid clamps down and the scooter takes it.
 */
const still3d = (n) => `${import.meta.env.BASE_URL}stills/${n}.webp` // by tools/tiffin.js
const pic = (i) => photo(i.pic ? `dish_${i.pic}` : i.photo)

function Steel() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        <clipPath id="o-mouth"><ellipse cx="150" cy="30" rx="131" ry="24.5" /></clipPath>
        <radialGradient id="o-deep" cy=".62"><stop offset=".62" stopOpacity="0" /><stop offset="1" stopOpacity=".6" /></radialGradient>
      </defs>
    </svg>
  )
}

function Tier({ item, n, z, step }) {
  return (
    <li className="o-tier" style={{ zIndex: z, '--step': step }}>
      <svg viewBox="0 0 300 124" className="block w-full overflow-visible" aria-hidden="true">
        <image href={still3d('tier')} width="300" height="124" />
        <g clipPath="url(#o-mouth)">
          <image href={pic(item)} x={item.pic ? 18 : -14} y={item.pic ? 0 : -14} width={item.pic ? 264 : 328} height={item.pic ? 60 : 88} preserveAspectRatio={item.pic ? 'none' : 'xMidYMid slice'} />
          <rect x="8" width="284" height="60" fill="url(#o-deep)" />
        </g>
      </svg>
      <p className="o-plate"><span className="truncate">{item.hi || item.name}</span><b key={n} className="o-count">×{n}</b></p>
    </li>
  )
}

function Tiffin({ lines, cart, name, closed, spot, shake }) {
  const step = Math.min(5.6, 25 / Math.max(1, lines.length))
  return (
    <div key={shake} className={`mx-auto w-[17rem] sm:w-[19rem] ${shake ? 'o-shake' : ''}`} data-closed={closed || undefined}>
      <div ref={spot} className="o-lid relative z-20">
        <svg viewBox="0 0 300 128" className="block w-full overflow-visible" aria-hidden="true">
          <image href={still3d('tier-lid')} width="300" height="146" />
        </svg>
        <div className="o-tag" aria-hidden="true">
          <span className="block text-sm text-ink/70">किसके लिए</span>
          <span className="block max-w-[8.5rem] truncate font-display text-xl leading-tight">{name || '. . . . . .'}</span>
        </div>
      </div>
      <ul aria-label="टिफ़िन में" className="relative">
        {[...lines].reverse().map((i, k) => <Tier key={i.id} item={i} n={cart[i.id]} z={lines.length - k} step={`${step}rem`} />)}
      </ul>
      {!lines.length && (
        <div className="relative">
          <svg viewBox="0 0 300 124" className="block w-full opacity-60" aria-hidden="true"><path d="M8 30V92Q8 122 150 122T292 92V30A142 28 0 0 0 8 30A142 28 0 0 0 292 30" fill="rgb(255 241 214 / .07)" stroke="#fff1d6" strokeWidth="2.5" strokeDasharray="9 8" /></svg>
          <p className="absolute inset-x-0 bottom-5 text-center text-lg font-semibold">डिब्बा अभी खाली है</p>
        </div>
      )}
      <div className="mx-auto h-5 w-[108%] -translate-x-[4%] rounded-[50%] bg-black/45 blur-md" />
    </div>
  )
}

const MEAL_PIC = { b: 'dish_aloo_paratha', L: 'thali_60', D: 'thali_80' }
const NOTES = ['मिर्च कम', 'प्याज़ नहीं', 'घी कम', 'पहुँचकर कॉल करें']
const ICON = {
  name: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM3.5 21c.6-4.4 4-6.5 8.500-6.500s7.900 2.100 8.500 6.500',
  phone: 'M7 2.500h10a1.500 1.500 0 0 1 1.500 1.500v16a1.500 1.500 0 0 1-1.500 1.500H7A1.500 1.500 0 0 1 5.500 20V4A1.500 1.500 0 0 1 7 2.500ZM10.500 18.500h3',
  address: 'M3 11.500 12 3.500l9 8M5.500 9.500V20.500h13V9.500M9.800 20.500v-6h4.400v6',
  landmark: 'M12 21.500c4.700-5 7-8.700 7-11.900a7 7 0 0 0-14 0c0 3.200 2.300 6.900 7 11.900ZM12 12.200a2.700 2.700 0 1 0 0-5.400 2.700 2.700 0 0 0 0 5.400Z',
  notes: 'M4 20.500l1-4.200L16.500 4.800a1.900 1.900 0 0 1 2.700 0l.5.5a1.900 1.900 0 0 1 0 2.700L8.200 19.500 4 20.500ZM14.500 7l3 3',
}

/** An input with its icon, and a tick once it is right. */
const Box = ({ icon, ok, children }) => (
  <span className="of-box">
    <svg viewBox="0 0 24 24" className="of-icon" aria-hidden="true"><path d={ICON[icon]} /></svg>
    {children}
    {ok && <svg viewBox="0 0 24 24" className="of-ok" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1d8a4a" /><path d="M7 12.500l3.500 3.500L17 9" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" /></svg>}
  </span>
)

const Money = ({ upi }) => (
  <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
    <path d="M0 0H64V64H0Z" fill={upi ? '#dfe9d8' : '#17492f'} />
    {upi ? (
      <g className="o-sun"><rect x="19" y="7" width="26" height="50" rx="5" fill="#14231a" /><rect x="22" y="12" width="20" height="38" rx="1" fill="#fff" /><circle cx="32" cy="31" r="8" fill="#1d8a4a" /><path d="M28 31L31 34L36.5 28" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /></g>
    ) : (
      <g className="o-sun"><rect x="7" y="18" width="50" height="28" rx="3" fill="#a9c9a2" transform="rotate(-8 32 32)" /><circle cx="32" cy="32" r="11" fill="#f6b93b" /><text x="32" y="38" textAnchor="middle" fontFamily="Mukta, sans-serif" fontWeight="600" fontSize="16" fill="#6b3f05">₹</text></g>
    )}
  </svg>
)

export function Order({ cart, set }) {
  const [errors, setErrors] = useState({})
  const [slot, setSlot] = useState('')
  const [note, setNote] = useState('')
  const [sent, setSent] = useState('')
  const [typed, setTyped] = useState({})
  const [closed, setClosed] = useState(false)
  const [empty, setEmpty] = useState(0) // how often sending was tried with nothing packed
  const spot = useRef(null)
  const lines = PRICED.filter((i) => cart[i.id])
  const total = lines.reduce((s, i) => s + i.price * cart[i.id], 0)
  const thali = THALIS.some((t) => cart[t.id])
  const week = days(), meals = week.flatMap((d) => d.meals).filter((m) => m.state !== 'gone')
  // Unless something was chosen: today if the kitchen still takes it, or can be asked, else tomorrow.
  const s = meals.find((m) => m.id === slot) || meals.find((m) => m.state === 'open' && m.day === 'आज') || meals.find((m) => m.kind !== 'b')
  const today = week.find((d) => d.day === s.day)
  const ok = { name: !!typed.name, phone: phoneOk(typed.phone || ''), address: (typed.address || '').length >= 6 }
  const steps = [[lines.length > 0, 'पहले ऊपर से डिश चुनिए'], [ok.name, 'अब अपना नाम लिखिए'], [ok.phone, 'मोबाइल नंबर लिखिए'], [ok.address, 'बस पता बाकी है']]
  const say = steps.find(([d]) => !d)?.[1] || 'सब तैयार! ऑर्डर भेज दीजिए'
  const ready = steps.every(([d]) => d)
  useEffect(() => {
    setSent('')
    setClosed(false)
    if (Object.values(cart).some(Boolean)) setEmpty(0)
  }, [cart])

  // Browsers can fill a form without telling React, so read what is really in the fields.
  const look = (e) => {
    const f = e.currentTarget.elements
    setTyped({ name: f.name.value.trim(), phone: f.phone.value.trim(), address: f.address.value.trim() })
    const k = e.target.name
    if (errors[k]) setErrors(({ [k]: _, ...rest }) => rest) // being corrected: it is checked again on sending
  }

  const pack = (from) => (id, n) => {
    const img = n > (cart[id] || 0) && !still() && from()
    if (img && spot.current) {
      const a = img.getBoundingClientRect()
      const b = spot.current.getBoundingClientRect()
      const c = img.cloneNode()
      c.alt = ''
      c.className = 'pointer-events-none fixed z-50 rounded-full object-cover'
      Object.assign(c.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` })
      document.body.append(c)
      const x = b.left + b.width / 2 - a.left - a.width / 2
      const y = b.bottom - a.top - a.height / 2
      const fly = c.animate(
        [
          { transform: 'none', easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
          { transform: `translate(${x * 0.5}px, ${Math.min(0, y) - 70}px) rotate(200deg) scale(1.15)`, offset: 0.45, easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)' },
          { transform: `translate(${x}px, ${y}px) rotate(360deg) scale(0.7, 0.2)`, opacity: 1, offset: 0.96 },
          { transform: `translate(${x}px, ${y}px) rotate(360deg) scale(0.7, 0.1)`, opacity: 0 },
        ],
        { duration: 720 },
      )
      fly.onfinish = fly.oncancel = () => c.remove()
      setTimeout(() => c.remove(), 1500)
    }
    set(id, n)
  }

  const submit = (e) => {
    e.preventDefault()
    if (!lines.length) {
      setEmpty((n) => n + 1)
      document.getElementById('o-table').scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'center' })
      return
    }
    const v = read(e.currentTarget, { name: needName, phone: needPhone, address: (x) => x.length < 6 && 'पूरा पता लिखें, ताकि टिफ़िन सही घर पहुँचे' }, setErrors)
    if (!v || closed) return
    const url = wa(
      [
        `*New order: ${SHOP.name}*`, '',
        ...lines.map((i) => `${cart[i.id]} x ${i.name}${SHOW_PRICES ? ` = ₹${i.price * cart[i.id]}` : ''}`),
        SHOW_PRICES ? `*Total: ₹${total}*` : 'Please tell me the price.',
        thali && v.norice && 'No rice, one extra roti instead', '',
        `Delivery: ${s.meal}, ${s.en}${s.late ? ' (late order, please confirm if possible)' : s.kind === 'b' ? ', time to be confirmed' : ''}`,
        `Name: ${v.name}`, `Mobile: ${cleanPhone(v.phone)}`, `Address: ${v.address}`,
        v.landmark ? `Landmark: ${v.landmark}` : null, v.notes ? `Note: ${v.notes}` : null, `Payment: ${v.pay}`,
      ].filter((x) => x || x === '').join('\n'),
    )
    setClosed(true) // the tiffin closes first; ride and close together stay inside the time a browser allows for opening a tab
    setTimeout(() => ride({
      text: 'टिफ़िन निकल पड़ा! अब WhatsApp पर Send दबाएँ',
      after: () => {
        setClosed(false)
        setSent(url)
        const w = window.open(url, '_blank')
        if (w) w.opener = null
        else location.href = url // the browser blocked a new tab: go there directly
      },
    }), still() ? 0 : 750)
  }

  return (
    <section id="order" className="o-wood scroll-mt-16 overflow-clip text-malai">
      <Steel />
      <div className="wrap py-20 lg:py-28">
        <h2 className="h2 rise">Contact & Order</h2>
        <p className="rise mt-3 text-xl">डिश दबाइए, वह आपके टिफ़िन में पैक हो जाएगी।</p>

        <ul id="o-table" className="o-table mt-10">
          {PRICED.map((i, k) => <Dish key={i.id} item={i} k={k} cart={cart} pack={pack} />)}
        </ul>
        {empty > 0 && <p role="alert" className="mx-auto mt-6 w-fit rounded-full bg-haldi px-6 py-2 text-lg font-semibold text-ink">पहले ऊपर से कोई डिश चुनिए</p>}

        <div className="mt-14 grid grid-cols-1 items-start gap-14 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
          <div className="lg:sticky lg:top-24">
            <Tiffin lines={lines} cart={cart} name={typed.name} closed={closed} spot={spot} shake={empty} />
            <p className="mt-6 text-center text-lg">
              {SHOW_PRICES ? 'कुल ' : 'दाम '}<span className="font-display text-3xl text-haldi" aria-live="polite">{SHOW_PRICES ? `₹${total}` : 'On Request'}</span>
              <span className="mt-1 block text-malai/85">{!SHOW_PRICES && 'ऑर्डर मिलते ही दाम WhatsApp पर बता देंगे। '}3 किमी तक डिलीवरी फ्री।</span>
            </p>
          </div>

          <form onSubmit={submit} onInput={look} onChange={look} noValidate className="rise of-card text-ink">
            <Street kind={s.kind} done={steps.filter(([d]) => d).length} of={steps.length} name={typed.name} say={say} />
            <div className="grid gap-9 px-5 pt-8 pb-8 sm:px-9 sm:pb-10">
              <fieldset>
                <legend className="of-head">टिफ़िन कब चाहिए?</legend>
                <div className="of-days" data-on={week.indexOf(today)} role="group" aria-label="दिन">
                  {week.map((d) => {
                    const can = d.meals.filter((m) => m.state !== 'gone')
                    return (
                      <button key={d.day} type="button" aria-pressed={d === today} disabled={!can.length} onClick={() => d !== today && setSlot((can.find((m) => m.kind === s.kind) || can.find((m) => m.kind !== 'b') || can[0]).id)}>
                        <b>{d.day}</b><span>{can.length ? d.label : 'आज का समय पूरा हुआ'}</span>
                      </button>
                    )
                  })}
                </div>
                <div className="of-meals">
                  {today.meals.map((m) => (
                    <label key={m.id} className="of-meal" data-kind={m.kind} data-state={m.state}>
                      <input type="radio" name="slot" value={m.id} checked={s.id === m.id} disabled={m.state === 'gone'} onChange={() => setSlot(m.id)} className="sr-only" />
                      <span className="of-food"><img src={photo(MEAL_PIC[m.kind])} alt="" loading="lazy" decoding="async" /></span>
                      <span className="of-what"><b>{m.hi}</b><span>{m.time}</span><small>{m.note}</small></span>
                    </label>
                  ))}
                </div>
                {s.late && <p className="mt-4 rounded-xl bg-haldi/30 px-4 py-3">{s.day} के {s.hi} का ऑर्डर {s.kind === 'L' ? 'सुबह 10' : 'शाम 5'} बजे बंद हो गया। फिर भी भेज दीजिए, खाना बचा होगा तो WhatsApp पर हाँ कर देंगे।</p>}
              </fieldset>

              <fieldset>
                <legend className="of-head">कहाँ पहुँचाएँ?</legend>
                <div className="grid gap-5 sm:grid-cols-2">
                <Field label="नाम" id="o-name" error={errors.name}><Box icon="name" ok={ok.name}><input id="o-name" name="name" autoComplete="name" className="of-in" {...bad(errors, 'name', 'o-name')} /></Box></Field>
                <Field label="मोबाइल नंबर" id="o-phone" error={errors.phone}><Box icon="phone" ok={ok.phone}><input id="o-phone" name="phone" type="tel" autoComplete="tel" className="of-in" {...bad(errors, 'phone', 'o-phone')} /></Box></Field>
                <div className="sm:col-span-2"><Field label="पूरा पता" id="o-address" error={errors.address}><Box icon="address" ok={ok.address}><textarea id="o-address" name="address" rows="2" autoComplete="street-address" placeholder="मकान, गली, मोहल्ला" className="of-in" {...bad(errors, 'address', 'o-address')} /></Box></Field></div>
                <div className="sm:col-span-2"><Field label="पास की पहचान" hint="(ज़रूरी नहीं)" id="o-landmark"><Box icon="landmark"><input id="o-landmark" name="landmark" placeholder="मंदिर, स्कूल या दुकान के पास" className="of-in" /></Box></Field></div>
                </div>
              </fieldset>

              <fieldset>
                <legend className="of-head">खाना कैसा चाहिए?</legend>
                {thali && <label className="of-swap"><img src={photo('dish_roti')} alt="" width="56" height="56" loading="lazy" /><span className="leading-tight"><b className="block text-lg font-semibold">चावल की जगह एक रोटी ज़्यादा</b>थाली में चावल नहीं आएगा</span><input type="checkbox" role="switch" name="norice" className="of-switch" /></label>}
                <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="रसोई के लिए">
                  {NOTES.map((t) => {
                    const on = note.includes(t)
                    return <button key={t} type="button" aria-pressed={on} className="of-chip" onClick={() => setNote((v) => (v.includes(t) ? v.split(/,\s*/).filter((x) => x && x !== t) : [v.trim(), t].filter(Boolean)).join(', '))}>{t}</button>
                  })}
                </div>
                <Field label="रसोई के लिए नोट" hint="(ज़रूरी नहीं)" id="o-notes"><Box icon="notes"><input id="o-notes" name="notes" value={note} onChange={(e) => setNote(e.target.value)} className="of-in" /></Box></Field>
              </fieldset>

              <fieldset>
                <legend className="of-head">पेमेंट, टिफ़िन मिलने पर</legend>
                <div className="grid grid-cols-2 gap-3">
                  {[['Cash on delivery', 'कैश'], ['UPI', 'UPI']].map(([v, a], i) => (
                    <label key={v} className="o-ticket">
                      <input type="radio" name="pay" value={v} defaultChecked={!i} className="sr-only" />
                      <span className="o-stub"><Money upi={i === 1} /></span>
                      <b className="self-center text-xl font-semibold">{a}</b>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <button className={`btn btn-patta of-send ${ready ? 'o-ready' : ''}`}>{SHOW_PRICES && total ? `₹${total} का ` : ''}ऑर्डर WhatsApp पर भेजें</button>
                {sent && <Sent url={sent} what="ऑर्डर" />}
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}

function Dish({ item, k, cart, pack }) {
  const img = useRef(null)
  const set = pack(() => img.current)
  const n = cart[item.id] || 0
  return (
    <li className="rise flex w-32 shrink-0 sm:w-40 snap-start flex-col items-center text-center lg:w-auto" style={{ '--d': `${k * 80}ms` }}>
      <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => set(item.id, Math.min(50, n + 1))} className="o-dish">
        <span className={item.pic ? '' : 'o-thali'}><img decoding="async" ref={img} src={pic(item)} alt="" loading="lazy" style={item.crop ? { transform: item.crop } : undefined} /></span>
      </button>
      <span className="mt-4 text-lg leading-tight font-semibold">{item.hi || item.name}</span>
      <span className="mt-1 mb-4 leading-tight text-malai/85">{SHOW_PRICES ? `₹${item.price}` : item.note || item.line}</span>
      <span className="mt-auto"><Stepper item={item} cart={cart} set={set} dark /></span>
    </li>
  )
}
