/* KaamDiary - main app (plain JavaScript, no framework).
   State lives in `st`; set(patch) updates it, saves to localStorage and re-renders.
   Speech-to-text order: Wispr Flow (via server) -> browser speech recognition -> Demo Voice. */

import {
  WAGE, OTR, TODAY, dkey, addDays, money, MONTHS, WEEK, T, S, fH, dH, h12, tShort, dayLabel, dateFull, dayWord,
  seed, load, store, dur, autoOT, dayPay, totals, upsert, lastSite, DEMO
} from './data.js';
import { normalize, parse, applyMk, endFor } from './parser.js';
import { getStatus, recordUtterance, transcribeWispr, speak, stopSpeaking } from './voice.js';

/* ---------- tiny HTML helper: values are escaped unless they come from html`` ---------- */
class Raw { constructor(s) { this.s = s; } }
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const val = v => v == null || v === false ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(val).join('') : esc(String(v));
const html = (strs, ...vals) => new Raw(strs.reduce((o, s, i) => o + val(vals[i - 1]) + s));

/* click handlers are registered per render: data-h="<id>" */
let HS = [];
const on = fn => { HS.push(fn); return HS.length - 1; };

/* ---------- icons ---------- */
const IC = {
  mic: '<rect x="9" y="2.5" width="6" height="12" rx="3" fill="currentColor" stroke="none"/><path d="M19 11a7 7 0 0 1-14 0M12 18v3.5M8.5 21.5h7"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>', rupee: '<path d="M6 4h12M6 9h12M14.5 20 7 13h2a4.5 4.5 0 0 0 0-9"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z"/><path d="M8 7h7M8 11h7"/>', home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>', speaker: '<path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  check: '<path d="m5 12 5 5L20 7"/>', play: '<path d="M7 5v14l12-7L7 5Z" fill="currentColor"/>', minus: '<path d="M5 12h14"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>'
};
const icon = (n, s = 28) => new Raw(`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`);

/* ================= STATE ================= */
const saved = load();
const st = {
  entries: saved ? saved.entries : seed(),
  lang: saved && T[saved.lang] ? saved.lang : 'hing',
  screen: 'home',      // home | record | hisaab | history
  draft: null,         // work entry waiting for "Haan"
  ask: null,           // open question {type,text,options,inline,onVoice}
  heard: '', partial: '', reply: '',
  mic: 'idle',         // idle | listening | thinking
  toast: '', edit: null, demo: false,
  online: navigator.onLine !== false
};
let queued = false, toastT = 0;
function set(p) {
  Object.assign(st, p);
  if ('entries' in p || 'lang' in p) store({ entries: st.entries, lang: st.lang });
  if (p.toast) { clearTimeout(toastT); toastT = setTimeout(() => set({ toast: '' }), 2400); }
  if (!queued) { queued = true; queueMicrotask(render); }
}

/* voice engine state */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const hasMedia = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
const g = { speaking: false, last: '', wispr: false, wBroken: false, webBroken: false, wStop: null, rec: null, sil: 0, got: false, silT: 0, req: 0 };
const engine = () => g.wispr && !g.wBroken && hasMedia ? 'wispr' : SR && !g.webBroken ? 'browser' : 'demo';

/* ================= VOICE OUT ================= */
function speakOut(text, lg) {
  g.speaking = true;
  speak(text, lg, () => setTimeout(() => { g.speaking = false; }, 450));
}
function say(lg, key, ...a) { const txt = S[lg][key](...a); g.last = txt; set({ reply: txt }); speakOut(txt, lg); }

/* ================= CONVERSATION LOGIC ================= */
function askQ(type, text, options, match, inline) {
  const o = { type, text, options, inline, onVoice: p => { const i = match(p); if (i === -2) return true; if (i < 0) return false; options[i].act(); return true; } };
  set({ ask: o });
}
const ynMatch = p => ['yes', 'no', 'unknown', 'finish'].includes(p.intent) ? (p.yn === 'yes' || p.intent === 'finish' ? 0 : p.yn === 'no' ? 1 : -1) : -1;

