// Particle formations. Each returns Float32Array(N*4): x,y,z,heat (heat < -0.5 hides the particle).
import cities from './cities.json';
let seed = 7; const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const G = () => { let u = 0; for (let i = 0; i < 4; i++) u += R(); return (u - 2) * 0.866; };
const TAU = Math.PI * 2;
const sph = r => { const z = R() * 2 - 1, a = R() * TAU, q = Math.sqrt(1 - z * z); return [Math.cos(a) * q * r, z * r, Math.sin(a) * q * r]; };
const dust = (a = 12, b = 42, h = .05) => { const p = sph(a + (b - a) * R()); return [...p, h + R() * .08]; };
let perm = null;
const make = (N, fn) => {
  if (!perm || perm.length !== N) { perm = new Uint32Array(N); for (let i = 0; i < N; i++) perm[i] = i; for (let i = N - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = perm[i]; perm[i] = perm[j]; perm[j] = t; } }
  const o = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const q = fn(i, i / N), k = perm[i] * 4; o[k] = q[0]; o[k + 1] = q[1]; o[k + 2] = q[2]; o[k + 3] = q[3]; } return o;
};
export const GEN = 12000;
const GAP = .194;
export const genPos = i => { // Archimedean coil, equal spacing per generation, newest dot at the front
  const at = n => { const r = Math.sqrt(n * GAP * GAP / Math.PI), a = TAU * r / GAP; return [r, a]; };
  const [r, a] = at(i), [, end] = at(GEN); const q = a - end + Math.PI * .5;
  return [Math.cos(q) * r, 0, Math.sin(q) * r];
};
export const RUNS = [
  ['AlexNet', 2012.75, 4.7e17], ['VGG16', 2014.68, 1.23e19], ['GNMT', 2016.74, 6.62e21], ['GPT-3', 2020.41, 3.14e23],
  ['GPT-4', 2023.2, 2.1e25], ['Grok 4', 2025.52, 5e26], ['GPT-6 Astra', 2026.67, 9.4e26]];
