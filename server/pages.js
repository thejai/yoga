export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const when = t => t ? new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
const shell = (title, body, css = '') => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><link rel="stylesheet" href="/css/site.css"><style>${css}</style></head><body>${body}</body></html>`;

export const livePage = () => shell('Your class | Alder', `<main class="cls"><a class="logo" href="/">Alder</a><h1 id="t">Your class</h1><p class="lede" id="m" role="status">Loading…</p><div id="v"></div></main>
<script>{
const $ = i => document.getElementById(i), token = location.pathname.split('/')[2];
const fmt = t => new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
async function check() {
  try {
    const r = await fetch('/api/live/' + token, { method: 'POST' }), d = await r.json();
    if (r.status === 404) { $('m').textContent = 'This link isn’t right. Please use the one we sent you on WhatsApp.'; return }
    if (d.title) $('t').textContent = d.title;
    $('m').textContent = { none: 'We’ll send you the time of your class on WhatsApp.', soon: 'Starts ' + fmt(d.starts_at) + '. Keep this page open and your class will open by itself.', live: 'Roll out your mat. Opening ' + d.platform + '…', ended: 'This class has finished. Thank you for joining us.' }[d.state];
    if (d.state === 'live') { // replace(): the back button returns to WhatsApp, not to this page
      const a = document.createElement('a'); a.className = 'btn'; a.href = d.url; a.textContent = 'Open ' + d.platform; $('v').replaceChildren(a); location.replace(d.url); return
    }
    if (d.state === 'ended') return;
  } catch { $('m').textContent = 'We can’t connect right now. Trying again…' }
  setTimeout(check, 20000);
}
check() }</script>`, `.cls{min-height:100vh;background:var(--forest);color:#fff;padding:28px var(--g) 60px;display:grid;gap:18px;align-content:start}.cls h1{font-size:clamp(34px,4.6vw,64px);margin-top:26px}#v a{display:inline-block;background:#fff;color:var(--forest);padding:14px 26px;border-radius:99px;font-weight:600;text-decoration:none}`);

// ---------- admin: its own design, separate from the Alder website ----------
const ADMIN_CSS = `*{box-sizing:border-box;min-width:0}body{margin:0;background:#f4f5f8;color:#1a1d29;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color-scheme:light}
h1{font-size:24px;margin:0;letter-spacing:-.01em}h2{font-size:16px;margin:0}p{margin:0}a{color:inherit}.mute{color:#5d6376;font-size:14px}
:focus-visible{outline:3px solid #9db1ff;outline-offset:2px}
.app{display:grid;grid-template-columns:216px minmax(0,1fr);min-height:100vh}
.side{background:#171b2c;color:#c5cadb;padding:22px 14px;display:flex;flex-direction:column;gap:4px;position:sticky;top:0;height:100vh}.side b{color:#fff;font-size:17px;padding:0 12px 18px}.side a,.side button{display:block;width:100%;text-align:left;text-decoration:none;padding:10px 12px;border:0;border-radius:8px;background:none;color:inherit;font:inherit;cursor:pointer}.side a:hover,.side button:hover{background:#232941;color:#fff}.side [aria-current]{background:#3355e6!important;color:#fff}.side form{margin-top:auto}
.main{padding:28px clamp(16px,3vw,40px) 60px;display:grid;gap:20px;align-content:start}
.card{background:#fff;border:1px solid #e1e4ec;border-radius:12px;padding:20px;display:grid;gap:16px}.warn{background:#fff8e6;border-color:#f0d48a}.warn ul{margin:0;padding-left:20px}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.stats div{background:#fff;border:1px solid #e1e4ec;border-radius:12px;padding:16px 20px}.stats b{display:block;font-size:28px;line-height:1.2;font-variant-numeric:tabular-nums}
label{display:grid;gap:6px;font-weight:600;font-size:14px}input,select{font:inherit;font-weight:400;width:100%;height:42px;padding:0 12px;border:1px solid #b9bfce;border-radius:8px;background:#fff;color:inherit}
.add{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;align-items:end}
.btn,.sm{font:inherit;font-weight:600;border-radius:8px;cursor:pointer;white-space:nowrap}.btn{height:42px;padding:0 18px;border:0;background:#3355e6;color:#fff}.btn:hover{background:#2743c0}.sm{height:34px;padding:0 12px;font-size:13px;border:1px solid #c9cedb;background:#fff;color:inherit}.sm:hover{background:#eef1fd}.sm.del{color:#b3261e}.sm.del:hover{background:#fdeceb}
.err{background:#fdeceb;color:#96201a;border-radius:8px;padding:10px 14px;font-weight:600}
.sc{overflow-x:auto;margin:0 -20px -20px;border-top:1px solid #e1e4ec}table{border-collapse:collapse;width:100%;font-size:14px;white-space:nowrap}th{font-size:13px;font-weight:600;color:#5d6376;background:#fafbfd}td,th{text-align:left;padding:10px 20px;border-bottom:1px solid #eceef4}tr:last-child td{border-bottom:0}
.ln{display:flex;gap:8px}.ln input{height:34px;width:250px;font-size:13px}.tag{display:inline-block;padding:2px 10px;border-radius:99px;font-size:13px;font-weight:600;background:#eceef4;color:#4b5165}.tag.ok{background:#e0f4e8;color:#12653a}.bad{color:#96201a}
.top2{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center}.top2 input{max-width:280px}
.login{min-height:100vh;display:grid;place-items:center;padding:20px;background:#171b2c}.login form{width:min(100%,360px);background:#fff;border-radius:14px;padding:30px;display:grid;gap:18px}
.ok2{background:#e0f4e8;color:#12653a;border-radius:8px;padding:10px 14px;font-weight:600}textarea{font:inherit;font-weight:400;width:100%;min-height:230px;padding:10px 12px;border:1px solid #b9bfce;border-radius:8px;background:#fff;color:inherit;resize:vertical}
.two{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:24px;align-items:start}.stack{display:grid;gap:16px}.chips{display:flex;flex-wrap:wrap;gap:8px}.phone{background:#e9e2d8;border-radius:16px;padding:18px 14px;min-height:260px}.bub{background:#fff;border-radius:0 10px 10px;padding:9px 11px;font-size:14.5px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;box-shadow:0 1px 1px #0002}.bub a{color:#0a6cc2;pointer-events:none}.sendto{display:flex;gap:8px;align-items:center}.sendto select,.sendto input{height:34px;font-size:13px;width:210px}.sendto [name=phone]{width:130px}
@media(max-width:1000px){.two{grid-template-columns:minmax(0,1fr)}}@media(max-width:800px){.app{grid-template-columns:minmax(0,1fr);grid-template-rows:auto 1fr}.side{position:static;height:auto;flex-direction:row;align-items:center;padding:10px 12px}.side b{display:none}.side a,.side button{width:auto}.side form{margin:0 0 0 auto}.stats{grid-template-columns:1fr 1fr}input,select{font-size:16px}}`;
const doc = (title, body) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><style>${ADMIN_CSS}</style></head><body>${body}</body></html>`;
const alert = e => e ? `<p class="err" role="alert">${esc(e)}</p>` : '';
const del = (path, id, label) => `<form method="post" action="/admin/${path}/delete" onsubmit="return confirm('Delete ${label}? This cannot be undone.')"><input type="hidden" name="id" value="${esc(id)}"><button class="sm del">Delete</button></form>`;
const table = (heads, rows, none) => rows.length ? `<div class="sc"><table><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<p class="mute">${none}</p>`;
const tag = (t, ok) => `<span class="tag${ok ? ' ok' : ''}">${t}</span>`;
const adminShell = (title, on, body) => doc(title, `<div class="app"><nav class="side" aria-label="Admin"><b>Control panel</b>${[['sessions', 'Sessions'], ['people', 'People'], ['messages', 'Messages']].map(([x, t]) => `<a href="/admin/${x}"${x === on ? ' aria-current="page"' : ''}>${t}</a>`).join('')}<form method="post" action="/admin/logout"><button>Log out</button></form></nav><main class="main"><h1>${title}</h1>${body}</main></div>`);

export const loginPage = error => doc('Log in', `<main class="login"><form method="post" action="/admin/login"><h1>Control panel</h1><label>Password<input name="password" type="password" autocomplete="current-password" required autofocus></label>${alert(error)}<button class="btn">Log in</button></form></main>`);

export const sessionsPage = ({ verified, reminders, classUrl, calls, sessions, setup, error, now }) => adminShell('Sessions', 'sessions', `${alert(error)}
  ${setup.length ? `<section class="card warn"><h2>Still to set up</h2><ul>${setup.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
  <section class="card"><h2>Add a session</h2><form class="add" method="post" action="/admin/sessions" onsubmit="return this.who.value !== 'all' || confirm('Send this class to all verified users (${verified}) on WhatsApp now?')"><label>Title<input name="title" required maxlength="80" value="Free yoga session"></label><label>Teacher<input name="trainer" required maxlength="60" list="teachers"><datalist id="teachers"><option>Anil Chopra</option><option>Claire Bennett</option></datalist></label><label>Class link<input name="video" required placeholder="YouTube, Zoom, Google Meet…"></label><label>Starts (India time)<input name="starts" type="datetime-local" required></label><label>Length in minutes<input name="minutes" type="number" min="5" max="600" value="60" required></label><label>Send to<select name="who"><option value="all">All users</option><option value="everyone">Only people who chose this time, or no time yet</option></select></label><button class="btn">Add and send links</button></form>
  <p class="mute"><b>All users</b> sends this class to everyone who has verified, whatever time they chose. They get the time and their own class link on WhatsApp now, then reminders ${esc(reminders)} minutes before. Their link opens YouTube, Zoom or whichever class link you add here, from 15 minutes before the start.</p></section>
  <section class="card"><h2>All sessions</h2>${table(['Session', 'Teacher', 'Starts', 'Status', 'People', 'Link sent', 'Joined', 'Missed', 'After-class message', 'Opens (YouTube, Zoom…)', '', ''], sessions.map(s => [esc(s.title), esc(s.trainer), when(s.starts_at), now >= s.ends_at ? tag('Finished') : now >= s.starts_at ? tag('Live now', 1) : tag('Upcoming', 1), s.people, s.invited, s.joined, now >= s.ends_at ? s.people - s.joined : '', now >= s.ends_at ? s.followed : '', `<form class="ln" method="post" action="/admin/sessions/video"><input type="hidden" name="id" value="${s.id}"><input name="video" aria-label="Class link for ${esc(s.title)}" value="${esc(classUrl(s.video))}" required><button class="sm">Save</button></form>`, now < s.starts_at && s.people ? `<form method="post" action="/admin/sessions/resend" onsubmit="return confirm('Send the link on WhatsApp again to everyone in this session (${s.people})?')"><input type="hidden" name="id" value="${s.id}"><button class="sm">Send links again</button></form>` : '', del('sessions', s.id, 'this session')]), 'No sessions yet. Add your first one above.')}</section>
  <section class="card"><h2>Latest calls from the Gallabox bot</h2>${table(['When', 'Step', 'Result', 'Details'], calls.map(c => [when(c.at), c.step, c.problem && !c.problem.startsWith('Worked') ? '<span class="bad">Failed</span>' : tag('Worked', 1), esc(c.problem)]), 'No calls since the site last restarted.')}</section>`);

export const peoplePage = ({ clock, people, now, unmatched, base, liveToken }) => adminShell('People', 'people', `<section class="stats">${[['Registered', people.length], ['Verified', people.filter(p => p.verified_at).length], ['Came from a referral', people.filter(p => p.verified_at && p.referred_by).length], ['Joined their latest class', people.filter(p => p.attended_at).length]].map(([t, n]) => `<div><b>${n}</b><span class="mute">${t}</span></div>`).join('')}</section>
  <section class="card"><div class="top2"><h2>Registered people</h2>${people.length ? '<input id="q" type="search" placeholder="Search name, phone or ID" aria-label="Search people">' : ''}</div>${table(['Name', 'Phone', 'ID', 'Status', 'Referrals', 'Referred by', 'Chose', 'Session', 'Attended', 'Classes joined', 'Registered', 'Links', 'Last error', ''], people.map(p => [esc(p.name), '+91 ' + esc(p.phone), esc(p.id), p.verified_at ? tag('Verified', 1) : tag('Not verified'), p.referrals, esc(p.referred_by), p.slot == null ? '' : clock(p.slot), p.session_title ? `${esc(p.session_title)}, ${when(p.session_at)}` : '', p.attended_at ? `${tag('Joined', 1)} ${when(p.attended_at)}` : p.session_at && now >= p.session_end ? tag('Missed') : '', p.classes ? `${p.classes_joined} of ${p.classes}` : '', when(p.created_at), `<button class="sm" data-copy="${esc(`${base}/live/${liveToken(p)}`)}">Copy class link</button> <button class="sm" data-copy="${esc(`${base}/r/${p.id}`)}">Copy referral link</button>`, `<span class="bad">${esc(p.last_error)}</span>`, del('people', p.id, 'this person')]), 'Nobody has registered yet.')}</section>
  <section class="card"><h2>Sent VERIFY from a number that isn’t registered</h2>${table(['Phone', 'WhatsApp name', 'When'], unmatched.map(u => ['+' + esc(u.phone.length === 10 ? '91 ' + u.phone : u.phone), esc(u.name), when(u.at)]), 'None.')}</section>
  <script>document.addEventListener('click', async e => { const b = e.target.closest('[data-copy]'); if (!b) return; const t = b.textContent, u = b.dataset.copy, full = u.startsWith('/') ? location.origin + u : u; try { await navigator.clipboard.writeText(full); b.textContent = 'Copied'; setTimeout(() => b.textContent = t, 1500) } catch { prompt('Copy this link', full) } });
  document.getElementById('q')?.addEventListener('input', e => { const q = e.target.value.toLowerCase().replace(/\\s/g, ''); for (const r of e.target.closest('.card').querySelectorAll('tbody tr')) r.hidden = ![0, 1, 2].some(i => r.cells[i].textContent.toLowerCase().replace(/\\s/g, '').includes(q)) })</script>`);

// ---------- messages the admin writes ----------
const FILL = [['name', 'Name'], ['class_time', 'Class time'], ['teacher', 'Teacher'], ['class_link', 'Class link'], ['referral_link', 'Referral link']];
const STARTERS = {
  'Invite a friend': 'Hi {name}! 💚\n\nYoga is more fun together 🧘‍♀️ Share your personal link with a friend and join a free class side by side:\n\n{referral_link}\n\nSee you both on the mat 🌸',
  'Class update': 'Hi {name}! 🌞\n\nA quick update about your yoga class with *{teacher}*:\n\n🗓️ *{class_time}*\n🧘 Your class link: {class_link}\n\nKeep a mat and some water ready. See you soon 💚',
  'We’d love to see you': 'Hi {name}! 🌿\n\nWe haven’t seen you on the mat yet, and there is always a place for you 💚\n\nReply *VERIFY* to pick a class time that suits you. Your first session is free 🧘',
  'Special greeting': 'Hi {name}! ✨\n\nWarm wishes from all of us at Alder 💚 May your day be calm, bright and full of good energy.\n\nTake a deep breath and smile 🌸'
};
// Runs in the browser. Kept as a function so it needs no escaping.
function editor(base, starters) {
  const $ = i => document.getElementById(i), box = $('body'), sample = { name: 'Priya', class_time: 'Saturday, 5 January at 6:30 am', teacher: 'Anil Chopra', class_link: base + '/live/PRIYA-4821-…', referral_link: base + '/r/PRIYA-4821' };
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const style = s => s.replace(/\*(\S(?:[^*\n]*\S)?)\*/g, '<b>$1</b>').replace(/(^|[\s(])_(\S(?:[^_\n]*\S)?)_(?=$|[\s.,!?)])/gm, '$1<i>$2</i>').replace(/~(\S(?:[^~\n]*\S)?)~/g, '<s>$1</s>');
  // {name} becomes {{1}} and so on, in the order they first appear: the same order the server fills them in
  const forGallabox = () => { const seen = []; return box.value.trim().replace(/\{(\w+)\}/g, (all, k) => { if (!(k in sample)) return all; if (!seen.includes(k)) seen.push(k); return '{{' + (seen.indexOf(k) + 1) + '}}' }) };
  const samples = () => [...new Set([...box.value.matchAll(/\{(\w+)\}/g)].map(m => m[1]))].filter(k => k in sample).map((k, i) => '{{' + (i + 1) + '}} = ' + sample[k]).join('\n');
  function draw() {
    const text = esc(box.value.trim().replace(/\{(\w+)\}/g, (all, k) => sample[k] ?? all));
    $('bub').innerHTML = text ? text.split(/(https?:\/\/[^\s*]+)/).map((s, i) => i % 2 ? '<a>' + s + '</a>' : style(s)).join('') : '<span class="mute">Your message appears here.</span>';
    $('len').textContent = box.value.trim().length + ' of 1024 characters';
    $('gb').textContent = forGallabox(); $('sm').textContent = samples();
    $('edge').hidden = !/^\{\w+\}|\{\w+\}$/.test(box.value.trim());
  }
  box.addEventListener('input', draw);
  document.addEventListener('click', async e => {
    const v = e.target.closest('[data-fill]'), s = e.target.closest('[data-start]'), c = e.target.closest('#copy');
    if (v) { box.setRangeText('{' + v.dataset.fill + '}', box.selectionStart, box.selectionEnd, 'end'); box.focus(); draw() }
    if (s && (!box.value.trim() || confirm('Replace the text you have now?'))) { box.value = starters[s.dataset.start]; if (!$('nm').value) $('nm').value = s.dataset.start; draw() }
    if (c) { try { await navigator.clipboard.writeText(forGallabox()); c.textContent = 'Copied'; setTimeout(() => c.textContent = 'Copy text for Gallabox', 1500) } catch { prompt('Copy this text', forGallabox()) } }
  });
  document.addEventListener('change', e => { if (e.target.name === 'who') { const p = e.target.form.phone; p.hidden = !(p.required = e.target.value === 'one'); if (!p.hidden) p.focus() } });
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('.sendto')) return;
    const o = f.who.selectedOptions[0], n = f.dataset.template ? o.dataset.n : o.dataset.text;
    if (!confirm(f.who.value === 'one' ? 'Send “' + f.dataset.name + '” to ' + f.phone.value + ' on WhatsApp now?' : 'Send “' + f.dataset.name + '” to ' + o.dataset.label + ' (' + n + (n === '1' ? ' person' : ' people') + ') on WhatsApp now?')) e.preventDefault();
  });
  draw();
}
const js = v => JSON.stringify(v).replace(/</g, '\\u003c');
export const messagesPage = ({ messages, draft, error, done, groups, base, batch }) => adminShell('Messages', 'messages', `${alert(error)}${done ? `<p class="ok2" role="status">${esc(done)}</p>` : ''}
  <section class="card"><h2>${draft?.id ? 'Edit message' : 'Write a message'}</h2><div class="two"><form class="stack" method="post" action="/admin/messages"><input type="hidden" name="id" value="${draft?.id || ''}">
  <div class="stack" style="gap:6px"><span class="mute">Start from</span><div class="chips">${Object.keys(STARTERS).map(k => `<button type="button" class="sm" data-start="${esc(k)}">${esc(k)}</button>`).join('')}</div></div>
  <label>Name (only you see this)<input id="nm" name="name" required maxlength="60" value="${esc(draft?.name)}"></label>
  <div class="stack" style="gap:6px"><span class="mute">Add a detail that is different for each person</span><div class="chips">${FILL.map(([k, t]) => `<button type="button" class="sm" data-fill="${k}">+ ${t}</button>`).join('')}</div></div>
  <label>Message<textarea id="body" name="body" required maxlength="1024">
${esc(draft?.body)}</textarea></label><p class="mute"><span id="len"></span>. Use *stars* for bold and _underscores_ for italics.</p>
  <label>Gallabox template name<input name="template" maxlength="100" placeholder="Leave empty until it’s approved" value="${esc(draft?.template)}"></label>
  <p class="mute">With no template, WhatsApp delivers this only to people who wrote to you in the last 24 hours. To reach everyone, get it approved in Gallabox and put the template’s name here.</p>
  <div class="chips"><button class="btn">Save message</button>${draft?.id ? '<a class="mute" style="align-self:center" href="/admin/messages">Cancel</a>' : ''}</div></form>
  <div class="stack"><h2>Preview</h2><div class="phone"><div class="bub" id="bub"></div></div><p class="mute">Shown with example details. Each person gets their own.</p>
  <details><summary>Get it approved in Gallabox</summary><div class="stack" style="padding-top:12px"><p class="mute">Create a template in Gallabox with this exact text:</p><pre class="bub" id="gb" style="margin:0;border:1px solid #e1e4ec;font-family:inherit"></pre><button type="button" class="sm" id="copy">Copy text for Gallabox</button><p class="err" id="edge" hidden>WhatsApp doesn’t accept a template that starts or ends with a detail. Add a few words before or after it.</p><p class="mute">Example values it asks for:</p><pre class="mute" id="sm" style="margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font-family:inherit"></pre></div></details></div></div></section>
  <section class="card"><h2>Saved messages</h2>${table(['Name', 'Send to', 'How it’s sent', 'Sent', 'Failed', 'Last sent', '', ''], messages.map(m => [esc(m.name), `<form class="sendto" method="post" action="/admin/messages/send" data-name="${esc(m.name)}" data-template="${esc(m.template)}"><input type="hidden" name="id" value="${m.id}"><input type="hidden" name="batch" value="${batch}-${m.id}"><select name="who" aria-label="Who gets ${esc(m.name)}"><option value="one">One person (test)</option>${groups.map(g => `<option value="${esc(g.v)}" data-n="${g.n}" data-text="${g.text}" data-label="${esc(g.t)}">${esc(g.t)} (${m.template ? g.n : g.text})</option>`).join('')}</select><input name="phone" inputmode="tel" required placeholder="Phone number" aria-label="Phone number"><button class="sm">Send</button></form>`, m.template ? tag('Template', 1) + ' ' + esc(m.template) : tag('Text, last 24 hours only'), m.sent, m.failed ? `<span class="bad">${m.failed}</span>` : 0, when(m.last_sent), `<a class="sm" style="display:inline-grid;place-items:center;text-decoration:none" href="/admin/messages?edit=${m.id}">Edit and preview</a>`, del('messages', m.id, 'this message')]), 'No messages yet. Write your first one above.')}</section>
  <script>(${editor})(${js(base)}, ${js(STARTERS)})</script>`);
