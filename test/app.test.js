import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { classUrl, createApp, liveToken, mobile, slotOf, youtubeId } from '../server/index.js';

const MIN = 60e3, T0 = Date.parse('2030-01-01T10:00:00+05:30');
async function app(t, over = {}) {
  const c = { t: T0, sent: [], fail: false };
  const a = createApp({ now: () => c.t, env: { DATA_DIR: ':memory:', PUBLIC_URL: 'https://alder.test', ADMIN_PASSWORD: 'pw', GALLABOX_API_KEY: 'k', GALLABOX_API_SECRET: 's', GALLABOX_CHANNEL_ID: 'c', GALLABOX_WEBHOOK_SECRET: 'hook', GALLABOX_REMINDER_TEMPLATE: 'rem', GALLABOX_SESSION_TEMPLATE: 'ses', ...over },
    fetcher: async (u, o) => { if (c.fail) return new Response('no', { status: 500 }); c.sent.push(JSON.parse(o.body)); return new Response('{}', { status: 202 }) } });
  await new Promise(r => a.server.listen(0, r)); t.after(() => a.server.close());
  const url = 'http://localhost:' + a.server.address().port, f = (p, o) => fetch(url + p, { redirect: 'manual', ...o });
  const reg = (name, phone, cookie) => f('/api/register', { method: 'POST', body: JSON.stringify({ name, phone }), headers: cookie ? { cookie } : {} });
  const hook = async (from, body = 'verify', secret = 'hook', event = 'Message.Received') => { const raw = JSON.stringify({ whatsapp: { from, type: 'text', text: { body } }, contact: { name: 'WA' } }); const r = await f('/webhooks/gallabox', { method: 'POST', body: raw, headers: { 'x-gallabox-signature': createHmac('sha256', secret).update(raw).digest('base64'), 'x-event-name': event } }); await a.tick(); return r };
  let ck = ''; const admin = async (p, form) => { const go = (p, form) => f(p, { method: form ? 'POST' : 'GET', headers: { cookie: ck, origin: url }, body: form && new URLSearchParams(form) }); ck ||= (await go('/admin/login', { password: 'pw' })).headers.get('set-cookie')?.split(';')[0] || ''; const r = await go(p, form); await a.tick(); return r };
  const joined = () => a.db.people().find(p => p.phone === '9876543210').attended_at;
  return { ...a, c, f, reg, hook, admin, joined };
}

test('numbers and YouTube links', () => {
  assert.equal(mobile('+91 98765 43210'), '9876543210'); assert.equal(mobile('12345'), '');
  for (const u of ['https://www.youtube.com/watch?v=abcdefghijk&t=1', 'https://youtube.com/watch?app=x&v=abcdefghijk', 'https://youtu.be/abcdefghijk?si=1', 'https://youtube.com/live/abcdefghijk', 'abcdefghijk']) assert.equal(youtubeId(u), 'abcdefghijk');
  assert.equal(youtubeId('https://youtube.com/@alder'), '');
});

test('register, verify, links, referral count', async t => {
  const a = await app(t);
  assert.equal((await a.reg('', '9876543210')).status, 400); assert.equal((await a.reg('Priya', '123')).status, 400);
  await a.reg('Priya Shah', '9876543210'); const p = a.db.byPhone('9876543210'); assert.match(p.id, /^PRIYA-\d{4}$/);
  await a.reg('Someone Else', '9876543210'); assert.equal(a.db.byPhone('9876543210').id, p.id);
  assert.equal((await a.hook('919876543210', 'verify', 'wrong')).status, 401);
  await a.hook('919876543210', 'hello'); await a.hook('919876543210', 'verify', 'hook', 'Message.Sent'); assert.equal(a.db.person(p.id).verified_at, null);
  await a.hook('919876543210', ' Verify. '); await a.hook('919876543210');
  assert.equal(a.c.sent.length, 1); assert.equal(a.c.sent[0].recipient.phone, '919876543210');
  assert.ok(a.c.sent[0].whatsapp.text.body.includes(`https://alder.test/live/${liveToken(p)}`) && a.c.sent[0].whatsapp.text.body.includes(`https://alder.test/r/${p.id}`));
  const r = await a.f('/r/' + p.id); assert.equal(r.status, 302); const ck = r.headers.get('set-cookie').split(';')[0];
  await a.reg('Ravi', '9876543211', ck); assert.equal(a.db.referrals(p.id), 0);
  await a.hook('919876543211', 'VERIFY'); await a.hook('919876543211'); assert.equal(a.db.referrals(p.id), 1);
  await a.reg('Ravi', '9876543211', ck); assert.equal(a.db.referrals(p.id), 1);
  assert.equal((await a.f('/r/NOBODY-1234')).headers.get('set-cookie'), null);
  await a.reg('प्रिया', '9876543212'); assert.match(a.db.byPhone('9876543212').id, /^YOGA-/);
  await a.hook('919000000000'); assert.equal(a.db.unmatched().length, 1);
});

