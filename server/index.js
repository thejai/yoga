import { createServer } from 'node:http';
import { createHash, createHmac, timingSafeEqual, randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.js';
import { gallabox, incoming, signed } from './gallabox.js';
import { livePage, loginPage, messagesPage, peoplePage, sessionsPage } from './pages.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };
const OPEN_EARLY = 15 * 60e3; // the class link opens the class this long before the start

// Indian mobile number as 10 digits, or ''
export const mobile = v => { let d = String(v ?? '').replace(/\D/g, ''); if (d.length === 12 && d.startsWith('91')) d = d.slice(2); else if (d.length === 11 && d[0] === '0') d = d.slice(1); return /^[6-9]\d{9}$/.test(d) ? d : '' };
export const youtubeId = v => /^[\w-]{11}$/.test(v) ? v : /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|live\/|embed\/|shorts\/))([\w-]{11})(?![\w-])/.exec(v)?.[1] || '';
// Where a class link sends people: a YouTube video, or any other https link such as Zoom or Google Meet. '' if it can't be used.
export const classUrl = v => {
  if (/^[\w-]{11}$/.test(v)) return 'https://www.youtube.com/watch?v=' + v; // sessions saved by earlier versions hold only the video's ID
  let u; try { u = new URL(/^https?:\/\//i.test(v) ? v : 'https://' + v) } catch { return '' }
  if (u.protocol !== 'https:' || u.username || u.password || !/\.[a-z]{2,}$/.test(u.hostname) || u.href.length > 1000) return '';
  if (/(^|\.)(youtube(-nocookie)?\.com|youtu\.be)$/.test(u.hostname)) { const id = youtubeId(u.href); return id && 'https://www.youtube.com/watch?v=' + id }
  return u.href;
};
const platform = url => { const h = new URL(url).hostname; return [[/(^|\.)youtube\.com$/, 'YouTube'], [/(^|\.)zoom\.(us|com)$/, 'Zoom'], [/^meet\.google\.com$/, 'Google Meet'], [/(^|\.)teams\.(microsoft|live)\.com$/, 'Microsoft Teams'], [/(^|\.)instagram\.com$/, 'Instagram'], [/(^|\.)facebook\.com$/, 'Facebook']].find(([r]) => r.test(h))?.[1] || 'your class' };
const cleanName = v => String(v ?? '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 60);
export const liveToken = p => `${p.id}-${p.live_key}`;
// '6:30 AM' as minutes after midnight, or -1. AM or PM is required, so 5:00 is never taken for the wrong half of the day.
export const slotOf = v => { const m = /(\d{1,2})(?:[:.](\d{2}))?\s*([ap])\.?\s*m/i.exec(String(v ?? '')); return m && +m[1] >= 1 && +m[1] <= 12 && +(m[2] || 0) < 60 ? (+m[1] % 12 + (/p/i.test(m[3]) ? 12 : 0)) * 60 + +(m[2] || 0) : -1 };
const clock = s => `${Math.floor(s / 60) % 12 || 12}:${String(s % 60).padStart(2, '0')} ${s < 720 ? 'am' : 'pm'}`;
const day = t => new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
const left = m => m % 60 ? `${m} minutes` : m === 60 ? '1 hour' : `${m / 60} hours`;

export function createApp({ env = process.env, fetcher, now = Date.now } = {}) {
  const db = openDb(env.DATA_DIR || join(ROOT, 'data')), wa = gallabox(env, fetcher);
  const botReplies = /^(1|yes|true|on)$/i.test(env.GALLABOX_BOT_REPLIES || '');
  const base = (env.PUBLIC_URL || (env.RAILWAY_PUBLIC_DOMAIN ? 'https://' + env.RAILWAY_PUBLIC_DOMAIN : '')).replace(/\/+$/, '');
  const parsed = (env.REMINDER_MINUTES || '60,30,15,5').split(',').map(Number).filter(n => n > 0), minutes = parsed.length ? parsed : [60, 30, 15, 5];

  // ---------- messages ----------
  const link = p => `${base}/live/${liveToken(p)}`;
  const welcomeBack = p => `Welcome back, ${p.name.split(' ')[0]}! 💚\n\nYou’re already registered for your free session 🎉\n\n🗓️ *${day(db.session(p.session_id).starts_at)}*\n🧘 *Your session link is:*\n${link(p)}\n\n🌿 Bring a friend along:\n${base}/r/${p.id}\n\nSee you on the mat 🌸`;
  const welcome = p => { const s = db.session(p.session_id); if (s && db.wasInvited(p)) return welcomeBack(p); return `Namaste ${p.name.split(' ')[0]}! 🙏✨

You’re verified, and we’re so happy to have you in the Alder family 💚

${s ? `🗓️ *Your free session*\n${day(s.starts_at)}` : '🗓️ We’ll send you the time of your free session here very soon.'}

🧘 *Your class link* (just for you)
${link(p)}

🌿 *Yoga is better with friends!* Share this link with yours:
${base}/r/${p.id}

Take a deep breath, smile, and see you on the mat 🌸` };
  const each = async (list, fn) => { const it = list.values(); await Promise.all(Array.from({ length: 5 }, async () => { for (const x of it) await fn(x) })) };
  const attempt = async (fn, done) => { try { await fn(); done() } catch (e) { console.error('Send failed:', e.message); done(e.message) } };
  // What the admin can put in a message, for one person
  const DAY = 864e5, SLOTS = ['name', 'class_time', 'teacher', 'class_link', 'referral_link'], slotsIn = body => [...new Set([...body.matchAll(/\{(\w+)\}/g)].map(m => m[1]))];
  const valuesFor = p => { const s = db.current(p, now()); return { name: p.name.split(' ')[0], class_time: s ? day(s.starts_at) : 'a date we’ll share soon', teacher: s?.trainer || 'your teacher', class_link: link(p), referral_link: `${base}/r/${p.id}` } };
  const sendOne = p => { const v = valuesFor(p); return p.template ? wa.filled(p.template, p, slotsIn(p.body).map(k => v[k])) : wa.text(p, p.body.replace(/\{(\w+)\}/g, (all, k) => v[k] ?? all)) };
  const canText = p => p.wrote_at > now() - DAY;
  let running = null, again = false;
  async function work() {
    db.assign(now());
    if (!wa.ready || !base) return;
    // When the Gallabox bot answers VERIFY, this site doesn't. If the bot never asked for a person's links, they get the session message after 2 minutes.
    if (!botReplies) await each(db.linksDue(), p => attempt(() => wa.text(p, welcome(p)), e => db.linksResult(p, now(), e)));
    if (wa.sessionTemplate) await each(db.invitesDue(now(), botReplies ? 120e3 : undefined), p => attempt(() => wa.fromTemplate(wa.sessionTemplate, p, day(p.class_at), link(p)), e => db.inviteResult(p, now(), e)));
    if (wa.template) await each(db.remindersDue(minutes, now()), r => attempt(() => wa.fromTemplate(wa.template, r.person, left(r.minutes), link(r.person)), e => db.reminderResult(r, now(), e)));
    await each(db.sendsDue(now()), p => attempt(() => sendOne(p), e => db.sendResult(p, now(), e)));
    // After the class: ask those who joined for a review, and invite those who didn't to pick another time
    if (wa.reviewTemplate) await each(db.followUpsDue(true, now()), p => attempt(() => wa.fromTemplate(wa.reviewTemplate, p, p.class_title), e => db.followUpResult(p, now(), e)));
    if (wa.missedTemplate) await each(db.followUpsDue(false, now()), p => attempt(() => wa.fromTemplate(wa.missedTemplate, p, day(p.class_at)), e => db.followUpResult(p, now(), e)));
  }
  // Never two runs at once, so nothing is sent twice
  function tick() {
    if (running) { again = true; return running }
    return running = work().catch(e => console.error(e)).finally(() => { running = null; if (again) { again = false; return tick() } });
  }

  // ---------- http ----------
  const calls = []; // the bot's latest calls, for the admin page. Kept in memory only.
  const hits = new Map();
  const limited = (key, max) => { const t = now(), h = hits.get(key); if (hits.size > 10000) hits.clear(); if (!h || t - h.t > 600e3) { hits.set(key, { t, n: 1 }); return false } return ++h.n > max };
  const ip = req => req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
  const read = req => new Promise((ok, no) => { const b = []; let n = 0; req.on('data', c => { if ((n += c.length) > 262144) { no(Object.assign(new Error('Too large'), { status: 413 })); req.pause() } else b.push(c) }); req.on('end', () => ok(Buffer.concat(b))); req.on('error', no) });
  const send = (res, code, body, type = 'text/html; charset=utf-8', extra = {}) => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', ...extra }); res.end(body) };
  const json = (res, code, o) => send(res, code, JSON.stringify(o), 'application/json');
  const parse = raw => { try { return JSON.parse(raw) } catch { return null } };
  const hash = s => createHash('sha256').update(s).digest();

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

  // Login cookie: expiry time plus a signature made from the password, so changing the password logs everyone out
  const sign = exp => createHmac('sha256', hash('alder-admin:' + env.ADMIN_PASSWORD)).update(String(exp)).digest('base64url');
  const same = (a, b) => timingSafeEqual(hash(a), hash(b));
  const isAdmin = req => { const m = /(?:^|;\s*)admin=(\d+)\.([\w-]+)/.exec(req.headers.cookie || ''); return !!m && +m[1] > now() && same(m[2], sign(m[1])) };
  const cookie = (v, age) => ({ 'set-cookie': `admin=${v}; Path=/admin; Max-Age=${age}; HttpOnly; SameSite=Strict${base.startsWith('https') ? '; Secure' : ''}` });
  const to = (res, location, extra) => send(res, 303, '', 'text/plain', { location, ...extra });

  async function admin(req, res, path) {
    res.setHeader('x-frame-options', 'DENY');
    if (!env.ADMIN_PASSWORD) return send(res, 503, 'Set ADMIN_PASSWORD to use this page.', 'text/plain');
    const post = req.method === 'POST'; let f = {}, error = '';
    if (post) {
      if (!URL.canParse(req.headers.origin || '') || new URL(req.headers.origin).host !== req.headers.host) return send(res, 403, 'Refused', 'text/plain');
      f = Object.fromEntries(new URLSearchParams((await read(req)).toString()));
    }
    if (path === '/admin/login') {
      if (!post) return isAdmin(req) ? to(res, '/admin/sessions') : send(res, 200, loginPage());
      if (limited('login:' + ip(req), 10)) return send(res, 429, loginPage('Too many tries. Wait 10 minutes and try again.'));
      if (!same(f.password || '', env.ADMIN_PASSWORD)) return send(res, 401, loginPage('That password isn’t right.'));
      hits.delete('login:' + ip(req)); const exp = now() + 7 * 864e5;
      return to(res, '/admin/sessions', cookie(`${exp}.${sign(exp)}`, 7 * 86400));
    }
    if (!isAdmin(req)) return to(res, '/admin/login');
    if (post && path === '/admin/logout') return to(res, '/admin/login', cookie('', 0));
    if (post && path === '/admin/people/delete') { db.deletePerson(f.id || ''); return to(res, '/admin/people') }
    if (path === '/admin/messages' || path.startsWith('/admin/messages/')) {
      const q = new URL(req.url, 'http://x').searchParams; let draft = null, done = '';
      if (post && path === '/admin/messages/delete') { db.deleteMessage(+f.id); return to(res, '/admin/messages') }
      if (post && path === '/admin/messages/send') {
        const m = db.message(+f.id), who = f.who === 'one' ? 'p:' + mobile(f.phone) : f.who || '';
        const all = m ? db.audience(who, now()) : [], ok = m?.template ? all : all.filter(canText);
        if (!m) error = 'That message no longer exists.';
        else if (!wa.ready || !base) error = 'Sending isn’t set up yet. See the list on the Sessions page.';
        else if (!all.length) error = f.who === 'one' ? 'That number isn’t a verified user.' : 'There is nobody in that group yet.';
        else if (!ok.length) error = 'Nobody in that group has written to you in the last 24 hours, so WhatsApp won’t accept ordinary text. Get this message approved as a template in Gallabox, then add the template name here.';
        else if (!/^[\w-]{8,40}$/.test(f.batch || '')) error = 'Please try again.';
        else { db.queue(f.batch, m, ok, now()); tick(); return to(res, `/admin/messages?sent=${ok.length}&skipped=${all.length - ok.length}`) }
      } else if (post && path === '/admin/messages') {
        draft = { id: +f.id || 0, name: (f.name || '').trim().slice(0, 60), body: (f.body || '').replace(/\r\n?/g, '\n').trim(), template: (f.template || '').trim() };
        const odd = slotsIn(draft.body).find(k => !SLOTS.includes(k));
        if (!draft.name || !draft.body) error = 'Add a name and a message.';
        else if (draft.body.length > 1024) error = 'WhatsApp allows up to 1024 characters.';
        else if (odd) error = `{${odd}} isn’t something we can fill in. Use the buttons above the message.`;
        else if (draft.template && !/^[\w-]{1,100}$/.test(draft.template)) error = 'The template name can only have letters, numbers and underscores, exactly as in Gallabox.';
        else { db.saveMessage(draft, now()); return to(res, '/admin/messages?saved=1') }
      } else if (post || path !== '/admin/messages') return send(res, 404, 'Not found', 'text/plain');
      else if (q.has('sent')) done = `Sending to ${+q.get('sent') || 0} ${q.get('sent') === '1' ? 'person' : 'people'}.${+q.get('skipped') ? ` ${+q.get('skipped')} skipped: they haven’t written in the last 24 hours, so they need an approved template.` : ''}`;
      else if (q.has('saved')) done = 'Saved.';
      draft ??= db.message(+q.get('edit')) || null;
      const count = who => { const l = db.audience(who, now()); return { n: l.length, text: l.filter(canText).length } };
      const groups = [['all', 'All users'], ['joined', 'People who joined a class'], ['never', 'People who haven’t joined a class yet'], ...db.sessions().slice(0, 12).map(s => ['s:' + s.id, `${s.title}, ${day(s.starts_at)}`])].map(([v, t]) => ({ v, t, ...count(v) }));
      return send(res, error ? 400 : 200, messagesPage({ messages: db.messages(), draft, error, done, groups, base, batch: randomBytes(12).toString('hex') }));
    }
    if (post && path.startsWith('/admin/sessions')) {
      let video = classUrl((f.video || '').trim()); const own = video && base && new URL(video).host === new URL(base).host; if (own) video = '';
      const starts_at = Date.parse(f.starts + ':00+05:30'), len = +f.minutes, bad = 'That class link can’t be used. Paste the full https link of the video, live stream or meeting itself, not a channel or an Alder link.';
      if (path === '/admin/sessions/delete') db.deleteSession(+f.id, now());
      else if (path === '/admin/sessions/resend') { if (db.session(+f.id)?.starts_at > now()) db.resend(+f.id); else error = 'That session has already started.' }
      else if (path === '/admin/sessions/video') { if (video) db.setVideo(+f.id, video); else error = bad }
      else if (path !== '/admin/sessions') return send(res, 404, 'Not found', 'text/plain');
      else if (!video) error = bad;
      else if (!(starts_at > now())) error = 'Pick a start time in the future.';
      else if (!(len >= 5 && len <= 600)) error = 'The length must be 5 to 600 minutes.';
      else db.addSession({ title: (f.title || '').trim().slice(0, 80) || 'Free yoga session', trainer: (f.trainer || '').trim().slice(0, 60), video, starts_at, ends_at: starts_at + len * 60e3 }, now(), f.who === 'everyone' || f.who === 'all', f.who === 'all');
      if (!error) { tick(); return to(res, '/admin/sessions') }
    } else if (post) return send(res, 404, 'Not found', 'text/plain');
    if (path === '/admin' || path === '/admin/') return to(res, '/admin/sessions');
    if (path === '/admin/people') return send(res, 200, peoplePage({ clock, people: db.people(now()), now: now(), unmatched: db.unmatched(), base, liveToken }));
    if (!path.startsWith('/admin/sessions')) return send(res, 404, 'Not found', 'text/plain');
    const setup = [!wa.reviewTemplate && 'GALLABOX_REVIEW_TEMPLATE: needed to ask for a review after class', !wa.missedTemplate && 'GALLABOX_MISSED_TEMPLATE: needed to message people who missed their class', !base && 'PUBLIC_URL: your website address', !wa.ready && 'GALLABOX_API_KEY, GALLABOX_API_SECRET and GALLABOX_CHANNEL_ID: needed to send messages', !env.GALLABOX_WEBHOOK_SECRET && 'GALLABOX_WEBHOOK_SECRET: needed to receive VERIFY', !wa.sessionTemplate && 'GALLABOX_SESSION_TEMPLATE: needed to send links when you add a session', !wa.template && 'GALLABOX_REMINDER_TEMPLATE: needed to send reminders'].filter(Boolean);
    send(res, error ? 400 : 200, sessionsPage({ verified: db.people(now()).filter(p => p.verified_at).length, reminders: minutes.join(', '), classUrl, calls, sessions: db.sessions(), setup, error, now: now() }));
  }

  async function route(req, res) {
    const path = new URL(req.url, 'http://x').pathname, get = req.method === 'GET' || req.method === 'HEAD', post = req.method === 'POST'; let m;
    if (path === '/admin' || path.startsWith('/admin/')) return admin(req, res, path);
    if (path === '/health') return json(res, 200, { ok: true });
    if (post && path === '/api/register') {
      if (limited('reg:' + ip(req), 40)) return json(res, 429, { error: 'busy' });
      const b = parse(await read(req)), phone = mobile(b?.phone), name = cleanName(b?.name);
      if (!name || !phone) return json(res, 400, { error: name ? 'phone' : 'name' });
      db.register({ name, phone, ref: /(?:^|;\s*)ref=([A-Z]+-\d+)/.exec(req.headers.cookie || '')?.[1] }, now());
      return json(res, 200, { ok: true }); // the same answer whether or not the number was already registered
    }
    // The Gallabox bot asks for the links and session of the person it is talking to.
    // /choose also takes the class time they picked, and moves them to the next session at that time.
    if ((path === '/api/bot/contact' || path === '/api/bot/choose') && (get || post)) {
      const step = path.endsWith('choose') ? 'API call 2 (choose)' : 'API call 1 (contact)', note = problem => { calls.unshift({ at: now(), step, problem }); calls.length = Math.min(calls.length, 8) };
      const got = v => v ? `“${String(v).slice(0, 60)}”` : 'nothing';
      if (!env.BOT_KEY || !timingSafeEqual(hash(String(req.headers['x-bot-key'] || '')), hash(env.BOT_KEY))) { note(!env.BOT_KEY ? 'BOT_KEY is not set on the host.' : req.headers['x-bot-key'] ? 'The x-bot-key header is not the same as BOT_KEY.' : 'The x-bot-key header is missing.'); return json(res, 401, { error: 'key' }) }
      const ask = post ? parse(await read(req)) ?? {} : Object.fromEntries(new URL(req.url, 'http://x').searchParams), phone = mobile(ask.phone), choosing = path.endsWith('choose'), slot = slotOf(ask.time);
      if (!phone) { note(`Phone: the bot sent ${got(ask.phone)}, which isn’t an Indian mobile number.`); return json(res, 400, { error: 'phone' }) }
      if (choosing && slot < 0) { note(`Time: the bot sent ${got(ask.time)}. It should be like 6:30AM.`); return json(res, 400, { error: 'time' }) }
      let p = db.byPhone(phone), joined = false;
      // Someone who wrote on WhatsApp without filling in the website form: registered here when the bot also sends their WhatsApp name
      if (!p && ask.name !== undefined) { const n = cleanName(ask.name); p = db.register({ name: /\p{L}/u.test(n) && !/[{}<>]/.test(n) ? n : 'Friend', phone }, now()); joined = true }
      if (!choosing || !p?.verified_at) p = db.verify(phone, '', now()); // they wrote to us from this number, so it is verified
      const now1 = p && !choosing && (db.session(p.session_id) || db.current(p, now())), returning = !choosing && p?.slot != null && (now1 || !db.hadClass(p, now())) ? 'yes' : 'no'; // already picked a time, and that class isn't over
      if (p) db.wrote(phone, now());
      if (choosing && p) p = db.choose(p, slot, now());
      const s = choosing ? p && db.session(p.session_id) : now1;
      note(!p ? 'Worked, but this number isn’t registered on the site.' : joined ? 'Worked, and registered a new person from WhatsApp.' : choosing && !s ? `Worked, but there is no upcoming session at ${clock(slot)}.` : '');
      if (p && botReplies) db.linksResult(p, now());
      return json(res, 200, {
        registered: p ? 'yes' : 'no', returning, name: p ? p.name.split(' ')[0] : 'there',
        class_link: p ? link(p) : `${base}/`, referral_link: p ? `${base}/r/${p.id}` : `${base}/`,
        trainer: s?.trainer || 'your teacher',
        session_when: s ? day(s.starts_at) : p?.slot != null ? `${clock(p.slot)}, date coming soon` : 'Date and time coming soon', session_date: s ? new Date(s.starts_at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long' }) : 'soon'
      });
    }
    if (post && path === '/webhooks/gallabox') {
      const raw = await read(req);
      if (!signed(raw, req.headers['x-gallabox-signature'], env.GALLABOX_WEBHOOK_SECRET)) return json(res, 401, { error: 'signature' });
      const event = req.headers['x-event-name'];
      if (!event || /^message\.received$/i.test(event)) {
        const body = parse(raw), msg = incoming(body);
        if (!msg.phone) console.warn('Webhook without a sender we can read. Fields:', Object.keys(body ?? {}).join(', '));
        else if (db.wrote(mobile(msg.phone), now()), /^[^\p{L}\p{N}]*verify[^\p{L}\p{N}]*$/iu.test(msg.text || '')) { db.verify(mobile(msg.phone) || msg.phone.replace(/\D/g, ''), msg.name, now()); tick() }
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
      const t = now(), s = db.current(p, t, OPEN_EARLY) || db.last(p); if (!s) return json(res, 200, { state: 'none' });
      const state = t >= s.ends_at ? 'ended' : t >= s.starts_at - OPEN_EARLY ? 'live' : 'soon';
      if (state === 'live') db.attended(p, s.id, t);
      return json(res, 200, { state, title: s.title, starts_at: s.starts_at, ...(state === 'live' && { url: classUrl(s.video), platform: platform(classUrl(s.video)) }) });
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
