// Cloth solver: small-step XPBD on a rectangular grid, in SI units. This file sets the problem up;
// the per-step arithmetic runs in kernel.c.
// Every coefficient is a physical one (kg/m2, N/m, N.m), so the result does not depend on mesh detail
// beyond how small a fold the mesh can show.
import { Wind } from './wind.js';
import wasm from './kernel.wasm.js';

const G = 9.81, RHO = 1.2;
export const STEP = 1 / 1200;

// Bessel J0 inverse: heading angle needed so a wavy line is `f` times longer than its span.
function waveAngle(f) {
  const j0 = (a) => { let s = 0; for (let i = 0; i < 64; i++) s += Math.cos(a * Math.cos((i + .5) * Math.PI / 64)); return s / 64; };
  let lo = 0, hi = 2.3;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (j0(m) > 1 / f) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

export const DEFAULTS = {
  width: 3, height: 3, fullness: 1, mode: 'rail', hooks: 7, topY: 3.8, railZ: 0,
  hem: 0, tie: false, nodes: 4200,
  gsm: 150, bend: 0.022, stretch: 2500, shear: 45, porosity: 0.05, friction: 0.006,
  room: { w: 9, d: 7, h: 4.6 }, air: true, collide: true,
};

const K = {};
{
  const bytes = Uint8Array.from(atob(wasm), (c) => c.charCodeAt(0));
  const { exports: e } = new WebAssembly.Instance(new WebAssembly.Module(bytes), {});
  const N = 26000, R = 230000;
  ['X', 'Y', 'Z', 'PX', 'PY', 'PZ', 'VX', 'VY', 'VZ', 'W', 'GY', 'AX', 'AY', 'AZ', 'FX', 'FY', 'FZ', 'TX', 'TY', 'TZ', 'L0', 'L1', 'T0', 'T1', 'PIN', 'NPIN', 'GRAB', 'GOFF', 'NGRAB', 'GTO', 'GK', 'P', 'N', 'C', 'PRM', 'NPAIR']
    .forEach((name, i) => {
      const at = e.ptr(i), len = { PIN: 4000, NPIN: 1, GRAB: 400, GOFF: 1200, NGRAB: 1, GTO: 3, GK: 1, P: R * 3, N: R * 3, C: R, PRM: 24, NPAIR: 1 }[name] || N;
      K[name] = new (/^(T0|T1|PIN|NPIN|GRAB|NGRAB|NPAIR)$/.test(name) ? Int32Array : Float32Array)(e.memory.buffer, at, len);
      if (name === 'PRM') K.PRMi = new Int32Array(e.memory.buffer, at, 24);
    });
  K.batch = e.batch; K.surface = e.surface;
}
export { K };

// One solver per module instance: the arrays live in the kernel's memory.
export class Cloth {
  constructor(p = {}) {
    this.p = { ...DEFAULTS, ...p };
    this.wind = new Wind();
    this.time = 0; this.acc = 0; this.count = 0;
    this.build(null);
  }

  // ---- layout ------------------------------------------------------------
  build(old) {
    const p = this.p, d = Math.sqrt(p.width * p.height / p.nodes);
    const nx = this.nx = Math.max(8, Math.round(p.width / d)) + 1, ny = this.ny = Math.max(8, Math.round(p.height / d)) + 1;
    const n = this.n = nx * ny;
    this.m = new Float32Array(n);
    K.NGRAB[0] = 0;
    this.refresh();
    const o = [0, 0, 0];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * nx + i;
      if (old) { // carry the current shape over to the new grid
        sample(old.x, old.nx, old.ny, i / (nx - 1), j / (ny - 1), o); K.X[a] = o[0]; K.Y[a] = o[1]; K.Z[a] = o[2];
        sample(old.v, old.nx, old.ny, i / (nx - 1), j / (ny - 1), o); K.VX[a] = o[0]; K.VY[a] = o[1]; K.VZ[a] = o[2];
      } else { this.layout(i, j, o); K.X[a] = o[0]; K.Y[a] = o[1]; K.Z[a] = o[2]; K.VX[a] = K.VY[a] = K.VZ[a] = 0; }
      K.AX[a] = K.AY[a] = K.AZ[a] = 0;
    }
  }

  // Rest layout of node (i,j): hangs straight down from its fixings, folds following the heading.
  layout(i, j, out) {
    const p = this.p, u = i / (this.nx - 1), s = u * p.width, t = j / (this.ny - 1), w = this.wave;
    if (p.mode === 'canopy') {
      const span = p.height / p.fullness, sag = p.fullness > 1 ? Math.sqrt(3 / 8 * span * (p.height - span)) : 0;
      out[0] = (u - .5) * p.width; // slack runs from one row of clips to the other
      out[1] = p.topY - sag * 4 * t * (1 - t) - 0.02 * Math.sin(Math.PI * u) * Math.sin(Math.PI * t);
      out[2] = p.railZ + (t - 0.5) * span;
      return;
    }
    let x = s, z = 0;
    if (w.phi > 0) { // integrate the unit-speed wave from the left edge
      const k = 2 * Math.PI / w.lambda, m = Math.max(1, Math.ceil(s / 0.01));
      x = 0;
      for (let a = 0; a < m; a++) { const c = w.phi * Math.cos(k * (a + .5) * s / m); x += Math.cos(c) * s / m; z += Math.sin(c) * s / m; }
    }
    out[0] = x - p.width / p.fullness / 2; out[1] = p.topY - t * p.height; out[2] = p.railZ + z;
  }

  hookColumns() {
    const c = [], k = Math.max(2, Math.round(this.p.hooks));
    for (let i = 0; i < k; i++) c.push(Math.round(i / (k - 1) * (this.nx - 1)));
    return [...new Set(c)];
  }

  refresh() {
    const p = this.p, { nx, ny, n } = this;
    const du = this.du = p.width / (nx - 1), dv = this.dv = p.height / (ny - 1);
    const w = p.gsm / 1000;
    // Air dragged along by the sheet: matters more than the cloth's own mass for light fabrics.
    const added = p.air ? 0.11 * (1 - p.porosity) : 0;
    const cols = this.hooksAt = p.mode === 'rail' ? null : this.hookColumns();
    this.wave = { phi: p.fullness > 1.001 && p.mode !== 'canopy' ? waveAngle(p.fullness) : 0, lambda: 1 };
    if (p.mode === 'rail') {
      const want = Math.max(8 * du, 0.34);
      this.wave.lambda = p.width / Math.max(1, Math.round(p.width / want));
    } else this.wave.lambda = 2 * p.width / (Math.max(2, Math.round(p.hooks)) - 1);
    const pins = this.pins = [], isPin = new Uint8Array(n), o = [0, 0, 0];
    const addPin = (i, j) => {
      const a = j * nx + i; if (i < 0 || i >= nx || isPin[a]) return;
      isPin[a] = 1; pins.push(a); this.layout(i, j, o); K.TX[a] = o[0]; K.TY[a] = o[1]; K.TZ[a] = o[2];
    };
    this.clips = [];
    if (p.mode === 'rail') for (let i = 0; i < nx; i++) addPin(i, 0);
    else for (const i of cols) for (const j of p.mode === 'canopy' ? [0, ny - 1] : [0]) {
      // a clip grips about 6 cm of the edge
      const from = pins.length, r = Math.floor(0.031 / du); for (let k = -r; k <= r; k++) addPin(i + k, j);
      this.clips.push(pins.slice(from));
    }
    this.hung = pins.slice();
    let ties = [];
    if (p.tie && p.mode !== 'canopy') { for (const i of [0, 1, nx - 2, nx - 1]) for (const j of [ny - 2, ny - 1]) addPin(i, j); ties = [(ny - 1) * nx, ny * nx - 1]; }
    K.PIN.set(pins); K.NPIN[0] = pins.length;
    this.total = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * nx + i;
      const area = du * dv * (i === 0 || i === nx - 1 ? .5 : 1) * (j === 0 || j === ny - 1 ? .5 : 1);
      const hem = j === ny - 1 && p.mode !== 'canopy' ? p.hem / 1000 * du * (i === 0 || i === nx - 1 ? .5 : 1) : 0;
      const grav = area * w + hem, inert = grav + area * added;
      this.total += grav;
      this.m[a] = grav; K.W[a] = isPin[a] ? 0 : 1 / inert; K.GY[a] = -G * grav / inert;
    }
    // Longest straight path back to the nearest fixings: a sheet can never be further away than that.
    const anchors = cols ? cols.flatMap((i) => p.mode === 'canopy' ? [i, (ny - 1) * nx + i] : [i]) : null;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * nx + i, reach = (b) => Math.hypot((b % nx - i) * du, (((b / nx) | 0) - j) * dv);
      let best = [[-1, 0], [-1, 0]];
      if (!isPin[a]) {
        const near = (list) => list.map((b) => [b, reach(b)]).sort((q, r) => q[1] - r[1]);
        const top = anchors ? near(anchors) : [[i, j * dv]], low = ties.length ? near(ties) : [];
        best = [top[0], low[0] || top[1] || [-1, 0]];
      }
      K.T0[a] = best[0][0]; K.L0[a] = best[0][1] * 1.012 + 0.002; K.T1[a] = best[1][0]; K.L1[a] = best[1][1] * 1.012 + 0.002;
    }
    const h = STEP, ih2 = 1 / (h * h), L2 = du * du + dv * dv, B = w * G * p.bend ** 3;
    // A single solver pass softens a link by h^2 * inverse mass; take that back out of the bending compliance.
    const Wb = 6 / (du * dv * (w + added)), firm = (a) => a > 2 * Wb ? a - Wb : a / 2;
    K.PRMi[19] = this.passes = p.tie ? 5 : cols ? 2 : 1; // point fixings carry far more tension, so solve stretch harder
    K.PRMi[0] = nx; K.PRMi[1] = ny; K.PRMi[2] = p.air ? 1 : 0;
    // stiffness turned into XPBD compliance: warp/weft stretch, shear on the diagonals, bending
    K.PRM.set([h, du, dv, ih2 / (p.stretch * dv / du), ih2 / (p.stretch * du / dv), ih2 / (p.shear * L2 / (2 * du * dv)),
      firm(ih2 / (B * dv / du ** 3)), firm(ih2 / (B * du / dv ** 3)), 0.5 * RHO * 1.2 * (1 - p.porosity), 0.5 * RHO * 0.04,
      p.room.w / 2, p.room.h, p.room.d / 2, 0.86 * Math.min(du, dv), p.friction], 4);
  }

  set(np) {
    const o = this.p, p = { ...o, ...np };
    this.p = p;
    const hard = p.mode !== o.mode;
    if (hard) { this.build(null); return; }
    const d = Math.sqrt(p.width * p.height / p.nodes);
    const nx = Math.round(p.width / d) + 1, ny = Math.round(p.height / d) + 1;
    if (p.nodes !== o.nodes || Math.abs(nx / this.nx - 1) > 0.2 || Math.abs(ny / this.ny - 1) > 0.2) {
      this.build({ x: this.weave(K.X, K.Y, K.Z), v: this.weave(K.VX, K.VY, K.VZ), nx: this.nx, ny: this.ny });
    } else this.refresh();
  }

  reset() { this.build(null); }
  weave(a, b, c) { const o = new Float32Array(this.n * 3); for (let i = 0; i < this.n; i++) { o[i * 3] = a[i]; o[i * 3 + 1] = b[i]; o[i * 3 + 2] = c[i]; } return o; }

  // ---- stepping ----------------------------------------------------------
  advance(dt) {
    this.acc += dt;
    let k = Math.floor(this.acc / STEP);
    this.acc -= k * STEP;
    while (k > 0) { const b = Math.min(k, 20); this.batch(b); k -= b; }
  }

  batch(k) {
    this.wind.advance(k * STEP);
    if (this.p.air) this.sampleAir();
    K.FX.fill(0, 0, this.n); K.FY.fill(0, 0, this.n); K.FZ.fill(0, 0, this.n);
    K.batch(k, this.count, this.p.collide ? 1 : 0);
    this.count += k; this.time += k * STEP;
    this.forceScale = 1 / (k * STEP * STEP); // loads are averaged over the batch
  }

  // Air speed varies over tens of centimetres, so look it up on a coarser grid and interpolate.
  sampleAir() {
    const { nx, ny } = this, g = Math.max(1, Math.floor(0.09 / Math.max(this.du, this.dv))), o = [0, 0, 0];
    const at = (i, j) => { const a = j * nx + i; this.wind.at(K.X[a], K.Y[a], K.Z[a], o); K.AX[a] = o[0]; K.AY[a] = o[1]; K.AZ[a] = o[2]; };
    const J = []; for (let j = 0; j < ny - 1; j += g) J.push(j); J.push(ny - 1);
    const I = []; for (let i = 0; i < nx - 1; i += g) I.push(i); I.push(nx - 1);
    const mix = (arr, a, b, c, f) => { arr[c] = arr[a] + (arr[b] - arr[a]) * f; };
    for (const j of J) for (let q = 0; q < I.length; q++) {
      at(I[q], j);
      if (q) for (let i = I[q - 1] + 1; i < I[q]; i++) { const f = (i - I[q - 1]) / (I[q] - I[q - 1]), a = j * nx + I[q - 1], b = j * nx + I[q], c = j * nx + i; mix(K.AX, a, b, c, f); mix(K.AY, a, b, c, f); mix(K.AZ, a, b, c, f); }
    }
    for (let q = 1; q < J.length; q++) for (let j = J[q - 1] + 1; j < J[q]; j++) {
      const f = (j - J[q - 1]) / (J[q] - J[q - 1]), a = J[q - 1] * nx, b = J[q] * nx, c = j * nx;
      for (let i = 0; i < nx; i++) { mix(K.AX, a + i, b + i, c + i, f); mix(K.AY, a + i, b + i, c + i, f); mix(K.AZ, a + i, b + i, c + i, f); }
    }
  }

  // Hold a small patch of cloth (at u,v) and pull it towards a point; u = null lets go.
  setGrab(u, v, to) {
    if (u === null) { K.NGRAB[0] = 0; return; }
    if (!K.NGRAB[0]) {
      const { nx, ny } = this, ci = Math.round(u * (nx - 1)), cj = Math.round(v * (ny - 1)), c = cj * nx + ci, r = 0.07, ri = Math.ceil(r / this.du), rj = Math.ceil(r / this.dv);
      let k = 0;
      for (let j = Math.max(0, cj - rj); j <= Math.min(ny - 1, cj + rj); j++) for (let i = Math.max(0, ci - ri); i <= Math.min(nx - 1, ci + ri); i++) {
        const e = j * nx + i; if (k >= 400 || (e !== c && Math.hypot((i - ci) * this.du, (j - cj) * this.dv) > r)) continue;
        K.GRAB[k] = e; K.GOFF.set([K.X[e] - K.X[c], K.Y[e] - K.Y[c], K.Z[e] - K.Z[c]], k * 3); k++;
      }
      K.NGRAB[0] = k; K.GK[0] = (14 + 10 * this.total) / k;
    }
    K.GTO.set(to);
  }

  // Refined surface for drawing: `s` points per mesh cell. Returns copies ready to transfer.
  surface(s) {
    K.surface(s);
    const mx = (this.nx - 1) * s + 1, my = (this.ny - 1) * s + 1, n = mx * my;
    return { mx, my, pos: K.P.slice(0, n * 3), nor: K.N.slice(0, n * 3), fold: K.C.slice(0, n) };
  }

  // ---- readouts ----------------------------------------------------------
  stats() {
    const { n } = this, box = [];
    for (const A of [K.X, K.Y, K.Z]) { let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { const q = A[i]; if (q < lo) lo = q; if (q > hi) hi = q; } box.push(lo, hi); }
    const load = (list) => { let x = 0, y = 0, z = 0; for (const c of list) { x += K.FX[c] * this.forceScale; y += K.FY[c] * this.forceScale - this.m[c] * G; z += K.FZ[c] * this.forceScale; } return Math.hypot(x, y, z); };
    let air = 0, k = 0;
    for (let i = 0; i < n; i += 5) { air += Math.hypot(K.AX[i], K.AY[i], K.AZ[i]); k++; }
    return { box, pull: load(this.hung), hook: this.clips.length ? Math.max(...this.clips.map(load)) : 0, clipsAt: this.clips.map((l) => { const c = l[l.length >> 1]; return [K.TX[c], K.TZ[c]]; }), kg: this.total, touch: K.PRMi[3], air: air / k };
  }
}

export function sample(src, nx, ny, u, v, out) {
  const fx = Math.min(nx - 1.000001, u * (nx - 1)), fy = Math.min(ny - 1.000001, v * (ny - 1));
  const i = Math.max(0, fx | 0), j = Math.max(0, fy | 0), a = fx - i, b = fy - j, o = (j * nx + i) * 3, r = nx * 3;
  for (let c = 0; c < 3; c++) out[c] = (src[o + c] * (1 - a) + src[o + 3 + c] * a) * (1 - b) + (src[o + r + c] * (1 - a) + src[o + r + 3 + c] * a) * b;
  return out;
}
