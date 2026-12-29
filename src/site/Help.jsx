import { useEffect, useRef, useState } from 'react'
import { still } from './Delivery.jsx'
import { jump } from './Site.jsx'
import { START, answer, basket } from './bot.js'
import { SHOW_PRICES, THALIS, photo, tel, wa } from './data.js'

/* WhatsApp, call and chat, always within reach. What the chat knows and how it understands is in bot.js. */
const FACE = `${import.meta.env.BASE_URL}stills/tiffin.webp`
const WaIcon = () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>
const CallIcon = () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.4.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 013 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.2.2 2.5.6 3.6.1.3 0 .7-.2 1z" /></svg>
const X = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
const HELLO = { bot: true, text: 'नमस्ते! मैं आस्था टिफ़िन का ऑटोमैटिक सहायक हूँ। मेनू, दाम या समय पूछिए, या सीधे लिखिए “2 वेज थाली भेज दो”।', chips: START }

export function Help({ cart, set, slots }) {
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState([HELLO])
  const [typing, setTyping] = useState(false)
  const field = useRef(null)
  const log = useRef(null)
  const opener = useRef(null)
  const now = useRef(null)
  now.current = { cart, slots }

  const close = () => {
    setOpen(false)
    setTimeout(() => opener.current?.focus({ preventScroll: true }), 60) // once the buttons are visible again
  }
  useEffect(() => {
    if (!open) return
    if (matchMedia('(hover: hover)').matches) field.current.focus({ preventScroll: true }) // on a phone this would throw up the keyboard
    const k = (e) => e.key === 'Escape' && close()
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [open])
  useEffect(() => {
    // Show the start of the newest exchange, not only the end of a long answer.
    const el = log.current
    const mine = el?.querySelectorAll('.c-me')
    if (mine?.length) el.scrollTo({ top: mine[mine.length - 1].offsetTop - 12, behavior: still() ? 'auto' : 'smooth' })
  }, [msgs, typing])

  const ask = (text) => {
    if (!text.trim() || typing) return
    setMsgs((m) => [...m, { text: text.trim() }])
    setTyping(true)
    setTimeout(() => {
      const r = answer(text.trim(), now.current)
      if (r.add) for (const id in r.add) set(id, r.add[id])
      setMsgs((m) => [...m, { bot: true, ...r }])
      setTyping(false)
    }, still() ? 0 : 650)
  }
  const send = (e) => {
    e.preventDefault()
    ask(field.current.value)
    if (!typing) field.current.value = ''
  }
  const go = (e) => {
    setOpen(false)
    jump(e)
  }
  const link = (l) => {
    if (l.wa) return <a key={l.text} href={wa(l.wa)} target="_blank" rel="noreferrer" className="c-link is-wa"><WaIcon />{l.text}</a>
    if (l.href[0] === '#') return <a key={l.text} href={l.href} onClick={go} className="c-link is-go">{l.text}</a>
    return <a key={l.text} href={l.href} {...(l.href.startsWith('http') && { target: '_blank', rel: 'noreferrer' })} className="c-link">{l.href.startsWith('tel') && <CallIcon />}{l.text}</a>
  }
  const b = basket(cart)

  return (
    <>
      <div className="c-dock" data-open={open || undefined}>
        <a href={wa('नमस्ते! मुझे टिफ़िन के बारे में जानकारी चाहिए।')} target="_blank" rel="noreferrer" aria-label="WhatsApp करें" className="c-fab bg-[#1fae54] text-white"><WaIcon /><span>WhatsApp</span></a>
        <a href={tel} aria-label="कॉल करें" className="c-fab is-call bg-mirch text-white"><CallIcon /><span>कॉल करें</span></a>
        <button ref={opener} type="button" onClick={() => setOpen(true)} aria-label="चैट खोलें" aria-expanded={open} className="c-fab is-chat bg-haldi"><img decoding="async" src={FACE} alt="" width="76" height="100" /><svg viewBox="0 0 30 26" className="c-talk" aria-hidden="true"><path d="M6 1H24A5 5 0 0 1 29 6V14A5 5 0 0 1 24 19H13L6 25V19A5 5 0 0 1 1 14V6A5 5 0 0 1 6 1Z" fill="#17492f" stroke="#fff" strokeWidth="2" /><path d="M9 10H9.010M15 10H15.010M21 10H21.010" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" /></svg><span>चैट कीजिए</span></button>
      </div>
      {open && (
        <div role="dialog" aria-label="आस्था सहायक से चैट" className="c-box text-ink">
          <div className="c-head">
            <span className="c-face"><img decoding="async" src={FACE} alt="" width="76" height="100" /></span>
            <div className="mr-auto leading-tight"><p className="font-display text-2xl">आस्था सहायक</p><p className="text-malai/85">ऑटोमैटिक जवाब, तुरंत</p></div>
            <a href={tel} aria-label="कॉल करें" className="c-top"><CallIcon /></a>
            <button type="button" onClick={close} aria-label="चैट बंद करें" className="c-top"><X /></button>
          </div>
          <div ref={log} className="c-log" role="log" aria-live="polite" tabIndex={0} aria-label="बातचीत">
            {msgs.map((m, i) => (
              <div key={i} className={m.bot ? 'c-bot' : 'c-me'}>
                <p className="c-say">{m.text}</p>
                {m.cards?.map((id) => {
                  const t = THALIS.find((x) => x.id === id)
                  return (
                    <div key={id} className="c-card">
                      <span className="c-plate"><img decoding="async" src={photo(t.photo)} alt="" style={{ transform: t.crop }} /></span>
                      <div className="min-w-0 flex-1 leading-snug"><p className="font-display text-xl">{t.hi}{SHOW_PRICES && <span className="text-mirch"> ₹{t.price}</span>}</p><p className="text-base text-ink/80">{t.has.join(', ')}</p></div>
                      <button type="button" className="btn btn-patta px-4" aria-label={`${t.hi} जोड़ें`} onClick={() => ask(`1 ${t.hi} जोड़ो`)}>जोड़ें</button>
                    </div>
                  )
                })}
                {m.links && <div className="c-row">{m.links.map(link)}</div>}
                {m.chips && i === msgs.length - 1 && <div className="c-row">{m.chips.map((c) => <button key={c} type="button" className="c-chip" onClick={() => ask(c)}>{c}</button>)}</div>}
              </div>
            ))}
            {typing && <div className="c-bot"><p className="c-say f-dots flex w-fit gap-1.5 py-4" aria-label="लिख रहा है"><i /><i /><i /></p></div>}
            <div className="c-room" />
          </div>
          {b.lines && <a href="#order" onClick={go} className="c-bill"><span className="truncate">{b.lines}</span><b className="shrink-0">{SHOW_PRICES && `₹${b.total}, `}ऑर्डर करें</b></a>}
          <form onSubmit={send} className="c-form">
            <input ref={field} aria-label="अपना सवाल लिखें" placeholder="यहाँ लिखिए..." autoComplete="off" enterKeyHint="send" maxLength={200} />
            <button aria-label="भेजें" className="c-send"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 20.500L21.500 12L3 3.500V10L15 12L3 14Z" /></svg></button>
          </form>
        </div>
      )}
    </>
  )
}
