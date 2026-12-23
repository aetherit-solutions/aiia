// A 1.70 m person for scale, in the manner of an architect's model figure.
// Modelled as a blended distance field and turned into a mesh once at start-up.
import * as THREE from 'three';

const len = Math.hypot, mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function capsule(p, a, b, ra, rb, sz = 1) {
  const x = p[0] - a[0], y = p[1] - a[1], z = (p[2] - a[2]) / sz, bx = b[0] - a[0], by = b[1] - a[1], bz = (b[2] - a[2]) / sz;
  const t = Math.min(1, Math.max(0, (x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz)));
  return len(x - bx * t, y - by * t, z - bz * t) - mix(ra, rb, t);
}
function ellipsoid(p, c, r) {
  const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k = len(x, y, z);
  return (k - 1) * Math.min(...r) * (k < 1 ? 1 : 0.9);
}
// Elliptical tube with a radius profile: [y, half width, half depth, z shift]
function tube(p, prof) {
  let i = 0; const y = p[1]; while (i < prof.length - 2 && y > prof[i + 1][0]) i++;
  const a = prof[i], b = prof[i + 1]; let t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); t = t * t * (3 - 2 * t);
  const w = mix(a[1], b[1], t), d = mix(a[2], b[2], t), z = p[2] - mix(a[3], b[3], t);
  const k = len(p[0] / w, z / d), side = (k - 1) * Math.min(w, d);
  const cap = Math.max(prof[0][0] - y, y - prof.at(-1)[0]);
  return Math.max(side, cap);
}
const COAT = [[0.60, 0.215, 0.150, 0.005], [0.80, 0.200, 0.142, 0.0], [1.02, 0.158, 0.112, 0.0], [1.22, 0.178, 0.118, -0.005], [1.36, 0.155, 0.092, -0.012], [1.43, 0.07, 0.066, -0.012]];

function parts(p) {
  const legs = Math.min(
    smin(capsule(p, [0.082, 0.72, 0], [0.088, 0.44, 0.012], 0.075, 0.052), capsule(p, [0.088, 0.44, 0.012], [0.094, 0.09, -0.012], 0.054, 0.038), 0.03),
    smin(capsule(p, [-0.078, 0.72, 0], [-0.10, 0.44, 0.03], 0.075, 0.052), capsule(p, [-0.10, 0.44, 0.03], [-0.125, 0.09, 0.035], 0.054, 0.038), 0.03));
  const shoes = Math.max(Math.min(
    smin(capsule(p, [0.094, 0.038, -0.03], [0.112, 0.026, 0.12], 0.04, 0.03), capsule(p, [0.094, 0.1, -0.012], [0.095, 0.05, -0.015], 0.036, 0.036), 0.03),
    smin(capsule(p, [-0.125, 0.038, 0.018], [-0.165, 0.026, 0.162], 0.04, 0.03), capsule(p, [-0.125, 0.1, 0.035], [-0.126, 0.05, 0.03], 0.036, 0.036), 0.03)), -p[1]);
  let coat = tube(p, COAT);
  coat = smin(coat, capsule(p, [-0.13, 1.365, -0.012], [0.13, 1.365, -0.012], 0.062, 0.062), 0.06);
  const arm = (s) => smin(capsule(p, [s * 0.178, 1.352, -0.012], [s * 0.232, 1.09, -0.045], 0.056, 0.047), capsule(p, [s * 0.232, 1.09, -0.045], [s * 0.196, 0.875, 0.055], 0.048, 0.044), 0.03);
  coat = smin(coat, Math.min(arm(1), arm(-1)), 0.035);
  coat = Math.max(coat, -capsule(p, [0, 0.5, 0.17], [0, 0.98, 0.15], 0.012, 0.004)); // front opening
  coat = smin(coat, capsule(p, [0, 1.42, -0.02], [0, 1.455, -0.012], 0.066, 0.06), 0.03); // collar
  let head = ellipsoid(p, [0, 1.585, 0.012], [0.072, 0.105, 0.086]);
  head = smin(head, capsule(p, [0, 1.43, -0.012], [0, 1.52, 0.0], 0.047, 0.045), 0.03);
  head = smin(head, ellipsoid(p, [0, 1.533, 0.045], [0.043, 0.04, 0.042]), 0.03);
  head = smin(head, capsule(p, [0, 1.585, 0.094], [0, 1.566, 0.102], 0.009, 0.013), 0.02);
  let hair = ellipsoid(p, [0, 1.605, -0.006], [0.08, 0.1, 0.092]);
  hair = Math.max(hair, -(0.55 * (p[1] - 1.545) - 0.9 * (p[2] - 0.035)) - 0.012);
  hair = smin(hair, ellipsoid(p, [0, 1.60, -0.108], [0.043, 0.043, 0.04]), 0.018);
  return [coat, legs, shoes, head, hair];
}
const COLORS = [[0.075, 0.095, 0.13], [0.12, 0.115, 0.11], [0.03, 0.03, 0.032], [0.44, 0.28, 0.20], [0.05, 0.035, 0.028]];

export function buildFigure() {
  const h = 0.0125, lo = [-0.32, -0.0126, -0.2], N = [52, 140, 34];
  const sx = N[0] + 1, sy = N[1] + 1, D = new Float32Array(sx * sy * (N[2] + 1)), id = (i, j, k) => i + sx * (j + sy * k);
  const f = (p) => Math.min(...parts(p));
  for (let k = 0; k <= N[2]; k++) for (let j = 0; j <= N[1]; j++) for (let i = 0; i <= N[0]; i++) D[id(i, j, k)] = f([lo[0] + i * h, lo[1] + j * h, lo[2] + k * h]);
  // Surface nets: one vertex per crossed cell, one quad per crossed edge.
  const pos = [], idx = [], cell = new Int32Array(D.length).fill(-1);
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) {
    let x = 0, y = 0, z = 0, m = 0;
    const c = (a) => D[id(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))];
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) {
      const p = c(a), q = c(a | b); if ((p < 0) === (q < 0)) continue;
      const t = p / (p - q); x += (a & 1) + (b === 1 ? t : 0); y += ((a >> 1) & 1) + (b === 2 ? t : 0); z += (a >> 2) + (b === 4 ? t : 0); m++;
    }
    if (m) { cell[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / m) * h, lo[1] + (j + y / m) * h, lo[2] + (k + z / m) * h); }
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < N[2]; k++) for (let j = 1; j < N[1]; j++) for (let i = 1; i < N[0]; i++) {
    const s = D[id(i, j, k)] < 0;
    if (s !== D[id(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], !s);
    if (s !== D[id(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], !s);
    if (s !== D[id(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], !s);
  }
  const col = new Float32Array(pos.length), nor = new Float32Array(pos.length), e = 0.006;
  for (let a = 0; a < pos.length; a += 3) {
    const p = [pos[a], pos[a + 1], pos[a + 2]], d = parts(p);
    let sum = 0, c = [0, 0, 0];
    d.forEach((v, i) => { const w = Math.exp(-Math.max(0, v - Math.min(...d)) / 0.004); sum += w; for (let q = 0; q < 3; q++) c[q] += COLORS[i][q] * w; });
    for (let q = 0; q < 3; q++) { col[a + q] = c[q] / sum; const u = p.slice(), v = p.slice(); u[q] += e; v[q] -= e; nor[a + q] = f(u) - f(v); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.normalizeNormals();
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
