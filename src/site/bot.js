import { DISHES, FAQS, PRICED, SHOP, SHOW_PRICES, THALIS, TIERS, phones } from './data.js'

/*
 * The chat helper's answers. It runs in the visitor's browser: no server, no key, no cost. It recognises what is asked from
 * the words (Hindi, Hinglish, English) and answers only from data.js. What it does not know it passes on to WhatsApp.
 * answer(text, { cart, slots }) -> { text, cards?, add?, links?, chips? }
 */
export const plain = (s) => s.normalize('NFD').replace(/\u093c/g, '').replace(/\u0901/g, '\u0902').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()

const NUMBERS = { ek: 1, one: 1, एक: 1, do: 2, two: 2, दो: 2, teen: 3, tin: 3, three: 3, तीन: 3, char: 4, chaar: 4, four: 4, चार: 4, panch: 5, paanch: 5, five: 5, पांच: 5, पाच: 5, chhe: 6, che: 6, six: 6, छह: 6, छः: 6, saat: 7, seven: 7, सात: 7, aath: 8, eight: 8, आठ: 8, nau: 9, nine: 9, नौ: 9, das: 10, dus: 10, ten: 10, दस: 10 }
for (const k in NUMBERS) NUMBERS[plain(k)] = NUMBERS[k]
// "do" is two, but not in "bhej do" or "do you".
const verb = (words, i) => ['do', 'दो'].includes(words[i]) && (/^(de|kar|bhej|bata|laga|jod|dikha|दे|कर|भेज|बता|लगा|जोड|दिखा)$/.test(words[i - 1]) || /^(you|u|we)$/.test(words[i + 1]))
const number = (w) => (/^\d{1,2}$/.test(w) ? +w : NUMBERS[w])

// Ways to say each thing that can be ordered. Longer ones are tried first.
const ITEMS = [
  ['plain', 'plain paratha', 'sada paratha', 'saada paratha', 'सादा पराठा', 'प्लेन पराठा', 'paratha sabzi', 'paratha sabji'],
  ['aloo', 'aloo paratha', 'aloo ka paratha', 'aloo ke parathe', 'aalu paratha', 'alu paratha', 'aloo parathe', 'आलू पराठा', 'आलू का पराठा', 'आलू के पराठे', 'आलू पराठे'],
  ['special', 'special veg thali', 'special thali', 'special wali', 'special', 'double sabji', 'double sabzi', '80 wali', 'स्पेशल थाली', 'स्पेशल', '80 वाली'],
  ['veg', 'veg thali', 'simple thali', 'sadi thali', 'normal thali', 'single sabji', 'single sabzi', '60 wali', 'वेज थाली', 'सादी थाली', 'साधारण थाली', '60 वाली'],
  ['roti', 'extra roti', 'roti', 'rotiyan', 'chapati', 'एक्स्ट्रा रोटी', 'रोटी', 'रोटियां'],
  ['dahi', 'dahi', 'curd', 'दही'],
].flatMap(([id, ...names]) => names.map((n) => [id, plain(n).split(' ')])).sort((a, b) => b[1].length - a[1].length)

/** Items named in a sentence, each with the number standing next to it: "2 veg thali aur 4 roti". */
function pick(words) {
  const used = words.map(() => false)
  const found = []
  for (const [id, name] of ITEMS)
    for (let i = 0; i + name.length <= words.length; i++)
      if (name.every((n, k) => !used[i + k] && words[i + k] === n)) {
        name.forEach((_, k) => (used[i + k] = true))
        found.push({ id, at: i, end: i + name.length })
      }
  found.sort((a, b) => a.at - b.at)
  return found.map((f, k) => {
    let n
    for (let i = f.at - 1; i >= Math.max(0, f.at - 3) && !used[i] && !n; i--) n = verb(words, i) ? undefined : number(words[i])
    if (!n && found[k + 1]?.at !== f.end && !number(words[f.end + 1])) n = number(words[f.end])
    return { id: f.id, n: n ? Math.min(50, n) : 0 }
  })
}

const item = (id) => PRICED.find((p) => p.id === id)
const label = (p) => p.hi || { aloo: 'आलू पराठा', plain: 'सादा पराठा और आलू सब्ज़ी', roti: 'एक्स्ट्रा रोटी', dahi: 'दही' }[p.id] || p.name
const cost = (p) => (SHOW_PRICES ? `₹${p.price}` : 'दाम WhatsApp पर')
const faq = (i) => FAQS[i][1]
const WA = { wa: 'नमस्ते! मुझे टिफ़िन के बारे में पूछना है।', text: 'WhatsApp करें' }
const CALL = phones.map((p) => ({ href: p.tel, text: p.pretty }))
const ORDER = { href: '#order', text: 'ऑर्डर पूरा करें' }
export const START = ['आज क्या मिलेगा?', 'थाली के दाम', 'ऑर्डर करना है', 'डिलीवरी कहाँ तक?', 'ऑर्डर का समय', 'पता बताइए']

