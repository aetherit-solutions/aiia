// Panel controls. Each builder returns an element with a sync() that re-reads the state.
export const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k === 'class' ? (e.className = v) : k.startsWith('on') ? e.addEventListener(k.slice(2), v) : k in e && k !== 'list' ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...kids.filter((c) => c != null)); return e;
};
let uid = 0;

// get/set in the units shown to the person
export function slider({ label, unit = '', min, max, step, get, set, say, done }) {
  const id = 'c' + ++uid, lim = () => [typeof min === 'function' ? min() : min, typeof max === 'function' ? max() : max];
  const dec = step >= 1 ? 0 : step >= 0.1 ? 1 : 2;
  const r = h('input', { type: 'range', id, step }), n = h('input', { type: 'number', step, 'aria-label': `${label}, ${unit}` }), s = say ? h('div', { class: 'say' }) : null;
  const el = h('div', { class: 'row' }, h('label', { htmlFor: id }, label), h('div', { class: 'num' }, n, h('span', {}, unit)), r, s);
  const apply = (v) => { const [a, b] = lim(); if (!Number.isFinite(v)) return el.sync(); set(Math.min(b, Math.max(a, v))); el.sync(); };
  r.addEventListener('input', () => apply(+r.value)); n.addEventListener('change', () => apply(parseFloat(n.value))); if (done) r.addEventListener('change', done);
  el.sync = () => { const [a, b] = lim(), v = get(); r.min = n.min = a; r.max = n.max = b; r.value = v; if (document.activeElement !== n || +n.value !== v) n.value = (+v).toFixed(dec); r.style.setProperty('--at', `${(v - a) / (b - a) * 100}%`); if (s) { s.textContent = say(v); r.setAttribute('aria-valuetext', `${(+v).toFixed(dec)} ${unit}, ${s.textContent}`); } };
  return el;
}
export function segment({ label, options, get, set }) {
  const el = h('div', { class: 'seg', role: 'group', 'aria-label': label }, ...options.map(([v, t]) => h('button', { type: 'button', onclick: () => { set(v); el.sync(); }, 'data-v': v }, t)));
  el.sync = () => { for (const b of el.children) b.setAttribute('aria-pressed', String(b.dataset.v === String(get()))); };
  return el;
}
export function check({ label, get, set }) {
  const i = h('input', { type: 'checkbox', onchange: () => set(i.checked) }), el = h('label', { class: 'check' }, i, label);
  el.sync = () => { i.checked = get(); }; return el;
}
export function choose({ label, options, get, set }) {
  const s = h('select', { onchange: () => set(s.value) }, ...options.map(([v, t]) => h('option', { value: v }, t))), el = h('label', { class: 'field' }, label, s);
  el.sync = () => { s.value = get(); }; return el;
}
export function colour({ label, get, set }) {
  const i = h('input', { type: 'color', oninput: () => set(i.value) }), el = h('label', { class: 'colour' }, label, i);
  el.sync = () => { i.value = get(); }; return el;
}

