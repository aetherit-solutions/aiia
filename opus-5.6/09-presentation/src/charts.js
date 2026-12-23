const NS = 'http://www.w3.org/2000/svg';
const el = (p, n, a = {}, txt) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; p.appendChild(e); return e; };
const yr = d => { const [y, m, q] = d.split('-').map(Number); return y + (m - 1) / 12 + (q - 1) / 365; };
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const when = y => M[Math.min(11, Math.floor((y % 1) * 12))] + ' ' + Math.floor(y);
const nice = m => m < 1 ? Math.round(m * 60) + ' s' : m < 60 ? (m < 10 ? m.toFixed(1) : Math.round(m)) + ' min' : (m / 60 < 10 ? (m / 60).toFixed(1) : Math.round(m / 60)) + ' h';
// METR Horizon v1.1 (first three from v1.0), minutes, 50% success
const D = [['GPT-2', '2019-02-14', .0538, .01, .142], ['GPT-3', '2020-05-28', .144, .0933, .221], ['GPT-3.5', '2022-03-15', .599, .255, 1.12], ['GPT-4', '2023-03-14', 3.99, 1.93, 8], ['GPT-4o', '2024-05-13', 6.99, 4, 12.9], ['Claude 3.5 Sonnet', '2024-06-20', 11.4, 5.49, 22.4], ['o1-preview', '2024-09-12', 20.3, 11.7, 33.4], ['o1', '2024-12-05', 38.8, 21.2, 65], ['Claude 3.7 Sonnet', '2025-02-24', 60.4, 33, 104], ['o3', '2025-04-16', 119.7, 74.6, 190.9], ['GPT-5', '2025-08-07', 203, 112.6, 405.6], ['Gemini 3 Pro', '2025-11-18', 224.3, 139.6, 379.2], ['Claude Opus 4.5', '2025-11-24', 293, 161.7, 623.7], ['GPT-5.2', '2025-12-11', 352.2, 198.1, 815.2], ['Claude Opus 4.6', '2026-02-05', 718.8, 316.7, 3633.8], ['Claude Mythos Preview', '2026-04-07', 1044.8, 508.9, 3304.3]];
const NAMED = { 'GPT-2': [16, 8], 'GPT-3': [16, 8], 'GPT-3.5': [16, 8], 'GPT-4': [16, 12], 'o1': [18, 10], 'GPT-5': [18, 14] };
const DAY = 30.4375;

