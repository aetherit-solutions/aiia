// Checks the solver against textbook results. Run: npm test
import { Cloth, K, STEP } from '../src/cloth.js';

let bad = 0;
const check = (name, got, want, tol, unit = '') => {
  const ok = Math.abs(got - want) <= tol; if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${got.toFixed(3)}${unit} (expected ${want.toFixed(3)} +/- ${tol})`);
};
const room = { w: 60, d: 60, h: 30 };
const still = (c, o = {}) => { c.wind.setTarget({ speed: 0, gust: 0, tilt: 0, dir: 0, ...o }); c.wind.snap(); };

{ // hanging still
  const c = new Cloth({ width: 3, height: 3.4, gsm: 200, topY: 4 }); still(c); c.advance(6); let pull = 0; for (let i = 0; i < 20; i++) { c.advance(1 / 60); pull += c.stats().pull / 20; }
  const s = c.stats();
  check('weight of 3 x 3.4 m at 200 g/m2', s.kg, 2.04, 0.001, ' kg');
  check('pull on rail equals weight', pull, 2.04 * 9.81, 0.3, ' N');
  check('bottom edge height (stretch under own weight)', s.box[2], 0.6, 0.035, ' m');
  check('hangs flat, no sideways drift', Math.max(Math.abs(s.box[4]), Math.abs(s.box[5])), 0, 0.01, ' m');
}
{ // free swing of a hanging sheet, no air: w1 = 1.2024 sqrt(g/L)
  const L = 2.5, c = new Cloth({ width: 1.5, height: L, nodes: 1200, topY: 5, air: false, friction: 0, room });
  const nx = c.nx;
  for (let i = 0; i < c.n; i++) { const t = ((i / nx) | 0) / (c.ny - 1); K.Z[i] += 0.12 * t * t; }
  const cr = []; let last = 1; const k = (c.ny - 1) * nx + 10;
  for (let s = 0; s < 14 / STEP; s++) { c.batch(1); const z = K.Z[k]; if (z * last < 0) cr.push(s * STEP); last = z || last; }
  const T = 2 * (cr.at(-1) - cr[0]) / (cr.length - 1);
  check('swing period of a 2.5 m drop', T, 2 * Math.PI / (1.2024 * Math.sqrt(9.81 / L)), 0.12, ' s');
}
for (const [V, g] of [[1, 150], [2, 150], [2, 400], [4, 400]]) { // steady even wind: tan(angle) = 0.5 rho Cn V^2 / (w g)
  const c = new Cloth({ width: 2, height: 2.5, gsm: g, nodes: 1200, topY: 5, room, porosity: 0, collide: false });
  still(c, { speed: V, dir: 0 });
  c.wind.at = function (x, y, z, o) { o[0] = 0; o[1] = 0; o[2] = -this.U; return o; };
  c.advance(20); let ang = 0;
  for (let i = 0; i < 50; i++) { c.advance(0.2); const s = c.stats(); ang += Math.atan2(-s.box[4], 5 - s.box[2]) * 180 / Math.PI / 50; }
  check(`lean at ${V} m/s, ${g} g/m2`, ang, Math.atan(0.5 * 1.2 * 1.2 * V * V / (g / 1000 * 9.81)) * 180 / Math.PI, 2.5, ' deg');
}
{ // Peirce cantilever: a strip overhanging by twice its bending length droops to 41.5 deg
  const c0 = 0.12, c = new Cloth({ width: 0.64, height: 0.64, nodes: 400, gsm: 300, bend: c0, topY: 5, room, collide: false, mode: 'rail' });
  still(c);
  const over = 2 * c0, dv = c.dv, keep = Math.round((0.64 - over) / dv + 0.5);
  for (let j = 0; j < c.ny; j++) for (let i = 0; i < c.nx; i++) {
    const a = j * c.nx + i; K.Y[a] = 5; K.Z[a] = -j * dv; K.T0[a] = K.T1[a] = -1;
    if (j <= keep) { if (j) K.PIN[K.NPIN[0]++] = a; K.W[a] = 0; K.TX[a] = K.X[a]; K.TY[a] = 5; K.TZ[a] = -j * dv; }
  }
  c.advance(20);
  const e = c.n - 1 - (c.nx >> 1), z0 = -(keep - 0.5) * dv;
  check('stiffness: droop of a standard bending-length strip', Math.atan2(5 - K.Y[e], z0 - K.Z[e]) * 180 / Math.PI, 41.5, 3.5, ' deg');
}
{ // result does not depend on mesh detail
  const run = (nodes) => { const c = new Cloth({ width: 2, height: 2.5, nodes, mode: 'hooks', hooks: 3, fullness: 1.15, topY: 4 }); still(c); c.advance(10); return c.stats(); };
  const a = run(1200), b = run(5000);
  check('3 clips: lowest point, coarse vs fine mesh', a.box[2], b.box[2], 0.05, ' m');
  check('3 clips: heaviest clip, coarse vs fine mesh', a.hook, b.hook, 0.8, ' N');
  check('3 clips: total equals weight', b.pull, b.kg * 9.81, 0.3, ' N');
}
{ // stability across extremes
  for (const o of [{ gsm: 25, porosity: .35, bend: .035 }, { gsm: 600, bend: .06 }, { fullness: 2.2, width: 5 }, { mode: 'hooks', hooks: 2 }, { mode: 'canopy', hooks: 2, fullness: 1.1 }, { mode: 'canopy', hooks: 4, fullness: 1.3 }, { tie: true }, { width: 8, height: 4.4, topY: 4.4, hem: 500 }, { height: 5, topY: 3 }]) {
    const c = new Cloth({ ...o }); c.wind.setTarget({ speed: 6, gust: 1, dir: 30 }); c.wind.snap();
    let peak = 0, over = 0, all = 0, fine = true, pull = 0; // worst moment in 6 s at the strongest wind the page offers
    for (let f = 0; f < 60; f++) {
      c.advance(.1); const s = c.stats(); fine &&= s.box.every(Number.isFinite); pull = Math.max(pull, s.pull);
      for (let j = 0; j < c.ny; j++) for (let i = 0; i < c.nx - 1; i++) { const a = j * c.nx + i, e = Math.hypot(K.X[a + 1] - K.X[a], K.Y[a + 1] - K.Y[a], K.Z[a + 1] - K.Z[a]) / c.du - 1; all++; if (e > .1) over++; if (e > peak) peak = e; }
    }
    const share = over / all * 100, ok = fine && share < 1; if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} 6 m/s full gusts ${JSON.stringify(o)}: ${share.toFixed(2)}% of cloth stretched over 10%, worst spot ${(peak * 100).toFixed(0)}%, peak pull ${pull.toFixed(0)} N`);
  }
}
for (const nodes of [4000, 8000, 16000]) {
  const c = new Cloth({ nodes, fullness: 1.5, width: 4.5 }); c.wind.setTarget({ speed: 2, gust: .5 }); c.advance(1);
  const t = performance.now(); c.advance(3); console.log(`speed: ${(3000 / (performance.now() - t)).toFixed(1)}x real time at ${c.n} nodes, gathered`);
}
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