// Plan of the room seen from above. Drag to place where the air comes from; further out is stronger.
const NS = 'http://www.w3.org/2000/svg';
const sv = (t, a, ...k) => { const e = document.createElementNS(NS, t); for (const q in a) e.setAttribute(q, a[q]); e.append(...k); return e; };
export function pad({ state, layout, onwind, vmax }) {
  const W = 312, H = 236, m = 20;
  const el = sv('svg', { id: 'pad', viewBox: `0 0 ${W} ${H}`, tabindex: 0, role: 'slider', 'aria-label': 'Where the air comes from, seen from above', 'aria-valuemin': 0, 'aria-valuemax': 360 });
  const wrapEl = document.createElement('div'); wrapEl.append(el);
  let geo = {};
  const rad = (v) => Math.sqrt(v / vmax);
  wrapEl.sync = () => {
    const s = state(), L = layout(), k = Math.min((W - 2 * m) / L.room.w, (H - 2 * m) / L.room.d), cx = W / 2, cy = H / 2, X = (x) => cx + x * k, Z = (z) => cy + z * k;
    const ox = X(0), oz = Z(L.railZ), R = 92; geo = { k, cx, cy, ox, oz, R };
    el.replaceChildren();
    const rw = L.room.w * k, rd = L.room.d * k;
    el.append(sv('defs', {}, sv('marker', { id: 'tip', viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto' }, sv('path', { d: 'M0 0L10 5L0 10z', fill: '#c93a26' }))));
    el.append(sv('rect', { x: cx - rw / 2, y: cy - rd / 2, width: rw, height: rd, fill: 'none', stroke: '#15181b', 'stroke-width': 2 }));
    el.append(sv('line', { x1: cx - rw / 2, x2: cx - rw / 2, y1: cy - rd * .36, y2: cy + rd * .36, stroke: '#fff', 'stroke-width': 3 }), sv('line', { x1: cx - rw / 2, x2: cx - rw / 2, y1: cy - rd * .36, y2: cy + rd * .36, stroke: '#8b979e', 'stroke-width': 1 }));
    const tx = (x, y, t, a = 'middle') => el.append(sv('text', { x, y, 'text-anchor': a }, t));
    tx(cx, cy - rd / 2 - 6, 'Back wall'); tx(cx, cy + rd / 2 + 14, 'Viewer side');
    const cloth = L.canopy ? sv('rect', { x: X(-L.span / 2), y: Z(L.railZ - L.height / 2), width: L.span * k, height: L.height * k, fill: '#c93a2622', stroke: '#c93a26', 'stroke-width': 1.5 }) : sv('line', { x1: X(-L.span / 2), x2: X(L.span / 2), y1: oz, y2: oz, stroke: '#c93a26', 'stroke-width': 5, 'stroke-linecap': 'round' });
    if (s.source === 'fan') {
      const fx = X(s.fan[0]), fz = Z(s.fan[1]), a = Math.atan2(ox - fx, oz - fz), l = Math.hypot(ox - fx, oz - fz) + 14, sp = .2;
      const pt = (d) => `${fx + Math.sin(a + d) * l} ${fz + Math.cos(a + d) * l}`;
      el.append(sv('path', { d: `M${fx} ${fz}L${pt(-sp)}L${pt(sp)}Z`, fill: '#15181b14' }), cloth);
      el.append(sv('line', { x1: fx, y1: fz, x2: fx + (ox - fx) * .8, y2: fz + (oz - fz) * .8, stroke: '#c93a26', 'stroke-width': 1.5 + s.speed * .35, 'marker-end': 'url(#tip)' }));
      el.append(sv('circle', { cx: fx, cy: fz, r: 10, fill: '#15181b', stroke: '#fff', 'stroke-width': 2 }), sv('path', { d: `M${fx - 5} ${fz}H${fx + 5}M${fx} ${fz - 5}V${fz + 5}`, stroke: '#fff', 'stroke-width': 2 }));
      el.setAttribute('aria-valuetext', `Fan ${Math.abs(s.fan[0]).toFixed(1)} m ${s.fan[0] < 0 ? 'left' : 'right'} and ${Math.abs(s.fan[1] - L.railZ).toFixed(1)} m ${s.fan[1] > L.railZ ? 'in front' : 'behind'}`);
    } else {
      for (const v of [0.5, 2, 6]) { el.append(sv('circle', { cx: ox, cy: oz, r: R * rad(v), fill: 'none', stroke: '#c3c9cc', 'stroke-dasharray': '2 3' })); tx(ox + R * rad(v) * .94 + 4, oz - R * rad(v) * .34, v, 'start'); }
      el.append(cloth);
      const a = s.dir * Math.PI / 180, r = R * rad(s.speed), hx = ox + Math.sin(a) * r, hz = oz + Math.cos(a) * r;
      if (r > 16) el.append(sv('line', { x1: hx, y1: hz, x2: ox + Math.sin(a) * 7, y2: oz + Math.cos(a) * 7, stroke: '#c93a26', 'stroke-width': 3, 'marker-end': 'url(#tip)' }));
      el.append(sv('circle', { cx: hx, cy: hz, r: 9, fill: '#c93a26', stroke: '#fff', 'stroke-width': 2 }));
      el.setAttribute('aria-valuetext', `Air from ${fromWord(s.dir)}, ${s.speed.toFixed(1)} metres per second`); el.setAttribute('aria-valuenow', Math.round(s.dir));
    }
  };
  const put = (e) => {
    const b = el.getBoundingClientRect(), x = (e.clientX - b.left) * W / b.width, y = (e.clientY - b.top) * H / b.height, s = state(), L = layout();
    if (s.source === 'fan') { const lx = L.room.w / 2 - .35, lz = L.room.d / 2 - .35; onwind({ fan: [Math.max(-lx, Math.min(lx, (x - geo.cx) / geo.k)), Math.max(-lz, Math.min(lz, (y - geo.cy) / geo.k))] }); }
    else { const dx = x - geo.ox, dy = y - geo.oz, r = Math.min(1, Math.hypot(dx, dy) / geo.R), v = Math.round(r * r * vmax * 10) / 10; onwind({ speed: v, ...(r > .06 ? { dir: Math.round((Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360) } : {}) }); }
  };
  el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); put(e); el.addEventListener('pointermove', put); });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => el.removeEventListener('pointermove', put));
  el.addEventListener('keydown', (e) => {
    const s = state(), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault();
    if (s.source === 'fan') onwind({ fan: [s.fan[0] + d[0] * .2, s.fan[1] + d[1] * .2] });
    else onwind(d[0] ? { dir: (s.dir + d[0] * 5 + 360) % 360 } : { speed: Math.max(0, Math.min(vmax, Math.round((s.speed - d[1] * .1) * 10) / 10)) });
  });
  return wrapEl;
}
export const fromWord = (d) => ['the front', 'the front right', 'the right', 'the back right', 'behind', 'the back left', 'the left', 'the front left'][Math.round(d / 45) % 8];