/* walk a draft through its questions: time ambiguity -> unclear amount -> advance or wages -> confirm */
function proceed(d, lg) {
  set({ ask: null });
  if (d.amb) {
    const [a, b] = d.amb, la = tShort(a.start, lg), lb = tShort(b.start, lg);
    askQ('amb', S[lg].amb(la, lb), [
      { label: la, tone: 'b-brand', act: () => proceed({ ...d, startTime: a.start, endTime: a.end, amb: null }, lg) },
      { label: lb, tone: 'b-brand', act: () => proceed({ ...d, startTime: b.start, endTime: b.end, amb: null }, lg) }],
      p => /subah/.test(p.s) ? (a.start % 24 < 12 ? 0 : 1) : /shaam|raat|dopahar/.test(p.s) ? (a.start % 24 < 12 ? 1 : 0) : -1);
    say(lg, 'amb', la, lb); return;
  }
  if (d.money && d.money.lowConf) {
    const { amount: a, alt: b } = d.money;
    askQ('low', S[lg].low(a, b), [
      { label: '₹' + money(a), tone: 'b-brand', act: () => proceed({ ...d, money: { ...d.money, lowConf: false } }, lg) },
      { label: '₹' + money(b), tone: 'b-brand', act: () => proceed({ ...d, money: { ...d.money, amount: b, lowConf: false } }, lg) }],
      p => { const ns = (p.s.match(/\d+(\.\d+)?/g) || []).map(Number); return ns.includes(b) ? 1 : ns.includes(a) ? 0 : p.yn === 'yes' ? 0 : p.yn === 'no' ? 1 : -1; });
    say(lg, 'low', a, b); return;
  }
  if (d.money && !d.money.kind) {
    askQ('kind', S[lg].kind(), [
      { label: T[lg].advance, tone: 'b-bad', act: () => proceed({ ...d, money: { ...d.money, kind: 'advance' } }, lg) },
      { label: T[lg].mazdoori, tone: 'b-ok', act: () => proceed({ ...d, money: { ...d.money, kind: 'payment' } }, lg) }],
      p => /advance|udhaar/.test(p.s) ? 0 : /mazdoori|pagar|payment|poori|hafta/.test(p.s) ? 1 : -1);
    say(lg, 'kind'); return;
  }
  if (d.startTime == null) { if (d.money) saveMoney(d.money, lg); return; }
  const ot = d.overtime != null ? d.overtime : autoOT(d.startTime, d.endTime);
  const fd = { ...d, ot, otExplicit: d.overtime != null };
  set({ draft: fd, screen: 'record', edit: null });
  askQ('confirm', '', [{ act: () => saveDraft(fd, lg) }, { act: () => openDraftEdit(fd) }], p => p.intent === 'finish' ? -1 : ynMatch(p), true);
  say(lg, 'confirm', dayWord(fd.date, lg), h12(fd.startTime), h12(fd.endTime), fH(fd.endTime - fd.startTime, lg), ot ? fH(ot, lg) : 0, fd.money);
}
function saveDraft(d, lg, fin) {
  const list = upsert(st.entries, d.date, e => {
    e.startTime = d.startTime; e.endTime = d.endTime; e.overtime = d.ot; e.otExplicit = d.otExplicit; e.site = d.site || e.site;
    if (d.money) { if (d.money.kind === 'payment') e.paymentReceived = (+e.paymentReceived || 0) + d.money.amount; else e.advance = (+e.advance || 0) + d.money.amount; }
    return e;
  });
  set({ entries: list, draft: null, ask: null, edit: null, toast: T[lg].savedOff, screen: 'home' });
  if (fin) say(lg, 'finish'); else say(lg, 'saved', totals(list).baki, d.money);
}
function saveMoney(m, lg) {
  const list = upsert(st.entries, TODAY(), e => { if (m.kind === 'payment') e.paymentReceived = (+e.paymentReceived || 0) + m.amount; else e.advance = (+e.advance || 0) + m.amount; return e; });
  set({ entries: list, ask: null, toast: T[lg].savedOff });
  say(lg, m.kind === 'payment' ? 'paySaved' : 'advSaved', m.amount, totals(list).baki);
}
function newDraft(p) {
  return { date: TODAY(), startTime: p.times ? p.times.start : null, endTime: p.times ? p.times.end : null, amb: p.times && p.times.amb || null, overtime: p.ot != null ? p.ot : null, site: lastSite(st.entries), money: p.money || null };
}
function askTimes(lg) { set({ screen: 'record' }); askQ('times', '', [], () => -1, true); say(lg, 'askTimes'); }
function askAmount(lg) {
  const opts = [100, 200, 500, 1000].map(a => ({ label: '₹' + money(a), tone: 'b-ghost', act: () => saveMoney({ amount: a, kind: 'advance' }, lg) }));
  askQ('amt', S[lg].askAmt(), opts, p => { if (!p.money) return -1; proceed({ startTime: null, money: { ...p.money, kind: p.money.kind || 'advance' } }, lg); return -2; });
  say(lg, 'askAmt');
}
function openDraftEdit(d) {
  set({ edit: { mode: 'draft', e: { date: d.date, startTime: d.startTime, endTime: d.endTime, overtime: d.ot, site: d.site, advance: d.money && d.money.kind !== 'payment' ? d.money.amount : 0, paymentReceived: d.money && d.money.kind === 'payment' ? d.money.amount : 0 }, otTouched: d.otExplicit, del: false } });
}