test('reminders go once each, and the class opens on time', async t => {
  const a = await app(t); await a.reg('Priya', '9876543210'); await a.hook('919876543210'); a.c.sent.length = 0;
  assert.equal((await a.admin('/admin/sessions', { title: 'Flow', video: 'https://youtu.be/abcdefghijk', starts: '2030-01-01T12:00', minutes: '60' })).status, 303);
  assert.equal(a.c.sent.length, 1); assert.equal(a.c.sent[0].whatsapp.template.templateName, 'ses'); assert.match(a.c.sent[0].whatsapp.template.bodyValues[2], /1 January.*12:00/); assert.ok(!JSON.stringify(a.c.sent).includes('abcdefghijk')); a.c.sent.length = 0;
  const start = T0 + 120 * MIN, tok = liveToken(a.db.byPhone('9876543210')), live = async () => (await a.f('/api/live/' + tok, { method: 'POST' })).json();
  for (let m = 119; m > -2; m--) { a.c.t = start - m * MIN; await a.tick(); await a.tick() }
  assert.deepEqual(a.c.sent.map(s => s.whatsapp.template.bodyValues[2]), ['1 hour', '30 minutes', '15 minutes', '5 minutes']);
  a.c.t = start - 20 * MIN; let d = await live(); assert.equal(d.state, 'soon'); assert.equal(d.url, undefined); assert.equal(a.joined(), null);
  a.c.t = start; d = await live(); assert.equal(d.url, 'https://www.youtube.com/watch?v=abcdefghijk'); assert.equal(d.platform, 'YouTube'); assert.ok(a.joined());
  await a.admin('/admin/sessions/video', { id: '1', video: 'https://youtu.be/kkkkkkkkkkk' }); assert.equal((await live()).url, 'https://www.youtube.com/watch?v=kkkkkkkkkkk');
  a.c.t = start + 60 * MIN; assert.equal((await live()).state, 'ended');
  // a later session: new people only, then everyone
  a.c.sent.length = 0; const s2 = { title: 'Two', video: 'abcdefghijk', starts: '2030-01-02T12:00', minutes: '60' };
  await a.admin('/admin/sessions', s2); assert.equal(a.c.sent.length, 0);
  await a.admin('/admin/sessions', { ...s2, title: 'Three', who: 'everyone' }); assert.equal(a.c.sent.length, 1); assert.equal((await live()).title, 'Three');
  assert.equal(a.db.sessions().find(s => s.id === 1).joined, 1);
  assert.equal((await a.f('/api/live/PRIYA-1234-aaaaaaaaaaaa', { method: 'POST' })).status, 404);
});

test('failed sends are retried, late joiners skip old reminders', async t => {
  const a = await app(t); a.c.fail = true; await a.reg('Priya', '9876543210'); await a.hook('919876543210');
  assert.match(a.db.byPhone('9876543210').last_error, /500/); a.c.fail = false; await a.tick(); assert.equal(a.c.sent.length, 1);
  a.db.addSession({ title: 'x', video: 'abcdefghijk', starts_at: T0 + 40 * MIN, ends_at: T0 + 90 * MIN }, a.c.t); await a.tick(); await a.tick(); assert.equal(a.c.sent.length, 2);
  a.c.t = T0 + 10 * MIN; await a.tick(); assert.equal(a.c.sent.length, 3);
  // someone who verifies once a session exists gets its time in the first message, and nothing extra
  await a.reg('Ravi', '9876543211'); await a.hook('919876543211'); await a.tick(); assert.equal(a.c.sent.length, 4); assert.match(a.c.sent[3].whatsapp.text.body, /1 January/);
});

