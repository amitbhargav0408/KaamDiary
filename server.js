/* KaamDiary server (Node 18+, no dependencies).
   - serves the app from ./public
   - GET  /api/status      -> { wispr: true|false }  (is a Wispr Flow key configured?)
   - POST /api/transcribe  -> { audio: <base64 16 kHz WAV>, lang: 'hing'|'hi'|'gu' }
                              forwards to the Wispr Flow REST API and returns { text, language, ms }
   The Wispr API key stays here on the server; the browser never sees it.

   Run:  node server.js        (put WISPR_API_KEY=... in a .env file next to this one) */

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');

/* ---------- read .env (KEY=value lines) ---------- */
const envFile = path.join(DIR, '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    if (/^\s*#/.test(line)) continue;
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

const KEY = (process.env.WISPR_API_KEY || '').trim();
const PORT = Number(process.env.PORT) || 8765;
const HOST = process.env.HOST || '127.0.0.1';
const WISPR_URL = process.env.WISPR_URL || 'https://platform-api.wisprflow.ai/api/v1/dash/api';

/* app language -> Wispr language list (ISO 639-1). One code forces that language. */
const LANGS = { hing: ['hi', 'en'], hi: ['hi'], gu: ['gu'] };
/* words Wispr should spell the way the app expects */
const DICTIONARY = ['KaamDiary', 'advance', 'overtime', 'hisaab', 'mazdoori', 'baki', 'upad', 'thekedaar', 'Vapi', 'GIDC', 'Daman'];

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json'
};

function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function readBody(req, limit = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('Audio too large'), { status: 413 })); req.destroy(); }
      else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

/* ---------- POST /api/transcribe ---------- */
async function transcribe(req, res) {
  if (!KEY) return send(res, 503, { error: 'WISPR_API_KEY is not set on the server' });

  let body;
  try { body = JSON.parse(await readBody(req)); }
  catch (e) { return send(res, e.status || 400, { error: e.status ? e.message : 'Bad JSON' }); }

  const audio = typeof body.audio === 'string' ? body.audio : '';
  if (!audio || !/^[A-Za-z0-9+/]+=*$/.test(audio)) return send(res, 400, { error: 'audio must be a base64 WAV string' });

  const payload = {
    audio,
    language: LANGS[body.lang] || ['hi'],
    context: { app: { name: 'KaamDiary', type: 'other' }, dictionary_context: DICTIONARY }
  };

  const t0 = Date.now();
  try {
    const r = await fetch(WISPR_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30000)
    });
    const raw = await r.text();
    let j; try { j = JSON.parse(raw); } catch { j = { detail: raw.slice(0, 300) }; }
    if (!r.ok) {
      console.error(`[wispr] HTTP ${r.status}:`, JSON.stringify(j.detail ?? j).slice(0, 500));
      return send(res, 502, { error: `Wispr HTTP ${r.status}`, detail: j.detail ?? null });
    }
    const ms = Date.now() - t0;
    console.log(`[wispr] ${ms} ms (${j.detected_language || '?'}): ${j.text || ''}`);
    send(res, 200, { text: j.text || '', language: j.detected_language || null, ms });
  } catch (e) {
    console.error('[wispr]', e.name, e.message);
    send(res, 502, { error: e.name === 'TimeoutError' ? 'Wispr timed out' : 'Could not reach Wispr' });
  }
}

/* ---------- static files from ./public ---------- */
async function serveStatic(res, pathname) {
  let p;
  try { p = decodeURIComponent(pathname); } catch { return send(res, 400, 'Bad path', 'text/plain'); }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(PUBLIC, path.normalize(p));
  if (!file.startsWith(PUBLIC + path.sep)) return send(res, 403, 'Forbidden', 'text/plain');
  try {
    const data = await readFile(file);
    send(res, 200, data, TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
  } catch {
    send(res, 404, 'Not found', 'text/plain; charset=utf-8');
  }
}

http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  try {
    if (pathname === '/api/status') return send(res, 200, { wispr: !!KEY });
    if (pathname === '/api/transcribe') {
      if (req.method !== 'POST') return send(res, 405, { error: 'Use POST' });
      return await transcribe(req, res);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed', 'text/plain');
    await serveStatic(res, pathname);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) send(res, 500, { error: 'Server error' });
  }
}).on('error', e => {
  if (e.code === 'EADDRINUSE') console.error(`Port ${PORT} is busy - KaamDiary may already be running. Use another port: set PORT=8780 in .env`);
  else console.error(e);
  process.exit(1);
}).listen(PORT, HOST, () => {
  console.log(`KaamDiary: http://localhost:${PORT}`);
  console.log(KEY ? 'Speech-to-text: Wispr Flow' : 'Speech-to-text: browser (add WISPR_API_KEY to .env to use Wispr Flow)');
});
