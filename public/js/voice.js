/* KaamDiary - voice in/out helpers.
   Speech-to-text goes through Wispr Flow: the browser records one utterance, converts it to
   16 kHz mono 16-bit WAV (the format Wispr requires), and posts it to our own server
   (/api/transcribe). The server adds the secret Wispr API key, so the key never reaches the phone. */

/* Is Wispr Flow configured on the server? */
export async function getStatus() {
  try {
    const r = await fetch('/api/status', { cache: 'no-store' });
    if (!r.ok) return { wispr: false };
    return await r.json();
  } catch (e) {
    return { wispr: false }; // offline or opened as a file: fall back to browser speech
  }
}

/* Record one utterance with simple voice-activity detection.
   - first 0.5 s measures background noise
   - stops after 1.3 s of silence once the person has spoken
   - calls onNoSpeech() every 5 s of silence (max 3 times), hard cap 25 s
   - stopRef.stop = true stops early (mic tapped again)
   Returns a Float32Array of 16 kHz mono samples, or null if nobody spoke. */
export async function recordUtterance({ onStart, onNoSpeech, isSpeaking, stopRef }) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  if (ctx.state === 'suspended') { try { await ctx.resume(); } catch (e) { } }
  const src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser();
  an.fftSize = 1024; src.connect(an);
  const buf = new Float32Array(an.fftSize), mr = new MediaRecorder(stream), chunks = [];
  mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  const stopped = new Promise(r => { mr.onstop = r; });
  mr.start(200); onStart();

  let t0 = performance.now(), begin = t0, floor = 1, n = 0, voiced = false, lastV = 0, warns = 0;
  await new Promise(resolve => {
    const iv = setInterval(() => {
      const done = () => { clearInterval(iv); resolve(); };
      if (stopRef.stop) return done();
      an.getFloatTimeDomainData(buf);
      let q = 0; for (let i = 0; i < buf.length; i++) q += buf[i] * buf[i];
      const rms = Math.sqrt(q / buf.length), now = performance.now();
      if (n < 5) { floor = Math.min(floor, rms); n++; return; }
      const th = Math.max(0.02, floor * 3);
      if (rms > th && !isSpeaking()) { voiced = true; lastV = now; }
      if (voiced && now - lastV > 1300) return done();
      if (!voiced && now - t0 > 5000) { warns++; if (warns >= 3) return done(); onNoSpeech(); t0 = now; }
      if (now - begin > 25000) return done();
    }, 100);
  });

  mr.stop(); await stopped;
  stream.getTracks().forEach(x => x.stop());
  try { ctx.close(); } catch (e) { }
  if (!voiced || !chunks.length) return null;

  // decode webm/mp4 -> resample to 16 kHz mono
  const ab = await new Blob(chunks, { type: mr.mimeType || 'audio/webm' }).arrayBuffer();
  const dctx = new AC();
  let decoded;
  try { decoded = await dctx.decodeAudioData(ab); } finally { try { dctx.close(); } catch (e) { } }
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(decoded.duration * 16000)), 16000);
  const s = off.createBufferSource(); s.buffer = decoded; s.connect(off.destination); s.start();
  const out = await off.startRendering();
  return out.getChannelData(0);
}

/* Float32 samples -> base64 WAV (PCM 16-bit, mono) */
export function wavBase64(pcm, rate = 16000) {
  const n = pcm.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE');
  w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const x = Math.max(-1, Math.min(1, pcm[i])); v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true); }
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1]);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(new Blob([buf], { type: 'audio/wav' }));
  });
}

/* Send audio to Wispr Flow (through our server). lang: 'hing' | 'hi' | 'gu'. Returns the transcript. */
export async function transcribeWispr(pcm, lang) {
  const audio = await wavBase64(pcm);
  const r = await fetch('/api/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audio, lang })
  });
  let j = {};
  try { j = await r.json(); } catch (e) { }
  if (!r.ok) throw new Error((j.error || 'HTTP ' + r.status) + (j.detail ? ': ' + JSON.stringify(j.detail) : ''));
  return j.text || '';
}

/* ---------- voice out (browser speech synthesis) ---------- */
function pickVoice(lg) {
  const sy = window.speechSynthesis; if (!sy) return null;
  const vs = sy.getVoices() || [];
  const f = p => vs.find(v => (v.lang || '').toLowerCase().replace('_', '-').startsWith(p));
  return lg === 'gu' ? f('gu') : (f('hi') || (lg === 'hing' ? f('en-in') : null));
}
/* speak text; onDone runs when finished (or after a safety timeout) */
export function speak(text, lg, onDone) {
  let fired = false;
  const done = () => { if (fired) return; fired = true; onDone && onDone(); };
  const sy = window.speechSynthesis;
  if (!sy) { done(); return; }
  setTimeout(done, 1500 + text.length * 110); // some browsers never fire onend
  try {
    sy.cancel();
    const u = new SpeechSynthesisUtterance(text), v = pickVoice(lg);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = lg === 'gu' ? 'gu-IN' : 'hi-IN';
    u.rate = 0.95; u.onend = u.onerror = done;
    sy.speak(u);
  } catch (e) { done(); }
}
export function stopSpeaking() { try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { } }
if (window.speechSynthesis) { try { window.speechSynthesis.getVoices(); } catch (e) { } }