test('admin and private files are protected', async t => {
  const a = await app(t); await a.reg('<b>x</b>', '9876543210');
  for (const p of ['/admin', '/admin/people', '/admin/sessions']) assert.equal((await a.f(p)).headers.get('location'), '/admin/login');
  const page = await (await a.admin('/admin/people')).text(); assert.ok(page.includes('9876543210') && !page.includes('<b>x'));
  assert.equal((await a.f('/admin/people', { headers: { cookie: 'admin=99999999999999.abc' } })).status, 303);
  for (let i = 0; i < 12; i++) assert.equal((await a.admin('/admin/login', { password: 'no' })).status, i < 10 ? 401 : 429);
  assert.equal((await a.admin('/admin/people')).status, 200); a.c.t += 8 * 864e5; assert.equal((await a.admin('/admin/people')).status, 303);
  assert.equal((await a.f('/admin/people/delete', { method: 'POST', headers: { origin: 'https://evil.test' } })).status, 403);
  for (const p of ['/server/index.js', '/data/alder.db', '/package.json', '/js/..%2fpackage.json', '/.git/config']) assert.equal((await a.f(p)).status, 404, p);
  const v = await a.f('/video/hero-small.mp4', { headers: { range: 'bytes=0-9' } }); assert.equal(v.status, 206); assert.equal((await v.arrayBuffer()).byteLength, 10);
  assert.equal((await (await app(t, { ADMIN_PASSWORD: '' })).admin('/admin')).status, 503);
});

test('the Gallabox bot can answer VERIFY instead', async t => {
  const a = await app(t, { BOT_KEY: 'bk', GALLABOX_BOT_REPLIES: 'yes' }), ask = (phone, key = 'bk') => a.f('/api/bot/contact?phone=' + encodeURIComponent(phone), { headers: { 'x-bot-key': key } });
  await a.reg('Priya Shah', '9876543210'); await a.reg('Ravi', '9876543211'); const p = a.db.byPhone('9876543210');
  assert.equal((await ask('9876543210', 'no')).status, 401); assert.equal(a.db.person(p.id).verified_at, null);
  a.db.addSession({ title: 'x', video: 'abcdefghijk', starts_at: T0 + 300 * MIN, ends_at: T0 + 360 * MIN }, T0);
  await a.hook('919876543210'); const d = await (await ask('+919876543210')).json();
  assert.deepEqual(d, { registered: 'yes', returning: 'no', name: 'Priya', trainer: 'your teacher', class_link: 'https://alder.test/live/' + liveToken(p), referral_link: 'https://alder.test/r/' + p.id, session_when: d.session_when, session_date: 'Tuesday, 1 January' }); assert.match(d.session_when, /3:00 pm/);
  await a.hook('919876543211'); assert.equal(a.c.sent.length, 0);
  a.c.t += 3 * MIN; await a.tick(); assert.deepEqual(a.c.sent.map(s => s.recipient.name), ['Ravi']); // the bot never asked about Ravi
  assert.equal((await (await ask('9000000000')).json()).registered, 'no');
  assert.equal((await (await app(t)).f('/api/bot/contact?phone=9876543210', { headers: { 'x-bot-key': '' } })).status, 401);
});

test('people choose a class time in the bot', async t => {
  assert.deepEqual(['6:30 AM', '🌅 6.30am', '5 PM', '12:00 am', '12:15 p.m.', '5:00', 'x'].map(slotOf), [390, 390, 1020, 0, 735, -1, -1]);
  const a = await app(t, { BOT_KEY: 'bk', GALLABOX_BOT_REPLIES: 'yes' }), get = async p => (await a.f('/api/bot/' + p, { headers: { 'x-bot-key': 'bk' } })).json();
  const pick = time => get('choose?phone=9876543210&time=' + encodeURIComponent(time)), add = (starts, trainer, who) => a.admin('/admin/sessions', { title: 'Yoga', trainer, video: 'abcdefghijk', starts, minutes: '60', who });
  await a.reg('Priya', '9876543210'); await add('2030-01-01T17:00', 'Claire Bennett'); await add('2030-01-02T06:30', 'Anil Chopra');
  assert.equal((await get('contact?phone=9876543210')).trainer, 'Claire Bennett');
  let d = await pick('6:30 AM'); assert.equal(d.trainer, 'Anil Chopra'); assert.match(d.session_when, /2 January.*6:30/);
  assert.deepEqual(a.db.sessions().map(s => s.people), [1, 0]); assert.equal((await pick('6:30')).error, 'time');
  assert.equal((await pick('7:00 PM')).session_when, '7:00 pm, date coming soon'); assert.equal(a.db.byPhone('9876543210').session_id, null);
  await add('2030-01-03T18:00', 'Anil Chopra'); assert.equal(a.c.sent.length, 0);
  await add('2030-01-03T19:00', 'Claire Bennett'); assert.equal(a.c.sent.length, 1); assert.match(a.c.sent[0].whatsapp.template.bodyValues[2], /3 January.*7:00/);
  a.c.t = Date.parse('2030-01-03T21:00:00+05:30'); await add('2030-01-05T06:30', 'x', 'everyone'); assert.equal(a.c.sent.length, 1); await add('2030-01-05T19:00', 'x', 'everyone'); assert.equal(a.c.sent.length, 2);
});

