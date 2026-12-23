import { Cloth } from './cloth.js';
import { solve } from './lighting.js';

let cloth = null;
onmessage = ({ data: m }) => {
  if (m.type === 'light') { const s = solve(m.job); postMessage({ type: 'light', id: m.id, sol: s }); return; }
  if (m.type === 'init') { cloth = new Cloth(m.p); cloth.wind.setTarget(m.wind); cloth.wind.snap(); return; }
  if (!cloth) return;
  if (m.type === 'set') cloth.set(m.p);
  else if (m.type === 'wind') cloth.wind.setTarget(m.wind);
  else if (m.type === 'gust') cloth.wind.gustNow();
  else if (m.type === 'reset') cloth.reset();
  else if (m.type === 'grab') cloth.setGrab(m.u, m.v, m.to);
  else if (m.type === 'step') {
    const t0 = performance.now();
    cloth.advance(m.dt);
    const t1 = performance.now();
    const n = cloth.n, s = m.refine || (n > 11000 ? 1 : 2), out = cloth.surface(s), w = cloth.wind;
    const r = { type: 'frame', ...out, nx: cloth.nx, ny: cloth.ny, stats: cloth.stats(), dt: m.dt, cost: t1 - t0,
      wind: { t: w.t, U: w.U, d: w.d.slice(), adv: w.adv.slice(), push: w.push.slice(), fanPos: w.fanPos.slice(), target: { ...w.target } } };
    postMessage(r, [out.pos.buffer, out.nor.buffer, out.fold.buffer]);
  }
};