/* handle one sentence. conf = recogniser confidence (0..1) if known; fromMic = came from speech-to-text */
function handle(text, conf, fromMic) {
  if (text === '__silence__') { say(st.lang, 'noSpeech'); return; }
  const p = parse(text);
  if (conf != null && conf > 0 && conf < 0.6 && p.money) p.money.lowConf = true;
  // reply in the language the person spoke. Speech engines write Hindi in Devanagari even for Hinglish,
  // so a mic transcript only switches language when the script clearly says so.
  let lg = st.lang;
  const keep = (p.lang === 'hing' && lg === 'hi') || (fromMic && ((p.lang === 'hi' && lg === 'hing') || p.lang === 'hing'));
  if (p.lang !== lg && !keep) { lg = p.lang; set({ lang: lg }); }
  set({ heard: text, partial: '' });

  const A = st.ask;
  if (A) { if (A.onVoice(p)) return; set({ ask: null }); }

  const ed = st.edit;
  if (ed && (p.intent === 'work' || p.intent === 'money')) {
    const e = { ...ed.e };
    if (p.times) { e.startTime = p.times.start; e.endTime = p.times.end; if (!ed.otTouched) e.overtime = autoOT(e.startTime, e.endTime); }
    if (p.ot != null) e.overtime = p.ot;
    if (p.money) { if (p.money.kind === 'payment') e.paymentReceived = p.money.amount; else e.advance = p.money.amount; }
    set({ edit: { ...ed, e, otTouched: ed.otTouched || p.ot != null } }); say(lg, 'edited'); return;
  }

  switch (p.intent) {
    case 'open':
      askQ('greet', S[lg].greet(), [{ label: T[lg].yes, tone: 'b-ok', act: () => askTimes(lg) }, { label: T[lg].no, tone: 'b-ghost', act: () => { set({ ask: null }); say(lg, 'ok'); } }], ynMatch);
      say(lg, 'greet'); return;
    case 'work': case 'money': proceed(newDraft(p), lg); return;
    case 'incomplete': askTimes(lg); return;
    case 'askAmount': askAmount(lg); return;
    case 'hisaab': { set({ screen: 'hisaab' }); const tt = totals(st.entries); say(lg, 'summary', tt, fH(tt.hours, lg)); return; }
    case 'finish': { if (st.draft) saveDraft(st.draft, lg, true); else say(lg, 'finish'); return; }
    case 'yes': if (st.draft) { saveDraft(st.draft, lg); return; } break;
    case 'no': if (st.draft) { openDraftEdit(st.draft); return; } break;
    case 'correction': {
      const c = p.corr, key = dkey(addDays(c.day)), e = st.entries.find(x => x.date === key && x.startTime != null);
      const dw = c.day === 0 ? T[lg].today : c.day === -1 ? T[lg].kal : dateFull(key, lg);
      if (!e) { say(lg, 'noEntry', dw); return; }
      const f = c.field === 'start' ? 'startTime' : 'endTime';
      const nv = c.field === 'start' ? (c.mk ? applyMk(c.h, c.mk, false) : (c.h < 5 ? c.h + 12 : c.h)) : endFor(e.startTime, c.h, c.mk);
      const apply = () => {
        const list = upsert(st.entries, key, x => { x[f] = nv; if (!x.otExplicit) x.overtime = autoOT(x.startTime, x.endTime); return x; });
        set({ entries: list, ask: null, toast: T[lg].savedOff }); say(lg, 'done');
      };
      askQ('corr', S[lg].corr(dw, h12(e[f]), h12(nv)), [{ label: T[lg].yes, tone: 'b-ok', act: apply }, { label: T[lg].no, tone: 'b-ghost', act: () => { set({ ask: null }); say(lg, 'ok'); } }], ynMatch);
      say(lg, 'corr', dw, h12(e[f]), h12(nv)); return;
    }
  }
  say(lg, 'unk');
}

/* ================= VOICE IN ================= */
/* ignore the mic hearing the app's own spoken reply */
const isEcho = txt => { const a = normalize(txt).toks, b = new Set(normalize(g.last).toks); if (a.length < 3) return false; return a.filter(w => b.has(w)).length / a.length > 0.7; };
function clearT() { clearTimeout(g.silT); }
function armSilence() {
  clearTimeout(g.silT);
  g.silT = setTimeout(() => { if (g.got) return; g.sil++; if (g.sil >= 3) { stopListening(); return; } say(st.lang, 'noSpeech'); armSilence(); }, 5000);
}
function stopListening() { clearT(); if (g.wStop) g.wStop.stop = true; if (g.rec) try { g.rec.stop(); } catch (e) { } }
function noMic() { say(st.lang, 'noMic'); set({ demo: true }); }

function micTap() {
  if (st.mic === 'listening') { stopListening(); return; }
  if (st.mic === 'thinking') return;
  stopSpeaking();
  g.got = false; g.sil = 0;
  const eng = engine();
  if (eng === 'wispr') listenWispr();
  else if (eng === 'browser') listenBrowser();
  else noMic();
}