test('a database from the first release still opens', async () => {
  const { mkdtempSync } = await import('node:fs'), { tmpdir } = await import('node:os'), { join } = await import('node:path'), { openDb } = await import('../server/db.js');
  const dir = mkdtempSync(join(tmpdir(), 'alder-')); let db = openDb(dir); db.register({ name: 'Priya', phone: '9876543210' });
  db.raw.exec('ALTER TABLE people DROP COLUMN slot; ALTER TABLE sessions DROP COLUMN trainer; ALTER TABLE bookings DROP COLUMN followed_at; ALTER TABLE bookings DROP COLUMN follow_tries; ALTER TABLE people DROP COLUMN wrote_at; DROP TABLE sends; DROP TABLE messages'); db.raw.close();
  db = openDb(dir); assert.equal(db.byPhone('9876543210').slot, null); db.raw.close(); openDb(dir).raw.close();
});

test('people who already have a session get their link again', async t => {
  const a = await app(t), add = (starts, who) => a.admin('/admin/sessions', { title: 'Yoga', trainer: 'Anil', video: 'abcdefghijk', starts, minutes: '60', who });
  await a.reg('Priya', '9876543210'); await a.hook('919876543210'); await add('2030-01-01T17:00'); assert.equal(a.c.sent.length, 2);
  a.c.t += 11 * MIN; await a.hook('919876543210'); assert.equal(a.c.sent.length, 3); assert.match(a.c.sent[2].whatsapp.text.body, /Your session link is/);
  await a.admin('/admin/sessions/resend', { id: '1' }); assert.equal(a.c.sent.length, 4); await a.tick(); assert.equal(a.c.sent.length, 4);
  // five failures stop the retries; sending again starts over
  a.c.fail = true; await a.admin('/admin/sessions/resend', { id: '1' }); for (let i = 0; i < 6; i++) await a.tick(); a.c.fail = false; await a.tick(); assert.equal(a.c.sent.length, 4);
  await a.admin('/admin/sessions/resend', { id: '1' }); assert.equal(a.c.sent.length, 5);
  a.c.t = Date.parse('2030-01-01T17:30:00+05:30'); assert.equal((await a.admin('/admin/sessions/resend', { id: '1' })).status, 400);
});

test('the bot can tell who already picked a class', async t => {
  const a = await app(t, { BOT_KEY: 'bk', GALLABOX_BOT_REPLIES: 'yes' }), get = async p => (await a.f('/api/bot/' + p, { headers: { 'x-bot-key': 'bk' } })).json(), me = () => get('contact?phone=9876543210');
  const add = starts => a.admin('/admin/sessions', { title: 'Yoga', trainer: 'Anil', video: 'abcdefghijk', starts, minutes: '60', who: 'new' });
  await a.reg('Priya', '9876543210'); await add('2030-01-01T17:00'); await a.hook('919876543210');
  assert.equal((await me()).returning, 'no'); assert.equal((await me()).returning, 'no'); await get('choose?phone=9876543210&time=5:00%20PM'); assert.equal((await me()).returning, 'yes');
  a.c.t = Date.parse('2030-01-01T19:00:00+05:30'); assert.equal((await me()).returning, 'no'); await add('2030-01-02T17:00'); assert.match((await me()).session_when, /2 January/);
});

