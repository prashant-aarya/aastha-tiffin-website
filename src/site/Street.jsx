import { Scooter } from './Delivery.jsx'

const Shop = () => (
  <svg viewBox="0 0 220 180" className="st-shop">
    <path d="M14 60H206V176H14Z" fill="#f0c987" /><path d="M14 60H206V72H14Z" fill="#000" opacity=".16" />
    <path d="M28 92H132V176H28Z" fill="#4a2411" /><path className="st-lit" d="M34 98H126V146H34Z" fill="#ffd98a" />
    {[48, 78, 108].map((x) => <g key={x} transform={`translate(${x} 128)`}><path d="M-9 0H9V18H-9Z" fill="#cdd4d1" /><path d="M-10 0H10M-10 9H10" stroke="#7d8784" strokeWidth="2" /><path d="M-5 0V-6H5V0" fill="none" stroke="#2a1b14" strokeWidth="2.5" /></g>)}
    <path d="M22 146H138V156H22Z" fill="#a1602c" />
    <path d="M150 88H194V176H150Z" fill="#17492f" /><path d="M156 94H188V128H156Z" fill="#0d2a1c" /><circle cx="186" cy="140" r="3" fill="#f6b93b" />
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M${6 + i * 26} 56H${32 + i * 26}V78A13 11 0 0 1 ${6 + i * 26} 78Z`} fill={i % 2 ? '#fff1d6' : '#b8301f'} />)}
    <path d="M10 14H210V58H10Z" fill="#17492f" /><path d="M14 18H206V54H14Z" fill="none" stroke="#f6b93b" strokeWidth="2" />
    <text x="110" y="45" textAnchor="middle" fill="#fff1d6" fontFamily="Rozha One, serif" fontSize="25">Aastha Tiffin</text>
  </svg>
)

const House = ({ open }) => (
  <svg viewBox="0 0 220 200" className="st-house">
    <path d="M150 22H172V60H150Z" fill="#8a3d1c" />
    <path d="M24 88H196V196H24Z" fill="#fbe3bd" /><path d="M24 88H196V100H24Z" fill="#000" opacity=".13" />
    <path d="M110 18L212 90H8Z" fill="#c4552c" /><path d="M110 18L212 90H196L110 30L24 90H8Z" fill="#8a3414" />
    <circle cx="110" cy="66" r="11" fill="#4a2411" /><circle className="st-lit" cx="110" cy="66" r="8" fill="#ffd98a" />
    <path d="M88 128H132V196H88Z" fill="#ffd98a" />
    <path className="st-door" data-open={open || undefined} d="M88 128H132V196H88Z" fill="#1d6a8a" />
    {[38, 148].map((x) => <g key={x} transform={`translate(${x} 128)`}><path d="M0 0H34V34H0Z" fill="#7a4326" /><path className="st-lit" d="M4 4H30V30H4Z" fill="#ffd98a" /><path d="M17 4V30M4 17H30" stroke="#7a4326" strokeWidth="2.5" /><path d="M-3 34H37V40H-3Z" fill="#7a4326" /><path d="M2 34Q6 24 11 34Q16 23 21 34Q27 24 32 34" fill="#2f7a3f" /></g>)}
    <path d="M78 196H142V200H78Z" fill="#9c8468" />
  </svg>
)

/** The way of the order: the scooter leaves the shop and gets closer to the customer's door with every field filled in. */
export function Street({ kind, done, of, name, say }) {
  const all = done === of
  return (
    <div className="st" data-kind={kind} style={{ '--go': done / of }}>
      <div aria-hidden="true">
        <i className="st-sky st-b" /><i className="st-sky st-L" /><i className="st-sky st-D" />
        <i className="st-stars" />
        <div className="st-wheel"><i className="st-sun" /><i className="st-moon" /></div>
        <svg viewBox="0 0 800 120" preserveAspectRatio="none" className="st-hills"><path d="M0 120V62Q90 14 190 58T390 44T590 60T800 34V120Z" fill="#3f7d4e" /><path d="M0 120V88Q120 56 260 84T520 78T800 82V120Z" fill="#2c6140" /></svg>
        <i className="st-dusk" />
        <Shop /><House open={all} />
        <span className="st-plate">{name || 'आपका घर'}</span>
        <i className="st-road" />
        <svg viewBox="0 0 600 400" className="st-bike"><Scooter /></svg>
        {all && <svg viewBox="0 0 40 36" className="st-heart"><path d="M20 34C4 22 2 14 4 9C7 1 17 1 20 9C23 1 33 1 36 9C38 14 36 22 20 34Z" fill="#e0341f" /></svg>}
      </div>
      <p className="st-say" data-all={all || undefined}><span key={say}>{say}</span></p>
    </div>
  )
}