/* Wispr Flow: record -> WAV -> server -> Wispr -> transcript */
async function listenWispr() {
  const id = ++g.req;
  g.wStop = { stop: false };
  let pcm;
  try {
    pcm = await recordUtterance({
      onStart: () => set({ mic: 'listening', partial: '' }),
      onNoSpeech: () => say(st.lang, 'noSpeech'),
      isSpeaking: () => g.speaking,
      stopRef: g.wStop
    });
  } catch (err) {
    console.error('Mic:', err);
    set({ mic: 'idle' });
    if (/NotAllowed|Security|NotFound/.test((err && err.name) || '')) { g.wBroken = true; g.webBroken = true; noMic(); }
    else { g.wBroken = true; say(st.lang, 'again'); }
    return;
  }
  if (!pcm) { set({ mic: 'idle' }); return; }
  set({ mic: 'thinking' });
  let text;
  try { text = await transcribeWispr(pcm, st.lang); }
  catch (err) {
    console.error('Wispr Flow:', err.message);
    if (id !== g.req) return;
    g.wBroken = true;               // use the browser recogniser from now on
    set({ mic: 'idle' }); say(st.lang, 'wisprErr'); return;
  }
  if (id !== g.req) return;
  set({ mic: 'idle' });
  text = (text || '').trim();
  if (!text || isEcho(text)) { say(st.lang, 'noSpeech'); return; }
  handle(text, null, true);
}

/* Browser speech recognition (Chrome / Edge / Android) - fallback when Wispr is not configured */
function listenBrowser() {
  let rec;
  try { rec = new SR(); } catch (e) { g.webBroken = true; noMic(); return; }
  rec.lang = st.lang === 'gu' ? 'gu-IN' : 'hi-IN';
  rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
  let fin = '', conf = 1, restarts = 0;
  rec.onstart = () => { set({ mic: 'listening' }); armSilence(); };
  rec.onresult = ev => {
    let it = '';
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const x = ev.results[i];
      if (x.isFinal) { fin += ' ' + x[0].transcript; if (x[0].confidence) conf = Math.min(conf, x[0].confidence); } else it += x[0].transcript;
    }
    g.got = true; set({ partial: it });
  };
  rec.onerror = e => { if (/not-allowed|service-not-allowed|audio-capture|network/.test(e.error)) { g.webBroken = true; noMic(); } };
  rec.onend = () => {
    const txt = fin.trim();
    if (txt && !isEcho(txt)) { clearT(); set({ mic: 'idle', partial: '' }); g.rec = null; handle(txt, conf, true); return; }
    if (!g.webBroken && g.sil < 3 && restarts < 2) { restarts++; try { rec.start(); return; } catch (e) { } }
    clearT(); set({ mic: 'idle', partial: '' }); g.rec = null;
  };
  g.rec = rec;
  try { rec.start(); } catch (e) { g.webBroken = true; noMic(); }
}
const act = fn => () => { stopSpeaking(); fn(); };

/* ================= VIEWS ================= */
let t, L;

function micBig(small) {
  const listening = st.mic === 'listening';
  return html`<button class="mic${small ? ' sm' : ''}${listening ? ' on' : ''}" data-h="${on(micTap)}" aria-label="${listening ? 'Stop' : t.micIdle}">${icon(listening ? 'stop' : 'mic', small ? 32 : 72)}</button>`;
}
function micText(fallback, showEngine) {
  const e = engine(), label = e === 'wispr' ? 'Wispr Flow' : e === 'browser' ? t.engBrowser : t.demo;
  const txt = st.mic === 'listening' ? t.micOn : st.mic === 'thinking' ? t.micThink : fallback;
  return html`${txt}${showEngine ? html`<span class="chip c-brand eng">🎙 ${label}</span>` : ''}`;
}
function bubbles() {
  if (!(st.heard || st.partial || st.reply)) return '';
  return html`<div class="flex flex-col gap-2 w-full">
    ${st.partial || st.heard ? html`<div class="bub me">${st.partial ? html`<span class="lbl block" style="font-size:15px">…</span>` : ''}${st.partial || st.heard}</div>` : ''}
    ${st.reply ? html`<div class="bub app-say flex gap-2 items-start"><span class="flex-1">${st.reply}</span><button data-h="${on(() => speakOut(st.reply, L))}" class="t-brand shrink-0" aria-label="Phir se suno">${icon('speaker', 26)}</button></div>` : ''}
  </div>`;
}
const chips = e => html`
  ${+e.overtime > 0 ? html`<span class="chip c-brand">OT ${dH(e.overtime)}</span>` : ''}
  ${+e.advance > 0 ? html`<span class="chip c-bad">${t.advance} ₹${money(e.advance)}</span>` : ''}
  ${+e.paymentReceived > 0 ? html`<span class="chip c-ok">${t.paid} ₹${money(e.paymentReceived)}</span>` : ''}`;
const editEntry = e => set({ edit: { mode: 'entry', e: { ...e }, otTouched: !!e.otExplicit, del: false } });

