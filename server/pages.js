export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const when = t => t ? new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
const shell = (title, body, css = '') => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><link rel="stylesheet" href="/css/site.css"><style>${css}</style></head><body>${body}</body></html>`;

export const livePage = () => shell('Your class | Alder', `<main class="cls"><a class="logo" href="/">Alder</a><h1 id="t">Your class</h1><p class="lede" id="m" role="status">Loading…</p><div id="v"></div></main>
<script>{
const $ = i => document.getElementById(i), token = location.pathname.split('/')[2]; let shown = '';
const fmt = t => new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
async function check() {
  try {
    const r = await fetch('/api/live/' + token, { method: 'POST' }), d = await r.json();
    if (r.status === 404) { $('m').textContent = 'This link isn’t right. Please use the one we sent you on WhatsApp.'; return }
    if (d.title) $('t').textContent = d.title;
    $('m').textContent = { none: 'We’ll send you the time of your class on WhatsApp.', soon: 'Starts ' + fmt(d.starts_at) + '. Keep this page open and it will begin here.', live: 'Roll out your mat. You’re in the right place.', ended: 'This class has finished. Thank you for joining us.' }[d.state];
    if (d.state === 'live' && shown !== d.video) { shown = d.video; const f = document.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + d.video + '?autoplay=1&playsinline=1&rel=0'; f.title = d.title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; $('v').replaceChildren(f) }
    if (d.state === 'ended') { shown = ''; $('v').replaceChildren(); return }
  } catch { if (!shown) $('m').textContent = 'We can’t connect right now. Trying again…' }
  setTimeout(check, 20000);
}
check() }</script>`, `.cls{min-height:100vh;background:var(--forest);color:#fff;padding:28px var(--g) 60px;display:grid;gap:18px;align-content:start}.cls h1{font-size:clamp(34px,4.6vw,64px);margin-top:26px}#v iframe{width:100%;max-width:1200px;aspect-ratio:16/9;border:0;border-radius:var(--r);background:#000}`);

export function adminPage({ people, sessions, unmatched, setup, error }) {
  const del = (path, id, label) => `<form method="post" action="/admin/${path}" onsubmit="return confirm('Delete ${label}? This cannot be undone.')"><input type="hidden" name="id" value="${esc(id)}"><button>Delete</button></form>`;
  const table = (heads, rows) => rows.length ? `<div class="sc"><table><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>` : '<p class="mute">Nothing yet.</p>';
  return shell('Alder admin', `<main class="adm"><h1>Alder admin</h1>${error ? `<p class="err" role="alert">${esc(error)}</p>` : ''}
  ${setup.length ? `<section><h2>Still to set up</h2><ul>${setup.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
  <section><h2>Add a session</h2><form class="add" method="post" action="/admin/sessions"><label>Title<input name="title" required maxlength="80" value="Free yoga session"></label><label>YouTube link<input name="video" required placeholder="https://youtube.com/live/…"></label><label>Starts (India time)<input name="starts" type="datetime-local" required></label><label>Length in minutes<input name="minutes" type="number" min="5" max="600" value="60" required></label><button class="btn">Add session</button></form>
  <p class="mute">Verified people who don’t have a session yet are put in the next one.</p>${table(['Session', 'Starts', 'People', 'Joined', ''], sessions.map(s => [esc(s.title), when(s.starts_at), s.people, s.joined, del('sessions/delete', s.id, 'this session')]))}</section>
  <section><h2>People (${people.length})</h2>${table(['Name', 'Phone', 'ID', 'Referrals', 'Referred by', 'Registered', 'Verified', 'Links sent', 'Session', 'Joined', 'Last error', ''], people.map(p => [esc(p.name), '+91 ' + esc(p.phone), esc(p.id), p.referrals, esc(p.referred_by), when(p.created_at), when(p.verified_at) || 'No', when(p.links_sent_at), esc(p.session_title), when(p.attended_at), esc(p.last_error), del('people/delete', p.id, 'this person')]))}</section>
  <section><h2>Sent “verify” from a number that isn’t registered</h2>${table(['Phone', 'WhatsApp name', 'When'], unmatched.map(u => ['+' + esc(u.phone.length === 10 ? '91 ' + u.phone : u.phone), esc(u.name), when(u.at)]))}</section></main>`,
  `.adm{padding:40px var(--g);display:grid;gap:44px}.adm h1{font-size:44px}.adm h2{font-size:26px;margin-bottom:16px}.add{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px;align-items:end;margin-bottom:14px}.sc{overflow-x:auto}table{border-collapse:collapse;font-size:15px;white-space:nowrap}td,th{text-align:left;padding:10px 18px 10px 0;border-bottom:1px solid var(--line)}`);
}
