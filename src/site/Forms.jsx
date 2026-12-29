import { phoneOk } from './data.js'

export function Stepper({ item, cart, set, dark }) {
  const n = cart[item.id] || 0
  if (!n)
    return (
      <button type="button" onClick={() => set(item.id, 1)} aria-label={`Add ${item.name}`} className={`btn px-5 ${dark ? 'btn-line' : 'btn-patta'}`}>
        जोड़ें
      </button>
    )
  return (
    <div className={`inline-flex shrink-0 items-center rounded-md border ${dark ? 'border-malai/50' : 'border-patta/40'}`}>
      <button type="button" className="h-11 w-11 cursor-pointer text-xl" onClick={() => set(item.id, n - 1)} aria-label={`One less ${item.name}`}>−</button>
      <span className="w-7 text-center font-semibold tabular-nums" aria-live="polite">{n}</span>
      <button type="button" className="h-11 w-11 cursor-pointer text-xl" onClick={() => set(item.id, Math.min(50, n + 1))} aria-label={`One more ${item.name}`}>+</button>
    </div>
  )
}

export function Field({ label, error, id, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}{hint && <span className="font-normal opacity-75"> {hint}</span>}</label>
      {children}
      {error && <p id={`${id}-e`} className="mt-1.5 font-semibold text-mirch">{error}</p>}
    </div>
  )
}

/** Checks a form, focuses the first problem, and returns values only when all is well. */
export function read(form, rules, setErrors) {
  const v = Object.fromEntries([...new FormData(form)].map(([k, x]) => [k, String(x).trim()]))
  const errors = {}
  for (const k in rules) {
    const m = rules[k](v[k] || '')
    if (m) errors[k] = m
  }
  setErrors(errors)
  const first = Object.keys(errors)[0]
  if (first) return void form.elements[first].focus()
  return v
}
export const needName = (v) => !v && 'अपना नाम लिखें'
export const needPhone = (v) => !phoneOk(v) && '10 अंकों का मोबाइल नंबर लिखें'
export const bad = (errors, k, id) => ({ 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `${id}-e` : undefined })

export function Sent({ url, what }) {
  return (
    <p role="status" className="mt-4 rounded-md bg-haldi/25 p-4">
      WhatsApp में आपका {what} तैयार है, वहाँ <b>Send</b> दबाएँ। WhatsApp नहीं खुला? <a className="font-semibold underline" href={url} target="_blank" rel="noreferrer">यहाँ दबाएँ</a>
    </p>
  )
}