function homeV() {
  const tot = totals(st.entries), todayE = st.entries.find(e => e.date === TODAY());
  return html`<div class="pad flex flex-col items-center gap-4 pt-2 pb-5">
    <div class="flex flex-col items-center gap-3 pt-3 pb-1">
      ${micBig()}
      <div class="text-center font-extrabold mt-2" style="font-size:24px">${micText(t.micIdle, true)}</div>
    </div>
    ${bubbles()}
    <div class="grid grid-cols-3 gap-3 w-full">
      <button class="act" data-h="${on(act(() => { set({ screen: 'record' }); if (!st.draft) { askQ('times', '', [], () => -1, true); say(L, 'askTimes'); } }))}"><span class="dot b-brand">${icon('pen')}</span>${t.kaam}</button>
      <button class="act" data-h="${on(act(() => askAmount(L)))}"><span class="dot b-bad">${icon('rupee')}</span>${t.adv}</button>
      <button class="act" data-h="${on(act(() => set({ screen: 'hisaab' })))}"><span class="dot b-ok">${icon('book')}</span>${t.hisaab}</button>
    </div>
    <div class="card w-full p-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
      <span class="font-extrabold">${t.today}:</span>
      <span class="font-bold">${todayE && todayE.startTime != null ? dH(dur(todayE)) + ' ' + t.hrs : t.notYet}</span>
      ${todayE && +todayE.advance > 0 ? html`<span class="font-bold t-bad money">${t.advance} ₹${money(todayE.advance)}</span>` : ''}
      <span class="font-extrabold t-ok money ml-auto" style="font-size:22px">${t.baki} ₹${money(tot.baki)}</span>
    </div>
    <button class="btn b-ghost w-full" data-h="${on(() => set({ demo: true }))}">${icon('play', 22)}${t.demo}</button>
  </div>`;
}

const row = (k, v, cls) => html`<div class="row"><span class="lbl">${k}</span><span class="font-extrabold text-right ${cls || ''}" style="font-size:22px">${v}</span></div>`;

function recordV() {
  const d = st.draft, todayE = st.entries.find(e => e.date === TODAY());
  if (d) return html`<div class="pad flex flex-col gap-4 pt-3 pb-6">
    <h2 class="font-extrabold" style="font-size:32px;line-height:1.1">${t.confirmTitle}</h2>
    <div class="card px-4 py-1">
      ${row(t.date, dayWord(d.date, L))}
      ${row(t.time, `${tShort(d.startTime, L)} – ${tShort(d.endTime, L)}${d.endTime >= 24 ? ' ' + t.nextDay : ''}`)}
      ${row(t.ghante, dH(d.endTime - d.startTime))}
      ${row(t.ot, d.ot ? dH(d.ot) + ' ' + t.hrs : '0')}
      ${row(t.site, d.site || '—')}
      ${d.money ? row(d.money.kind === 'payment' ? t.paid : t.advance, '₹' + money(d.money.amount), d.money.kind === 'payment' ? 't-ok' : 't-bad') : ''}
    </div>
    ${bubbles()}
    <button class="btn b-ok huge" data-h="${on(act(() => saveDraft(d, L)))}">${icon('check', 34)}${t.yesSave}</button>
    <button class="btn b-warn" data-h="${on(act(() => openDraftEdit(d)))}">${icon('pen')}${t.change}</button>
  </div>`;
  return html`<div class="pad flex flex-col gap-4 pt-3 pb-6">
    <h2 class="font-extrabold" style="font-size:32px;line-height:1.1">${t.recTitle}</h2>
    ${todayE && todayE.startTime != null ? html`<div class="card p-4 flex items-center justify-between gap-3">
      <span><span class="lbl block">${t.already}</span><span class="font-extrabold">${tShort(todayE.startTime, L)} – ${tShort(todayE.endTime, L)}</span></span>
      <button class="btn b-warn" style="min-height:56px" data-h="${on(() => editEntry(todayE))}">${t.edit}</button></div>` : ''}
    <div class="flex flex-col items-center gap-3 py-2">${micBig()}<div class="font-extrabold text-center" style="font-size:22px">${micText(t.recHint, true)}</div></div>
    ${bubbles()}
    <div class="lbl text-center">${t.orTap}</div>
    <div class="grid grid-cols-2 gap-3">
      ${[[9, 18], [8, 18], [9, 17], [8, 17]].map(([s, e]) => html`<button class="btn b-ghost" style="min-height:76px;font-size:24px" data-h="${on(act(() => proceed({ date: TODAY(), startTime: s, endTime: e, overtime: null, site: lastSite(st.entries), money: null }, L)))}">${h12(s)} – ${h12(e)}</button>`)}
    </div>
    <button class="btn b-ghost" data-h="${on(() => set({ demo: true }))}">${icon('play', 22)}${t.demo}</button>
  </div>`;
}

