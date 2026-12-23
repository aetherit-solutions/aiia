import './fonts.css';
import './style.css';
import { paper, isDark } from './gl/timeline.js';

const root = document.documentElement, $ = (s) => document.querySelector(s);
const q = new URLSearchParams(location.search);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const sections = [...document.querySelectorAll('.ch')], pins = sections.map((s) => s.querySelector('.pin'));
const LAST = sections.length - 1;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/* ---------- scroll -> chapter time ---------- */
let unit = 1;
const measure = () => { unit = sections[0].offsetHeight * 1.2; };          // 125vh * 1.2 = 150vh
const wanted = () => clamp(scrollY / unit, 0, LAST);
const goTo = (i, instant) => scrollTo({ top: i * unit, behavior: instant || reduce.matches ? 'instant' : 'smooth' });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const i = sections.findIndex((s) => '#' + s.id === a.hash); if (i < 0) return;
  e.preventDefault(); history.replaceState(null, '', a.hash);
  if (Math.abs(i - t) > 1.6) jump(i); else goTo(i);
  if (a.classList.contains('skip')) $('#project').focus({ preventScroll: true });
});

/* ---------- words ---------- */
function words(t) {
  const p = paper(t).map(Math.round), dark = isDark(t);
  root.style.setProperty('--paper', p.join(' '));
  root.classList.toggle('dark', dark);
  root.classList.toggle('athero', t < 0.36);
  pins.forEach((el, i) => {
    const d = i === LAST && t > LAST ? 0 : Math.abs(t - i), o = i ? 1 - ss(0.27, 0.42, d) : 1 - ss(0.14, 0.3, d);
    el.style.opacity = o.toFixed(3); el.firstElementChild.style.pointerEvents = o > 0.5 ? 'auto' : 'none';
  });
}

/* ---------- main loop ---------- */
let stage = null, t = 0, veil = 0, jumping = null, dirty = true;
const veilEl = $('#veil'), heightEl = $('#height'), heightTxt = heightEl.querySelector('b'), mk = { x: 0, y: 0, h: 0 };

/** Long hops cut through a short veil instead of racing the whole film. */
function jump(i) { jumping = { to: i, phase: 0 }; }

function overlay() {
  const show = ss(1.62, 1.75, t) * (1 - ss(2.5, 2.62, t));
  if (show > 0.01) { stage.mark(mk); heightEl.style.transform = `translate(${mk.x.toFixed(1)}px,calc(${mk.y.toFixed(1)}px - 50%))`; heightTxt.textContent = Math.round(mk.h) + ' m'; }
  heightEl.style.opacity = show;
}

let last = 0, slow = [], shown = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000 || 0.016), raw = now - last; last = now;
  const w = wanted();
  if (jumping) {
    jumping.phase += dt / 0.32;
    if (jumping.phase >= 1 && !jumping.done) { jumping.done = true; goTo(jumping.to, true); t = jumping.to; }
    veil = jumping.phase < 1 ? jumping.phase : 2 - jumping.phase;
    if (jumping.phase >= 2) { veil = 0; jumping = null; }
    veilEl.style.opacity = clamp(veil);
  } else if (reduce.matches) {
    // Reduced motion: no camera travel, the picture cuts from one chapter to the next.
    const n = Math.round(w); if (n !== t) { t = lead = n; dirty = true; }
  } else {
    // Two-stage smoothing: wheel notches turn into one even glide.
    lead += (w - lead) * (1 - Math.exp(-dt * 9)); t += (lead - t) * (1 - Math.exp(-dt * 7));
    if (Math.abs(w - t) < 1e-5) t = lead = w;
  }
  if (jumping?.done) lead = t;
  words(t);
  if (!stage || document.hidden) return;
  stage.still = reduce.matches;
  if (stage.still && !dirty && Math.abs(t - shown) < 1e-6) return;
  const intro = reduce.matches ? 1 : clamp((now - born) / 2200);
  stage.update(t, reduce.matches ? 0 : now / 1000);
  if (intro < 1 && t < 0.4) { stage.beam.position.y += Math.pow(1 - intro, 3) * 7 * (1 - t / 0.4); }
  stage.render(); overlay(); shown = t; dirty = false;
  // Watch the frame rate and shed work if the machine is struggling.
  if (raw < 400) slow.push(raw);
  if (slow.length > 50) { slow.sort((a, b) => a - b); if (slow[25] > 26) stage.stepDown(); slow = []; }
}
let lead = 0, born = 0;