export function horizon(root) {
  const W = 1130, H = 850, L = 150, Rr = 30, T = 20, B = 60; const s = el(root, 'svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'AI task length from 2019 to 2026 on a log scale, with an adjustable projection to 2031' });
  const x0 = 2019, x1 = 2031, y0 = Math.log10(.035), y1 = Math.log10(400000); const X = t => L + (t - x0) / (x1 - x0) * (W - L - Rr), Y = m => H - B - (Math.log10(m) - y0) / (y1 - y0) * (H - T - B);
  [[1 / 15, '4 seconds'], [1, '1 minute'], [60, '1 hour'], [480, '1 workday'], [2400, '1 work week'], [10000, '1 work month'], [120000, '1 work year']].forEach(([m, t]) => { el(s, 'line', { x1: L, x2: W - Rr, y1: Y(m), y2: Y(m), class: 'grid' }); el(s, 'text', { x: L - 16, y: Y(m) + 7, class: 'tick', 'text-anchor': 'end' }, t); });
  for (let y = 2019; y <= 2031; y += 2) el(s, 'text', { x: X(y), y: H - 18, class: 'tick', 'text-anchor': 'middle' }, y);
  const now = 2026.97; el(s, 'line', { x1: X(now), x2: X(now), y1: T, y2: H - B, class: 'now' }); el(s, 'text', { x: X(now) + 10, y: H - B - 12, class: 'tick' }, 'today');
  const pj = el(s, 'g', { class: 'proj' }); const fan = el(pj, 'path', { class: 'fan' }); const line = el(pj, 'path', { class: 'pline' }); const marks = [[2400, 'a week'], [10000, 'a month'], [120000, 'a year']].map(([m, t]) => ({ m, t, c: el(pj, 'circle', { r: 8, class: 'pdot' }), l: el(pj, 'text', { class: 'plab', 'text-anchor': 'end' }) }));
  const path = D.map((d, i) => (i ? 'L' : 'M') + X(yr(d[1])).toFixed(1) + ' ' + Y(d[2]).toFixed(1)).join(''); const pl = el(s, 'path', { d: path, class: 'data', pathLength: 1 });
  const tip = document.createElement('div'); tip.className = 'tip'; root.appendChild(tip); const show = (x, y, h) => { tip.innerHTML = h; tip.style.left = x / W * 100 + '%'; tip.style.top = y / H * 100 + '%'; tip.classList.add('on'); };
  const dot = (d, i, cls = '') => { const x = X(typeof d[1] === 'string' ? yr(d[1]) : d[1]), y = Y(d[2]); const g = el(s, 'g', { class: 'pt ' + cls, style: `--i:${i}` }); el(g, 'line', { x1: x, x2: x, y1: Y(d[3]), y2: Y(d[4]), class: 'ci' }); el(g, 'circle', { cx: x, cy: y, r: 8 }); el(g, 'circle', { cx: x, cy: y, r: 22, class: 'hit' }); const n = NAMED[d[0]]; if (n) el(g, 'text', { x: x + n[0], y: y + n[1], class: 'lab', 'text-anchor': n[2] || 'start' }, d[0]);
    g.addEventListener('pointerenter', () => show(x, y, `<b>${d[0]}</b><br>${nice(d[2])}<br><span>95% interval ${nice(d[3])} to ${nice(d[4])}</span>`)); g.addEventListener('pointerleave', () => tip.classList.remove('on')); return g; };
  D.forEach((d, i) => dot(d, i)); const last = ['Newer task suite, best model', yr('2026-11-20'), 27 * 60, 27 * 60, 27 * 60]; const lg = dot(last, D.length, 'open'); el(lg, 'text', { x: X(last[1]) - 18, y: Y(1620) - 14, class: 'lab', 'text-anchor': 'end' }, '27 h, Nov 2026');
  const api = { set(mo) {
    const at = (mo, t) => 1620 * 2 ** ((t - last[1]) * 12 / mo), inv = (mo, m) => last[1] + Math.log2(m / 1620) * mo / 12; const lim = 400000;
    const seg = mo => { const te = Math.min(x1, inv(mo, lim)); return [te, at(mo, te)]; };
    const [t, m] = seg(mo); line.setAttribute('d', `M${X(last[1])} ${Y(1620)}L${X(t)} ${Y(m)}`); const a = seg(2.1), b = seg(4.9); fan.setAttribute('d', `M${X(last[1])} ${Y(1620)}L${X(a[0])} ${Y(a[1])}L${X(b[0])} ${Y(b[1])}Z`);
    marks.forEach(k => { const tt = inv(mo, k.m); const v = tt < x1 - .05; k.c.style.display = k.l.style.display = v ? '' : 'none'; k.c.setAttribute('cx', X(tt)); k.c.setAttribute('cy', Y(k.m)); const right = X(tt) < W - 300; k.l.setAttribute('x', X(tt) + (right ? 20 : -20)); k.l.setAttribute('text-anchor', right ? 'start' : 'end'); k.l.setAttribute('y', Y(k.m) + (right ? 28 : -14)); k.l.textContent = `${k.t}: ${when(tt)}`; });
  }, year: mo => when(last[1] + Math.log2(120000 / 1620) * mo / 12) };
  api.set(3.6); return api;
}

// Software level S under r: each doubling of cumulative research effort gives r doublings of S, and S itself supplies the effort.
export function solve(r, t, d0 = .5) { const a = 1 - 1 / r, g = Math.LN2 / d0; if (Math.abs(a) < 1e-3) return Math.exp(g * t); const u = 1 - a * g * t; return u <= 0 ? Infinity : Math.pow(u, -1 / a); }
export const wall = (r, d0 = .5) => r > 1.001 ? 1 / ((1 - 1 / r) * Math.LN2 / d0) : Infinity;
export function knob(root) {
  const W = 1060, H = 790, L = 120, Rr = 24, T = 20, B = 62, XM = 6, YM = 6; const s = el(root, 'svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'AI software level over six years for a chosen r, log scale' });
  const X = t => L + t / XM * (W - L - Rr), Y = v => H - B - Math.min(Math.log10(v), YM + .3) / YM * (H - T - B);
  [[1, 'today'], [10, '10×'], [100, '100×'], [1e3, '1,000×'], [1e4, '10,000×'], [1e5, '100,000×'], [1e6, '1,000,000×']].forEach(([v, t]) => { el(s, 'line', { x1: L, x2: W - Rr, y1: Y(v), y2: Y(v), class: 'grid' }); el(s, 'text', { x: L - 14, y: Y(v) + 7, class: 'tick', 'text-anchor': 'end' }, t); });
  for (let i = 0; i <= 6; i++) el(s, 'text', { x: X(i), y: H - 20, class: 'tick', 'text-anchor': i === 6 ? 'end' : 'middle' }, i === 6 ? '6 years' : i);
  const wl = el(s, 'line', { class: 'wall', y1: T, y2: H - B }), wt = el(s, 'text', { class: 'lab', y: H - B - 18 });
  const ref = el(s, 'path', { class: 'ref' }); const mk = r => { let d = ''; for (let i = 0; i <= 400; i++) { const t = i / 400 * XM, v = solve(r, t); if (!isFinite(v) || v > 2e6) { const tw = Math.min(XM, wall(r)); d += `L${X(Math.min(tw, t))} ${Y(2e6)}`; break; } d += (i ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(v).toFixed(1); } return d; };
  ref.setAttribute('d', mk(1)); el(s, 'text', { x: X(5.02), y: Y(solve(1, 5)) + 38, class: 'tick' }, 'r = 1'); const main = el(s, 'path', { class: 'data solid' }), head = el(s, 'circle', { r: 11, class: 'head' });
  let cur = .7, goal = .7; const draw = r => { main.setAttribute('d', mk(r)); const w = wall(r); const on = w < XM; wl.style.opacity = wt.style.opacity = on ? 1 : 0; if (on) { wl.setAttribute('x1', X(w)); wl.setAttribute('x2', X(w)); const lf = X(w) > W - 280; wt.setAttribute('x', X(w) + (lf ? -14 : 14)); wt.setAttribute('text-anchor', lf ? 'end' : 'start'); wt.textContent = `vertical at month ${Math.round(w * 12)}`; } const aa = 1 - 1 / r, cap = r > 1.001 ? (1 - 2e6 ** -aa) / (aa * Math.LN2 * 2) : Infinity; const t = Math.min(cap, XM), v = Math.min(solve(r, t), 2e6); head.setAttribute('cx', X(t)); head.setAttribute('cy', Y(v)); };
  draw(cur); return { set(r) { goal = r; }, tick(dt) { if (Math.abs(goal - cur) > 1e-4) { cur += (goal - cur) * (1 - Math.exp(-dt * 6)); draw(cur); } return cur; } };
}
