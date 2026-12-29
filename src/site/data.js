// Everything the owner may want to change lives in this one file.
export const SHOP = {
  name: 'Aastha Tiffin Service',
  phones: ['9719772657', '9557386997'], // both are shown for calls; WhatsApp orders, messages and reviews go to the first
  email: 'arya.prashanttech@gmail.com',
  address: ['Near Max Ultra Sound Centre', 'Moh. Choudhriyan, Nakur', 'Saharanpur, Uttar Pradesh'],
  mapPlace: 'Max Diagnostic Ultrasound Center, Nakur, Uttar Pradesh', // what the map pin stands on
  map: 'https://www.google.com/maps/dir/?api=1&destination=Max+Diagnostic+Ultrasound+Center+Nakur+Uttar+Pradesh',
}

// false: the site says "Price on Request". true: shows the prices below and an order total.
export const SHOW_PRICES = true

export const THALIS = [
  {
    id: 'veg', name: 'Veg Thali', hi: 'वेज थाली', price: 60, photo: 'thali_60', crop: 'scale(1.2) translate(-1%, -2%)',
    line: 'रोज़ का भरपेट खाना',
    has: ['1 दाल या 1 सब्ज़ी', '4 रोटी', 'चावल', 'सलाद और अचार'],
  },
  {
    id: 'special', name: 'Special Veg Thali', hi: 'स्पेशल थाली', price: 80, photo: 'thali_80', crop: 'scale(1.17) translate(1%, -6%)',
    line: 'दो सब्ज़ी, ज़्यादा स्वाद',
    has: ['2 मौसमी सब्ज़ी', '4 रोटी', 'चावल', 'सलाद और अचार'],
  },
]

export const SINGLES = [
  { id: 'aloo', pic: 'aloo_paratha', name: 'Aloo Paratha', price: 30, note: 'मक्खन और हरी चटनी के साथ' },
  { id: 'plain', pic: 'plain_paratha', name: 'Plain Paratha + Aloo Sabzi', price: 60, note: 'अचार के साथ' },
  { id: 'roti', pic: 'roti', name: 'Extra Roti', price: 8, note: 'प्रति रोटी' },
  { id: 'dahi', pic: 'dahi', name: 'Dahi', price: 20, note: 'प्रति कटोरी' },
]

export const PRICED = [...THALIS, ...SINGLES]

// Dishes with their own photo, in the order they come round on the turning thali.
// `fx` is how the ingredients arrive (see FX in Menu.jsx), `bits` are what falls, `bg` is the room colour.
export const DISHES = [
  { id: 'arhar_dal', hi: 'अरहर दाल', en: 'Arhar Dal', line: 'घी, जीरा और सूखी लाल मिर्च का तड़का।', bg: '#5b3405', fx: 'tadka', bits: ['chilli', 'jeera', 'curry', 'jeera', 'leaf', 'jeera'], zoom: 1.3 },
  { id: 'paneer', hi: 'पनीर की सब्ज़ी', en: 'Paneer', line: 'गाढ़ी मसाला ग्रेवी में नरम पनीर।', bg: '#6b2208', fx: 'orbit', bits: ['cashew', 'leaf', 'cashew', 'cube'], turns: true },
  { id: 'aloo_matar', hi: 'आलू मटर', en: 'Aloo Matar', line: 'घर के मसालों में पके आलू और हरी मटर।', bg: '#163f1f', fx: 'bounce', bits: ['pea', 'pea', 'leaf', 'pea', 'tomato'], turns: true },
  { id: 'chole', hi: 'छोले चावल', en: 'Chole Chawal', line: 'चटपटे छोले, खिले-खिले चावल और नींबू।', bg: '#45230f', fx: 'burst', bits: ['chana', 'leaf', 'chana', 'lemon', 'chana'], zoom: 1.07, turns: true },
  { id: 'kadhi', hi: 'कढ़ी चावल', en: 'Kadhi Chawal', line: 'पकौड़े वाली कढ़ी, ऊपर से कढ़ी पत्ता।', bg: '#574106', fx: 'swirl', bits: ['curry', 'chilli', 'curry', 'jeera'], turns: true },
  { id: 'rajma', hi: 'राजमा चावल', en: 'Rajma', line: 'गाढ़ी राजमा तरी, साथ में चावल।', bg: '#4c1312', fx: 'rain', bits: ['bean', 'bean', 'leaf', 'bean'], turns: true },
  { id: 'dal_chawal', hi: 'दाल चावल', en: 'Dal Chawal', line: 'सादा, हल्का और रोज़ का पसंदीदा।', bg: '#1d3f45', fx: 'shower', bits: ['rice', 'rice', 'curry', 'rice', 'chilli', 'rice'], turns: true },
  { id: 'aloo_paratha', hi: 'आलू पराठा', en: 'Aloo Paratha', line: 'मक्खन, हरी चटनी और अचार के साथ।', bg: '#3a2414', fx: 'butter', bits: ['leaf', 'cube', 'leaf', 'chilli'], buy: 'aloo', zoom: 1.12 },
]

