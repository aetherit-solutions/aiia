// The guest check: tap + to order. It adds itself up, and the order appears on the counter.
const rows = [...document.querySelectorAll('[data-item]')];
const total = document.getElementById('total');
const call = document.querySelector('.call'), ways = document.getElementById('ways'), mail = document.getElementById('mail');
const order = load();
const MAX = 9;
const counter = document.getElementById('counter');
counter.setAttribute('aria-hidden', 'true');   // the picture repeats what the menu says
counter.innerHTML = '<p class="hint">Stir it.<br>Tap for milk.</p><div class="spoon"></div>';
const money = cents => '$' + (cents / 100).toFixed(2);

document.querySelector('thead th').insertAdjacentHTML('afterend', '<th scope="col">How many</th>');
for (const row of rows) {
  const id = row.dataset.item, name = row.querySelector('th').textContent;
  order[id] = Math.min(9, Math.max(0, order[id] | 0));
  const cell = document.createElement('td');
  cell.className = 'qty';
  cell.innerHTML = `<div>
    <button type="button" class="less" aria-label="One less ${name}"><span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12"/></svg></span></button>
    <b class="n"></b>
    <button type="button" class="more" aria-label="Add ${name}"><span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12M8 2v12"/></svg></span></button></div>`;
  row.querySelector('th').after(cell);
  cell.querySelector('.less').onclick = () => { change(id, -1); if (!order[id]) cell.querySelector('.more').focus(); };
  cell.querySelector('.more').onclick = () => change(id, 1);
}

// The order survives a reload, but not the day.
function load() {
  try {
    const o = JSON.parse(localStorage.getItem('joes-order'));
    if (o && o.day === new Date().toDateString()) return o.items || {};
  } catch {}
  return {};
}
function save() {
  try { localStorage.setItem('joes-order', JSON.stringify({ day: new Date().toDateString(), items: order })); } catch {}
}
document.getElementById('clear').onclick = () => {
  for (const id in order) order[id] = 0;
  show(); save(); say('Order cleared.');
  document.querySelector('.more').focus();
};

function change(id, by) {
  order[id] = Math.min(MAX, Math.max(0, order[id] + by));
  show(); save();
  const name = document.querySelector(`[data-item=${id}] th`).textContent;
  say(`${name}: ${order[id]}. Total ${money(sum())}.`);
}
function say(text) { document.getElementById('say').textContent = text; }
function sum() { return rows.reduce((a, r) => a + order[r.dataset.item] * r.dataset.cents, 0); }

function show() {
  const cents = sum();
  const lines = [];
  for (const row of rows) {
    const n = order[row.dataset.item];
    if (n) lines.push(`${n} x ${row.querySelector('th').textContent}`);
    row.classList.toggle('empty', !n);
    row.querySelector('.more').setAttribute('aria-disabled', n >= MAX);
    row.querySelector('.n').textContent = n || '';
  }
  total.hidden = false;
  call.textContent = cents ? 'Call it in: 555-0142' : 'Call 555-0142';
  ways.hidden = !cents;
  counter.querySelector('.hint').hidden = !!cents;
  mail.href = 'mailto:joe@example.com?subject=' + encodeURIComponent('Order: ' + lines.join(', ')) + '&body=' +
    encodeURIComponent(`Hi Joe,\r\n\r\nCould you get this ready for me?\r\n\r\n${lines.join('\r\n')}\r\nTotal ${money(cents)}\r\n\r\nMy name:\r\nI'll be there at:\r\n`);
  total.innerHTML = cents ? `Total <b>${money(cents)}</b>` : shop.open ? 'Tap + to start an order.' : 'Closed now. Open again at 7am.';
  setCounter();
}

// ---- The counter ----------------------------------------------------------
let settled = false;     // nothing animates on arrival
let things = [];          // { id, el, x, y }

function setCounter() {
  const wanted = Object.values(order).some(Boolean) ? { ...order } : { house: 1 };   // an empty order shows the house coffee
  const kept = [];
  for (const t of things) wanted[t.id]-- > 0 ? kept.push(t) : leave(t);
  things = kept;
  for (const id in wanted) while (wanted[id]-- > 0) {
    const el = document.createElement('div');
    el.className = settled ? 'thing new' : 'thing';
    el.innerHTML = `<div class="drop"><svg viewBox="-200 -200 400 400" aria-hidden="true">${THINGS[id].draw()}</svg>${THINGS[id].banner ? banner(THINGS[id].r) : ''}</div>`;
    const t = { id, el }, pour = THINGS[id].pour;
    if (pour) fillCup(t, ...pour);
    counter.append(el);
    things.push(t);
  }
  arrange();
  settled = true;
}

// ---- The spoon: rests beside the house coffee, and dips into whichever cup you stir.
const spoon = counter.querySelector('.spoon');
spoon.innerHTML = SPOON;
let lean = 28, spoonX = 0;
function stir(e, t) {
  const b = counter.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
  if (spoon.classList.contains('in')) lean += (28 + Math.max(-26, Math.min(26, (x - spoonX) * 2.5)) - lean) * .18;
  spoonX = x;
  spoon.classList.add('in');
  spoon.style.transform = `translate(${x}px, ${y}px) rotate(${lean.toFixed(1)}deg) scale(${t.s * .95})`;
}
function restSpoon() {
  const s = things[0]?.s || 1, H = counter.clientHeight;
  spoon.classList.remove('in');
  spoon.classList.toggle('away', things.length > 1 || total.textContent.startsWith('Total') || counter.clientWidth < H * 1.35);
  spoon.style.transform = `translate(${(52 * s).toFixed()}px, ${(H * .74).toFixed()}px) rotate(-7deg) scale(${s * .95})`;
}