function hisaabV() {
  const tot = totals(st.entries);
  return html`<div class="pad flex flex-col gap-4 pt-3 pb-28">
    <h2 class="font-extrabold" style="font-size:32px;line-height:1.1">${t.month}</h2>
    <div class="grid grid-cols-2 gap-3">
      <div class="tile"><div class="lbl">${t.din}</div><div class="num">${tot.days}</div></div>
      <div class="tile"><div class="lbl">${t.ghante}</div><div class="num">${dH(tot.hours)}</div></div>
      <div class="tile"><div class="lbl">${t.kamai}</div><div class="num">₹${money(tot.earned)}</div></div>
      <div class="tile" style="background:var(--okbg)"><div class="lbl t-ok">${t.baki}</div><div class="num t-ok">₹${money(tot.baki)}</div></div>
    </div>
    <div class="flex gap-3">
      <div class="tile flex-1" style="background:var(--badbg)"><div class="lbl t-bad">${t.advance}</div><div class="font-extrabold t-bad money" style="font-size:28px">₹${money(tot.adv)}</div></div>
      <div class="tile flex-1"><div class="lbl">${t.paid}</div><div class="font-extrabold money" style="font-size:28px">₹${money(tot.paid)}</div></div>
    </div>
    <button class="btn b-brand huge" data-h="${on(() => say(L, 'summary', tot, fH(tot.hours, L)))}">${icon('speaker', 34)}${t.sunao}</button>
    ${bubbles()}
    <div class="card px-4 py-2">
      <div class="font-extrabold pt-2">${t.calc}</div>
      <div class="row"><span>${tot.days} ${t.din.toLowerCase()} × ₹${WAGE}</span><span class="font-bold money">₹${money(tot.base)}</span></div>
      <div class="row"><span>${t.ot} ${dH(tot.ot)} × ₹${OTR}</span><span class="font-bold money">+ ₹${money(tot.otPay)}</span></div>
      <div class="row"><span>${t.advance}</span><span class="font-bold t-bad money">− ₹${money(tot.adv)}</span></div>
      <div class="row"><span>${t.paid}</span><span class="font-bold money">− ₹${money(tot.paid)}</span></div>
      <div class="row"><span class="font-extrabold">${t.baki}</span><span class="font-extrabold t-ok money" style="font-size:24px">₹${money(tot.baki)}</span></div>
    </div>
    <div>
      <div class="font-extrabold" style="font-size:22px">${t.last7}</div>
      <div class="card px-4 mt-2">${st.entries.slice(-7).reverse().map(e => html`<div class="row">
        <div class="min-w-0">
          <div class="font-extrabold" style="font-size:21px">${dayLabel(e.date, L)}</div>
          <div class="t-mute" style="font-size:18px">${e.startTime != null ? `${h12(e.startTime)} – ${h12(e.endTime)} · ${dH(dur(e))} ${t.hrs}` : t.noWork}</div>
          <div class="flex flex-wrap gap-2 mt-1">${chips(e)}</div>
        </div>
        <div class="font-extrabold money text-right" style="font-size:22px">₹${money(dayPay(e))}</div>
      </div>`)}</div>
    </div>
  </div>`;
}

function historyV() {
  return html`<div class="pad flex flex-col gap-3 pt-3 pb-28">
    <h2 class="font-extrabold" style="font-size:32px;line-height:1.1">${t.navHist}</h2>
    ${bubbles()}
    ${st.entries.slice().reverse().map(e => html`<div class="card p-4 flex items-center gap-3">
      <div class="flex-1 min-w-0">
        <div class="flex justify-between gap-2"><span class="font-extrabold" style="font-size:22px">${dayLabel(e.date, L)}</span><span class="font-extrabold money" style="font-size:22px">₹${money(dayPay(e))}</span></div>
        <div class="t-mute">${e.startTime != null ? `${tShort(e.startTime, L)} – ${tShort(e.endTime, L)} · ${dH(dur(e))} ${t.hrs}` : t.noWork}</div>
        <div class="flex flex-wrap gap-2 mt-1">${chips(e)}</div>
      </div>
      <button class="btn b-warn shrink-0" style="min-height:60px;padding:8px 16px" data-h="${on(() => editEntry(e))}">${t.edit}</button>
    </div>`)}
    <button class="btn b-ghost mt-2" data-h="${on(() => set({ entries: seed(), draft: null, ask: null, heard: '', reply: '', toast: t.savedOff }))}">${t.reset}</button>
  </div>`;
}

/* ----- sheets ----- */
const step = (label, v, onM, onP, cls) => html`<div><div class="lbl mb-1">${label}</div><div class="step">
  <button data-h="${on(onM)}" aria-label="${t.minus}">${icon('minus', 30)}</button><div class="v ${cls || ''}">${v}</div><button data-h="${on(onP)}" aria-label="+">${icon('plus', 30)}</button></div></div>`;