// The whole menu, by type. Dishes rotate day by day. Each dish: name, note, picture (public/photos/dish_<picture>.webp).
// Pictures whose name is also in DISHES are photos and open on the thali; the rest are drawn by tools/draw-dishes.py.
export const TIERS = [
  { id: 'dal', hi: 'दाल', text: 'हर दिन एक दाल', bg: '#7a4707', face: 'arhar_dal', dishes: [['Arhar Dal', 'घी का तड़का', 'arhar_dal'], ['Sabut Masoor Dal', 'साबुत मसूर, मसालेदार', 'masoor'], ['Sabut Urad Dal', 'साबुत काली उड़द', 'urad_kali'], ['Urad Dal', 'धुली उड़द, जीरे का तड़का', 'urad']] },
  { id: 'sabzi', hi: 'सब्ज़ी', text: 'मौसम की, रोज़ बदलती हुई', bg: '#1f5c2e', face: 'aloo_matar', dishes: [['Aloo Matar', 'आलू और मटर', 'aloo_matar'], ['Paneer', 'गाढ़ी मसाला ग्रेवी', 'paneer'], ['Aloo Tamatar', 'खट्टी टमाटर की तरी', 'aloo_tamatar'], ['Soyabean', 'घर के मसालों में', 'soyabean'], ['Karela', 'सूखा, मसालेदार', 'karela'], ['Chane ki Sabzi', 'मसालेदार चने', 'chane']] },
  { id: 'rice', hi: 'चावल', text: 'जिस दिन कुछ अलग खाने का मन हो', bg: '#7c2417', face: 'rajma', dishes: [['Chole Chawal', 'चटपटे छोले और चावल', 'chole'], ['Rajma', 'गाढ़ी राजमा तरी', 'rajma'], ['Kadhi Chawal', 'पकौड़े वाली कढ़ी', 'kadhi'], ['Dal Chawal', 'सादा और हल्का', 'dal_chawal'], ['Khichdi', 'दाल और चावल एक साथ', 'khichdi']] },
  { id: 'bread', hi: 'पराठे', text: 'थाली के साथ, सीधे ऑर्डर में जोड़ें', bg: '#1d4f57', face: 'plain_paratha', buy: true },
]

// Real customer reviews for the sliding cards. Add each one as a line, for example:
// { stars: 5, name: 'नाम', place: 'मोहल्ला', text: 'ग्राहक ने जो लिखा' },
export const REVIEWS = [
]

// The shop's own words to its customers, shown on the same cards while REVIEWS is empty. They are signed by the kitchen,
// never by a person and without stars: made-up praise under a name would mislead customers.
const vow = (photo, title, text) => ({ photo, title, text, name: 'आस्था टिफ़िन की रसोई से' })
export const SPECIALS = [
  vow('gallery_sabzi', 'घर जैसा स्वाद', 'सब्ज़ी घर के मसालों में बनती है। न ज़्यादा तीखी, न फीकी।'),
  vow('thali_80', 'रोज़ ताज़ा', 'आपका ऑर्डर आने के बाद ही खाना बनना शुरू होता है। इसलिए लंच के लिए सुबह 10 बजे तक और डिनर के लिए शाम 5 बजे तक बता दीजिए।'),
  vow('gallery_dal_chawal', 'दाल में असली तड़का', 'घी, जीरा और सूखी लाल मिर्च का तड़का, साथ में खिले-खिले चावल। सादा, हल्का और रोज़ का पसंदीदा।'),
  vow('gallery_thali', 'घर से दूर हैं?', 'हॉस्टल हो या नौकरी, रोटी, दाल, सब्ज़ी और चावल की पूरी थाली आपके दरवाज़े तक पहुँचेगी। बस एक WhatsApp कर दीजिए।'),
  vow('aloo_paratha', 'गरमा-गरम पराठा', 'आलू भरा पराठा, मक्खन और हरी चटनी के साथ।'),
  vow('thali_60', 'पेट भर खाना', 'चार रोटी, दाल या सब्ज़ी, चावल, सलाद और अचार। चावल नहीं चाहिए तो एक रोटी ज़्यादा।'),
  vow('gallery_sabzi', 'सातों दिन साथ', 'रविवार को भी टिफ़िन मिलता है। जिस दिन नहीं चाहिए, एक दिन पहले बता दीजिए, वह दिन मंथली बिल में एडजस्ट हो जाएगा।'),
  vow('gallery_dal_chawal', 'डिलीवरी फ्री', 'नकुड़ में 3 किमी तक डिलीवरी का कोई पैसा नहीं। पेमेंट टिफ़िन मिलने पर।'),
]

