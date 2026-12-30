import { createServer } from 'node:http';
import { createHash, timingSafeEqual } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.js';
import { gallabox, incoming, signed } from './gallabox.js';
import { adminPage, livePage } from './pages.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };
const OPEN_EARLY = 15 * 60e3; // the class page shows the video this long before the start

// Indian mobile number as 10 digits, or ''
export const mobile = v => { let d = String(v ?? '').replace(/\D/g, ''); if (d.length === 12 && d.startsWith('91')) d = d.slice(2); else if (d.length === 11 && d[0] === '0') d = d.slice(1); return /^[6-9]\d{9}$/.test(d) ? d : '' };
export const youtubeId = v => /^[\w-]{11}$/.test(v) ? v : /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|live\/|embed\/|shorts\/))([\w-]{11})(?![\w-])/.exec(v)?.[1] || '';
export const liveToken = p => `${p.id}-${p.live_key}`;
const left = m => m % 60 ? `${m} minutes` : m === 60 ? '1 hour' : `${m / 60} hours`;

export function createApp({ env = process.env, fetcher, now = Date.now } = {}) {
  const db = openDb(env.DATA_DIR || join(ROOT, 'data')), wa = gallabox(env, fetcher);
  const base = (env.PUBLIC_URL || (env.RAILWAY_PUBLIC_DOMAIN ? 'https://' + env.RAILWAY_PUBLIC_DOMAIN : '')).replace(/\/+$/, '');
  const parsed = (env.REMINDER_MINUTES || '60,30,15,5').split(',').map(Number).filter(n => n > 0), minutes = parsed.length ? parsed : [60, 30, 15, 5];

  // ---------- messages ----------
  const welcome = p => `Hi ${p.name.split(' ')[0]}, your number is verified ✅\n\nYour class link (just for you):\n${base}/live/${liveToken(p)}\n\nInvite friends with this link:\n${base}/r/${p.id}`;
  const each = async (list, fn) => { const it = list.values(); await Promise.all(Array.from({ length: 5 }, async () => { for (const x of it) await fn(x) })) };
  const attempt = async (fn, done) => { try { await fn(); done() } catch (e) { console.error('Send failed:', e.message); done(e.message) } };
  let running = null, again = false;
  async function work() {
    db.assign(now());
    if (!wa.ready || !base) return;
    await each(db.linksDue(), p => attempt(() => wa.text(p, welcome(p)), e => db.linksResult(p.id, now(), e)));
    if (wa.template) await each(db.remindersDue(minutes, now()), r => attempt(() => wa.reminder(r.person, left(r.minutes), `${base}/live/${liveToken(r.person)}`), e => db.reminderResult(r, now(), e)));
  }
  // Never two runs at once, so nothing is sent twice
  function tick() {
    if (running) { again = true; return running }
    return running = work().catch(e => console.error(e)).finally(() => { running = null; if (again) { again = false; return tick() } });
  }

  // ---------- http ----------
  const hits = new Map();
  const limited = (key, max) => { const t = now(), h = hits.get(key); if (hits.size > 10000) hits.clear(); if (!h || t - h.t > 600e3) { hits.set(key, { t, n: 1 }); return false } return ++h.n > max };
  const ip = req => req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
  const read = req => new Promise((ok, no) => { const b = []; let n = 0; req.on('data', c => { if ((n += c.length) > 262144) { no(Object.assign(new Error('Too large'), { status: 413 })); req.pause() } else b.push(c) }); req.on('end', () => ok(Buffer.concat(b))); req.on('error', no) });
  const send = (res, code, body, type = 'text/html; charset=utf-8', extra = {}) => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', ...extra }); res.end(body) };
  const json = (res, code, o) => send(res, code, JSON.stringify(o), 'application/json');
  const parse = raw => { try { return JSON.parse(raw) } catch { return null } };
  const hash = s => createHash('sha256').update(s).digest();
  const isAdmin = req => { const m = /^Basic (.+)$/.exec(req.headers.authorization || ''); if (!m || !env.ADMIN_PASSWORD) return false; const c = Buffer.from(m[1], 'base64').toString(); return timingSafeEqual(hash(c.slice(c.indexOf(':') + 1)), hash(env.ADMIN_PASSWORD)) };

  async function file(req, res, path) {
    const full = join(ROOT, path), s = await stat(full).catch(() => null);
    if (!s?.isFile()) return send(res, 404, 'Not found', 'text/plain');
    const h = { 'content-type': TYPES[extname(path)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'last-modified': s.mtime.toUTCString(), 'cache-control': /^\/(img|fonts|video)\//.test(path) ? 'public, max-age=86400' : 'no-cache' };
    if (!req.headers.range && Date.parse(req.headers['if-modified-since']) >= Math.floor(s.mtimeMs / 1e3) * 1e3) { res.writeHead(304, h); return res.end() }
    // Safari only plays video from a server that answers byte ranges
    let start = 0, end = s.size - 1, code = 200; const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (m && (m[1] || m[2])) { if (m[1]) { start = +m[1]; if (m[2]) end = Math.min(end, +m[2]) } else start = Math.max(0, s.size - +m[2]); if (start > end) { res.writeHead(416, { 'content-range': `bytes */${s.size}` }); return res.end() } code = 206; h['content-range'] = `bytes ${start}-${end}/${s.size}` }
    res.writeHead(code, { ...h, 'content-length': end - start + 1 });
    if (req.method === 'HEAD') return res.end();
    createReadStream(full, { start, end }).on('error', () => res.destroy()).pipe(res);
  }

  async function admin(req, res, path) {
    if (!env.ADMIN_PASSWORD) return send(res, 503, 'Set ADMIN_PASSWORD to use this page.', 'text/plain');
    if (!isAdmin(req)) { if (req.headers.authorization && limited('admin:' + ip(req), 20)) return send(res, 429, 'Too many tries. Wait 10 minutes.', 'text/plain'); return send(res, 401, 'Password needed', 'text/plain', { 'www-authenticate': 'Basic realm="Alder admin", charset="UTF-8"' }) }
    let error = '';
    if (req.method === 'POST') {
      if (!URL.canParse(req.headers.origin || '') || new URL(req.headers.origin).host !== req.headers.host) return send(res, 403, 'Refused', 'text/plain');
      const f = Object.fromEntries(new URLSearchParams((await read(req)).toString()));
      if (path === '/admin/sessions') {
        const video = youtubeId((f.video || '').trim()), starts_at = Date.parse(f.starts + ':00+05:30'), len = +f.minutes;
        if (!video) error = 'That YouTube link isn’t recognised. Use the link of the video or live stream itself, not the channel.';
        else if (!(starts_at > now())) error = 'Pick a start time in the future.';
        else if (!(len >= 5 && len <= 600)) error = 'The length must be 5 to 600 minutes.';
        else db.addSession({ title: (f.title || '').trim().slice(0, 80) || 'Free yoga session', video, starts_at, ends_at: starts_at + len * 60e3 }, now());
      } else if (path === '/admin/sessions/delete') db.deleteSession(+f.id, now());
      else if (path === '/admin/people/delete') db.deletePerson(f.id || '');
      else return send(res, 404, 'Not found', 'text/plain');
      if (!error) return send(res, 303, '', 'text/plain', { location: '/admin' });
    } else if (path !== '/admin') return send(res, 404, 'Not found', 'text/plain');
    const setup = [!base && 'PUBLIC_URL: your website address', !wa.ready && 'GALLABOX_API_KEY, GALLABOX_API_SECRET and GALLABOX_CHANNEL_ID: needed to send messages', !env.GALLABOX_WEBHOOK_SECRET && 'GALLABOX_WEBHOOK_SECRET: needed to receive “verify”', !wa.template && 'GALLABOX_REMINDER_TEMPLATE: needed to send reminders'].filter(Boolean);
    send(res, error ? 400 : 200, adminPage({ people: db.people(), sessions: db.sessions(), unmatched: db.unmatched(), setup, error }));
  }

  async function route(req, res) {
    const path = new URL(req.url, 'http://x').pathname, get = req.method === 'GET' || req.method === 'HEAD', post = req.method === 'POST'; let m;
    if (path === '/admin' || path.startsWith('/admin/')) return admin(req, res, path);
    if (path === '/health') return json(res, 200, { ok: true });
    if (post && path === '/api/register') {
      if (limited('reg:' + ip(req), 40)) return json(res, 429, { error: 'busy' });
      const b = parse(await read(req)), phone = mobile(b?.phone), name = String(b?.name ?? '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 60);
      if (!name || !phone) return json(res, 400, { error: name ? 'phone' : 'name' });
      db.register({ name, phone, ref: /(?:^|;\s*)ref=([A-Z]+-\d+)/.exec(req.headers.cookie || '')?.[1] }, now());
      return json(res, 200, { ok: true }); // the same answer whether or not the number was already registered
    }
    if (post && path === '/webhooks/gallabox') {
      const raw = await read(req);
      if (!signed(raw, req.headers['x-gallabox-signature'], env.GALLABOX_WEBHOOK_SECRET)) return json(res, 401, { error: 'signature' });
      const event = req.headers['x-event-name'];
      if (!event || /^message\.received$/i.test(event)) {
        const body = parse(raw), msg = incoming(body);
        if (!msg.phone) console.warn('Webhook without a sender we can read. Fields:', Object.keys(body ?? {}).join(', '));
        else if (/^[^\p{L}\p{N}]*verify[^\p{L}\p{N}]*$/iu.test(msg.text || '')) { db.verify(mobile(msg.phone) || msg.phone.replace(/\D/g, ''), msg.name, now()); tick() }
      }
      return json(res, 200, { ok: true });
    }
    if (get && (m = /^\/r\/([A-Za-z]+-\d+)\/?$/.exec(path))) {
      const id = m[1].toUpperCase();
      return send(res, 302, '', 'text/plain', { location: '/#join', ...(db.person(id) && { 'set-cookie': `ref=${id}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax${base.startsWith('https') ? '; Secure' : ''}` }) });
    }
    if (get && /^\/live\/[\w-]+\/?$/.test(path)) return send(res, 200, livePage(), undefined, { 'referrer-policy': 'strict-origin-when-cross-origin' });
    if (post && (m = /^\/api\/live\/([\w-]+)$/.exec(path))) {
      const p = db.byLiveToken(m[1]); if (!p) return json(res, 404, {});
      const s = db.session(p.session_id), t = now(); if (!s) return json(res, 200, { state: 'none' });
      const state = t >= s.ends_at ? 'ended' : t >= s.starts_at - OPEN_EARLY ? 'live' : 'soon';
      if (state === 'live') db.attended(p.id, t);
      return json(res, 200, { state, title: s.title, starts_at: s.starts_at, ...(state === 'live' && { video: s.video }) });
    }
    if (get && path === '/') return file(req, res, '/index.html');
    // Only the website's own folders are served, never the server code or the database
    if (get && /^\/(css|js|fonts|img|video)\/[\w.-]+$/.test(path)) return file(req, res, path);
    send(res, 404, 'Not found', 'text/plain');
  }
  const server = createServer((req, res) => { res.setHeader('x-content-type-options', 'nosniff'); route(req, res).catch(e => { if (!e.status) console.error(e); if (!res.headersSent) json(res, e.status || 500, { error: 'failed' }); else res.destroy() }) });
  return { server, db, tick };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { server, tick } = createApp(), port = process.env.PORT || 3000;
  server.listen(port, () => console.log(`Alder is running on port ${port}`));
  tick(); setInterval(tick, 20e3);
  process.on('SIGTERM', () => { server.close(() => process.exit(0)); server.closeIdleConnections(); setTimeout(() => process.exit(0), 8000).unref() });
}