function editSheet() {
  const ed = st.edit, e = ed.e;
  const up = patch => set({ edit: { ...ed, ...patch, e: { ...e, ...(patch.e || {}) } } });
  const setTimes = (s, en) => { if (en - s < 1 || en - s > 20 || s < 0 || s > 23.5) return; const ne = { startTime: s, endTime: en }; if (!ed.otTouched) ne.overtime = autoOT(s, en); up({ e: ne }); };
  const sites = [...new Set(st.entries.map(x => x.site).filter(Boolean))];
  const save = () => {
    if (ed.mode === 'draft') {
      const d = st.draft || {};
      const m = +e.paymentReceived > 0 ? { amount: +e.paymentReceived, kind: 'payment' } : +e.advance > 0 ? { amount: +e.advance, kind: 'advance' } : null;
      saveDraft({ ...d, date: e.date, startTime: e.startTime, endTime: e.endTime, ot: +e.overtime || 0, otExplicit: ed.otTouched, site: e.site, money: m }, L); return;
    }
    const list = upsert(st.entries, e.date, x => ({ ...x, ...e, otExplicit: ed.otTouched }));
    set({ entries: list, edit: null, toast: t.savedOff }); say(L, 'saved', totals(list).baki);
  };
  const remove = () => { if (!ed.del) { up({ del: true }); return; } set({ entries: st.entries.filter(x => x.date !== e.date), edit: null, toast: t.savedOff }); };
  return html`<div class="scrim" data-h="${on((ev, el) => { if (ev.target === el) set({ edit: null }); })}"><div class="sheet flex flex-col gap-4" role="dialog" aria-modal="true">
    <div class="grab"></div>
    <div class="flex items-center justify-between gap-3">
      <div><div class="lbl">${t.edit}</div><div class="font-extrabold" style="font-size:28px;line-height:1.1">${dayWord(e.date, L)}</div></div>
      <div class="flex flex-col items-center gap-1">${micBig(true)}<span class="lbl" style="font-size:15px">${t.orSay}</span></div>
    </div>
    ${st.partial || st.reply ? html`<div class="bub app-say">${st.partial || st.reply}</div>` : ''}
    ${e.startTime != null ? html`
      ${step(t.start, tShort(e.startTime, L), () => setTimes(e.startTime - .5, e.endTime), () => setTimes(e.startTime + .5, e.endTime))}
      ${step(t.end, tShort(e.endTime, L), () => setTimes(e.startTime, e.endTime - .5), () => setTimes(e.startTime, e.endTime + .5))}
      ${step(t.ot + ' (' + t.hrs + ')', dH(+e.overtime || 0), () => up({ otTouched: true, e: { overtime: Math.max(0, (+e.overtime || 0) - .5) } }), () => up({ otTouched: true, e: { overtime: Math.min(8, (+e.overtime || 0) + .5) } }))}`
    : html`<div class="card p-4 flex items-center justify-between gap-3"><span class="font-bold">${t.noWork}</span><button class="btn b-brand" style="min-height:56px" data-h="${on(() => up({ e: { startTime: 9, endTime: 18, overtime: 0 } }))}">${t.addWork}</button></div>`}
    ${step(t.advance, '₹' + money(+e.advance || 0), () => up({ e: { advance: Math.max(0, (+e.advance || 0) - 100) } }), () => up({ e: { advance: (+e.advance || 0) + 100 } }), 't-bad')}
    ${step(t.paid, '₹' + money(+e.paymentReceived || 0), () => up({ e: { paymentReceived: Math.max(0, (+e.paymentReceived || 0) - 500) } }), () => up({ e: { paymentReceived: (+e.paymentReceived || 0) + 500 } }), 't-ok')}
    ${sites.length ? html`<div><div class="lbl mb-1">${t.site}</div><div class="flex flex-wrap gap-2">${sites.map(s => html`<button class="btn ${e.site === s ? 'b-brand' : 'b-ghost'}" style="min-height:52px;font-size:18px" data-h="${on(() => up({ e: { site: s } }))}">${s}</button>`)}</div></div>` : ''}
    <button class="btn b-ok huge" data-h="${on(save)}">${icon('check', 34)}${t.save}</button>
    <div class="grid grid-cols-2 gap-3">
      <button class="btn b-ghost" data-h="${on(() => set({ edit: null }))}">${t.back}</button>
      ${ed.mode === 'entry' ? html`<button class="btn ${ed.del ? 'b-bad' : 'b-ghost'}" data-h="${on(remove)}">${ed.del ? t.delSure : t.del}</button>` : html`<span></span>`}
    </div>
  </div></div>`;
}

function askSheet() {
  const a = st.ask;
  return html`<div class="scrim"><div class="sheet flex flex-col gap-4" role="dialog" aria-modal="true">
    <div class="grab"></div>
    <div class="font-extrabold" style="font-size:30px;line-height:1.15">${a.text}</div>
    ${st.partial ? html`<div class="bub me">${st.partial}</div>` : ''}
    <div class="grid grid-cols-2 gap-3">
      ${a.options.map(o => html`<button class="btn huge ${o.tone || 'b-brand'}" data-h="${on(act(() => { set({ ask: null, heard: o.label }); o.act(); }))}">${o.label}</button>`)}
    </div>
    <div class="flex items-center justify-center gap-4 pt-1">${micBig(true)}<span class="font-bold" style="font-size:20px">${micText(t.orSay, false)}</span></div>
    <button class="btn b-ghost" style="min-height:56px" data-h="${on(() => set({ ask: null }))}">${t.back}</button>
  </div></div>`;
}