export const barX = y => (y - 2019.8) * 1.9;
export const barH = (f, lin) => lin ? Math.max(f / 9.4e26 * 46, .03) : (Math.log10(f) - 16.6) * 1.02;
export const F = {
  core: N => make(N, (i, u) => { if (u < .93) { const r = u < .55 ? 3.7 + G() * .12 : 3.7 * Math.pow(R(), .5); const p = sph(r); return [...p, u < .55 ? .16 + R() * .24 : .3 + .5 * (1 - r / 3.7) + R() * .12]; } return dust(); }),
  coil: N => make(N, (i, u) => {
    if (u > .96) return dust(14, 44, .02);
    const g = i % GEN, p = genPos(g), ago = GEN - g; let h = .13 + .06 * R();
    if (ago <= 480) h = .42; if (ago <= 200) h = .6; if (ago <= 10) h = 1.0; if (ago <= 3) h = 1.45;
    const s = ago <= 10 ? .02 : .028; return [p[0] + G() * s, p[1] + G() * s, p[2] + G() * s, h];
  }),
  machine: N => make(N, (i, u) => {
    const l = Math.floor(Math.pow(R(), 1.35) * 13), s = 4.4 * Math.pow(.77, l); const e = Math.floor(R() * 12), t = R() * 2 - 1;
    const a = e & 1 ? 1 : -1, b = e & 2 ? 1 : -1, ax = Math.floor(e / 4); const p = ax === 0 ? [t, a, b] : ax === 1 ? [a, t, b] : [a, b, t];
    if (R() < .25) { const f = Math.floor(R() * 3); const q = [Math.round((R() * 2 - 1) * 5) / 5, Math.round((R() * 2 - 1) * 26) / 26, 0]; const z = [q[0], q[1], a]; return [z[(f) % 3] * s, z[(f + 1) % 3] * s, z[(f + 2) % 3] * s, .16]; }
    return [p[0] * s, p[1] * s, p[2] * s, .34 + R() * .1];
  }),
  bars: lin => N => make(N, (i, u) => {
    if (u < .5) { const k = Math.floor(R() * RUNS.length), [, y, f] = RUNS[k], H = barH(f, lin); const e = R(), w = .5; const a = R() < .5 ? -w : w, b = R() < .5 ? -w : w; const t = Math.pow(R(), .7) * H;
      return R() < .6 ? [barX(y) + a, t, b, .25 + .8 * t / (lin ? 46 : 11)] : [barX(y) + (R() - .5), H, (R() - .5), .8]; }
    if (u < .9) return [Math.round((R() * 2 - 1) * 22) * 1.2 + G() * .02, -.02, (R() * 2 - 1) * 24, .07];
    return [(R() * 2 - 1) * 26, R() * 30, (R() * 2 - 1) * 20 - 6, .1 + R() * .15];
  }),
  hill: N => make(N, () => { const x = (R() * 2 - 1) * 26, z = -R() * 30; const e = Math.exp((x - 8) * .19); return [Math.round(x * 3) / 3, e * (1 + z * .012) - 7.5, Math.round(z * 2) / 2, .04 + Math.min(e * .035, .35)]; }),
  spiral: N => make(N, (i, u) => u < .93 ? [R(), G() * .32, G() * .32, .16 + .85 * 0 + R() * .2] : dust(14, 40, 0)),
  bulb: N => make(N, (i, u) => {
    const prof = t => { // t 0..1 bottom to top of glass
      const y = -2.6 + t * 6.3; const cy = 1.15, rr = 2.55; let r; if (y > -.35) r = Math.sqrt(Math.max(rr * rr - (y - cy) ** 2, 0)); else { const k = (y + 2.6) / 2.25; r = .95 + (2.07 - .95) * k * k * (3 - 2 * k); } return [r, y]; };
    if (u < .5) { const [r, y] = prof(Math.pow(R(), .85)), a = R() * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r, .14 + R() * .13]; }
    if (u < .68) { const t = R() * 2 - 1, a = t * 60; const x = t * 1.05; return [x, 1.35 + .35 * Math.cos(t * 2.4) + Math.sin(a) * .11, Math.cos(a) * .11 + G() * .02, 1.0 + R() * .3]; }
    if (u < .72) { const s = R() < .5 ? -1 : 1, t = R(); return [s * (.3 + .75 * t), -2.4 + 3.6 * t, G() * .02, .3]; }
    if (u < .86) { const t = R(), a = R() * TAU, r = .98 - .28 * Math.max(0, t - .75) * 4; return [Math.cos(a) * r * (1 + .05 * Math.sin(t * 40 + a)), -2.65 - t * 1.7, Math.sin(a) * r * (1 + .05 * Math.sin(t * 40 + a)), .22 + .2 * Math.max(0, Math.sin(t * 40 + a))]; }
    if (u < .94) { const p = sph(2.2 * Math.cbrt(R())); return [p[0], p[1] + 1.2, p[2], .3 + R() * .3]; }
    return dust(9, 34, .03);
  }),
  aisle: N => make(N, (i, u) => { const s = R() < .5 ? -1 : 1; if (u < .5) return [s * (1.2 + R() * .8), R() < .5 ? 5.6 + G() * .05 : .06, R() * 90 - 70, .4 + R() * .25]; return [(R() * 2 - 1) * 2.6, .2 + R() * 5.2, R() * 90 - 70, .3 + R() * .5]; }),
  tunnel: N => make(N, (i, u) => { const ring = Math.floor(R() * 100), a = R() * TAU; const big = ring % 10 === 0; const r = (big ? 6.2 : 7.4) + G() * (big ? .04 : .1) + (u > .85 ? R() * 9 : 0); return [Math.cos(a) * r, Math.sin(a) * r, ring * .9 - 70 + G() * .05, big ? .85 : .22 + R() * .16]; }),
  helix: N => make(N, (i, u) => {
    if (u > .93) return dust(9, 36, .03);
    const y = (R() * 2 - 1) * 15; const a = y * .62; const g = () => G() * .13;
    if (u < .62) { const s = u < .31 ? 0 : Math.PI * .82; const c = R() * TAU, rr = .22 * Math.sqrt(R()) + .06; return [Math.cos(a + s) * 2.7 + Math.cos(c) * rr, y + Math.sin(c) * rr, Math.sin(a + s) * 2.7 + g(), u < .31 ? .42 + R() * .18 : .84 + R() * .3]; }
    const yy = Math.round(y * 2.1) / 2.1, aa = yy * .62, t = R(); const x0 = Math.cos(aa) * 2.7, z0 = Math.sin(aa) * 2.7, x1 = Math.cos(aa + Math.PI * .82) * 2.7, z1 = Math.sin(aa + Math.PI * .82) * 2.7;
    return [x0 + (x1 - x0) * t + G() * .05, yy + G() * .05, z0 + (z1 - z0) * t + G() * .05, t < .5 ? .36 : .95];
  }),
  works: N => make(N, (i, u) => u < .5 ? [Math.round((R() * 2 - 1) * 40) * 1.0 + G() * .015, .01, (R() * 2 - 1) * 40, .05 + R() * .04] : [G() * 11, 0, G() * 11, .3 + R() * .45]),
  dyson: N => make(N, (i, u) => { if (u > .95) { const p = sph(16 + R() * 40); return [...p, -.4]; } const shell = Math.floor(R() * 5); const r = 4.6 + shell * .75 + R() * .18; return [r, (Math.floor(R() * 9) / 9 - .5) * 2.8 + G() * .012, R() * TAU, .3 + R() * .35 + .5 * (R() < .12)]; }),
  swarm: N => make(N, (i, u) => u < .9 ? [...sph(.25 + 2.3 * Math.pow(R(), 1.6)), .3 + R() * .5] : [...sph(.2 + 4 * R()), .2]),
  eye: N => make(N, (i, u) => {
    const a = R() * TAU;
    if (u < .62) { const f = Math.floor(R() * 220) / 220 * TAU; const w = R(); const r = 1.35 + 2.75 * Math.pow(w, .8); const ang = f + G() * .006 + Math.sin(r * 2 + f * 9) * .03; const z = Math.sqrt(Math.max(0, 49 - r * r)) - 7; const col = .9 - .7 * w + .25 * (Math.sin(f * 23) > .3); return [Math.cos(ang) * r, Math.sin(ang) * r, z, Math.max(.14, col)]; }
    if (u < .72) { const r = 4.1 + G() * .09; return [Math.cos(a) * r, Math.sin(a) * r, -1.3, .3]; }
    if (u < .75) { const r = 1.33 + G() * .025; return [Math.cos(a) * r, Math.sin(a) * r, -.12, 1.15]; }
    if (u < .96) { const x = (R() * 2 - 1) * 8.6, s = R() < .55 ? 1 : -1; const h = 4.5 * Math.pow(Math.max(0, Math.cos(x / 8.6 * Math.PI / 2)), .85); const lay = R() * R() * 1.6; return [x, s * (h + lay * .7), -1.7 - lay * .3, .32 - lay * .15]; }
    return dust(12, 36, .02);
  }),
  gates: N => make(N, () => { const a = R() * TAU, r = 1.75 * Math.sqrt(R()); return [R(), Math.cos(a) * r, Math.sin(a) * r, .3 + R() * .55]; }),
  earth: N => make(N, (i, u) => {
    if (u > .955) return dust(20, 60, .05);
    const c = cities[Math.floor(Math.pow(R(), 1.55) * cities.length)] ; const la = (c[0] + G() * .22) * Math.PI / 180, lo = -(c[1] + G() * .22) * Math.PI / 180, r = 5;
    return [Math.cos(la) * Math.cos(lo) * r, Math.sin(la) * r, Math.cos(la) * Math.sin(lo) * r, Math.min(.16 + c[2] * .055 + R() * .1, .95)];
  }),
  disk: N => make(N, (i, u) => { if (u < .3) { const a = R() * TAU, r = 9 + 22 * R(); return [Math.cos(a) * r, G() * .5, Math.sin(a) * r, .08 + R() * .12]; } return dust(30, 70, .06); }),
  ripples: N => make(N, () => { const d = Math.round(Math.sqrt(R()) * 70) / 70 * 26, a = R() * TAU; return [Math.cos(a) * d, 0, Math.sin(a) * d, .22 + .2 * Math.exp(-d * .2)]; }),
  dot: N => make(N, (i, u) => u < .06 ? dust(9, 44, .02) : [...sph(.07 * Math.cbrt(R())), .14 + R() * .1]),
  ash: N => make(N, () => dust(6, 40, .03)),
};
