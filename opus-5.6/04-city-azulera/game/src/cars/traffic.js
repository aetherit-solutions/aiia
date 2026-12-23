// Right-hand traffic on a small lane graph. Cars follow the Intelligent Driver Model with limited
// jerk, so they ease off early for lights and corners instead of stopping and starting.
import * as THREE from 'three';
import { rng, clamp, lerp, damp } from '../util.js';
import { S2, S3, S4, ZS, streetH } from '../world/layout.js';
import { paintFor } from './fleet.js';

const LX = { ar: -5.3, al: -1.9, or: 5.3, ol: 1.9, s4i: S4 + 1.9, s4o: S4 - 1.9 }, NZ = { ni: 208.1, no: 211.9, si: -208.1, so: -211.9 };
export class Traffic {
  constructor(fleet, spots, count = 36) {
    this.fleet = fleet; this.links = []; this.sig = {}; this.t = 0; this.cars = []; this.parked = []; this.lensList = spots.signals; this.build(); const r = (this.r = rng(1234));
    const types = ['coupe', 'sedan', 'sedan', 'taxi', 'van', 'coupe', 'sedan', 'truck', 'patrol', 'taxi', 'sedan', 'van']; const lanes = this.links.filter((l) => l.len > 24 && !l.turn); let tries = 0;
    while (this.cars.length < count && tries++ < 4000) { const l = r.pick(lanes), s = r.range(5, l.len - 6); if (l.cars.some((c) => Math.abs(c.s - s) < 15)) continue; if (this.near(l.at(s).x, l.at(s).z, 11)) continue; this.add(types[this.cars.length % types.length], l, s); }
    for (const p of spots.parked) { const type = r.pick(['sedan', 'coupe', 'sedan', 'van', 'coupe', 'taxi', 'sedan']); this.parked.push(this.mk(type, { x: p.x, z: p.z + r.range(-0.25, 0.25), yaw: p.dir > 0 ? -Math.PI / 2 : Math.PI / 2, parked: true, lights: 0 })); }
  }
  near(x, z, d) { return this.cars.some((c) => Math.hypot(c.x - x, c.z - z) < d); }
  mk(type, o) { const I = this.fleet.info[type]; return Object.assign({ type, info: I, paint: paintFor(type, this.r), mat: new THREE.Matrix4(), x: 0, y: 0, z: 0, yaw: 0, v: 0, a: 0, spin: 0, steer: 0, brake: 0, lights: 0.45, beacon: 0, pitch: 0, roll: 0, susp: [0, 0, 0, 0], front: I.xN, back: -I.xT, dirty: true, r: Math.hypot(I.len / 2, I.hw) }, o); }
  add(type, l, s) { const c = this.mk(type, { link: l, s, v: l.speed * 0.8, traffic: true, prev: null, next: null, off: 0, wait: 0, k: this.r.range(0.92, 1.06) }); c.next = this.choose(l); l.cars.push(c); this.cars.push(c); this.place(c, 0); return c; }
  choose(l) { const s = l.out.filter((o) => !o.turn), t = l.out.filter((o) => o.turn); return !l.out.length ? null : s.length && t.length ? (this.r() < (l.speed > 10 ? 0.7 : 0.55) ? this.r.pick(s) : this.r.pick(t)) : this.r.pick(l.out); }