export const FAQS = [
  ['ऑर्डर कैसे करें?', 'इसी पेज पर थाली चुनिए और ऑर्डर WhatsApp पर भेज दीजिए, या सीधे कॉल कीजिए। लंच का ऑर्डर सुबह 10 बजे तक और डिनर का शाम 5 बजे तक दें।'],
  ['क्या डिलीवरी फ्री है?', 'हाँ, मोहल्ला चौधरियान, नकुड़ से 3 किमी तक डिलीवरी फ्री है। थोड़ा दूर रहते हैं तो WhatsApp पर पूछ लीजिए।'],
  ['ऑर्डर बदल या कैंसल कर सकते हैं?', 'हाँ, लंच के लिए सुबह 10 बजे तक और डिनर के लिए शाम 5 बजे तक। उसके बाद खाना बनना शुरू हो जाता है।'],
  ['पेमेंट कैसे करें?', 'टिफ़िन मिलने पर कैश या UPI। मंथली ग्राहक पूरे महीने का पैसा पहले भी दे सकते हैं।'],
  ['चावल नहीं चाहिए तो?', 'ऑर्डर करते समय “चावल नहीं चाहिए” चुनिए। चावल की जगह एक रोटी ज़्यादा मिलेगी, यानी कुल पाँच।'],
  ['क्या महीने का टिफ़िन लगता है?', 'हाँ। अभी का मंथली दाम WhatsApp पर पूछ लीजिए। जिस दिन टिफ़िन नहीं चाहिए, एक दिन पहले बता दीजिए, वह दिन बिल में एडजस्ट हो जाएगा।'],
  ['क्या रविवार को भी टिफ़िन मिलता है?', 'हाँ, हफ़्ते के सातों दिन, रविवार और ज़्यादातर छुट्टियों पर भी।'],
]

export const wa = (text) => `https://wa.me/91${SHOP.phones[0]}?text=${encodeURIComponent(text)}`
export const phones = SHOP.phones.map((p) => ({ tel: `tel:+91${p}`, pretty: `+91 ${p.slice(0, 5)} ${p.slice(5)}` }))
export const { tel, pretty } = phones[0]
export const photo = (n) => `${import.meta.env?.BASE_URL ?? '/'}photos/${n}.webp`

/** Next deliveries that can still be booked, always in Indian time. */
export function openSlots(now = Date.now()) {
  const ist = new Date(now + 5.5 * 3600e3)
  const mins = ist.getUTCHours() * 60 + ist.getUTCMinutes()
  const all = []
  for (const [d, day, en] of [[0, 'आज', 'Today'], [1, 'कल', 'Tomorrow']]) {
    const date = new Date(ist.getTime() + d * 864e5).toISOString().slice(0, 10).split('-').reverse().join('/')
    all.push({ id: `${date} L`, day, en: `${en}, ${date}`, meal: 'Lunch', hi: 'लंच', time: '12 से 2 बजे', left: d * 1440 + 600 - mins })
    all.push({ id: `${date} D`, day, en: `${en}, ${date}`, meal: 'Dinner', hi: 'डिनर', time: 'शाम 7 से 8 बजे', left: d * 1440 + 1020 - mins })
  }
  return all.filter((s) => s.left > 0).slice(0, 3)
}

/**
 * Today and tomorrow with their three meals, for the order form. state: open; ask (time or late order is settled on
 * WhatsApp); gone (delivery time is over). Last order: lunch 10:00, dinner 17:00.
 */
export function days(now = Date.now()) {
  const ist = new Date(now + 5.5 * 3600e3)
  const mins = ist.getUTCHours() * 60 + ist.getUTCMinutes()
  return [['आज', 'Today'], ['कल', 'Tomorrow']].map(([day, en], d) => {
    const at = new Date(ist.getTime() + d * 864e5), date = at.toISOString().slice(0, 10).split('-').reverse().join('/')
    const meal = (kind, meal, hi, time, last, end, till) => {
      const late = !d && mins >= last, state = !d && mins >= end ? 'gone' : late || !till ? 'ask' : 'open'
      return { id: `${date} ${kind}`, kind, meal, hi, time, day, en: `${en}, ${date}`, state, late, note: state === 'gone' ? 'आज का समय निकल गया' : late ? 'देर हो गई, पूछकर बताएँगे' : till || 'समय WhatsApp पर तय होगा' }
    }
    return {
      day, label: at.toLocaleDateString('hi-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC', numberingSystem: 'latn' }),
      meals: [
        meal('b', 'Breakfast', 'नाश्ता', 'सुबह', 660, 660, ''),
        meal('L', 'Lunch', 'लंच', '12 से 2 बजे', 600, 840, 'सुबह 10 बजे तक ऑर्डर'),
        meal('D', 'Dinner', 'डिनर', 'शाम 7 से 8 बजे', 1020, 1200, 'शाम 5 बजे तक ऑर्डर'),
      ],
    }
  })
}

export const cleanPhone = (v) => v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
export const phoneOk = (v) => /^[6-9]\d{9}$/.test(cleanPhone(v))
