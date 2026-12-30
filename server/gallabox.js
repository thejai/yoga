// Everything specific to Gallabox lives here, so a change in their API is a change to this file only.
import { createHmac, timingSafeEqual } from 'node:crypto';

const URL_SEND = 'https://server.gallabox.com/devapi/messages/whatsapp';

export function gallabox(env, fetcher = fetch) {
  const ready = !!(env.GALLABOX_API_KEY && env.GALLABOX_API_SECRET && env.GALLABOX_CHANNEL_ID);
  async function send(p, whatsapp) {
    const r = await fetcher(URL_SEND, {
      method: 'POST', signal: AbortSignal.timeout(15e3),
      headers: { 'content-type': 'application/json', apiKey: env.GALLABOX_API_KEY, apiSecret: env.GALLABOX_API_SECRET },
      body: JSON.stringify({ channelId: env.GALLABOX_CHANNEL_ID, channelType: 'whatsapp', recipient: { name: p.name, phone: '91' + p.phone }, whatsapp })
    });
    if (!r.ok) throw new Error(`Gallabox ${r.status}: ${(await r.text()).slice(0, 200)}`);
  }
  return {
    ready, template: env.GALLABOX_REMINDER_TEMPLATE || '', sessionTemplate: env.GALLABOX_SESSION_TEMPLATE || '',
    reviewTemplate: env.GALLABOX_REVIEW_TEMPLATE || '', missedTemplate: env.GALLABOX_MISSED_TEMPLATE || '',
    text: (p, body) => send(p, { type: 'text', text: { body } }),
    // {{1}} is their first name; values fill {{2}}, {{3}} and so on. The template must have exactly as many.
    fromTemplate(templateName, p, ...values) { return this.filled(templateName, p, [p.name.split(' ')[0], ...values]) },
    // values fill {{1}}, {{2}} and so on
    filled: (templateName, p, values) => send(p, { type: 'template', template: { templateName, bodyValues: Object.fromEntries(values.map((v, i) => [i + 1, v])) } })
  };
}

// x-gallabox-signature is a base64 HMAC-SHA256 of the raw body
export function signed(raw, header, secret) {
  if (!secret || !header) return false;
  const a = createHmac('sha256', secret).update(raw).digest(), b = Buffer.from(String(header), 'base64');
  return a.length === b.length && timingSafeEqual(a, b);
}

// Sender and text of an incoming message. Checks the places these fields can be, since Gallabox does not publish the exact layout.
export function incoming(body) {
  const m = body?.data?.whatsapp || body?.data?.message ? body.data : body?.message?.whatsapp ? body.message : body;
  const wa = m?.whatsapp ?? {}, c = m?.contact ?? body?.contact ?? {};
  const str = (...v) => v.flat().find(x => typeof x === 'string' && x.trim());
  return { phone: str(wa.from, m?.from, m?.sender, m?.sender?.phone, c.phone, m?.phone), text: str(wa.text?.body, wa.text, m?.text?.body, m?.text), name: str(c.name, m?.sender?.name, wa.profile?.name) };
}