  // ---- network
  link(pts, speed, o = {}) { // pts: polyline; arcs are sampled by the helper below
    const P = [{ x: pts[0][0], z: pts[0][1], s: 0 }]; for (let i = 1; i < pts.length; i++) { const a = P[P.length - 1], d = Math.hypot(pts[i][0] - a.x, pts[i][1] - a.z); if (d > 1e-3) P.push({ x: pts[i][0], z: pts[i][1], s: a.s + d }); }
    const l = { p: P, len: P[P.length - 1].s, speed, out: [], in: [], cars: [], sig: null, ...o, at(s) { const q = this.p; if (s <= 0) { const a = q[0], b = q[1], k = s / (b.s - a.s); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; } let i = 1; while (i < q.length - 1 && q[i].s < s) i++; const a = q[i - 1], b = q[i], k = (s - a.s) / (b.s - a.s); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; } }; this.links.push(l); return l;
  }
  bend(a, da, b, db, speed, k = 0.56) { const D = Math.hypot(b[0] - a[0], b[1] - a[1]) * k * 0.78, p1 = [a[0] + da[0] * D, a[1] + da[1] * D], p2 = [b[0] - db[0] * D, b[1] - db[1] * D], o = []; for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t; o.push([u * u * u * a[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * b[0], u * u * u * a[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * b[1]]); } return this.link(o, speed, { turn: true }); }
  join(a, ...bs) { for (const b of bs) { a.out.push(b); b.in.push(a); } }
  build() {
    const Z = ZS.slice(1, 5), W = [0, 2], V = 11.5, U = 8, T = 5.2, n = [0, -1], s = [0, 1], w = [-1, 0], e = [1, 0]; const J = (a, ...b) => this.join(a, ...b);
    // avenue, four lanes in pieces between stop lines
    const ave = (x, dir) => { const seg = [], thr = []; if (dir > 0) { let z = -196; for (const q of Z) { seg.push(this.link([[x, z], [x, q - 12.4]], V)); thr.push(this.link([[x, q - 12.4], [x, q + 7]], V)); z = q + 7; } seg.push(this.link([[x, z], [x, 194]], V)); } else { let z = 194; for (const q of [...Z].reverse()) { seg.push(this.link([[x, z], [x, q - 4.9]], V)); thr.push(this.link([[x, q - 4.9], [x, q - 14]], V)); z = q - 14; } seg.push(this.link([[x, z], [x, -196]], V)); } for (let i = 0; i < 4; i++) { J(seg[i], thr[i]); J(thr[i], seg[i + 1]); seg[i].sig = 'a' + (dir > 0 ? i : 3 - i); } return seg; };
    const AR = ave(LX.ar, 1), AL = ave(LX.al, 1), OR = ave(LX.or, -1), OL = ave(LX.ol, -1); this.sig = {}; for (let i = 0; i < 4; i++) for (const k of ['a', 'c', 's2', 's3', 's2x', 's3x']) this.sig[k + i] = 'r';
    // S4 and the end streets: one lane each way
    const cutsN = [[-19, -66], [-84, -141], [-159, -212]], Ni = cutsN.map(([a, b]) => this.link([[a, NZ.ni], [b, NZ.ni]], 9.5)), Nt = [this.link([[-66, NZ.ni], [-84, NZ.ni]], 9.5), this.link([[-141, NZ.ni], [-159, NZ.ni]], 9.5)]; J(Ni[0], Nt[0]); J(Nt[0], Ni[1]); J(Ni[1], Nt[1]); J(Nt[1], Ni[2]);
    const Si = [[-212, -159], [-141, -84], [-66, -19]].map(([a, b]) => this.link([[a, NZ.si], [b, NZ.si]], 9.5)), St = [this.link([[-159, NZ.si], [-141, NZ.si]], 9.5), this.link([[-84, NZ.si], [-66, NZ.si]], 9.5)]; J(Si[0], St[0]); J(St[0], Si[1]); J(Si[1], St[1]); J(St[1], Si[2]);
    const i4 = [], t4 = []; { let z = 198; for (const q of [...Z].reverse()) { i4.push(this.link([[LX.s4i, z], [LX.s4i, q + 9]], 9)); t4.push(this.link([[LX.s4i, q + 9], [LX.s4i, q - 9]], 9)); z = q - 9; } i4.push(this.link([[LX.s4i, z], [LX.s4i, -198]], 9)); for (let i = 0; i < 4; i++) { J(i4[i], t4[i]); J(t4[i], i4[i + 1]); } }
    for (const [l, x] of [[AR[4], LX.ar], [AL[4], LX.al]]) { const b = this.bend([x, 194], s, [-19, NZ.ni], w, 5.8); J(l, b); J(b, Ni[0]); } for (const [l, x] of [[AR[0], LX.ar], [AL[0], LX.al]]) { const b = this.bend([-19, NZ.si], e, [x, -196], s, 5.8); J(Si[2], b); J(b, l); }
    { const a = this.bend([-212, NZ.ni], w, [LX.s4i, 198], n, 5.5), b = this.bend([LX.s4i, -198], n, [-212, NZ.si], e, 5.5); J(Ni[2], a); J(a, i4[0]); J(i4[4], b); J(b, Si[0]); }
    { const So = this.link([[-14, NZ.so], [-214, NZ.so]], 9.5), W4 = this.link([[LX.s4o, -200], [LX.s4o, 200]], 9.5), No = this.link([[-214, NZ.no], [-14, NZ.no]], 9.5); const a = this.bend([-214, NZ.so], w, [LX.s4o, -200], s, 6), b = this.bend([LX.s4o, 200], s, [-214, NZ.no], e, 6); J(So, a); J(a, W4); J(W4, b); J(b, No); for (const [l, x] of [[OR, LX.or], [OL, LX.ol]]) { const q = this.bend([x, -196], n, [-14, NZ.so], w, 6.5), p = this.bend([-14, NZ.no], e, [x, 194], n, 6.5); J(l[4], q); J(q, So); J(No, p); J(p, l[0]); } }
    // S2 runs north-to-south on the map (+z), S3 back again
    const mid = (x, dir, key) => { const seg = [], thr = []; if (dir > 0) { let z = -199; for (const q of Z) { seg.push(this.link([[x, z], [x, q - 12.2]], U)); thr.push(this.link([[x, q - 12.2], [x, q + 6.5]], U)); z = q + 6.5; } seg.push(this.link([[x, z], [x, 199]], U)); } else { let z = 199; for (const q of [...Z].reverse()) { seg.push(this.link([[x, z], [x, q + 6.6]], U)); thr.push(this.link([[x, q + 6.6], [x, q - 11]], U)); z = q - 11; } seg.push(this.link([[x, z], [x, -199]], U)); } for (let i = 0; i < 4; i++) { J(seg[i], thr[i]); J(thr[i], seg[i + 1]); seg[i].sig = key + (dir > 0 ? i : 3 - i); } return seg; };
    const M2 = mid(S2, 1, 's2'), M3 = mid(S3, -1, 's3'); { const a = this.bend([-84, NZ.si], e, [S2, -199], s, T), b = this.bend([S2, 199], s, [-84, NZ.ni], w, T); J(Si[1], a); J(a, M2[0]); J(M2[4], b); J(b, Ni[1]); const c = this.bend([-141, NZ.ni], w, [S3, 199], n, T), d = this.bend([S3, -199], n, [-141, NZ.si], e, T); J(Ni[1], c); J(c, M3[0]); J(M3[4], d); J(d, Si[1]); }
    Z.forEach((z, i) => { const m2in = M2[i], m2out = M2[i + 1], m3in = M3[3 - i], m3out = M3[4 - i];
      if (W.includes(i)) { const A = this.link([[-20, z], [-62.6, z]], U), At = this.link([[-62.6, z], [-86, z]], U), B = this.link([[-86, z], [-137.6, z]], U), Bt = this.link([[-137.6, z], [-161, z]], U), C = this.link([[-161, z], [-213, z]], U); A.sig = 's2x' + i; B.sig = 's3x' + i; J(A, At); J(At, B); J(B, Bt); J(Bt, C); const t0 = this.bend([LX.ar, z - 12.4], s, [-20, z], w, T); J(AR[i], t0); J(t0, A); const m = this.bend([-213, z], w, [LX.s4i, z - 9], n, T); J(C, m); J(m, i4[4 - i]); const a = this.bend([-62.6, z], w, [S2, z + 6.5], s, T); J(A, a); J(a, m2out); const b = this.bend([S2, z - 12.2], s, [-86, z], w, T); J(m2in, b); J(b, B); const c = this.bend([-137.6, z], w, [S3, z - 11], n, T); J(B, c); J(c, m3out); const d = this.bend([S3, z + 6.6], n, [-161, z], w, T); J(m3in, d); J(d, C); }
      else { const C = this.link([[-213, z], [-162.4, z]], U), Ct = this.link([[-162.4, z], [-139, z]], U), B = this.link([[-139, z], [-87.4, z]], U), Bt = this.link([[-87.4, z], [-64, z]], U), A = this.link([[-64, z], [-17.4, z]], U); C.sig = 's3x' + i; B.sig = 's2x' + i; A.sig = 'c' + i; J(C, Ct); J(Ct, B); J(B, Bt); J(Bt, A); const t0 = this.bend([LX.s4i, z + 9], n, [-213, z], e, T); J(i4[3 - i], t0); J(t0, C); const m = this.bend([-17.4, z], e, [LX.ar, z + 7], s, T); J(A, m); J(m, AR[i + 1]); const c = this.bend([-162.4, z], e, [S3, z - 11], n, T); J(C, c); J(c, m3out); const d = this.bend([S3, z + 6.6], n, [-139, z], e, T); J(m3in, d); J(d, B); const a = this.bend([-87.4, z], e, [S2, z + 6.5], s, T); J(B, a); J(a, m2out); const b = this.bend([S2, z - 12.2], s, [-64, z], e, T); J(m2in, b); J(b, A); } });
  }
  signals(dt, lens) {
    this.t += dt; const C = 56, g = this.sig; const st = (t, on, len) => (t >= on && t < on + len ? 'g' : t >= on + len && t < on + len + 3.4 ? 'y' : 'r'); for (let i = 0; i < 4; i++) { const t = (this.t + 300) % C; g['a' + i] = st(t, 0, 29); g['c' + i] = st(t, 33.6, 17.4); const q = (this.t + i * 11) % 30, q3 = (this.t + 15 + i * 11) % 30; g['s2' + i] = st(q, 0, 11); g['s2x' + i] = st(q, 15, 11); g['s3' + i] = st(q3, 0, 11); g['s3x' + i] = st(q3, 15, 11); }
    if (lens) { let ch = false; this.lensList.forEach((s, i) => { const v = g[s.group]; if (s.shown !== v) { s.shown = v; ch = true; const on = { r: 0, y: 1, g: 2 }[v], C3 = [[2.6, 0.16, 0.08], [2.4, 1.2, 0.1], [0.12, 2.2, 0.9]]; for (let k = 0; k < 3; k++) lens.setColorAt(i * 3 + k, _c.setRGB(...(k === on ? C3[k] : C3[k].map((x) => x * 0.035 + 0.01)))); } }); if (ch) lens.instanceColor.needsUpdate = true; }
  }
  // point on a car's path, ds metres from its reference point (looks back one link and ahead one)
  along(c, ds) { const s = c.s + ds; if (s < 0 && c.prev) return c.prev.at(Math.max(0, c.prev.len + s)); if (s > c.link.len && c.next) return c.next.at(s - c.link.len); return c.link.at(s); }
  update(dt, obstacles, focus) { // obstacles: [{x,z,r,vx,vz,who}] people and the player's car
    for (const l of this.links) if (l.cars.length > 1) l.cars.sort((a, b) => b.s - a.s);
    for (const c of this.cars) {
      let v0 = c.link.speed * c.k, acc; c.why = '';  let gap = 1e3, dv = 0, hard = false; const L = c.link, idx = L.cars.indexOf(c);
      const lead = (g, v, stop, w = 'car') => { const s = g + (stop ? 1.4 : 0); if (s < gap) { gap = s; dv = c.v - v; c.why = w; } };
      if (idx > 0) { const o = L.cars[idx - 1]; lead(o.s - o.back - c.s - c.front, o.v); }
      if (c.s < 7 && c.prev) for (const sb of c.prev.out) if (sb !== L) for (const o of sb.cars) if (o.s > c.s && o.s - o.back < 5.2) lead(o.s - o.back - c.s - c.front, o.v);
      // look ahead through the next links: leaders, corner speeds, red lights
      let d = L.len - c.s, l = L, nx = c.next, hop = 0; const reach = 14 + c.v * 5;
      while (d < reach && hop < 4) {
        if (l.sig) { const g = this.sig[l.sig], stopD = d - c.front; const need = (c.v * c.v) / (2 * 2.3) + c.v * 0.45; if (g === 'y' && stopD <= need && c.v > 3) c.run = l; let hold = (g === 'r' && !(c.run === l && c.v > 2.5)) || (g === 'y' && stopD > need && c.run !== l); if (g === 'g' && c.run === l) c.run = null; if (!hold && hop === 0 && nx) { const ld = this.tail(nx); const room = nx.len + 1; if (ld && ld.v < 1.2 && ld.rear < c.front + c.back + 3 + (nx.turn ? 6 : 0)) hold = stopD > 0.5 && 2; else if (nx.out.length && !ld) { const t2 = c.next2 && this.tail(c.next2); if (t2 && t2.v < 1 && room + t2.rear < room + c.front + c.back + 1.5) hold = stopD > 0.5 && 2; } } if (hold && stopD > -1.0) { lead(Math.max(0.05, stopD), 0, true, hold === 2 ? 'box' : 'light'); break; } }
        if (!nx) break; if (nx.speed < l.speed + 5) { const vn = nx.speed * c.k; const lim = Math.sqrt(vn * vn + 2 * 1.7 * Math.max(0, d - 1)); if (lim < v0) v0 = lim; }
        // merges: whoever is closer to the joining point goes first, the other settles in behind
        if (nx.in.length > 1 && d < 46) for (const sb of nx.in) if (sb !== l) for (const o of sb.cars) { const od = sb.len - o.s; if (od < 46 && (od < d - 0.01 || (Math.abs(od - d) <= 0.01 && o.front < c.front))) { if (sb.sig && this.sig[sb.sig] !== 'g') continue; const g = d - od - o.back - c.front; c.gapS = g; if (g > -9) lead(Math.max(g, 0.2 + Math.max(0, d - c.front - 5) * 0.4), o.v, false, 'merge'); } }
        if (l.out.length > 1) for (const sb of l.out) if (sb !== nx) { const q = this.tail(sb, c); if (q && q.rear < 5.2) lead(d + q.rear - c.front, q.v); }
        const t = this.tail(nx, c); if (t) lead(d + t.rear - c.front, t.v);
        d += nx.len; l = nx; nx = hop === 0 ? (c.next2 || (c.next2 = this.choose(nx))) : l.out[0]; hop++;
      }
      // people and the player's car in the way
      if (c.link && (c.x - focus.x) ** 2 + (c.z - focus.z) ** 2 < 160 * 160) { const f = Math.cos(c.yaw), g = -Math.sin(c.yaw); let blockedBy = null; for (const o of obstacles) { const dx = o.x - c.x, dz = o.z - c.z, fw = dx * f + dz * g; if (fw < 0 || fw > 9 + c.v * 3.2) continue; const p = this.along(c, Math.min(fw, L.len - c.s + (c.next ? c.next.len : 0))), px = p.x + (c.off ? -g * -c.off : 0), pz = p.z + (c.off ? f * -c.off : 0); if (Math.hypot(o.x - px, o.z - pz) < o.r + c.info.hw + 0.45) { const ov = Math.max(0, (o.vx || 0) * f + (o.vz || 0) * g); lead(fw - c.front - o.r - 0.6, ov, false, 'person'); if (gap < 6 && ov < 0.3) blockedBy = o; } }
        if (blockedBy && c.v < 0.5) { c.wait += dt; if (c.wait > 7 && blockedBy.car) c.pass = 6; if (c.wait > 1.6 && !c.honked) { c.honked = true; this.onHonk?.(c); } } else if (c.v > 2) { c.wait = 0; c.honked = false; }
        if (c.pass > 0) { c.pass -= dt; const want = 3.4; c.off = damp(c.off, want, 1.1, dt); if (Math.abs(c.off) > 2.2 || c.v > 0) { gap = Math.max(gap, 7); dv = c.v - 2.5; v0 = Math.min(v0, 3.2); } } else c.off = Math.abs(c.off) < 0.01 ? 0 : damp(c.off, 0, 0.7, dt); }
      if (c.shock > 0) { c.shock -= dt; gap = Math.min(gap, 0.5); dv = c.v; }
      const am = c.type === 'truck' ? 1.0 : 1.45, b = 1.9, s0 = 2.3, Tm = 1.35; const ss = s0 + Math.max(0, c.v * Tm + (c.v * dv) / (2 * Math.sqrt(am * b))); acc = am * (1 - Math.pow(c.v / Math.max(0.5, v0), c.v > v0 ? 2 : 4) - (gap < 900 ? (ss / Math.max(0.15, gap)) ** 2 : 0)); { const need = dv > 0 ? (dv * dv) / (2 * Math.max(0.4, gap - 2.1)) : 0, m = c.why === 'light' || c.why === 'box' ? 0.35 : 1.3; if (gap > 2.4 && c.why !== 'merge' && !(c.shock > 0)) acc = Math.max(acc, -need - m); } acc = clamp(acc, c.why === 'merge' && c.gapS > 1.2 ? -2.4 : -7.5, am); c.gap = gap;
      const jerk = acc < -3.8 && gap < c.v * c.v / 7 + 1 ? 26 : acc < -2.6 ? 9 : acc < c.a ? 4.2 : 1.7; c.a += clamp(acc - c.a, -jerk * dt, jerk * dt); if (c.v < 0.05 && c.a < 0.05) { c.v = 0; if (acc <= 0.02) c.a = 0; } c.v = Math.max(0, c.v + c.a * dt); const ds = c.v * dt; c.s += ds; c.spin += ds / c.info.rw; c.brake = damp(c.brake, c.a < -0.45 || c.v < 0.1 ? 1 : 0, 9, dt);
      if (c.s >= L.len && c.next) { const i = L.cars.indexOf(c); L.cars.splice(i, 1); c.s -= L.len; c.prev = L; c.link = c.next; c.next = c.next2 || this.choose(c.link); c.next2 = null; c.link.cars.push(c); }
      this.place(c, dt);
    }
  }
  tail(l, self) { let b = null; for (const o of l.cars) if (o !== self && (!b || o.s < b.s)) b = o; return b ? { rear: b.s - b.back, v: b.v } : null; }
  place(c, dt) {
    const I = c.info, a = this.along(c, I.xf), b = this.along(c, I.xr), yaw = Math.atan2(-(a.z - b.z), a.x - b.x); let dy = yaw - c.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); c.yaw = c.placed ? c.yaw + dy * Math.min(1, dt * 14) : yaw; c.placed = true; const st = c.v > 0.3 ? clamp((dy / Math.max(dt, 1e-3) / Math.max(c.v, 1)) * 0.5, -0.5, 0.5) : null; const p2 = this.along(c, I.xf + 1.6), sy = Math.atan2(-(p2.z - a.z), p2.x - a.x); const wh = Math.atan2(Math.sin(sy - c.yaw), Math.cos(sy - c.yaw)); c.steer = damp(c.steer, clamp(-wh * 1.4, -0.55, 0.55), 8, dt); const k = -I.xr / (I.xf - I.xr), nx = Math.sin(c.yaw), nz = Math.cos(c.yaw); c.x = lerp(b.x, a.x, k) - nx * c.off; c.z = lerp(b.z, a.z, k) - nz * c.off;
    pose(c, dt);
  }
  setMatrixParked() { for (const c of this.parked) if (c.dirty) { pose(c, 0); c.dirty = false; } }
  remove(c) { if (c.traffic) { const i = c.link.cars.indexOf(c); if (i >= 0) c.link.cars.splice(i, 1); this.cars.splice(this.cars.indexOf(c), 1); c.traffic = false; } else { const i = this.parked.indexOf(c); if (i >= 0) this.parked.splice(i, 1); } }
  // keep the number of cars steady: replacements join far from the player
  refill(focus, count, view) { for (const c of [...this.cars]) if (Math.hypot(c.x - focus.x, c.z - focus.z) > 215 && this.r.chance(0.5)) this.remove(c); if (this.cars.length >= count) return; let made = 0; for (let k = 0; k < 60 && made < 4; k++) { let l = this.r.pick(this.links); if (l.speed < 10 && this.r.chance(0.45)) continue; const s = this.r.range(4, Math.max(5, l.len - 4)); if (l.turn || l.len < 24) continue; const p = l.at(s); if (Math.hypot(p.x - focus.x, p.z - focus.z) > 195 || Math.hypot(p.x - focus.x, p.z - focus.z) < 45 || (Math.hypot(p.x - focus.x, p.z - focus.z) < 150 && view && view(p.x, p.z)) || this.near(p.x, p.z, 14)) continue; this.add(this.r.pick(['coupe', 'sedan', 'taxi', 'van', 'sedan', 'coupe', 'truck', 'patrol']), l, s); made++; } }
}
const _c = new THREE.Color(), _e = new THREE.Euler(0, 0, 0, 'YZX'), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
export function pose(c, dt, ground = streetGround) { // sit the body on the ground under its axles
  const I = c.info, f = Math.cos(c.yaw), g = -Math.sin(c.yaw), sx = -g, sz = f; const ya = ground(c.x + f * I.xf, c.z + g * I.xf, c.y), yb = ground(c.x + f * I.xr, c.z + g * I.xr, c.y), yl = ground(c.x - sx * I.tr, c.z - sz * I.tr, c.y), yr = ground(c.x + sx * I.tr, c.z + sz * I.tr, c.y); const k = -I.xr / (I.xf - I.xr), y = yb + (ya - yb) * k; c.y = dt ? damp(c.y, y, 16, dt) : y; const pt = Math.atan2(ya - yb, I.xf - I.xr), rl = Math.atan2(yl - yr, 2 * I.tr); if (dt) { c.pitch = damp(c.pitch, pt, 12, dt); c.roll = damp(c.roll, rl, 12, dt); } else { c.pitch = pt; c.roll = rl; }
  c.lean = damp(c.lean || 0, clamp(-(c.a || 0) * 0.006, -0.03, 0.03), 6, dt || 1); _e.set((c.roll) + (c.bodyRoll || 0), c.yaw, c.pitch - c.lean); _q.setFromEuler(_e); c.mat.compose(_p.set(c.x, c.y, c.z), _q, _s);
}
const streetGround = (x) => streetH(x);