test('the admin shows why a bot call failed', async t => {
  const a = await app(t, { BOT_KEY: 'bk' }), call = (q, key = 'bk') => a.f('/api/bot/choose?' + q, { headers: { 'x-bot-key': key } });
  await call('phone=9876543210&time=6:30AM', 'secret-guess'); await call('phone=&time=6:30AM'); await call('phone=9876543210&time=<b>c1905ad3'); await call('phone=9876543210&time=6:30AM');
  const h = await (await a.admin('/admin/sessions')).text();
  for (const x of ['not the same as BOT_KEY', 'the bot sent nothing', 'c1905ad3', 'registered on the site']) assert.ok(h.includes(x), x);
  assert.ok(!h.includes('secret-guess') && !h.includes('<b>c1905'));
});

test('the bot remembers a chosen time before its session is added', async t => {
  const a = await app(t, { BOT_KEY: 'bk', GALLABOX_BOT_REPLIES: 'yes' }), get = async p => (await a.f('/api/bot/' + p, { headers: { 'x-bot-key': 'bk' } })).json(), me = () => get('contact?phone=9876543210');
  await a.reg('Priya', '9876543210'); assert.equal((await me()).returning, 'no'); await get('choose?phone=9876543210&time=6:30AM');
  let d = await me(); assert.equal(d.returning, 'yes'); assert.equal(d.session_when, '6:30 am, date coming soon');
  await a.admin('/admin/sessions', { title: 'Yoga', trainer: 'Anil', video: 'abcdefghijk', starts: '2030-01-02T06:30', minutes: '60', who: 'new' });
  d = await me(); assert.equal(d.returning, 'yes'); assert.equal(d.trainer, 'Anil');
  a.c.t = Date.parse('2030-01-02T08:00:00+05:30'); assert.equal((await me()).returning, 'no');
});

test('class links can go to any platform, but only to safe https links', async t => {
  const yt = 'https://www.youtube.com/watch?v=abcdefghijk';
  for (const u of ['abcdefghijk', 'https://youtu.be/abcdefghijk?si=1', 'youtube.com/live/abcdefghijk', 'https://m.youtube.com/watch?v=abcdefghijk']) assert.equal(classUrl(u), yt);
  assert.equal(classUrl('https://us02web.zoom.us/j/123?pwd=a'), 'https://us02web.zoom.us/j/123?pwd=a'); assert.equal(classUrl('meet.google.com/abc-defg-hij'), 'https://meet.google.com/abc-defg-hij');
  for (const u of ['', 'x', 'javascript:alert(1)//a.com', 'http://zoom.us/j/1', 'https://a:b@zoom.us/', 'https://localhost/', 'https://youtube.com/@alder']) assert.equal(classUrl(u), '', u);
  const a = await app(t); await a.reg('Priya', '9876543210'); await a.hook('919876543210');
  const add = video => a.admin('/admin/sessions', { title: 'Yoga', video, starts: '2030-01-01T12:00', minutes: '60' });
  assert.equal((await add('https://alder.test/live/x')).status, 400); assert.equal((await add('https://us02web.zoom.us/j/123')).status, 303);
  a.c.t = Date.parse('2030-01-01T11:50:00+05:30');
  const d = await (await a.f('/api/live/' + liveToken(a.db.byPhone('9876543210')), { method: 'POST' })).json(); assert.equal(d.url, 'https://us02web.zoom.us/j/123'); assert.equal(d.platform, 'Zoom');
});

