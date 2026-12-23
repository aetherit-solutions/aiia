// Geometry writers. Everything built from these goes into a handful of merged meshes.
import * as THREE from 'three';
import { L } from '../gfx/textures.js';
import { hex } from '../util.js';

class Buf { constructor(T, n, k) { this.T = T; this.k = k; this.a = new T(n * k); this.n = 0; } need(m) { if ((this.n + m) * this.k > this.a.length) { const b = new this.T(Math.max(this.a.length * 2, (this.n + m) * this.k)); b.set(this.a); this.a = b; } } }

export class Geo {
  constructor(n = 4096) {
    this.p = new Buf(Float32Array, n, 3); this.nr = new Buf(Int8Array, n, 4); this.uv = new Buf(Float32Array, n, 2); this.c = new Buf(Uint8Array, n, 4); this.d = new Buf(Uint8Array, n, 4);
    this.idx = new Buf(Uint32Array, n * 2, 1); this.layer = 0; this.col = [1, 1, 1]; this.emis = 0; this.variant = 0; this.decal = 0; this.ao = 1; this.M = null;
  }
  get count() { return this.p.n; }
  set(layer, col, emis = 0, variant = 0) { this.layer = layer; if (col) this.col = hex(col); this.emis = emis; this.variant = variant; return this; }
  v(x, y, z, nx, ny, nz, u, w, ao = this.ao) {
    for (const b of [this.p, this.nr, this.uv, this.c, this.d]) b.need(1);
    if (this.M) { const e = this.M.elements, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14]; const a = e[0] * nx + e[4] * ny + e[8] * nz, b = e[1] * nx + e[5] * ny + e[9] * nz, c = e[2] * nx + e[6] * ny + e[10] * nz; x = X; y = Y; z = Z; nx = a; ny = b; nz = c; }
    const l = Math.hypot(nx, ny, nz) || 1, i = this.p.n;
    this.p.a.set([x, y, z], i * 3); this.nr.a.set([(nx / l) * 127, (ny / l) * 127, (nz / l) * 127, 0], i * 4); this.uv.a.set([u, w], i * 2);
    const c = this.col; this.c.a.set([Math.sqrt(Math.min(1, c[0])) * 255, Math.sqrt(Math.min(1, c[1])) * 255, Math.sqrt(Math.min(1, c[2])) * 255, ao * 255], i * 4); this.d.a.set([this.layer, this.emis, this.variant, this.decal], i * 4);
    this.p.n = this.nr.n = this.uv.n = this.c.n = this.d.n = i + 1; return i;
  }
  tri(a, b, c) { this.idx.need(3); this.idx.a.set([a, b, c], this.idx.n); this.idx.n += 3; }
  qi(a, b, c, d) { this.idx.need(6); this.idx.a.set([a, b, c, a, c, d], this.idx.n); this.idx.n += 6; }
  // quad a,b,c,d counter-clockwise from outside; uv from the given corner values
  quad(a, b, c, d, uvs, ao) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (Math.abs(nx) + Math.abs(ny) + Math.abs(nz) < 1e-9) { const wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; nx = uy * wz - uz * wy; ny = uz * wx - ux * wz; nz = ux * wy - uy * wx; }
    const U = uvs || [0, 0, Math.hypot(ux, uy, uz), 0, Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), 0, Math.hypot(vx, vy, vz)];
    const A = Array.isArray(ao) ? ao : [ao, ao, ao, ao];
    this.qi(this.v(...a, nx, ny, nz, U[0], U[1], A[0]), this.v(...b, nx, ny, nz, U[2], U[3], A[1]), this.v(...c, nx, ny, nz, U[4], U[5], A[2]), this.v(...d, nx, ny, nz, U[6], U[7], A[3]));
  }
  box(x0, x1, y0, y1, z0, z1, skip = '') {
    const s = (k) => skip.indexOf(k) < 0;
    if (s('E')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [-z1, y0, -z0, y0, -z0, y1, -z1, y1]);
    if (s('W')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [z0, y0, z1, y0, z1, y1, z0, y1]);
    if (s('S')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, x1, y0, x1, y1, x0, y1]);
    if (s('N')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [-x1, y0, -x0, y0, -x0, y1, -x1, y1]);
    if (s('T')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [x0, -z1, x1, -z1, x1, -z0, x0, -z0]);
    if (s('B')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, z0, x1, z0, x1, z1, x0, z1]);
  }
  cbox(cx, cy, cz, w, h, d, skip) { this.box(cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2, cz - d / 2, cz + d / 2, skip); }
  // surface of revolution about y; prof = [[r,y],...] from bottom to top
  lathe(cx, cz, prof, seg = 12, y0 = 0, sx = 1, sz = 1) {
    let v = 0; const rows = [];
    for (let i = 0; i < prof.length; i++) {
      const [r, y] = prof[i], a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)]; const dr = b[0] - a[0], dy = b[1] - a[1];
      if (i) v += Math.hypot(r - prof[i - 1][0], y - prof[i - 1][1]);
      const row = []; for (let j = 0; j <= seg; j++) { const t = (j / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); row.push(this.v(cx + c * r * sx, y0 + y, cz + s * r * sz, c * dy, -dr, s * dy, t * Math.max(0.3, prof[0][0]), v)); } rows.push(row);
    }
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < seg; j++) this.qi(rows[i][j + 1], rows[i][j], rows[i + 1][j], rows[i + 1][j + 1]);
  }
  cyl(cx, cz, r, y0, y1, seg = 10, cap = true) {
    this.lathe(cx, cz, [[r, y0], [r, y1]], seg); if (cap) this.disc(cx, y1, cz, r, seg);
  }
  disc(cx, y, cz, r, seg = 12, down = false) {
    const c = this.v(cx, y, cz, 0, down ? -1 : 1, 0, 0, 0); let p = this.v(cx + r, y, cz, 0, down ? -1 : 1, 0, r, 0);
    for (let j = 1; j <= seg; j++) { const t = (j / seg) * Math.PI * 2; const q = this.v(cx + Math.cos(t) * r, y, cz + Math.sin(t) * r, 0, down ? -1 : 1, 0, Math.cos(t) * r, Math.sin(t) * r); if (down) this.tri(c, p, q); else this.tri(c, q, p); p = q; }
  }
  // round tube through 3D points; radius may be a number or per-point array
  tube(pts, rad, seg = 6, capEnd = false) {
    const T = new THREE.Vector3(), N = new THREE.Vector3(0.123, 0.4, 0.9).normalize(), B = new THREE.Vector3(); let prev = null, v = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], p = pts[i], r = Array.isArray(rad) ? rad[i] : rad;
      T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-4) N.set(T.z, T.x, T.y).addScaledVector(T, -(T.z * T.x + T.x * T.y + T.y * T.z)); N.normalize(); B.crossVectors(T, N);
      if (i) v += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
      const row = []; for (let j = 0; j <= seg; j++) { const t = (j / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), nx = N.x * c + B.x * s, ny = N.y * c + B.y * s, nz = N.z * c + B.z * s; row.push(this.v(p[0] + nx * r, p[1] + ny * r, p[2] + nz * r, nx, ny, nz, t * 0.3, v)); }
      if (prev) for (let j = 0; j < seg; j++) this.qi(prev[j], prev[j + 1], row[j + 1], row[j]);
      prev = row;
    }
  }
  mesh(material, name) {
    const g = new THREE.BufferGeometry(), n = this.p.n;
    g.setAttribute('position', new THREE.BufferAttribute(this.p.a.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nr.a.slice(0, n * 4), 4, true));
    g.setAttribute('aUv', new THREE.BufferAttribute(this.uv.a.slice(0, n * 2), 2));
    g.setAttribute('aCol', new THREE.BufferAttribute(this.c.a.slice(0, n * 4), 4, true));
    g.setAttribute('aData', new THREE.BufferAttribute(this.d.a.slice(0, n * 4), 4));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? this.idx.a.slice(0, this.idx.n) : new Uint16Array(this.idx.a.subarray(0, this.idx.n)), 1));
    const m = new THREE.Mesh(g, material); m.name = name || ''; m.matrixAutoUpdate = false; return m;
  }
}

