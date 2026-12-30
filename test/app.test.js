import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createApp, liveToken, mobile, youtubeId } from '../server/index.js';

const MIN = 60e3, T0 = Date.parse('2030-01-01T10:00:00+05:30');
async function app(t, over = {}) {
  const c = { t: T0, sent: [], fail: false };
  const a = createApp({ now: () => c.t, env: { DATA_DIR: ':memory:', PUBLIC_URL: 'https://alder.test', ADMIN_PASSWORD: 'pw', GALLABOX_API_KEY: 'k', GALLABOX_API_SECRET: 's', GALLABOX_CHANNEL_ID: 'c', GALLABOX_WEBHOOK_SECRET: 'hook', GALLABOX_REMINDER_TEMPLATE: 'rem', ...over },
    fetcher: async (u, o) => { if (c.fail) return new Response('no', { status: 500 }); c.sent.push(JSON.parse(o.body)); return new Response('{}', { status: 202 }) } });
  await new Promise(r => a.server.listen(0, r)); t.after(() => a.server.close());
  const url = 'http://localhost:' + a.server.address().port, f = (p, o) => fetch(url + p, { redirect: 'manual', ...o });
  const reg = (name, phone, cookie) => f('/api/register', { method: 'POST', body: JSON.stringify({ name, phone }), headers: cookie ? { cookie } : {} });
  const hook = async (from, body = 'verify', secret = 'hook', event = 'Message.Received') => { const raw = JSON.stringify({ whatsapp: { from, type: 'text', text: { body } }, contact: { name: 'WA' } }); const r = await f('/webhooks/gallabox', { method: 'POST', body: raw, headers: { 'x-gallabox-signature': createHmac('sha256', secret).update(raw).digest('base64'), 'x-event-name': event } }); await a.tick(); return r };
  const admin = (p, form) => f(p, { method: form ? 'POST' : 'GET', headers: { authorization: 'Basic ' + btoa('a:pw'), origin: url }, body: form && new URLSearchParams(form) });
  return { ...a, c, f, reg, hook, admin };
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
  const start = T0 + 120 * MIN, tok = liveToken(a.db.byPhone('9876543210')), live = async () => (await a.f('/api/live/' + tok, { method: 'POST' })).json();
  for (let m = 119; m > -2; m--) { a.c.t = start - m * MIN; await a.tick(); await a.tick() }
  assert.deepEqual(a.c.sent.map(s => s.whatsapp.template.bodyValues[2]), ['1 hour', '30 minutes', '15 minutes', '5 minutes']);
  a.c.t = start - 20 * MIN; let d = await live(); assert.equal(d.state, 'soon'); assert.equal(d.video, undefined); assert.equal(a.db.byPhone('9876543210').attended_at, null);
  a.c.t = start; d = await live(); assert.equal(d.video, 'abcdefghijk'); assert.ok(a.db.byPhone('9876543210').attended_at);
  a.c.t = start + 60 * MIN; assert.equal((await live()).state, 'ended');
  assert.equal((await a.f('/api/live/PRIYA-1234-aaaaaaaaaaaa', { method: 'POST' })).status, 404);
});

test('failed sends are retried, late joiners skip old reminders', async t => {
  const a = await app(t); a.c.fail = true; await a.reg('Priya', '9876543210'); await a.hook('919876543210');
  assert.match(a.db.byPhone('9876543210').last_error, /500/); a.c.fail = false; await a.tick(); assert.equal(a.c.sent.length, 1);
  a.db.addSession({ title: 'x', video: 'abcdefghijk', starts_at: T0 + 40 * MIN, ends_at: T0 + 90 * MIN }, a.c.t); await a.tick(); assert.equal(a.c.sent.length, 1);
  a.c.t = T0 + 10 * MIN; await a.tick(); assert.equal(a.c.sent.length, 2);
});

test('admin and private files are protected', async t => {
  const a = await app(t); await a.reg('<b>x</b>', '9876543210');
  assert.equal((await a.f('/admin')).status, 401); assert.ok(!(await (await a.admin('/admin')).text()).includes('<b>x'));
  assert.equal((await a.f('/admin/people/delete', { method: 'POST', headers: { authorization: 'Basic ' + btoa('a:pw'), origin: 'https://evil.test' } })).status, 403);
  for (const p of ['/server/index.js', '/data/alder.db', '/package.json', '/js/..%2fpackage.json', '/.git/config']) assert.equal((await a.f(p)).status, 404, p);
  const v = await a.f('/video/hero-small.mp4', { headers: { range: 'bytes=0-9' } }); assert.equal(v.status, 206); assert.equal((await v.arrayBuffer()).byteLength, 10);
  assert.equal((await (await app(t, { ADMIN_PASSWORD: '' })).admin('/admin')).status, 503);
});
