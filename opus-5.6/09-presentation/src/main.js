import { SLIDES } from './slides.js';
import { G, init } from './gl.js';
import { sound } from './audio.js';
const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('calm');
const root = $('#slides'), body = document.body; let i = -1, st = 0, busy = 0, started = performance.now(); const N = SLIDES.length;
const thumbs = window.__THUMBS || [];

// ---- build
const split = h => { // words stay whole, letters animate
  const label = h.innerText.replace(/\s+/g, ' ').trim(); const walk = n => { [...n.childNodes].forEach(c => { if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { f.append(' '); return; } const s = document.createElement('span'); s.className = 'w'; s.setAttribute('aria-hidden', 'true'); [...w].forEach(ch => { const e = document.createElement('span'); e.className = 'c'; e.textContent = ch; s.append(e); }); f.append(s); }); c.replaceWith(f); } else if (c.nodeType === 1) walk(c); }); }; walk(h); h.setAttribute('aria-label', label); };
SLIDES.forEach((s, k) => {
  const e = document.createElement('section'); e.className = 'slide ' + (s.kind || ''); e.id = 's-' + s.id; e.innerHTML = s.html + (s.src ? `<footer class="src">${s.src}</footer>` : ''); e.setAttribute('aria-hidden', 'true'); e.inert = true; root.append(e); s.el = e; s.n = s.n || 1;
  $$('h1,h2', e).forEach(split); $$('.typed', e).forEach(p => { p.dataset.full = p.dataset.type; p.setAttribute('aria-label', p.dataset.type); });
  s.lab = (s.labels || []).map(l => { const d = document.createElement('div'); d.className = 'lbl ' + (l.cls || ''); d.innerHTML = `${l.t ? `<b>${l.t}</b>` : ''}${l.d ? `<span>${l.d}</span>` : ''}`; $('#labels').append(d); return { ...l, el: d, o: 0 }; });
  s.init?.(e);
});

// ---- choreography
const anim = (el, kf, o) => el.animate(kf, { fill: 'both', easing: 'cubic-bezier(.2,.8,.2,1)', ...o });
const vis = (n, s) => { const o = n.closest('[data-only]'), d = n.closest('[data-s]'); return (!o || +o.dataset.only === s) && (!d || +d.dataset.s <= s); };
function forge(h, delay = 0) { // letters arrive white-hot and narrow, then cool and widen
  if (calm) return; const cs = getComputedStyle(h), col = cs.color; const paper = body.classList.contains('light'); $$('.c', h).forEach((c, k) => { c.getAnimations().forEach(a => a.cancel()); const wd = getComputedStyle(c).fontStretch; anim(c, [{ opacity: 0, color: paper ? '#ff6a00' : '#fff', fontStretch: '50%', transform: 'translateY(.35em)', textShadow: paper ? 'none' : '0 0 .5em #ff7a20' }, { opacity: 1, color: paper ? '#c23c00' : '#ffd9a0', offset: .45, textShadow: paper ? 'none' : '0 0 .35em #ff5a10' }, { opacity: 1, color: col, fontStretch: wd, transform: 'none', textShadow: '0 0 0 transparent' }], { duration: 1150, delay: delay + k * 16 }); }); }