export class Glass {
  constructor() { this.P = []; this.N = []; this.R = []; this.D = []; this.I = []; }
  v(p, n, r, d) { this.P.push(...p); this.N.push(...n); this.R.push(...r); this.D.push(...d); return this.P.length / 3 - 1; }
  // pane following a path; room = {s0,s1,y0,y1,type,seed,lit}
  pane(path, s0, s1, y0, y1, off, room) {
    const cuts = path.cuts(s0, s1), rw = room.s1 - room.s0, rh = room.y1 - room.y0, D = [room.type, room.seed & 255, room.lit * 255, 0]; let pa, pb;
    for (const s of cuts) {
      const a = path.at(s), x = a.x + a.nx * off, z = a.z + a.nz * off, n = [a.nx, 0, a.nz], u = s - room.s0;
      const i = this.v([x, y0, z], n, [u, y0 - room.y0, rw, rh], D), j = this.v([x, y1, z], n, [u, y1 - room.y0, rw, rh], D);
      if (pa !== undefined) this.I.push(pa, i, j, pa, j, pb); pa = i; pb = j;
    }
  }
  quad(a, b, c, d, n, w, h, type, seed, lit) { const D = [type, seed & 255, lit * 255, 0]; const i = this.v(a, n, [0, 0, w, h], D); this.v(b, n, [w, 0, w, h], D); this.v(c, n, [w, h, w, h], D); this.v(d, n, [0, h, w, h], D); this.I.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  mesh(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('aRoom', new THREE.Float32BufferAttribute(this.R, 4)); g.setAttribute('aData', new THREE.BufferAttribute(new Uint8Array(this.D), 4)); g.setIndex(this.I);
    const m = new THREE.Mesh(g, material); m.matrixAutoUpdate = false; m.name = 'glass'; return m;
  }
}

// Closed rounded-rectangle outline seen from above. s runs left to right for someone facing the wall.
export class Path {
  constructor(x0, x1, z0, z1, r) { // r = [+x-z, -x-z, -x+z, +x+z]
    this.b = [x0, x1, z0, z1]; this.r = r; const P = (this.p = []); this.side = {};
    const arc = (cx, cz, rad, a0) => { const n = rad < 0.05 ? 0 : Math.max(3, Math.ceil(rad * 1.5) + 3); if (!n) return; for (let i = 0; i <= n; i++) { const a = a0 - (i / n) * Math.PI / 2; P.push({ x: cx + Math.cos(a) * rad, z: cz + Math.sin(a) * rad, nx: Math.cos(a), nz: Math.sin(a), c: 1 }); } };
    const seg = (name, xa, za, xb, zb, nx, nz) => { P.push({ x: xa, z: za, nx, nz, m: name }); P.push({ x: xb, z: zb, nx, nz, e: name }); };
    seg('E', x1, z1 - r[3], x1, z0 + r[0], 1, 0); arc(x1 - r[0], z0 + r[0], r[0], 0);
    seg('N', x1 - r[0], z0, x0 + r[1], z0, 0, -1); arc(x0 + r[1], z0 + r[1], r[1], -Math.PI / 2);
    seg('W', x0, z0 + r[1], x0, z1 - r[2], -1, 0); arc(x0 + r[2], z1 - r[2], r[2], -Math.PI);
    seg('S', x0 + r[2], z1, x1 - r[3], z1, 0, 1); arc(x1 - r[3], z1 - r[3], r[3], -Math.PI * 1.5);
    P.push({ ...P[0], m: null });
    let s = 0; for (let i = 0; i < P.length; i++) { if (i) s += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); P[i].s = s; if (P[i].m) this.side[P[i].m] = [s, 0]; if (P[i].e) this.side[P[i].e][1] = s; }
    this.len = s;
  }
  at(s) {
    s = ((s % this.len) + this.len) % this.len; const P = this.p; let i = 1; while (i < P.length - 1 && P[i].s < s - 1e-6) i++;
    const a = P[i - 1], b = P[i], d = b.s - a.s, t = d > 1e-6 ? (s - a.s) / d : 1; let nx = a.nx + (b.nx - a.nx) * t, nz = a.nz + (b.nz - a.nz) * t; const l = Math.hypot(nx, nz); return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, nx: nx / l, nz: nz / l };
  }
  cuts(s0, s1) { const o = [s0]; for (let k = -1; k <= 1; k++) for (const p of this.p) { const s = p.s + k * this.len; if (s > s0 + 1e-3 && s < s1 - 1e-3 && s > o[o.length - 1] + 1e-3) o.push(s); } o.push(s1); return o; }
}