function demoSheet() {
  return html`<div class="scrim" data-h="${on((ev, el) => { if (ev.target === el) set({ demo: false }); })}"><div class="sheet flex flex-col gap-2" role="dialog" aria-modal="true">
    <div class="grab"></div>
    <div class="font-extrabold mb-1" style="font-size:24px">${t.demoTitle}</div>
    ${DEMO.map(d => html`<button class="btn b-ghost demo-line" data-h="${on(act(() => { set({ demo: false }); if (d === '__silence__') set({ heard: '' }); handle(d); }))}"><span class="t-brand shrink-0">${icon('play', 20)}</span><span>${d === '__silence__' ? t.chup : '"' + d + '"'}</span></button>`)}
    <button class="btn b-brand mt-2" data-h="${on(() => set({ demo: false }))}">${t.back}</button>
  </div></div>`;
}

function view() {
  L = st.lang; t = T[L];
  const now = new Date(), s = st.screen;
  return html`<div class="app">
    <header class="pad pb-3" style="padding-top:calc(12px + env(safe-area-inset-top,0px))">
      <div class="seg" role="group" aria-label="Bhasha">
        ${[['hi', 'हिंदी'], ['hing', 'Hinglish'], ['gu', 'ગુજરાતી']].map(([k, l]) => html`<button class="${L === k ? 'on' : ''}" aria-pressed="${L === k}" data-h="${on(() => set({ lang: k }))}">${l}</button>`)}
      </div>
      <div class="flex items-end justify-between gap-3 mt-3">
        <div class="min-w-0">
          <div class="lbl">${WEEK[L][now.getDay()]}${!st.online ? html` · <span class="chip c-bad" style="font-size:15px">${t.offline}</span>` : ''}</div>
          <div class="font-extrabold" style="font-size:clamp(30px,9vw,38px);line-height:1.05;letter-spacing:-.02em">${now.getDate()} ${MONTHS[L][now.getMonth()]}</div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <span class="font-extrabold" style="font-size:22px">${t.name}</span>
          <span class="dot b-brand font-extrabold" style="font-size:22px">${t.init}</span>
        </div>
      </div>
    </header>
    <main class="flex-1">${s === 'home' ? homeV() : s === 'record' ? recordV() : s === 'hisaab' ? hisaabV() : historyV()}</main>
    ${(s === 'hisaab' || s === 'history') && !st.edit && !(st.ask && !st.ask.inline) ? html`<div class="fab">${micBig(true)}</div>` : ''}
    <nav class="nav">
      <button class="${s === 'home' || s === 'record' ? 'cur' : ''}" data-h="${on(() => set({ screen: 'home' }))}">${icon('home')}${t.navHome}</button>
      <button class="${s === 'hisaab' ? 'cur' : ''}" data-h="${on(() => set({ screen: 'hisaab' }))}">${icon('book')}${t.navHisaab}</button>
      <button class="${s === 'history' ? 'cur' : ''}" data-h="${on(() => set({ screen: 'history' }))}">${icon('list')}${t.navHist}</button>
    </nav>
    ${st.ask && !st.ask.inline && !st.edit ? askSheet() : ''}
    ${st.edit ? editSheet() : ''}
    ${st.demo ? demoSheet() : ''}
    ${st.toast ? html`<div class="toast" role="status">${icon('check', 22)}${st.toast}</div>` : ''}
  </div>`;
}

/* ================= BOOT ================= */
const root = document.getElementById('root');
function render() {
  queued = false;
  const sh = root.querySelector('.sheet'), top = sh ? sh.scrollTop : 0;
  HS = [];
  root.innerHTML = view().s;
  const sh2 = root.querySelector('.sheet'); if (sh2) sh2.scrollTop = top;
  document.documentElement.lang = st.lang === 'gu' ? 'gu' : 'hi';
}
root.addEventListener('click', e => {
  const b = e.target.closest('[data-h]');
  if (!b || !root.contains(b)) return;
  const fn = HS[+b.dataset.h];
  if (fn) fn(e, b);
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (st.edit) set({ edit: null }); else if (st.demo) set({ demo: false }); else if (st.ask && !st.ask.inline) set({ ask: null });
});
addEventListener('online', () => set({ online: true }));
addEventListener('offline', () => set({ online: false }));

render();
getStatus().then(s => { g.wispr = !!s.wispr; set({}); });

// handy for testing from the browser console: KaamDiary.say("Aaj 9 se 6 kaam kiya")
window.KaamDiary = { say: text => handle(text), state: st };