export const basket = (cart) => {
  const lines = PRICED.filter((p) => cart[p.id])
  return { lines: lines.map((p) => `${cart[p.id]} × ${label(p)}`).join(', '), total: lines.reduce((s, p) => s + p.price * cart[p.id], 0) }
}

export function answer(raw, { cart, slots }) {
  const text = plain(raw)
  const words = text.split(' ')
  // A word counts when it starts with the stem; stems of up to three letters must match whole. Stems with a space are phrases.
  const has = (...stems) => stems.map(plain).some((s) => (s.includes(' ') ? ` ${text} `.includes(` ${s}`) : words.some((w) => (s.length <= 3 ? w === s : w.startsWith(s)))))
  const items = pick(words)
  const no = has('nahi', 'nhi', 'nahin', 'mat', 'mtt', 'bina', 'without', 'no', 'not', 'नहीं', 'मत', 'बिना')
  const wants = has('chahiye', 'chaiye', 'chahie', 'bhej', 'order', 'mangwa', 'manga', 'dedo', 'de do', 'dena', 'book', 'add', 'jod', 'laga do', 'want', 'send', 'lena', 'चाहिए', 'भेज', 'ऑर्डर', 'आर्डर', 'मंगवा', 'मंगा', 'दे दो', 'देना', 'बुक', 'जोड़', 'लेना', 'लगा दो')
  const price = has('price', 'rate', 'dam', 'daam', 'kitne ka', 'kitne ki', 'kitne ke', 'kitne me', 'kitna', 'cost', 'rupay', 'rupee', 'rupaye', 'paisa', 'paise', 'how much', 'charge', 'दाम', 'रेट', 'कीमत', 'कितने का', 'कितने की', 'कितने के', 'कितने में', 'कितना', 'रुपय', 'पैसे')

  if (has('complaint', 'complain', 'shikayat', 'kharab', 'thanda', 'late', 'refund', 'शिकायत', 'खराब', 'ठंडा', 'लेट', 'देर से'))
    return { text: 'माफ़ कीजिए, आपको परेशानी हुई। नाम और ऑर्डर की बात सीधे हमें बता दीजिए।', links: [{ wa: `शिकायत: ${raw}`, text: 'WhatsApp पर बताएँ' }, ...CALL] }
  if (has('cancel', 'cancle', 'badal', 'change', 'कैंसल', 'कैंसिल', 'रद्द', 'बदल')) return { text: faq(2), links: [{ wa: 'नमस्ते! मुझे अपना ऑर्डर बदलना या कैंसल करना है।', text: 'WhatsApp करें' }, CALL[0]] }
  if (no && has('chawal', 'rice', 'चावल')) return { text: faq(4), chips: ['ऑर्डर करना है'] }
  if (has('allerg', 'jain', 'lehsun', 'lahsun', 'pyaz', 'pyaaz', 'garlic', 'onion', 'mirch', 'spicy', 'teekha', 'tikha', 'एलर्जी', 'जैन', 'लहसुन', 'प्याज', 'मिर्च', 'तीखा'))
    return { text: 'ऑर्डर फ़ॉर्म में “रसोई के लिए नोट” की जगह है, जैसे “मिर्च कम”। एलर्जी हो या प्याज़-लहसुन के बिना चाहिए, तो पहले रसोई से पक्का कर लीजिए।', links: [{ wa: raw, text: 'रसोई से पूछें' }, CALL[0]] }
  if (has('party', 'bulk', 'shaadi', 'shadi', 'function', 'office', 'wedding', 'jyada log', 'zyada log', 'पार्टी', 'शादी', 'ऑफिस', 'ज्यादा लोग'))
    return { text: 'ज़्यादा लोगों का ऑर्डर बातचीत से तय होता है। कितने लोग हैं और किस दिन चाहिए, यह WhatsApp पर भेज दीजिए।', links: [{ wa: `नमस्ते! ज़्यादा लोगों का ऑर्डर देना है: ${raw}`, text: 'WhatsApp करें' }, CALL[0]] }
  if (has('month', 'mahin', 'mahine', 'mahina', 'subscription', 'roz ka', 'monthly', 'महीने', 'महीना', 'मंथली', 'रोज का')) return { text: faq(5), links: [{ wa: 'नमस्ते! मुझे महीने के टिफ़िन प्लान का दाम जानना है।', text: 'मंथली दाम पूछें' }] }
  if (has('payment', 'upi', 'cash', 'online pay', 'paytm', 'phonepe', 'gpay', 'google pay', 'पेमेंट', 'यूपीआई', 'कैश', 'भुगतान')) return { text: faq(3), chips: ['ऑर्डर करना है'] }

  if (has('egg', 'anda', 'chicken', 'meat', 'nonveg', 'non veg', 'अंडा', 'चिकन', 'मांस')) return { text: 'हमारे यहाँ सिर्फ़ शुद्ध शाकाहारी खाना बनता है।', chips: ['आज क्या मिलेगा?'] }
  if (items.length && ((no && wants) || has('hata', 'remove', 'nikal', 'हटा', 'निकाल'))) {
    const add = Object.fromEntries(items.filter((i) => cart[i.id]).map((i) => [i.id, 0]))
    const b = basket({ ...cart, ...add })
    const names = items.map((i) => label(item(i.id))).join(', ')
    return { add, text: Object.keys(add).length ? `${names} हटा दिया। ${b.lines ? `अभी टिफ़िन में: ${b.lines}।` : 'टिफ़िन अब खाली है।'}` : `ठीक है, ${names} नहीं जोड़ा है।`, chips: ['ऑर्डर करना है'] }
  }
  if (items.length && !no && !price && (wants || items.some((i) => i.n))) {
    const add = {}
    for (const i of items) add[i.id] = Math.min(50, (add[i.id] ?? cart[i.id] ?? 0) + (i.n || 1))
    const b = basket({ ...cart, ...add })
    return { add, text: `जोड़ दिया। अभी टिफ़िन में: ${b.lines}।${SHOW_PRICES ? ` कुल ₹${b.total}।` : ''} अब बस नाम और पता भरना है।`, links: [ORDER], chips: ['2 रोटी और जोड़ो', 'दही भी चाहिए'] }
  }
  if (price) {
    const named = [...new Set(items.map((i) => i.id))]
    if (has('delivery', 'डिलीवरी')) return { text: faq(1) }
    if (named.length) return { text: named.map((id) => `${label(item(id))}: ${cost(item(id))}`).join('\n'), cards: named.filter((id) => THALIS.some((t) => t.id === id)), chips: named.map((id) => `1 ${label(item(id))} जोड़ो`) }
    return { text: `${PRICED.map((p) => `${label(p)}: ${cost(p)}`).join('\n')}\nमंथली प्लान का दाम WhatsApp पर।`, cards: THALIS.map((t) => t.id) }
  }
  if (has('review', 'feedback', 'rating', 'रिव्यू', 'सुझाव')) return { text: 'ज़रूर! नीचे के बटन से जाकर “अपना रिव्यू लिखें” दबाइए।', links: [{ href: '#reviews', text: 'रिव्यू लिखें' }] }
  if (has('delivery', 'deliver', 'kaha tak', 'kahan tak', 'free', 'ghar tak', 'kitni door', 'km', 'saharanpur', 'डिलीवरी', 'कहां तक', 'फ्री', 'कितनी दूर', 'सहारनपुर')) return { text: faq(1), links: [{ wa: 'नमस्ते! क्या मेरे पते पर डिलीवरी होगी? मेरा पता: ', text: 'अपना पता भेजकर पूछें' }], chips: ['ऑर्डर का समय'] }
  if (has('address', 'pata', 'kaha ho', 'kahan ho', 'kaha hai', 'kahan hai', 'kaha pe', 'location', 'map', 'dukan', 'shop', 'where', 'पता', 'कहां', 'लोकेशन', 'दुकान', 'मैप', 'रास्ता')) return { text: `${SHOP.address.join(', ')}।`, links: [{ href: SHOP.map, text: 'रास्ता देखें' }, { href: '#map', text: 'मैप देखें' }] }
  if (has('sunday', 'holiday', 'chutti', 'itwar', 'ravivar', 'रविवार', 'इतवार', 'छुट्टी', 'संडे')) return { text: faq(6) }
  if (has('phone', 'number', 'call', 'contact', 'whatsapp', 'whatapp', 'baat', 'insaan', 'human', 'owner', 'malik', 'फोन', 'नंबर', 'नम्बर', 'कॉल', 'बात कर', 'मालिक', 'व्हाट्सएप')) return { text: 'सीधे हमसे बात कीजिए:', links: [WA, ...CALL] }
  if (has('time', 'timing', 'kab', 'samay', 'baje', 'der', 'open', 'lunch', 'dinner', 'breakfast', 'nashta', 'समय', 'टाइम', 'कब', 'बजे', 'लंच', 'डिनर', 'नाश्ता')) {
    const s = slots[0]
    const left = s.left >= 60 ? `${Math.floor(s.left / 60)} घंटे ${s.left % 60} मिनट` : `${s.left} मिनट`
    return { text: `अभी ${s.day} का ${s.hi} बुक हो सकता है (${s.time})। ऑर्डर बंद होने में ${left} बाकी।\nलंच का ऑर्डर सुबह 10 बजे तक, डिनर का शाम 5 बजे तक। नाश्ते का समय WhatsApp पर तय होता है।`, chips: ['ऑर्डर करना है'] }
  }

  const dish = [...DISHES.map((d) => [d.hi, d.en, d.line]), ...TIERS.flatMap((t) => (t.dishes || []).map(([en, note]) => [en, en, note]))]
    .find(([hi, en]) => [hi, en].some((n) => plain(n).split(' ').filter((w) => !DULL.has(w)).some((w) => words.includes(w))))
  if (dish) return { text: `हाँ, ${dish[0]} हमारे मेनू में है। ${dish[2].replace(/।?$/, '।')}\nपकवान रोज़ बदलते हैं। आज बना है या नहीं, यह रसोई से पूछ लीजिए।`, links: [{ wa: `नमस्ते! क्या आज ${dish[1]} मिलेगा?`, text: 'आज का पूछें' }], chips: ['थाली के दाम'] }
  if (items.some((i) => i.id === 'veg' || i.id === 'special') || has('thali', 'थाली') || (!items.length && wants)) return { text: 'कौन-सी थाली भेजें? एक दबाइए, या लिखिए, जैसे “2 वेज थाली और 4 रोटी”।', cards: THALIS.map((t) => t.id) }
  if (items.length) { const p = item(items[0].id); return { text: `${label(p)}: ${cost(p)}, ${p.note}।`, chips: [`1 ${label(p)} जोड़ो`] } }
  if (has('menu', 'meanu', 'khana', 'khane', 'food', 'bana', 'bna', 'milega', 'milta', 'kya hai', 'sabzi', 'sabji', 'dal', 'daal', 'chawal', 'rice', 'paratha', 'मेनू', 'खाना', 'खाने', 'बना', 'मिलेगा', 'मिलता', 'सब्जी', 'दाल', 'चावल', 'पराठ'))
    return { text: `पकवान रोज़ बदलते हैं। हमारे मेनू में:\n${TIERS.filter((t) => t.dishes).map((t) => `${t.hi}: ${t.dishes.map((d) => d[0]).join(', ')}`).join('\n')}`, links: [{ href: '#menu', text: 'पूरा मेनू देखें' }, { wa: 'नमस्ते! आज खाने में क्या बना है?', text: 'आज का मेनू पूछें' }], chips: ['थाली के दाम'] }
  if (has('veg', 'shakahari', 'वेज', 'शाकाहारी')) return { text: 'हमारे यहाँ सिर्फ़ शुद्ध शाकाहारी खाना बनता है।', chips: ['आज क्या मिलेगा?'] }
  if (has('thank', 'thanks', 'dhanyawad', 'shukriya', 'ok', 'theek', 'thik', 'bye', 'धन्यवाद', 'शुक्रिया', 'ठीक')) return { text: 'धन्यवाद! और कुछ चाहिए तो यहीं पूछ लीजिए।' }
  if (has('hi', 'hii', 'hello', 'hey', 'helo', 'namaste', 'namaskar', 'ram ram', 'नमस्ते', 'नमस्कार', 'हेलो', 'हाय', 'राम राम')) return { text: 'नमस्ते! क्या मदद करूँ?', chips: START }
  if (has('robot', 'bot', 'ai', 'kaun', 'who', 'रोबोट', 'कौन')) return { text: 'मैं वेबसाइट का ऑटोमैटिक सहायक हूँ। मेनू, दाम, समय और ऑर्डर में मदद करता हूँ। किसी इंसान से बात करनी हो तो WhatsApp या कॉल कीजिए।', links: [WA, CALL[0]] }
  return { text: 'यह मुझे पक्का नहीं पता, और मैं ग़लत नहीं बताना चाहता। यही सवाल सीधे रसोई को भेज दीजिए।', links: [{ wa: raw, text: 'यह सवाल WhatsApp पर भेजें' }, CALL[0]], chips: START.slice(0, 3) }
}
// Words in dish names that say nothing about which dish it is.
const DULL = new Set(['chawal', 'aloo', 'dal', 'ki', 'ka', 'sabzi', 'sabut', 'चावल', 'आलू', 'दाल', 'की', 'का', 'सब्जी'].map(plain))