function rise(els, delay) { if (calm) return; els.forEach((e, k) => { e.getAnimations().forEach(a => a.id === 'rise' && a.cancel()); const a = anim(e, [{ opacity: 0, transform: 'translateY(1.1em)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: delay + k * 90, fill: 'backwards' }); a.id = 'rise'; }); }
let typers = []; function type(p, delay, cps) { typers.push({ p, t: -delay / 1000, cps, k: -1 }); p.textContent = ''; p.classList.add('typing'); }
function typeTick(dt) { typers = typers.filter(y => { y.t += dt; const full = y.p.dataset.full, k = Math.max(0, Math.min(full.length, Math.floor(y.t * y.cps))); if (k !== y.k) { y.k = k; y.p.innerHTML = full.slice(0, k) + `<i class="rest">${full.slice(k)}</i>`; } if (k >= full.length) { y.p.classList.remove('typing'); return false; } return true; }); }
const EXIT = {
  blast: e => { $$('.c,.lede,p,.k', e).forEach(c => { const r = c.getBoundingClientRect(), x = r.x + r.width / 2 - innerWidth * .67, y = r.y + r.height / 2 - innerHeight * .37, d = Math.hypot(x, y) + 60, f = 90000 / d * (innerWidth / 1600); anim(c, [{ transform: 'none', opacity: 1 }, { transform: `translate(${x / d * f * 4 + x}px,${y / d * f * 4 + y}px) rotate(${(Math.random() - .5) * 500}deg) scale(.3)`, opacity: 0 }], { duration: 850 + Math.random() * 350, easing: 'cubic-bezier(.1,.7,.3,1)' }); }); return 900; },
  burn: e => { anim(e, [{ '--burn': '0%', opacity: 1 }, { '--burn': '130%', opacity: .9 }], { duration: 850, easing: 'linear' }); return 850; },
  fall: e => { $$('.c', e).forEach(c => anim(c, [{ transform: 'none', opacity: 1 }, { transform: `translateY(${innerHeight * .7}px) rotate(${(Math.random() - .5) * 60}deg)`, opacity: 0 }], { duration: 600 + Math.random() * 300, easing: 'cubic-bezier(.6,0,1,.6)' })); fadeRest(e, 0, 40); return 650; },
  rise: e => { anim(e, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-28vh)', opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.6,0,1,.7)' }); return 520; },
  smear: e => { $$('h2', e).forEach(h => anim(h, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-60vw) scaleX(2.4)', opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.7,0,1,.6)' })); fadeRest(e, -60, 0); return 520; },
  suck: e => { const cx = innerWidth * .67, cy = innerHeight * .5; $$('.c,p,.stats>div,.odds,footer,blockquote,table', e).forEach(c => { const r = c.getBoundingClientRect(), x = cx - r.x - r.width / 2, y = cy - r.y - r.height / 2, d = Math.hypot(x, y); anim(c, [{ transform: 'none', opacity: 1 }, { transform: `translate(${x * .45 - y * .3}px,${y * .45 + x * .3}px) rotate(${50}deg) scale(.6,1.1)`, opacity: .9, offset: .6 }, { transform: `translate(${x}px,${y}px) rotate(160deg) scale(.02,.3)`, opacity: 0 }], { duration: 620 + d * .28, easing: 'cubic-bezier(.6,0,.9,.6)' }); }); return 860; },
  warp: e => { e.style.transformOrigin = '62% 50%'; anim(e, [{ transform: 'scale(1)', opacity: 1, filter: 'blur(0)' }, { transform: 'scale(3.2)', opacity: 0, filter: 'blur(8px)' }], { duration: 620, easing: 'cubic-bezier(.6,0,1,.6)' }); return 580; },
  white: e => { anim(e, [{ filter: 'brightness(1)', opacity: 1 }, { filter: 'brightness(4) blur(6px)', opacity: 0 }], { duration: 420 }); return 380; },
  fade: e => { anim(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'linear' }); return 330; },
};
function fadeRest(e, x, y) { $$('p,ol,ul,.chart,.stats,.ctl,.scale,footer,.facts,.strip,.squeeze,.brakes,.ledger', e).forEach(c => anim(c, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate(${x}px,${y}px)` }], { duration: 380, easing: 'ease-in' })); }
function reset(e) { e.getAnimations({ subtree: true }).forEach(a => { try { if (!(a instanceof CSSTransition)) a.cancel(); } catch { } }); }

function params(k, s) { const S = SLIDES[k]; const o = { ...S.g, ...(S.steps?.[s] || {}) }; return o; }
function applyStep(first) {
  const S = SLIDES[i]; S.el.dataset.step = st; $$('[data-only],[data-s]', S.el).forEach(n => { const v = n.dataset.only !== undefined ? +n.dataset.only === st : +n.dataset.s <= st; n.classList.toggle('off', !v); n.inert = !v; });
  S.step?.(st); const d = first ? 420 : 60;
  $$('h1,h2', S.el).filter(h => vis(h, st) && (first || h.matches('[data-only]') || h.closest('[data-only],[data-s]') || h.querySelector('[data-only]'))).forEach(h => forge(h, d));
  rise($$('p:not(.typed),.stats>div,.facts>div,.squeeze>div,.acts li,.brakes li,.ctl,.ledger,.chart,.strip,blockquote,.src,.scale,tr', S.el).filter(n => vis(n, st) && !n.closest('#bt') && (first || n.closest('[data-only],[data-s]')) && !(n.matches('p') && n.closest('.stats,.facts,.acts'))), d + 260);
  $$('.typed', S.el).forEach(p => { if (!vis(p, st)) return; if (calm) { p.textContent = p.dataset.full; return; } if (first && !p.closest('[data-s]')) type(p, 1300, 46); else if (+p.dataset.s === st) { typers.forEach(y => y.t = 1e4); type(p, 250, 30); } });
}
let pend = 0;
export function go(k, s = 0, o = {}) {
  k = Math.max(0, Math.min(N - 1, k)); const S = SLIDES[k]; s = Math.max(0, Math.min(S.n - 1, s)); if (k === i && s === st && !o.force) return;
  const snap = o.snap || calm; clearTimeout(pend); hud(k, s); try { history.replaceState(null, '', '#' + S.id + (s ? '.' + s : '')); } catch { }
  if (k === i) { st = s; if (G.ok) G.set({ ...params(k, s), kick: 0 }, false); applyStep(false); sound.hit('step'); notes(); return; }
  const P = SLIDES[i], fwd = k === i + 1; const prev = i; i = k; st = s; const kind = fwd && P ? P.out : 'fade';
  let wait = 0; SLIDES.forEach((q, j) => { if (j !== prev && q.el.classList.contains('live')) { q.el.classList.remove('live'); reset(q.el); } });
  if (P) { P.el.inert = true; P.el.setAttribute('aria-hidden', 'true'); if (snap) { P.el.classList.remove('live'); reset(P.el); } else { wait = (EXIT[kind] || EXIT.fade)(P.el); setTimeout(() => { if (SLIDES[i] !== P) { P.el.classList.remove('live'); reset(P.el); } }, wait + 60); } }
  typers = []; sound.hit(kind); sound.heat(S.g.warm ?? .2);
  const set = () => { if (G.ok) { G.fx.pinchT = 0; G.set(params(k, s), snap); if (!snap) { if (kind === 'blast') { G.shock(1.3); G.flash(.85); } if (kind === 'white') { G.fx.paper = 1; G.flash(1.6); } if (kind === 'suck') G.shock(.7); } } S.enter?.(); };
  if (G.ok && kind === 'suck' && !snap) G.fx.pinchT = 1;
  const show = () => { body.classList.toggle('light', !!S.g.paper); body.dataset.slide = S.id; S.el.classList.add('live'); S.el.inert = false; S.el.removeAttribute('aria-hidden'); applyStep(true); };
  if (snap || !P) { set(); show(); } else if (kind === 'suck' || kind === 'white') { pend = setTimeout(() => { set(); show(); }, wait * .8); } else { set(); pend = setTimeout(show, Math.max(wait * .75, S.g.paper || P.g.paper ? 950 : 0)); }
  $('#live').textContent = `Slide ${k + 1} of ${N}: ${S.name}`; notes(); auto.t = 0;
}
const next = () => st < SLIDES[i].n - 1 ? go(i, st + 1) : i < N - 1 && go(i + 1);
const back = () => st > 0 ? go(i, st - 1) : i > 0 && go(i - 1, SLIDES[i - 1].n - 1);

// ---- the fuse: progress bar that burns down
const fuse = $('#fuse'); fuse.innerHTML = '<div class="cord"></div><div class="ash"></div><div class="ember"></div>' + SLIDES.map((s, k) => `<button style="left:${k / (N - 1) * 100}%" aria-label="Go to slide ${k + 1}: ${s.name}"><span>${k + 1}. ${s.name}</span></button>`).join('');
$$('button', fuse).forEach((b, k) => b.onclick = e => { e.stopPropagation(); go(k); b.blur(); });
function hud(k, s) { const p = Math.min(1, (k + s / SLIDES[k].n) / (N - 1)); fuse.style.setProperty('--p', p * 100 + '%'); $$('button', fuse).forEach((b, j) => b.classList.toggle('cur', j === k)); }

// ---- overview, help, notes, presenter window
const ov = $('#overview'); ov.innerHTML = '<div class="grid">' + SLIDES.map((s, k) => `<button data-k="${k}">${thumbs[k] ? `<img alt="" src="${thumbs[k]}">` : '<i class="ph"></i>'}<span><b>${k + 1}</b>${s.name}</span></button>`).join('') + '</div>';
ov.onclick = e => { e.stopPropagation(); const b = e.target.closest('button'); toggle('overview', false); if (b) go(+b.dataset.k); };
function toggle(id, v) { const e = $('#' + id); v = v ?? !e.classList.contains('on'); ['overview', 'help'].forEach(x => { if (x !== id) { $('#' + x).classList.remove('on'); $('#' + x).inert = true; } }); e.classList.toggle('on', v); e.inert = !v; if (v && id === 'overview') { const b = $$('button', ov)[i]; b?.focus(); } if (id === 'notes') notes(); return v; }
let pw = null; function notes() { const S = SLIDES[i]; if (!S) return; $('#notes').textContent = S.notes; if (pw && !pw.closed) { const d = pw.document, nx = st < S.n - 1 ? `This slide, step ${st + 2} of ${S.n}` : SLIDES[i + 1]?.name || 'End'; d.getElementById('t').textContent = `${i + 1}/${N}  ${S.name}` + (S.n > 1 ? `, step ${st + 1} of ${S.n}` : ''); d.getElementById('n').textContent = S.notes; d.getElementById('x').textContent = 'Next: ' + nx; } }
function presenter() { pw = window.open('', 'deck-presenter', 'width=780,height=560'); if (!pw) { say('Your browser blocked the presenter window. Allow pop-ups for this file.'); return; } pw.document.body.innerHTML = '<style>body{background:#0c0907;color:#ffe8cf;font:22px/1.5 system-ui;margin:32px}#t{color:#ff9a4a;font-weight:700}#n{font-size:27px;margin:20px 0}#x{opacity:.7}#c{font-size:46px;font-variant-numeric:tabular-nums}</style><div id="t"></div><div id="n"></div><div id="x"></div><div id="c"></div>'; pw.document.title = 'Presenter notes'; pw.addEventListener('keydown', key); notes(); }
setInterval(() => { if (pw && !pw.closed) { const s = Math.floor((performance.now() - started) / 1000); const c = pw.document.getElementById('c'); if (c) c.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; } }, 500);
let tt; const say = m => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2200); };
const auto = { on: false, t: 0 };
const full = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => say('Full screen is not available here.'));
function key(e) {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key; const inRange = e.target?.type === 'range'; const ovOn = ov.classList.contains('on');
  if (ovOn && ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(k)) { const b = $$('button', ov); const c = b.indexOf(document.activeElement); const cols = getComputedStyle($('.grid', ov)).gridTemplateColumns.split(' ').length; const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[k]; b[Math.max(0, Math.min(N - 1, c + d))].focus(); e.preventDefault(); return; }
  if (ovOn && (k === 'Enter' || k === ' ')) return;
  if (e.target?.tagName === 'A' && k === 'Enter') return; if (e.target?.tagName === 'BUTTON' && (k === 'Enter' || k === ' ')) return;
  if (inRange && /^Arrow|Home|End|Page/.test(k)) return;
  const m = { ArrowRight: next, PageDown: next, ' ': next, Enter: next, ArrowLeft: back, PageUp: back, Backspace: back, Home: () => go(0), End: () => go(N - 1), ArrowUp: () => SLIDES[i].adj?.(1), ArrowDown: () => SLIDES[i].adj?.(-1), f: full, o: () => toggle('overview'), n: () => toggle('notes'), p: presenter, r: () => go(N - 1), '?': () => toggle('help'), h: () => toggle('help'), m: () => { sound.heat(SLIDES[i].g.warm ?? .2); say(sound.toggle() ? 'Sound on' : 'Sound off'); }, a: () => { auto.on = !auto.on; auto.t = 0; say(auto.on ? 'Autoplay on' : 'Autoplay off'); }, Escape: () => { toggle('help', false); toggle('overview', false); $('#notes').classList.remove('on'); } }[k.length === 1 ? k.toLowerCase() : k];
  if (m) { e.preventDefault(); m(); }
}
addEventListener('keydown', key);
$$('#bar button').forEach(b => b.onclick = e => { e.stopPropagation(); key({ key: b.dataset.k, preventDefault() { } }); b.blur(); });
$('#help').onclick = e => { e.stopPropagation(); toggle('help', false); };
$('#stage').addEventListener('click', e => { if (e.target.closest('input,label,a,button,table,.chart svg .pt')) return; if (getSelection()?.toString()) return; e.clientX < innerWidth * .18 ? back() : next(); });
$$('input[type=range]').forEach(r => r.addEventListener('pointerup', () => r.blur()));
let tx = null; addEventListener('touchstart', e => { tx = e.target.closest('input,table') ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true }); addEventListener('touchend', e => { if (!tx) return; const dx = e.changedTouches[0].clientX - tx[0], dy = e.changedTouches[0].clientY - tx[1]; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : back(); } tx = null; });
let cur; addEventListener('pointermove', e => { if (G.ptr) { G.ptr.x = e.clientX / innerWidth * 2 - 1; G.ptr.y = 1 - e.clientY / innerHeight * 2; G.ptr.last = G.t; } body.classList.add('awake'); clearTimeout(cur); cur = setTimeout(() => body.classList.remove('awake'), 2200); });
addEventListener('hashchange', () => { const [id, s] = location.hash.slice(1).split('.'); const k = SLIDES.findIndex(x => x.id === id); if (k >= 0) go(k, +s || 0); });

// ---- run
if (!init($('#gl'))) { G.ok = false; body.classList.add('nogl'); say('This browser has no WebGL 2, so you get the text and charts without the 3D.'); }
let last = 0; function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (raw <= 0 || raw > 5) return; const dt = Math.min(raw, .1); const S = SLIDES[i]; if (!S) return;
  S.frame?.(dt); typeTick(dt); sound.tick(dt); if (auto.on) { auto.t += dt; if (auto.t > (st < S.n - 1 || S.n > 1 ? 9 : 13)) { auto.t = 0; next(); } }
  if (G.ok) { G.frame(calm ? dt * .25 : dt); G.tune(raw * 1000); }
  SLIDES.forEach((q, k) => q.lab.forEach(l => { const on = k === i && (!l.s || l.s.includes(st)) && G.ok && S.el.classList.contains('live'); l.o += ((on ? 1 : 0) - l.o) * (1 - Math.exp(-dt * (on ? 1.6 : 9))); if (l.o < .01) { if (l.shown) { l.el.style.opacity = 0; l.shown = false; } return; } l.shown = true; const [x, y, z] = G.project(...l.p); l.el.style.opacity = z < 1 ? l.o : 0; l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }));
}
document.fonts.ready.then(() => { const [id, s] = location.hash.slice(1).split('.'); const k = Math.max(0, SLIDES.findIndex(x => x.id === id)); go(k, +s || 0, { snap: k > 0 }); body.classList.add('ready'); requestAnimationFrame(loop);
  if (G.ok) { const q = [...new Set(SLIDES.flatMap(s => [s.g.form, ...(s.steps || []).map(x => x.form)]).filter(Boolean))]; const idle = window.requestIdleCallback || (f => setTimeout(f, 60)); const w = () => { const f = q.shift(); if (f) { G.warm(f); idle(w); } }; setTimeout(() => idle(w), 1200); } });
window.__deck = { go, next, back, G, SLIDES, get i() { return i; }, get st() { return st; } };