test('after class, people who joined get a review request and the others a different message, once', async t => {
  const a = await app(t, { GALLABOX_REVIEW_TEMPLATE: 'rev', GALLABOX_MISSED_TEMPLATE: 'mis' }), at = s => a.c.t = Date.parse(`2030-01-01T${s}:00+05:30`), got = () => a.c.sent.map(s => [s.recipient.phone, s.whatsapp.template.templateName, s.whatsapp.template.bodyValues]);
  for (const [n, p] of [['Priya', '9876543210'], ['Ravi', '9876543211'], ['Late', '9876543212']]) await a.reg(n, p);
  await a.hook('919876543210'); await a.hook('919876543211'); await a.admin('/admin/sessions', { title: 'Morning flow', video: 'abcdefghijk', starts: '2030-01-01T12:00', minutes: '60' });
  at('12:05'); await a.f('/api/live/' + liveToken(a.db.byPhone('9876543210')), { method: 'POST' }); a.c.sent.length = 0;
  at('12:59'); await a.tick(); assert.equal(a.c.sent.length, 0);
  at('13:00'); a.c.fail = true; await a.tick(); a.c.fail = false; await a.tick(); await a.tick();
  const g = got().sort(); assert.equal(g.length, 2); assert.deepEqual(g[0], ['919876543210', 'rev', { 1: 'Priya', 2: 'Morning flow' }]);
  assert.equal(g[1][1], 'mis'); assert.equal(Object.keys(g[1][2]).length, 2); assert.match(g[1][2][2], /1 January.*12:00/);
  const h = await (await a.admin('/admin/people')).text(); assert.match(h, /Joined<\/span> /); assert.match(h, />Missed</); assert.match(h, /1 of 1/); assert.match(h, /0 of 1/);
  // turned on only later: nothing goes out for old classes
  const b = await app(t, { GALLABOX_REVIEW_TEMPLATE: 'rev' }); await b.reg('Priya', '9876543210'); await b.hook('919876543210'); await b.admin('/admin/sessions', { title: 'x', video: 'abcdefghijk', starts: '2030-01-01T12:00', minutes: '60' });
  b.c.t = Date.parse('2030-01-01T12:05:00+05:30'); await b.f('/api/live/' + liveToken(b.db.byPhone('9876543210')), { method: 'POST' }); b.c.sent.length = 0; b.c.t = Date.parse('2030-01-01T16:01:00+05:30'); await b.tick(); assert.equal(b.c.sent.length, 0);
});

test('someone who only wrote on WhatsApp is registered by the bot when it sends their name', async t => {
  const a = await app(t, { BOT_KEY: 'bk', GALLABOX_BOT_REPLIES: 'yes' }), get = async p => (await a.f('/api/bot/' + p, { headers: { 'x-bot-key': 'bk' } })).json();
  assert.equal((await get('contact?phone=9876543210')).registered, 'no'); assert.equal(a.db.people().length, 0);
  const d = await get('contact?phone=919876543210&name=' + encodeURIComponent('Priya Shah 🌸')); assert.equal(d.registered, 'yes'); assert.equal(d.returning, 'no'); assert.equal(d.name, 'Priya'); assert.match(d.class_link, /\/live\/PRIYA-\d+-/);
  assert.ok(a.db.byPhone('9876543210').verified_at); assert.equal(a.db.unmatched().length, 0);
  await get('contact?phone=9876543210&name=Other'); assert.equal(a.db.people().length, 1); assert.equal(a.db.byPhone('9876543210').name, 'Priya Shah 🌸');
  for (const [i, n] of ['', '{{contact.name}}', '🌸'].entries()) assert.equal((await get(`contact?phone=987654322${i}&name=${encodeURIComponent(n)}`)).name, 'Friend');
  assert.equal((await a.f('/api/bot/contact?phone=9876543219&name=X')).status, 401); assert.equal(a.db.people().length, 4);
});

test('a session for all users reaches everyone, with every reminder, and keeps their own class', async t => {
  const a = await app(t, { BOT_KEY: 'bk', GALLABOX_BOT_REPLIES: 'yes', GALLABOX_REVIEW_TEMPLATE: 'rev' }), bot = async q => (await a.f('/api/bot/' + q, { headers: { 'x-bot-key': 'bk' } })).json();
  const add = (starts, who) => a.admin('/admin/sessions', { title: 'Yoga', trainer: 'Anil', video: starts.includes('18:00') ? 'https://zoom.us/j/1' : 'abcdefghijk', starts, minutes: '60', who }), set = s => { a.c.t = Date.parse(s + ':00+05:30') };
  const names = () => a.c.sent.map(s => s.recipient.name).sort(), live = async ph => (await a.f('/api/live/' + liveToken(a.db.byPhone(ph)), { method: 'POST' })).json();
  for (const [n, p, time] of [['Priya', '9876543210', '6:30AM'], ['Ravi', '9876543211', '7:30AM'], ['Mira', '9876543212']]) { await a.reg(n, p); await bot('contact?phone=' + p); if (time) await bot(`choose?phone=${p}&time=${time}`) }
  await a.reg('Unverified', '9876543213');
  await add('2030-01-02T06:30', 'everyone'); assert.deepEqual(names(), ['Mira', 'Priya']); a.c.sent.length = 0;
  await add('2030-01-01T18:00', 'all'); assert.deepEqual(names(), ['Mira', 'Priya', 'Ravi']); assert.match(a.c.sent[0].whatsapp.template.bodyValues[2], /1 January.*6:00/); await a.tick(); assert.equal(a.c.sent.length, 3);
  assert.match((await bot('contact?phone=9876543210')).session_when, /2 January/); // their own choice still shows first
  a.c.sent.length = 0; for (const s of ['16:59', '17:00', '17:30', '17:45', '17:55']) { set('2030-01-01T' + s); await a.tick(); await a.tick() }
  for (const n of ['Mira', 'Priya', 'Ravi']) assert.deepEqual(a.c.sent.filter(s => s.recipient.name === n).map(s => s.whatsapp.template.bodyValues[2]), ['1 hour', '30 minutes', '15 minutes', '5 minutes']);
  assert.equal((await live('9876543210')).url, 'https://zoom.us/j/1'); a.c.sent.length = 0; set('2030-01-01T19:00'); await a.tick(); assert.deepEqual(names(), ['Priya']);
  assert.equal((await live('9876543210')).state, 'soon'); a.c.sent.length = 0; set('2030-01-02T06:15'); await a.tick(); assert.deepEqual(names(), ['Mira', 'Priya']); assert.match((await live('9876543210')).url, /youtube/);
});