const P3 = (a, o, y) => [a.x + a.nx * o, y, a.z + a.nz * o];
// curved box that follows the outline: rails, sills, frames, cornices, slabs, awnings
export function band(g, path, s0, s1, y0, y1, o0, o1, opt = {}) {
  const full = s1 - s0 >= path.len - 1e-3, cuts = opt.cuts || path.cuts(s0, s1); let pr = null; const back = opt.back;
  const y1b = opt.y1b ?? y1, y0b = opt.y0b ?? y0; // inner-edge heights, for sloped tops
  for (const s of cuts) {
    const a = path.at(s), out0 = P3(a, o1, y0), out1 = P3(a, o1, y1), in0 = P3(a, o0, y0b), in1 = P3(a, o0, y1b), n = [a.nx, 0, a.nz];
    const ty = [a.nx * (y1b - y1), o1 - o0, a.nz * (y1b - y1)], by = [-a.nx * (y0b - y0), -(o1 - o0), -a.nz * (y0b - y0)];
    const r = [g.v(...out0, ...n, s, y0), g.v(...out1, ...n, s, y1), g.v(...out1, ...ty, s, 0), g.v(...in1, ...ty, s, o1 - o0), g.v(...in0, ...by, s, 0, g.ao * 0.7), g.v(...out0, ...by, s, o1 - o0, g.ao * 0.7)];
    if (back) r.push(g.v(...in1, -a.nx, 0, -a.nz, -s, y1b), g.v(...in0, -a.nx, 0, -a.nz, -s, y0b));
    if (pr) { g.qi(pr[0], r[0], r[1], pr[1]); if (!opt.noTop) g.qi(pr[2], r[2], r[3], pr[3]); if (!opt.noBottom) g.qi(pr[4], r[4], r[5], pr[5]); if (back) g.qi(r[7], pr[7], pr[6], r[6]); }
    else if (!full && !opt.noCaps) { const w = o1 - o0; g.quad(in0, out0, out1, in1, [0, y0, w, y0, w, y1, 0, y1]); }
    pr = r;
    if (s === cuts[cuts.length - 1] && !full && !opt.noCaps) { const w = o1 - o0; g.quad(out0, in0, in1, out1, [0, y0, w, y0, w, y1, 0, y1]); }
  }
}
// moulding: profile [[offset,y],...] from bottom to top swept round the outline
export function sweep(g, path, prof, s0 = 0, s1 = path.len, cuts0) {
  const cuts = cuts0 || path.cuts(s0, s1); const V = [0]; for (let i = 1; i < prof.length; i++) V.push(V[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1])); let pr = null;
  for (const s of cuts) {
    const a = path.at(s), r = [];
    for (let i = 0; i < prof.length - 1; i++) { const [o0, y0] = prof[i], [o1, y1] = prof[i + 1], dy = y1 - y0, dO = o1 - o0; const n = [a.nx * dy, -dO, a.nz * dy]; r.push(g.v(...P3(a, o0, y0), ...n, s, V[i]), g.v(...P3(a, o1, y1), ...n, s, V[i + 1])); }
    if (pr) for (let i = 0; i < r.length; i += 2) g.qi(pr[i], r[i], r[i + 1], pr[i + 1]); pr = r;
  }
}
// flat cap over the outline
export function cap(g, path, y, off = 0, down = false) {
  const c = [(path.b[0] + path.b[1]) / 2, (path.b[2] + path.b[3]) / 2], ny = down ? -1 : 1; const o = g.v(c[0], y, c[1], 0, ny, 0, c[0], c[1]); let q = null;
  for (const s of path.cuts(0, path.len)) { const a = path.at(s), x = a.x + a.nx * off, z = a.z + a.nz * off, i = g.v(x, y, z, 0, ny, 0, x, z); if (q !== null) { if (down) g.tri(o, i, q); else g.tri(o, q, i); } q = i; }
}
// wall with real holes. openings: {s0,s1,y0,y1,arch}
export function wall(g, path, y0, y1, ops, opt = {}) {
  const set = new Set(path.cuts(0, path.len).map((s) => +s.toFixed(4)));
  for (const o of ops) { o.cols = path.cuts(o.s0, o.s1); if (o.arch) { const n = 8; o.cols = [...new Set([...o.cols, ...Array.from({ length: n + 1 }, (_, i) => o.s0 + ((o.s1 - o.s0) * i) / n)])].sort((a, b) => a - b); } for (const s of o.cols) set.add(+(((s % path.len) + path.len) % path.len).toFixed(4)); }
  const cuts = [...set].sort((a, b) => a - b); const y0f = opt.foot; const grad = opt.aoFoot;
  const top = (o, s) => { if (!o.arch) return o.y1; const c = (o.s0 + o.s1) / 2, h = (o.s1 - o.s0) / 2, k = Math.max(0, 1 - ((s - c) / h) ** 2); return o.y1 - o.arch + o.arch * Math.sqrt(k); };
  for (let i = 0; i < cuts.length - 1; i++) {
    const sa = cuts[i], sb = cuts[i + 1]; if (sb - sa < 1e-3) continue; const m = (sa + sb) / 2, a = path.at(sa + 1e-4), b = path.at(sb - 1e-4); const list = [];
    for (const o of ops) for (const k of [0, path.len, -path.len]) if (m + k > o.s0 && m + k < o.s1) list.push([o, sa + k, sb + k]); list.sort((p, q) => p[0].y0 - q[0].y0);
    let la = y0, lb = y0;
    const strip = (ya, yb, ta, tb) => {
      if (ta - ya < 1e-3 && tb - yb < 1e-3) return;
      const seg = (p, q, r, t, a0, a1) => { const n1 = [a.nx, 0, a.nz], n2 = [b.nx, 0, b.nz]; g.qi(g.v(a.x, p, a.z, ...n1, sa, p, a0), g.v(b.x, q, b.z, ...n2, sb, q, a0), g.v(b.x, r, b.z, ...n2, sb, r, a1), g.v(a.x, t, a.z, ...n1, sa, t, a1)); };
      if (grad && ya < y0 + 0.2 && ta - ya > 1.2) { seg(ya, yb, yb + 1.1, ya + 1.1, 0.62, 1); seg(ya + 1.1, yb + 1.1, tb, ta, 1, 1); } else seg(ya, yb, tb, ta, g.ao, g.ao);
    };
    for (const [o, p, q] of list) { strip(la, lb, o.y0, o.y0); la = top(o, p); lb = top(o, q); }
    strip(la, lb, y1, y1);
  }
  const rd = opt.reveal ?? 0.2;
  if (opt.revealSet) opt.revealSet();
  for (const o of ops) { // reveals
    const d = o.reveal ?? rd; let pa = null; const A = path.at(o.s0 + 1e-3), B = path.at(o.s1 - 1e-3), ta = top(o, o.s0), tb = top(o, o.s1);
    g.quad(P3(A, 0, o.y0), P3(A, -d, o.y0), P3(A, -d, ta), P3(A, 0, ta), [0, o.y0, d, o.y0, d, ta, 0, ta], [1, .55, .55, 1]); g.quad(P3(B, -d, o.y0), P3(B, 0, o.y0), P3(B, 0, tb), P3(B, -d, tb), [0, o.y0, d, o.y0, d, tb, 0, tb], [.55, 1, 1, .55]);
    for (const s of o.cols) { const p = path.at(s), y = top(o, s); if (pa) { const [q, yq, sq] = pa; g.quad(P3(q, -d, yq), P3(p, -d, y), P3(p, 0, y), P3(q, 0, yq), [sq, 0, s, 0, s, d, sq, d], [.5, .5, .8, .8]); if (!o.door) g.quad(P3(q, 0, o.y0), P3(p, 0, o.y0), P3(p, -d, o.y0), P3(q, -d, o.y0), [sq, 0, s, 0, s, d, sq, d]); } pa = [p, y, s]; }
  }
}
// tiled roof: eaves run up to a ridge along the longer axis
export function hipRoof(g, path, y, h, over, inset) {
  const [x0, x1, z0, z1] = path.b, w = x1 - x0, d = z1 - z0, k = Math.min(w, d) / 2 * (inset ?? 0.999); const cx0 = x0 + k, cx1 = x1 - k, cz0 = z0 + k, cz1 = z1 - k; let pr = null; const slope = h / (k + over);
  for (const s of path.cuts(0, path.len)) {
    const a = path.at(s), ex = a.x + a.nx * over, ez = a.z + a.nz * over, tx = Math.min(Math.max(a.x, Math.min(cx0, cx1)), Math.max(cx0, cx1)), tz = Math.min(Math.max(a.z, Math.min(cz0, cz1)), Math.max(cz0, cz1)); const run = Math.hypot(ex - tx, ez - tz), len = Math.hypot(run, h);
    const n = [a.nx * h, run, a.nz * h]; const r = [g.v(ex, y - 0.02, ez, ...n, s, 0), g.v(tx, y + h, tz, ...n, s, len), g.v(ex, y - 0.02, ez, a.nx, 0, a.nz, s, 0), g.v(ex, y - 0.16, ez, a.nx, 0, a.nz, s, .14), g.v(ex, y - 0.16, ez, 0, -1, 0, s, 0, .6), g.v(a.x, y - 0.16, a.z, 0, -1, 0, s, over, .5)];
    if (pr) { g.qi(pr[0], r[0], r[1], pr[1]); g.qi(pr[3], r[3], r[2], pr[2]); g.qi(pr[5], r[5], r[4], pr[4]); } pr = r;
  }
}