/* ---------- contact form: the project name is stencilled onto the beam ---------- */
const form = $('#form'), project = $('#project'), email = $('#email');
let timer;
// On a phone the form covers the picture, so clear a view of the beam while the name is being typed.
project.addEventListener('focus', () => {
  if (!matchMedia('(max-width: 820px), (max-aspect-ratio: 1/1)').matches) return;
  root.classList.add('naming');
  const y = project.previousElementSibling.getBoundingClientRect().top - innerHeight * 0.43;
  scrollTo({ top: Math.max(LAST * unit, scrollY + y), behavior: reduce.matches ? 'instant' : 'smooth' });
});
project.addEventListener('blur', () => root.classList.remove('naming'));
project.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { stage?.next.userData.setText((project.value.trim() || 'Your project').toUpperCase()); dirty = true; }, 60); project.value.trim() && fail(project, ''); });
email.addEventListener('input', () => { if (email.hasAttribute('aria-invalid')) fail(email, check(email)); });
function fail(el, m) { $(`#${el.id}-e`).textContent = m; m ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'); return m; }
const check = (el) => el === email ? (/^\S+@\S+\.\S+$/.test(email.value.trim()) ? '' : 'Use a full address, like sam@studio.com.') : (project.value.trim() ? '' : 'Give the project a name. A working title is fine.');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const bad = [project, email].filter((el) => fail(el, check(el)));
  if (bad.length) { bad[0].focus(); $('#status').textContent = ''; return; }
  const body = `${$('#msg').value.trim()}\n\nReply to: ${email.value.trim()}`;
  location.href = `mailto:build@northbeam.example?subject=${encodeURIComponent('New project: ' + project.value.trim())}&body=${encodeURIComponent(body)}`;
  $('#status').textContent = 'Your email app should open with the message ready. It’s sent when you press send there.';
});

/* ---------- boot ---------- */
measure(); addEventListener('resize', () => { const k = t; measure(); stage?.resize(); dirty = true; if (Math.abs(wanted() - k) > 0.02 && !matchMedia('(pointer: coarse)').matches) { scrollTo({ top: k * unit, behavior: 'instant' }); lead = t = k; } });
pins.forEach((p, i) => p.style.setProperty('--still', `url("${new URL(`./stills/${i}.jpg`, document.baseURI)}")`));
const start = sections.findIndex((s) => '#' + s.id === location.hash);
if (start > 0) goTo(start, true);
t = lead = wanted(); words(t);

(async () => {
  try {
    if (q.has('nogl')) throw new Error('stills requested');
    const [{ Stage }] = await Promise.all([import('./gl/stage.js'),
      document.fonts.load('900 expanded 60px "Mona Sans Variable"', 'NORTHBEAM'), document.fonts.load('40px "Reenie Beanie"', 'a'), document.fonts.load('40px "Nothing You Could Do"', 'a')]);
    const s = new Stage($('#stage'), { tier: q.get('tier') });
    s.update(t, 0); await s.warm();
    $('#panels').textContent = s.tower.panels.toLocaleString('en');
    $('#stage').addEventListener('webglcontextlost', (e) => { e.preventDefault(); stage = null; root.classList.remove('live'); root.classList.add('nogl'); });
    stage = s; window.__stage = s;
    if (q.has('hold')) { window.__shot = (k, time = 3) => { t = k; words(k); s.update(k, time); s.render(); overlay(); }; root.classList.add('live'); window.__ready = true; return; }
    s.render(); born = performance.now(); root.classList.add('live');
  } catch (err) { console.warn('Showing stills instead of the 3D scene:', err.message); root.classList.add('nogl'); }
  requestAnimationFrame(frame);
})();