// Taken back: it slides off the end of the counter.
function leave(t) {
  Liquid.all.delete(t.liquid);
  if (calm.matches) return t.el.remove();
  t.el.classList.remove('new'); t.el.classList.add('gone');
  t.el.style.transform = `translate(-60vw, ${(t.y * counter.clientHeight).toFixed()}px) scale(${t.s})`;
  setTimeout(() => t.el.remove(), 600);
}

// Pour a stirrable liquid; stirring also turns the saucer's banner.
function fillCup(t, r, tone, art) {
  if (tone === 'milky') { art = LATTE_ART.find(a => !things.some(o => o.art === a)) || LATTE_ART[things.length % 3]; t.art = art; }   // a new picture each time
  const l = t.liquid = new Liquid(TONES[tone], FILLS[art]);
  l.canvas.addEventListener('pointermove', e => stir(e, t));
  for (const n of ['pointerleave', 'pointercancel']) l.canvas.addEventListener(n, restSpoon);
  l.canvas.addEventListener('click', () => counter.querySelector('.hint').classList.add('done'));
  l.canvas.style.width = l.canvas.style.height = r / 2 + '%';
  t.el.firstChild.append(l.canvas);
  t.el.firstChild.insertAdjacentHTML('beforeend', over(r));
  Liquid.all.add(l);
  const ring = t.el.querySelector('.ring');
  let angle = 0;
  if (ring) l.onturn = spin => { ring.style.transform = `rotate(${angle += spin}deg)`; };
  if (!calm.matches && tone === 'black') l.swirl(.9);
}

// Slide everything together without overlapping, as large as the counter allows.
function arrange() {
  const W = counter.clientWidth, H = counter.clientHeight, gap = 16;
  if (!W || !H) return;                                                   // hidden, as on paper
  const list = things.map(t => ({ t, r: THINGS[t.id].r + gap }));
  const area = list.reduce((a, c) => a + c.r * c.r * 4, 0);
  const biggest = Math.max(...list.map(c => c.r));
  const top = Math.min(1.5, W / 2 / biggest, H / 2 / biggest);
  let s = Math.min(top, 1.12 * Math.sqrt(W * H / area)), best = null;
  const keep = () => { best = { s, at: list.map(c => [c.x, c.y]) }; };
  for (let tries = 0; tries < 30; tries++, s *= .95) if (settle(list, W, H, s)) { keep(); break; }
  for (let tries = 0; best && tries < 8 && s < top; tries++) {            // then see how much it can grow
    s = Math.min(top, best.s * 1.04);
    if (settle(list, W, H, s, best.at)) keep(); else break;
  }
  if (!best) keep();
  list.forEach((c, i) => {
    const [x, y] = best.at[i], t = c.t, size = 400 * best.s;
    if (t.liquid && !calm.matches) {                                      // moving a full cup makes it slosh
      const dx = t.x === undefined ? .7 : (x - t.x * W) / size, dy = t.x === undefined ? .9 : (y - t.y * H) / size;
      if (Math.hypot(dx, dy) > .04 && (t.x === undefined || list.length < 7)) t.liquid.push(.5, .5, dx * (t.art ? .25 : 1.1), dy * (t.art ? .25 : 1.1));   // gently, to spare the latte art
    }
    t.x = x / W; t.y = y / H; t.s = best.s.toFixed(4);
    t.liquid?.size(THINGS[t.id].pour[0] * 2 * best.s * Math.min(2, devicePixelRatio));
    t.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${t.s})`;
  });
  if (!spoon.classList.contains('in') || !counter.querySelector('.liquid:hover')) restSpoon();
}

function settle(list, W, H, s, from) {
  list.forEach((c, i) => {
    if (from) return [c.x, c.y] = from[i];
    c.x = (c.t.x ?? .62 + .3 * Math.cos(i * 2.4)) * W;
    c.y = (c.t.y ?? .5 + .4 * Math.sin(i * 2.4)) * H;
  });
  let worst = 0;
  for (let k = 0; k < 500; k++) {
    const pull = k < 380 ? .02 : 0;
    for (const c of list) { c.x += (W / 2 - c.x) * pull * H / W; c.y += (H / 2 - c.y) * pull; }
    worst = 0;
    for (let i = 0; i < list.length; i++) for (let j = 0; j < i; j++) {
      const a = list[i], b = list[j], min = (a.r + b.r) * s;
      let dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
      if (d >= min) continue;
      if (d < .01) { dx = 1; dy = .3; d = 1; }
      const push = (min - d) / 2 / d;
      worst = Math.max(worst, (min - d) / min);
      a.x += dx * push; a.y += dy * push; b.x -= dx * push; b.y -= dy * push;
    }
    for (const c of list) {
      const m = c.r * s;
      c.x = Math.min(W - m, Math.max(m, c.x)); c.y = Math.min(H - m, Math.max(m, c.y));
    }
  }
  return worst < .02;
}

document.addEventListener('shophours', show);
new ResizeObserver(arrange).observe(counter);
show();
