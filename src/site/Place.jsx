import { SHOP, phones } from './data.js'

/** Google Map with the address card. The map is Google's own frame and loads only when it is close to the screen. */
export function Place() {
  return (
    <section id="map" className="p-map relative scroll-mt-16 bg-dhaniya text-malai">
      <iframe title="Google Map: Aastha Tiffin Service, Nakur" src={`https://maps.google.com/maps?q=${encodeURIComponent(SHOP.mapPlace)}&z=16&hl=hi&output=embed`} loading="lazy" allowFullScreen referrerPolicy="no-referrer-when-downgrade" />
      <div className="wrap pointer-events-none relative flex items-center lg:min-h-[36rem]">
        <div className="rise p-card pointer-events-auto">
          <svg viewBox="0 0 80 96" className="p-pin" aria-hidden="true">
            <ellipse className="p-ring" cx="40" cy="88" rx="22" ry="6" fill="none" stroke="#f6b93b" strokeWidth="3" />
            <g className="p-drop"><path d="M40 88C16 58 8 46 8 33A32 32 0 0 1 72 33C72 46 64 58 40 88Z" fill="#f6b93b" /><circle cx="40" cy="33" r="22" fill="#0d2a1c" /><path d="M29 27H51V34H29ZM29 36H51V44Q51 46 49 46H31Q29 46 29 44ZM33 25Q33 19 40 19T47 25" fill="#eef2f1" stroke="#eef2f1" strokeWidth="1.5" /><path d="M29 35H51" stroke="#0d2a1c" strokeWidth="1.6" /></g>
          </svg>
          <h2 className="mt-4 font-display text-4xl leading-tight">हमारी रसोई यहाँ है</h2>
          <address className="mt-3 text-xl leading-snug not-italic">{SHOP.address.map((l) => <span key={l} className="block">{l}</span>)}</address>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={SHOP.map} target="_blank" rel="noreferrer" className="btn btn-haldi">रास्ता देखें</a>
            <a href={phones[0].tel} className="btn btn-line">कॉल करें</a>
          </div>
        </div>
      </div>
    </section>
  )
}