test('messages written in the admin: text within 24 hours, templates to everyone, never twice', async t => {
  const a = await app(t), page = async () => (await a.admin('/admin/messages')).text(), save = (o) => a.admin('/admin/messages', { name: 'Hello', ...o }), go = o => a.admin('/admin/messages/send', { batch: 'batch-0001', ...o });
  for (const [n, p] of [['Priya Shah', '9876543210'], ['Ravi', '9876543211']]) { await a.reg(n, p); await a.hook('91' + p) } await a.reg('Unverified', '9876543212');
  assert.equal((await a.f('/admin/messages')).status, 303); assert.equal((await save({ body: 'Hi {nam}' })).status, 400); assert.equal((await save({ body: 'x'.repeat(1025) })).status, 400);
  assert.equal((await save({ body: 'Hi {name}, <b>{referral_link}</b> {name}!' })).status, 303); assert.ok(!(await page()).includes('<b>{referral'));
  a.c.t += 23 * 60 * MIN; await a.hook('919876543211', 'hello'); a.c.t += 2 * 60 * MIN; a.c.sent.length = 0; // only Ravi wrote in the last 24 hours
  const r = await go({ id: '1', who: 'all' }); assert.match(r.headers.get('location'), /sent=1&skipped=1/); assert.equal(a.c.sent.length, 1);
  assert.equal(a.c.sent[0].whatsapp.text.body, `Hi Ravi, <b>https://alder.test/r/${a.db.byPhone('9876543211').id}</b> Ravi!`);
  await go({ id: '1', who: 'all' }); assert.equal(a.c.sent.length, 1); assert.equal((await go({ id: '1', who: 'one', phone: '98765 43210', batch: 'batch-0002' })).status, 400);
  await save({ id: '1', body: 'Hi {name}, {referral_link} {name}!', template: 'hello_all' }); a.c.sent.length = 0; await go({ id: '1', who: 'all', batch: 'batch-0003' }); assert.equal(a.c.sent.length, 2);
  const w = a.c.sent.find(s => s.recipient.name === 'Priya Shah').whatsapp.template; assert.deepEqual(w, { templateName: 'hello_all', bodyValues: { 1: 'Priya', 2: `https://alder.test/r/${a.db.byPhone('9876543210').id}` } });
  a.c.sent.length = 0; assert.equal((await go({ id: '1', who: 'joined', batch: 'batch-0004' })).status, 400); await go({ id: '1', who: 'one', phone: '+91 98765 43210', batch: 'batch-0005' }); assert.equal(a.c.sent.length, 1);
  a.c.fail = true; await go({ id: '1', who: 'never', batch: 'batch-0006' }); await a.tick(); await a.tick(); a.c.fail = false; a.c.sent.length = 0; await a.tick(); assert.equal(a.c.sent.length, 0); assert.match(await page(), /class="bad">2</);
  await a.admin('/admin/messages/delete', { id: '1' }); assert.match(await page(), /No messages yet/);
});
