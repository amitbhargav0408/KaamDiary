/* KaamDiary - constants, words, dates and the data model.
   Everything is stored on the device in localStorage (offline-first, no login). */

export const LS = 'kaamdiary.v1';
export const WAGE = 600;   // daily wage (₹)
export const OTR = 75;     // overtime rate (₹ per hour)
export const STD = 9;      // standard shift length in hours; beyond this counts as overtime

/* ---------- dates & money ---------- */
export const pad2 = n => String(n).padStart(2, '0');
export const dkey = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
export const addDays = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
export const TODAY = () => dkey(addDays(0));
export const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const money = n => Math.round(n).toLocaleString('en-IN');
export const uid = () => Math.random().toString(36).slice(2, 9);

/* ---------- words ---------- */
export const MONTHS = {
  hing: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  gu: ['જાન્યુઆરી', 'ફેબ્રુઆરી', 'માર્ચ', 'એપ્રિલ', 'મે', 'જૂન', 'જુલાઈ', 'ઓગસ્ટ', 'સપ્ટેમ્બર', 'ઓક્ટોબર', 'નવેમ્બર', 'ડિસેમ્બર']
};
export const WEEK = {
  hing: ['Ravivaar', 'Somvaar', 'Mangalvaar', 'Budhvaar', 'Guruvaar', 'Shukravaar', 'Shanivaar'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  gu: ['રવિવાર', 'સોમવાર', 'મંગળવાર', 'બુધવાર', 'ગુરુવાર', 'શુક્રવાર', 'શનિવાર']
};

/* UI text */
export const T = {
  hing: { name: 'Ramesh', init: 'R', micIdle: 'Mic dabao aur bolo', micOn: 'Bolo - Sun raha hoon...', micThink: 'Samajh raha hoon...', kaam: 'Kaam Likho', adv: 'Advance', hisaab: 'Hisaab Dekho', navHome: 'Aaj', navHisaab: 'Hisaab', navHist: 'Sab Din', today: 'Aaj', kal: 'Kal', hrs: 'ghante', din: 'Din', ghante: 'Ghante', kamai: 'Kamai', baki: 'Baki', advance: 'Advance', paid: 'Mazdoori mili', mazdoori: 'Mazdoori', notYet: 'abhi likha nahi', yesSave: 'Haan, Save Karo', change: 'Badlo', sunao: 'Poora Hisaab Sunao', last7: 'Pichhle 7 din', date: 'Tareekh', time: 'Samay', ot: 'Overtime', site: 'Site', savedOff: 'Saved Offline', offline: 'Offline', demo: 'Demo Voice', recTitle: 'Aaj ka kaam', recHint: 'Bolo: "Aaj 9 se 6 kaam kiya"', orTap: 'ya ek button dabao', confirmTitle: 'Sahi hai?', morning: 'subah', noon: 'dopahar', evening: 'shaam', night: 'raat', baje: 'baje', nextDay: '(agle din)', yes: 'Haan', no: 'Nahi', save: 'Save Karo', back: 'Wapas', del: 'Hatao', delSure: 'Pakka hatao?', start: 'Aaya', end: 'Gaya', noWork: 'Is din kaam nahi', addWork: 'Kaam jodo', calc: 'Hisaab kaise bana', month: 'Is mahine', minus: 'kam', already: 'Aaj likha hai', orSay: 'Ya bolo', reset: 'Demo data wapas lao', demoTitle: 'Demo: ek line dabao, app sunega', chup: '(Chup - koi awaaz nahi)', edit: 'Badlo', engBrowser: 'Phone ka mic' },
  hi: { name: 'रमेश', init: 'र', micIdle: 'माइक दबाओ और बोलो', micOn: 'बोलो - सुन रहा हूँ...', micThink: 'समझ रहा हूँ...', kaam: 'काम लिखो', adv: 'एडवांस', hisaab: 'हिसाब देखो', navHome: 'आज', navHisaab: 'हिसाब', navHist: 'सब दिन', today: 'आज', kal: 'कल', hrs: 'घंटे', din: 'दिन', ghante: 'घंटे', kamai: 'कमाई', baki: 'बाकी', advance: 'एडवांस', paid: 'मज़दूरी मिली', mazdoori: 'मज़दूरी', notYet: 'अभी लिखा नहीं', yesSave: 'हाँ, सेव करो', change: 'बदलो', sunao: 'पूरा हिसाब सुनाओ', last7: 'पिछले 7 दिन', date: 'तारीख', time: 'समय', ot: 'ओवरटाइम', site: 'साइट', savedOff: 'ऑफ़लाइन सेव', offline: 'ऑफ़लाइन', demo: 'डेमो आवाज़', recTitle: 'आज का काम', recHint: 'बोलो: "आज 9 से 6 काम किया"', orTap: 'या एक बटन दबाओ', confirmTitle: 'सही है?', morning: 'सुबह', noon: 'दोपहर', evening: 'शाम', night: 'रात', baje: 'बजे', nextDay: '(अगले दिन)', yes: 'हाँ', no: 'नहीं', save: 'सेव करो', back: 'वापस', del: 'हटाओ', delSure: 'पक्का हटाओ?', start: 'आया', end: 'गया', noWork: 'इस दिन काम नहीं', addWork: 'काम जोड़ो', calc: 'हिसाब कैसे बना', month: 'इस महीने', minus: 'कम', already: 'आज लिखा है', orSay: 'या बोलो', reset: 'डेमो डेटा वापस लाओ', demoTitle: 'डेमो: एक लाइन दबाओ, ऐप सुनेगा', chup: '(चुप - कोई आवाज़ नहीं)', edit: 'बदलो', engBrowser: 'फ़ोन का माइक' },
  gu: { name: 'રમેશ', init: 'ર', micIdle: 'માઇક દબાવો અને બોલો', micOn: 'બોલો - સાંભળું છું...', micThink: 'સમજી રહ્યો છું...', kaam: 'કામ લખો', adv: 'ઉપાડ', hisaab: 'હિસાબ જુઓ', navHome: 'આજે', navHisaab: 'હિસાબ', navHist: 'બધા દિવસ', today: 'આજે', kal: 'ગઈકાલે', hrs: 'કલાક', din: 'દિવસ', ghante: 'કલાક', kamai: 'કમાણી', baki: 'બાકી', advance: 'ઉપાડ', paid: 'મજૂરી મળી', mazdoori: 'મજૂરી', notYet: 'હજી લખ્યું નથી', yesSave: 'હા, સેવ કરો', change: 'બદલો', sunao: 'આખો હિસાબ સંભળાવો', last7: 'છેલ્લા 7 દિવસ', date: 'તારીખ', time: 'સમય', ot: 'ઓવરટાઈમ', site: 'સાઇટ', savedOff: 'ઓફલાઇન સેવ', offline: 'ઓફલાઇન', demo: 'ડેમો અવાજ', recTitle: 'આજનું કામ', recHint: 'બોલો: "આજે 9 થી 6 કામ કર્યું"', orTap: 'અથવા એક બટન દબાવો', confirmTitle: 'બરાબર છે?', morning: 'સવારે', noon: 'બપોરે', evening: 'સાંજે', night: 'રાત્રે', baje: 'વાગ્યે', nextDay: '(બીજા દિવસે)', yes: 'હા', no: 'ના', save: 'સેવ કરો', back: 'પાછા', del: 'કાઢી નાખો', delSure: 'પાકું કાઢવું?', start: 'આવ્યો', end: 'ગયો', noWork: 'આ દિવસે કામ નથી', addWork: 'કામ ઉમેરો', calc: 'હિસાબ કેવી રીતે બન્યો', month: 'આ મહિને', minus: 'ઓછું', already: 'આજે લખ્યું છે', orSay: 'અથવા બોલો', reset: 'ડેમો ડેટા પાછો લાવો', demoTitle: 'ડેમો: એક લાઇન દબાવો, એપ સાંભળશે', chup: '(ચૂપ - કોઈ અવાજ નહીં)', edit: 'બદલો', engBrowser: 'ફોનનું માઇક' }
};

/* hours as words ("saadhe 8") and digits ("8½") */
export const fH = (n, L) => { n = Math.round(n * 2) / 2; if (n % 1 === 0) return String(n); const f = Math.floor(n); return f === 0 ? '½' : ({ hing: 'saadhe ', hi: 'साढ़े ', gu: 'સાડા ' }[L]) + f; };
export const dH = n => { n = Math.round(n * 2) / 2; return n % 1 === 0 ? String(n) : Math.floor(n) + '½'; };

/* spoken replies */
export const S = {
  hing: {
    greet: () => 'Namaste Ramesh, aaj ka kaam likh dun?', askTimes: () => 'Kitne baje se kitne baje tak?',
    confirm: (dw, s, e, h, ot, m) => `Samajh gaya. ${dw}, ${s} se ${e}, ${h} ghante${ot ? `, ${ot} ghanta overtime` : ''}${m ? `, ${m.kind === 'payment' ? 'mazdoori' : 'advance'} ${money(m.amount)}` : ''}. Theek hai?`,
    saved: (b, m) => `Aaj ka kaam${m ? ` aur ${m.kind === 'payment' ? 'mazdoori' : 'advance'} ${money(m.amount)}` : ''} save ho gaya. Ab baki ${money(b)} hai.`,
    advSaved: (a, b) => `Advance ${money(a)} likh diya. Ab baki ${money(b)} hai.`, paySaved: (a, b) => `Mazdoori ${money(a)} mili, likh diya. Ab baki ${money(b)} hai.`,
    kind: () => 'Ye advance tha ya poori mazdoori?', low: (a, b) => `Maine ${money(a)} suna, sahi hai ya ${money(b)} tha?`, amb: (a, b) => `${a[0].toUpperCase() + a.slice(1)} ya ${b}?`,
    summary: (t, h) => `Is mahine: ${t.days} din kaam, ${h} ghante, kamai ${money(t.earned)}, advance ${money(t.adv)}, baki ${money(t.baki)}.`,
    corr: (d, o, n) => `${d} ko ${o} se badal kar ${n} kar dun?`, done: () => 'Ho gaya.', finish: () => 'Aaj ka hisaab save ho gaya.', noSpeech: () => 'Awaaz nahi aayi, dobara bolo.',
    unk: () => 'Samjha nahi. Aise bolo: aaj 9 se 6 kaam kiya.', ok: () => 'Theek hai, kuch nahi badla.', noEntry: d => `${d} ka kaam likha nahi hai.`, askAmt: () => 'Kitna advance mila?',
    noMic: () => 'Is phone par mic nahi chal raha. Demo Voice se chala ke dekho.', again: () => 'Ek baar aur mic dabao.', edited: () => 'Badal diya. Save dabao.',
    wisprErr: () => 'Wispr se jawab nahi aaya. Ab phone ka mic chalega, ek baar aur mic dabao.'
  },
  hi: {
    greet: () => 'नमस्ते रमेश, आज का काम लिख दूँ?', askTimes: () => 'कितने बजे से कितने बजे तक?',
    confirm: (dw, s, e, h, ot, m) => `समझ गया। ${dw}, ${s} से ${e}, ${h} घंटे${ot ? `, ${ot} घंटा ओवरटाइम` : ''}${m ? `, ${m.kind === 'payment' ? 'मज़दूरी' : 'एडवांस'} ${money(m.amount)}` : ''}। ठीक है?`,
    saved: (b, m) => `आज का काम${m ? ` और ${m.kind === 'payment' ? 'मज़दूरी' : 'एडवांस'} ${money(m.amount)}` : ''} सेव हो गया। अब बाकी ${money(b)} है।`,
    advSaved: (a, b) => `एडवांस ${money(a)} लिख दिया। अब बाकी ${money(b)} है।`, paySaved: (a, b) => `मज़दूरी ${money(a)} मिली, लिख दिया। अब बाकी ${money(b)} है।`,
    kind: () => 'ये एडवांस था या पूरी मज़दूरी?', low: (a, b) => `मैंने ${money(a)} सुना, सही है या ${money(b)} था?`, amb: (a, b) => `${a} या ${b}?`,
    summary: (t, h) => `इस महीने: ${t.days} दिन काम, ${h} घंटे, कमाई ${money(t.earned)}, एडवांस ${money(t.adv)}, बाकी ${money(t.baki)}।`,
    corr: (d, o, n) => `${d} को ${o} से बदल कर ${n} कर दूँ?`, done: () => 'हो गया।', finish: () => 'आज का हिसाब सेव हो गया।', noSpeech: () => 'आवाज़ नहीं आई, दोबारा बोलो।',
    unk: () => 'समझा नहीं। ऐसे बोलो: आज 9 से 6 काम किया।', ok: () => 'ठीक है, कुछ नहीं बदला।', noEntry: d => `${d} का काम लिखा नहीं है।`, askAmt: () => 'कितना एडवांस मिला?',
    noMic: () => 'इस फ़ोन पर माइक नहीं चल रहा। डेमो आवाज़ से चला के देखो।', again: () => 'एक बार और माइक दबाओ।', edited: () => 'बदल दिया। सेव दबाओ।',
    wisprErr: () => 'Wispr से जवाब नहीं आया। अब फ़ोन का माइक चलेगा, एक बार और माइक दबाओ।'
  },
  gu: {
    greet: () => 'નમસ્તે રમેશ, આજનું કામ લખી દઉં?', askTimes: () => 'કેટલા વાગ્યાથી કેટલા વાગ્યા સુધી?',
    confirm: (dw, s, e, h, ot, m) => `સમજાઈ ગયું. ${dw}, ${s} થી ${e}, ${h} કલાક${ot ? `, ${ot} કલાક ઓવરટાઈમ` : ''}${m ? `, ${m.kind === 'payment' ? 'મજૂરી' : 'ઉપાડ'} ${money(m.amount)}` : ''}. બરાબર છે?`,
    saved: (b, m) => `આજનું કામ${m ? ` અને ${m.kind === 'payment' ? 'મજૂરી' : 'ઉપાડ'} ${money(m.amount)}` : ''} સેવ થઈ ગયું. હવે બાકી ${money(b)} છે.`,
    advSaved: (a, b) => `ઉપાડ ${money(a)} લખી દીધો. હવે બાકી ${money(b)} છે.`, paySaved: (a, b) => `મજૂરી ${money(a)} મળી, લખી દીધું. હવે બાકી ${money(b)} છે.`,
    kind: () => 'આ ઉપાડ હતો કે પૂરી મજૂરી?', low: (a, b) => `મેં ${money(a)} સાંભળ્યું, સાચું છે કે ${money(b)} હતું?`, amb: (a, b) => `${a} કે ${b}?`,
    summary: (t, h) => `આ મહિને: ${t.days} દિવસ કામ, ${h} કલાક, કમાણી ${money(t.earned)}, ઉપાડ ${money(t.adv)}, બાકી ${money(t.baki)}.`,
    corr: (d, o, n) => `${d} ${o} ને બદલે ${n} કરી દઉં?`, done: () => 'થઈ ગયું.', finish: () => 'આજનો હિસાબ સેવ થઈ ગયો.', noSpeech: () => 'અવાજ ન આવ્યો, ફરી બોલો.',
    unk: () => 'સમજાયું નહીં. આમ બોલો: આજે 9 થી 6 કામ કર્યું.', ok: () => 'બરાબર, કંઈ બદલ્યું નથી.', noEntry: d => `${d}નું કામ લખ્યું નથી.`, askAmt: () => 'કેટલો ઉપાડ મળ્યો?',
    noMic: () => 'આ ફોન પર માઇક ચાલતું નથી. ડેમો અવાજથી ચલાવી જુઓ.', again: () => 'એક વાર ફરી માઇક દબાવો.', edited: () => 'બદલી દીધું. સેવ દબાવો.',
    wisprErr: () => 'Wispr થી જવાબ ન આવ્યો. હવે ફોનનું માઇક ચાલશે, એક વાર ફરી માઇક દબાવો.'
  }
};

/* ---------- time labels ---------- */
export const partOf = h => { const x = ((h % 24) + 24) % 24; return x < 5 ? 'night' : x < 12 ? 'morning' : x < 16 ? 'noon' : x < 21.5 ? 'evening' : 'night'; };
export const h12 = h => { const x = ((h % 24) + 24) % 24; const hh = Math.floor(x), m = Math.round((x - hh) * 60); let d = hh % 12; if (d === 0) d = 12; return d + (m ? ':' + pad2(m) : ''); };
export const tShort = (h, L) => T[L][partOf(h)] + ' ' + h12(h);
export const dayLabel = (k, L) => { if (k === TODAY()) return T[L].today; if (k === dkey(addDays(-1))) return T[L].kal; const d = fromKey(k); return d.getDate() + ' ' + MONTHS[L][d.getMonth()]; };
export const dateFull = (k, L) => { const d = fromKey(k); return d.getDate() + ' ' + MONTHS[L][d.getMonth()]; };
export const dayWord = (k, L) => k === TODAY() ? T[L].today + ', ' + dateFull(k, L) : k === dkey(addDays(-1)) ? T[L].kal + ', ' + dateFull(k, L) : dateFull(k, L);

/* ---------- data model ----------
   Entry: {id, date, startTime, endTime, overtime, otExplicit, site, dailyWage, overtimeRate, advance, paymentReceived}
   Times are hours as numbers (9 = 9 AM, 18.5 = 6:30 PM, 25 = 1 AM next day). One entry per date. */
export function seed() {
  const A = 'Vapi GIDC, Plot 42', B = 'Daman Road site';
  return [[-5, 9, 18, 0, 0, A], [-4, 9, 18, 0, 500, A], [-3, 8, 18, 1, 0, A], [-2, 9, 17, 0, 1000, B], [-1, 9, 18, 0, 0, B]]
    .map(([o, s, e, ot, a, site]) => ({ id: uid(), date: dkey(addDays(o)), startTime: s, endTime: e, overtime: ot, otExplicit: false, site, dailyWage: WAGE, overtimeRate: OTR, advance: a, paymentReceived: 0 }));
}
export function load() { try { const j = JSON.parse(localStorage.getItem(LS)); if (j && Array.isArray(j.entries)) return j; } catch (e) { } return null; }
export function store(s) { try { localStorage.setItem(LS, JSON.stringify(s)); } catch (e) { } }
export const dur = e => e.startTime == null ? 0 : e.endTime - e.startTime;
export const autoOT = (s, e) => Math.max(0, Math.round((e - s - STD) * 2) / 2);
export const dayPay = e => e.startTime == null ? 0 : (e.dailyWage || WAGE) + (+e.overtime || 0) * (e.overtimeRate || OTR);
export function totals(list) {
  const w = list.filter(e => e.startTime != null);
  const days = w.length, hours = w.reduce((a, e) => a + dur(e), 0), ot = w.reduce((a, e) => a + (+e.overtime || 0), 0);
  const base = w.reduce((a, e) => a + (e.dailyWage || WAGE), 0), otPay = w.reduce((a, e) => a + (+e.overtime || 0) * (e.overtimeRate || OTR), 0);
  const adv = list.reduce((a, e) => a + (+e.advance || 0), 0), paid = list.reduce((a, e) => a + (+e.paymentReceived || 0), 0);
  return { days, hours, ot, base, otPay, earned: base + otPay, adv, paid, baki: base + otPay - adv - paid };
}
export function upsert(list, date, fn) {
  const i = list.findIndex(e => e.date === date);
  const base = i >= 0 ? { ...list[i] } : { id: uid(), date, startTime: null, endTime: null, overtime: 0, otExplicit: false, site: '', dailyWage: WAGE, overtimeRate: OTR, advance: 0, paymentReceived: 0 };
  const out = list.slice(), n = fn(base); if (i >= 0) out[i] = n; else out.push(n);
  return out.sort((a, b) => a.date < b.date ? -1 : 1);
}
export const lastSite = list => { for (let i = list.length - 1; i >= 0; i--) if (list[i].site) return list[i].site; return ''; };

/* lines for the Demo Voice sheet */
export const DEMO = ['KaamDiary kholo', 'Aaj subah 9 baje se shaam 6 baje tak kaam kiya, 1 ghanta overtime', 'Mujhe 500 rupaye advance mile hain', 'Is mahine meri total kamai kitni hui?', 'Kal wala galat hai, 8 baje aaya tha', 'Bas ho gaya', 'Aaj kaam kiya', 'Thekedaar ne paanch so rupaye diye', 'Aaj 9 se 9 kaam kiya', 'आज सुबह 8 बजे से शाम 5 बजे तक काम किया', 'Aaje 9 thi 6 kaam karyu, 200 upad lidho', 'Haan', '__silence__'];
