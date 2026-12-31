{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const by = (a, id) => a.find(x => x.id === id);
const img = (o, alt = '', big) => { const [n, p] = typeof o === 'string' ? [o] : [o.img, o.pos]; return `<img src="img/${n}.webp"${WIDE[n] ? ` srcset="img/${n}.webp 1400w, img/${n}-4k.webp ${WIDE[n]}w" sizes="${big ? 'max(100vw, 130vh)' : '(max-width: 760px) 130vw, 60vw'}"` : ''} alt="${alt}"${p ? ` style="object-position:${p}"` : ''}>` };
const btn = (h, t, c = '') => `<a class="btn ${c}" href="#${h}">${t}</a>`, link = (h, t) => `<a class="link" href="#${h}">${t}</a>`;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, first = t => t.name.split(' ')[0];
const pose = k => { const flip = k.endsWith('L') && !POSES[k], p = POSES[flip ? k.slice(0, -1) : k]; return `<svg class="pose${flip ? ' flip' : ''}" viewBox="0 0 120 100" aria-hidden="true">${p[3] ? '<path class="seat" d="M26 34V96M26 82H66V96"/>' : ''}<path d="${p[0]}"/><circle cx="${p[1]}" cy="${p[2]}" r="9"/></svg>` };
const SIZE = innerWidth < 760 ? 'hero-small' : 'hero';
let J = { phone: '', name: '' };

// ---------- shared pieces ----------
// Indian mobile numbers only: 10 digits starting with 6, 7, 8 or 9. A pasted +91 or leading 0 is dropped.
const mobile = v => { let d = v.replace(/\D/g, ''); if (d.length === 12 && d.startsWith('91')) d = d.slice(2); else if (d.length === 11 && d[0] === '0') d = d.slice(1); return /^[6-9]\d{9}$/.test(d) ? d : '' };
const form = (c = '') => `<form class="glass ${c}" data-form novalidate><h2>Your first session is free</h2><p>Leave your name and number and we’ll connect with you to set a time.</p><input class="nm" id="nm" autocomplete="name" placeholder="Your name" aria-label="Your name" maxlength="60" value="${esc(J.name || '')}"><div class="phone"><span class="cc">+91</span><input id="ph" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="10-digit mobile number" aria-label="Indian mobile number, without the plus 91" maxlength="16" value="${esc(J.phone)}"></div><p class="err" id="err" role="alert" hidden></p><button class="btn ${c ? '' : 'pale'}">Join for free</button></form>`;
const cards = (ps, c = '') => `<div class="grid ${c}">${ps.map(p => `<a href="#program-${p.id}"><div class="im">${img(p)}</div><h3>${p.name}</h3><p class="mute">${p.short}</p></a>`).join('')}</div>`;
const posts = l => `<div class="grid">${l.map(a => `<a href="#article-${a.id}"><div class="im">${img(a)}</div><p class="mute small">${a.cat}, ${a.mins} minute read</p><h3 style="margin-top:8px">${a.title}</h3><p class="mute">${a.dek}</p></a>`).join('')}</div>`;
const ticks = l => `<ul class="ticks">${l.map(x => `<li>${x}</li>`).join('')}</ul>`;
const teas = () => `<div class="tea">${TEACHERS.map(t => `<a class="${t.tone}" href="#instructor-${t.id}"><div><h3>${t.name}</h3><p>${t.role}</p></div><img src="img/${t.id}.webp" alt="${t.name}"></a>`).join('')}</div>`;
const mins = p => Math.max(1, Math.round(p.steps.reduce((a, s) => a + s[1], 0) / 60));
const cover = (o, h, body, c = '') => `<section class="cover ${c}">${img(o, '', 1)}<div><h1>${h}</h1>${body}</div></section>`;

const legal = (t, b) => [t, `<section class="lead"><h1>${t}</h1></section><article class="art" style="padding-top:0;margin-left:var(--g);font-size:18px">${b.map((x, i) => i % 2 ? `<p>${x}</p>` : `<h2>${x}</h2>`).join('')}</article>`];

// ---------- pages ----------
const pages = {
  home: () => ['One free yoga session', `
  <section class="hero"><video id="hv" ${still ? '' : 'autoplay'} muted loop playsinline poster="img/hero.jpg" src="video/${SIZE}.mp4" aria-label="Men and women of different ages holding warrior pose together in a bright studio, then a man meditating among plants, then a woman raising her arms on a mat at sunset"></video><button class="pause" data-act="pause">${still ? 'Play film' : 'Pause film'}</button>
   <div class="in2"><div><h1>One free yoga session.</h1><p class="lede">Live and online, with Anil Chopra or Meera Shah. Come as you are, even if you’ve never tried yoga.</p></div>${form()}
   <div class="stats"><div><b>Live</b><span>with an instructor</span></div><div><b>Online</b><span>join from home</span></div><div><b>All levels</b><span>beginners welcome</span></div><div><b>Men and women</b><span>of any age</span></div></div></div></section>
  <section class="sec"><div class="gains"><div class="mid"><h2>What yoga can do for you</h2><p class="mute">You’ll notice some of this after one class. The rest comes with regular practice.</p></div>${BENEFITS.map(b => `<div class="gain"><span class="${b.img}">${img(b)}</span><div><h3>${b.name}</h3><p class="mute">${b.text}</p></div></div>`).join('')}<svg viewBox="0 0 100 400" preserveAspectRatio="none" aria-hidden="true"><path d="M18 50C18 100 82 100 82 150S18 200 18 250S82 300 82 350"/></svg></div></section>
  <section class="sec white"><div class="head"><h2>Two classes to start with</h2><p class="lede mute">Pick either one for your free session.</p></div><div class="duo">${['everyday', 'strength'].map(id => { const p = by(PROGRAMS, id); return `<a class="big" href="#program-${id}">${img(p, '', 1)}<div><h3>${p.name}</h3><ul>${p.points.map(x => `<li>${x}</li>`).join('')}</ul><span class="btn pale">Know more</span></div></a>` }).join('')}</div></section>
  <section class="how" id="how"><div class="pin"><h2>Here’s how it works</h2><div class="rail"><i id="hline"></i>${STEPS.map((s, i) => `<button data-act="step" data-i="${i}"><b>${i + 1}</b>${s.name}</button>`).join('')}</div><div class="stack">${STEPS.map(s => `<div>${img(s)}<div><h3>${s.name}</h3><p class="lede mute">${s.text}</p></div></div>`).join('')}</div></div></section>
  <section class="sec white"><div class="head"><h2>Know your instructors</h2>${link('instructors', 'Meet them both')}</div>${teas()}</section>
  <section class="sec"><div class="orbit"><div class="ring" aria-hidden="true">${RING.map((n, i) => `<span style="--a:${i * 60}deg">${img(n)}</span>`).join('')}</div><div class="c"><h2>Join our circle</h2><p class="lede mute">A place to move, breathe and find some peace in the middle of your day.</p>${btn('join', 'Join now')}</div></div></section>
  <section class="sec white two" id="faq"><div class="incl"><h2>What’s included in membership</h2><ul>${INCLUDED.map(id => `<li>${by(PROGRAMS, id).name}</li>`).join('')}</ul></div><div><h2>Questions, answered</h2>${FAQ.map(x => `<details><summary>${x[0]}</summary><p>${x[1]}</p></details>`).join('')}</div></section>
  `, () => { howPaint(); $('#hv').muted = true; if (!still) $('#hv').play().catch(() => {}) }],

  programs: () => ['Classes', `<section class="lead"><h1>All our classes</h1><p class="lede mute">New to yoga? Start with Everyday Yoga. You can try the others whenever you’re ready.</p></section><section class="sec t0">${cards(PROGRAMS.slice(0, 6))}<a class="big" href="#program-digest" style="margin-top:36px;min-height:480px">${img(PROGRAMS[6], '', 1)}<div><h3>${PROGRAMS[6].name}</h3><p>${PROGRAMS[6].short}</p></div></a></section>`],
  instructors: () => ['Instructors', `<section class="lead"><h1>Anil and Meera</h1><p class="lede mute">They teach every class between them. You can choose who you’d like for your free session.</p></section><section class="sec t0">${teas()}</section>`],
  journal: () => ['Journal', `<section class="lead"><h1>Journal</h1><p class="lede mute">Straight answers about yoga. We link to our sources so you can check them.</p></section><section class="sec t0"><a class="big" href="#article-${ARTICLES[0].id}" style="margin-bottom:14px">${img(ARTICLES[0], '', 1)}<div><h3>${ARTICLES[0].title}</h3><p>${ARTICLES[0].dek}</p></div></a><div class="duo">${ARTICLES.slice(1).map(a => `<a class="big" href="#article-${a.id}">${img(a, '', 1)}<div><h3>${a.title}</h3><p>${a.dek}</p></div></a>`).join('')}</div></section>`],
  practice: () => ['Practice', `<section class="lead"><h1>Short practices</h1><p class="lede mute">Free to use any time. Each one has a timer and shows you what to do next.</p></section><section class="sec t0"><div class="pgrid">${PRACTICES.map(p => `<a href="#practice-${p.id}">${pose(p.pic)}<div><h3>${p.name}</h3><p class="mute">${p.text} About ${mins(p)} minutes.</p></div></a>`).join('')}</div><p class="mute small" style="margin-top:26px">Stop if anything hurts. If you’re pregnant, injured or have a health condition, ask your doctor first.</p></section>`],
  join: () => ['Free session', `<section class="lead" style="padding-bottom:clamp(72px,9vw,148px)"><div class="two" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))"><div style="display:grid;gap:18px"><h1>Join us for a free session</h1><p class="lede mute">Share your name and phone number. We’ll confirm them with you and let you know when we can schedule your session.</p></div>${form('lite')}</div></section>`],
  privacy: () => legal('Privacy', ['What we ask for', 'Your name and phone number. We use them to contact you on WhatsApp about your free session and our memberships. If a friend invited you, we also note who it was, and we record whether you opened your class.', 'What we don’t do', 'We don’t sell your details or share them with advertisers. Our WhatsApp messages are sent through Gallabox, and classes open on YouTube or another video service such as Zoom.', 'Changing your mind', 'Tell us when we contact you and we’ll delete your details.'])
};

const detail = {
  program: id => { const p = by(PROGRAMS, id); if (!p) return; const t = by(TEACHERS, p.t), i = PROGRAMS.indexOf(p), more = [1, 2, 3].map(k => PROGRAMS[(i + k) % PROGRAMS.length]);
    return [p.name, `${cover(p, p.name, `<p class="lede">${p.short}</p><p class="facts"><span>${p.level}</span><span>Live online</span><span>With ${t.name}</span></p>${btn('join', 'Join for free', 'pale')}`)}
    <section class="sec two"><h2>What to expect</h2><div><p class="lede">${p.long}</p><div style="margin-top:36px">${ticks(p.points)}</div></div></section>
    <section class="sec white two"><h2>What we work on</h2><div class="work">${p.work.map(w => `<span>${w}</span>`).join('')}</div></section>
    <section class="cut ${t.tone}"><div><h2>${t.name}</h2><p class="lede">${t.bio[0]}</p>${link('instructor-' + t.id, 'More about ' + first(t))}</div><img src="img/${t.id}.webp" alt="${t.name}"></section>
    <section class="sec"><h2 style="margin-bottom:40px">Other classes</h2>${cards(more)}</section>`] },
  instructor: id => { const t = by(TEACHERS, id); return t && [t.name, `<section class="cut ${t.tone}"><div><h1>${t.name}</h1><p class="lede">${t.role}. ${t.line}</p>${btn('join', `Try a session with ${first(t)}`)}</div><img src="img/${id}.webp" alt="${t.name}"></section><section class="sec two"><h2>In class</h2><div class="lede" style="display:grid;gap:20px">${t.bio.map(b => `<p>${b}</p>`).join('')}</div></section><section class="sec white two"><h2>${first(t)}’s classes suit you if</h2>${ticks(t.good)}</section><section class="sec"><h2 style="margin-bottom:40px">${first(t)} teaches</h2>${cards(PROGRAMS.filter(p => p.t === id), id === 'meera' ? 'four' : '')}</section>`] },
  article: id => { const a = by(ARTICLES, id); if (!a) return; const t = by(TEACHERS, a.by), html = b => !Array.isArray(b) ? `<p>${b}</p>` : b[0] === 'h' ? `<h2>${b[1]}</h2>` : `<ul>${b[1].map(x => `<li>${x}</li>`).join('')}</ul>`;
    return [a.title, `<section class="lead"><h1 style="font-size:clamp(40px,5.4vw,80px)">${a.title}</h1><p class="lede mute">${a.dek}</p><p class="mute">${a.cat}, ${a.mins} minute read</p></section><div class="wide">${img(a)}</div><article class="art">${a.body.map(html).join('')}<div class="srcs" style="margin-top:52px;padding-top:26px;border-top:1px solid var(--line)"><h2>Sources</h2><ul>${a.src.map(s => `<li><a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a></li>`).join('')}</ul><p class="mute" style="margin-top:16px">This is general information and doesn’t replace advice from your doctor.</p></div></article><section class="sec"><h2 style="margin-bottom:40px">Keep reading</h2><div class="duo">${ARTICLES.filter(x => x !== a).map(x => `<a class="big" style="min-height:460px" href="#article-${x.id}">${img(x, '', 1)}<div><h3>${x.title}</h3></div></a>`).join('')}</div></section>`] },
  practice: id => { const p = by(PRACTICES, id); return p && [p.name, `<section class="play" id="play"></section>`, () => { P = { p, i: 0, left: p.steps[0][1] * 1e3, on: false, last: 0 }; paint() }] }
};

// ---------- interactive parts ----------
let hero = false;
function howPaint() { const h = $('#how'); if (!h) return; const r = h.getBoundingClientRect(), k = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))), i = Math.min(2, Math.floor(k * 2.999)); $('#hline').style.transform = `scaleX(${Math.min(1, k * 1.25)})`; $$('.rail button', h).forEach((b, n) => { b.classList.toggle('on', n <= i); n === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current') }); $$('.stack>div', h).forEach((d, n) => d.classList.toggle('on', n === i)) }
function onScroll() { $('#top').classList.toggle('over', hero && scrollY < innerHeight * .72 && !$('#top').classList.contains('open')); howPaint() }

// practice player
let P, raf, ac;
const beep = () => { try { ac ||= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 432; g.gain.setValueAtTime(.14, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + 1.6); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 1.6) } catch {} };
function paint() { const { p, i } = P, s = p.steps[i], el = $('#play'); if (!el) return;
  if (!s) { el.innerHTML = `<div class="stage">${pose('sit')}</div><div><h1>All done</h1><p class="lede">Have some water and take a minute before you get on with your day.</p><div class="row">${btn('join', 'Join a live session for free', 'pale')}<button class="btn line" data-act="again">Do it again</button>${btn('practice', 'More practices', 'line')}</div></div>`; return }
  el.innerHTML = `<div class="stage">${p.breath && i === 1 ? '<div class="orb"><i id="orb"></i></div>' : pose(s[3])}</div><div><p>${p.name}</p><div class="clock" id="clk"></div><div class="bar"><i id="bar"></i></div><h2 aria-live="polite" id="ttl" style="font-size:clamp(30px,3.4vw,50px)">${s[0]}</h2><p class="lede" style="min-height:3em">${s[2]}</p><div class="row"><button class="btn pale" data-act="toggle" id="tg">${P.on ? 'Pause' : i || P.left < s[1] * 1e3 ? 'Resume' : 'Start'}</button><button class="btn line" data-act="prev" ${i ? '' : 'disabled'}>Previous</button><button class="btn line" data-act="skip">${i < p.steps.length - 1 ? 'Next' : 'Finish'}</button></div><ol>${p.steps.map((x, k) => `<li class="${k === i ? 'on' : ''}"><span>${x[0]}</span><span>${x[1]} s</span></li>`).join('')}</ol></div>`; clk() }
function clk() { const s = P.p.steps[P.i]; if (!s || !$('#clk')) return; const n = Math.ceil(P.left / 1e3); $('#clk').textContent = `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; $('#bar').style.width = 100 - P.left / s[1] / 10 + '%'; if ($('#orb')) { const e = ((s[1] * 1e3 - P.left) / 1e3) % 10, up = e < 4, k = up ? e / 4 : 1 - (e - 4) / 6; $('#orb').style.transform = `scale(${.4 + .6 * (1 - Math.cos(Math.PI * k)) / 2})`; if (P.on) $('#ttl').textContent = up ? 'Breathe in' : 'Breathe out' } }
function step(d) { P.i += d; beep(); const s = P.p.steps[P.i]; if (s) P.left = s[1] * 1e3; else P.on = false; paint() }
function loop(t) { if (!P?.on || !$('#play')) { if (P) P.on = false; return } P.left -= Math.min(1500, t - P.last); P.last = t; P.left <= 0 ? step(1) : clk(); raf = requestAnimationFrame(loop) }

// pages visited in this tab, so Back always stays inside the site
const trail = []; let going = false;
const acts = {
  menu: () => { const o = $('#top').classList.toggle('open'), b = $('.burger'); b.textContent = o ? 'Close' : 'Menu'; b.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; onScroll() },
  back: () => { trail.pop(); const h = trail.at(-1) || { h: 'home', y: 0 }; going = h; location.hash = h.h },
  pause: b => { const v = $('#hv'); v.paused ? (v.play(), b.textContent = 'Pause film') : (v.pause(), b.textContent = 'Play film') },
  toggle: () => { P.on = !P.on; paint(); $('#tg').focus(); if (P.on) { if (P.left === P.p.steps[P.i][1] * 1e3) beep(); P.last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop) } },
  step: b => { const h = $('#how'); scrollTo({ top: h.offsetTop + (h.offsetHeight - innerHeight) * [.05, .5, .95][b.dataset.i], behavior: still ? 'auto' : 'smooth' }) },
  prev: () => step(-1), skip: () => step(1), again: () => { P = { ...P, i: 0, left: P.p.steps[0][1] * 1e3, on: false }; paint() }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) acts[b.dataset.act](b); if (e.target.closest('a[href^="#"]') && trail.length) trail.at(-1).y = scrollY });
document.addEventListener('input', e => { if (e.target.id === 'ph') J.phone = e.target.value; if (e.target.id === 'nm') J.name = e.target.value; });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#top').classList.contains('open')) acts.menu() });
document.addEventListener('submit', async e => { e.preventDefault(); const f = e.target, n = mobile(J.phone), name = (J.name || '').trim(), er = $('#err'), b = $('button', f); if (b.disabled) return;
  if (!name) { er.textContent = 'Enter your name.'; er.hidden = false; $('#nm').focus(); return }
  if (!n) { er.textContent = 'Enter a 10-digit Indian mobile number.'; er.hidden = false; $('#ph').focus(); return }
  // The tab has to open during the tap or browsers block it, so it opens first and goes to WhatsApp once the number is saved.
  // If saving fails, WhatsApp still opens, so the person can reach us either way.
  const wa = `https://wa.me/${WHATSAPP.number}?text=${encodeURIComponent(WHATSAPP.text)}`, w = window.open('', '_blank'); b.disabled = true;
  try { await fetch('/api/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, phone: n }), signal: AbortSignal.timeout(6000) }) } catch {}
  f.innerHTML = `<h2 tabindex="-1">Thank you</h2><p>Tap Send in WhatsApp to verify +91 ${n.slice(0, 5)} ${n.slice(5)}. Send it from this same number.</p><p>We’ll reply there with your class link.</p><a class="btn ${f.classList.contains('lite') ? '' : 'pale'}" href="${wa}" target="_blank" rel="noopener">Open WhatsApp</a>`; $('h2', f).focus({ preventScroll: true }); J.phone = J.name = '';
  if (w) { w.opener = null; w.location.href = wa } else location.href = wa });

const go = (top = true) => { const h = location.hash.slice(1) || 'home', i = h.indexOf('-'), k = i > 0 ? h.slice(0, i) : h, own = (o, x) => Object.hasOwn(o, x); if (P) P.on = false;
  const [t, html, after] = (own(pages, h) ? pages[h]() : own(detail, k) && i > 0 ? detail[k](h.slice(i + 1)) : null) || ['Page not found', `<section class="lead"><h1>We can’t find that page</h1><p>${btn('home', 'Go to the home page')}</p></section>`];
  let y = 0; if (going) { y = going.y || 0; going = false } else if (trail.at(-2)?.h === h) { trail.pop(); y = trail.at(-1).y || 0 } else if (trail.at(-1)?.h !== h) trail.push({ h, y: 0 }); if (!trail.length) trail.push({ h, y: 0 });
  document.title = `${t} | ${BRAND}`; $('#app').innerHTML = html; $('#foot').classList.toggle('bare', h === 'join'); hero = !!$('#app>.hero,#app>.cover:first-child'); $('#back').hidden = h === 'home'; if (top) scrollTo(0, y); after?.(); if ($('#top').classList.contains('open')) acts.menu();
  $$('#top nav a').forEach(a => a.getAttribute('href') === '#' + ({ article: 'journal', practice: 'practice', instructor: 'instructors' }[k] || h) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); onScroll(); if (top) $('#app').focus({ preventScroll: true }) };

$('#foot').innerHTML = `<div class="call">${img('room', '', 1)}<div><h2>Try one session with us</h2><p class="lede">It’s free. Leave your number and we’ll set a time that suits you.</p>${btn('join', 'Join for free', 'pale')}</div></div><div class="base"><a class="logo" href="#home">${BRAND}</a><p>Live online yoga for every age and level.</p><p class="cr">© ${new Date().getFullYear()} ${BRAND} · <a href="#privacy">Privacy</a></p></div>`;
$$('[data-brand]').forEach(e => e.textContent = BRAND);
addEventListener('hashchange', () => go()); addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);
const boot = d => { if (d?.J) J = d.J; go(false) };
window.claude?.hot?.snapshot?.(() => ({ J }));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
}
