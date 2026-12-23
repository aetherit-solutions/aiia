import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
export type Ent = any;
const V3 = THREE.Vector3;
function undelta(buf: ArrayBuffer, base: number, r: number[]) {
  const [off, n, c, b] = r; const src = new Uint8Array(buf, base + off, n * c * b);
  const out: any = b === 1 ? new Uint8Array(n * c) : b === 2 ? new Uint16Array(n * c) : new Uint32Array(n * c);
  for (let k = 0; k < c; k++) { let v = 0; const o = k * b * n;
    if (b === 1) for (let i = 0; i < n; i++) { const z = src[o + i]; v = (v + ((z >>> 1) ^ -(z & 1))) & 255; out[i * c + k] = v; }
    else if (b === 2) for (let i = 0; i < n; i++) { const z = src[o + i] | src[o + n + i] << 8; v = (v + ((z >>> 1) ^ -(z & 1))) & 65535; out[i * c + k] = v; }
    else for (let i = 0; i < n; i++) { const z = (src[o + i] | src[o + n + i] << 8 | src[o + 2 * n + i] << 16 | src[o + 3 * n + i] << 24) >>> 0; v = (v + ((z >>> 1) ^ -(z & 1))) | 0; out[i * c + k] = v; } }
  return out;
}
function pad(a: any, n: number, c: number, T: any, fill = 0) { const o = new T(n * (c + 1)); if (fill) o.fill(fill); for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) o[i * (c + 1) + k] = a[i * c + k]; return o; }
export async function gunzip(b: Uint8Array) { const s = new Blob([b as any]).stream().pipeThrough(new DecompressionStream('gzip')); return await new Response(s).arrayBuffer(); }

export class Level {
  h: any; group = new THREE.Group(); dyn = new Map<string, { mesh: THREE.Mesh, ent: any, off: THREE.Vector3, solid: boolean, boxes: THREE.Box3[] }>();
  bvh!: MeshBVH; colGeo!: THREE.BufferGeometry; kinds!: Uint8Array; probes!: Uint8Array; ents: Ent[] = []; zones = new Map<string, THREE.Box3>(); nav!: Nav; tris = 0; bounds!: THREE.Box3;
  static decode(buf: ArrayBuffer, mats: { lm: any, vl: any, ds: any, dyn: () => any }, over?: { ents: any[], meta: any }) {
    const L = new Level(); const jl = new DataView(buf).getUint32(0, true); const h = L.h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, jl))); const B = 4 + jl; if (over) { h.ents = over.ents; Object.assign(h.meta, over.meta); } L.ents = h.ents;
    const mk = (d: any, mat: any) => {
      const g = new THREE.BufferGeometry(); const n = d.n;
      g.setAttribute('position', new THREE.BufferAttribute(pad(new Int16Array(undelta(buf, B, d.p).buffer), n, 3, Int16Array), 4));
      g.setAttribute('normal', new THREE.BufferAttribute(pad(new Int8Array(undelta(buf, B, d.nr).buffer), n, 3, Int8Array), 4, true));
      g.setAttribute('uv', new THREE.BufferAttribute(new Int16Array(undelta(buf, B, d.uv).buffer), 2));
      g.setAttribute('col', new THREE.BufferAttribute(undelta(buf, B, d.c), 4, true)); g.setAttribute('par', new THREE.BufferAttribute(undelta(buf, B, d.a), 4, true));
      if (d.vl) g.setAttribute('lm', new THREE.BufferAttribute(pad(undelta(buf, B, d.l), n, 3, Uint8Array), 4, true)); else g.setAttribute('lm', new THREE.BufferAttribute(undelta(buf, B, d.l), 2, true));
      const ix = undelta(buf, B, d.i) as Uint32Array; g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(ix) : ix, 1)); L.tris += ix.length / 3;
      const m = new THREE.Mesh(g, mat); m.scale.setScalar(d.s); m.position.set(d.o[0], d.o[1], d.o[2]);
      const lo = new V3(...d.lo as [number, number, number]).sub(m.position).divideScalar(d.s), hi = new V3(...d.hi as [number, number, number]).sub(m.position).divideScalar(d.s);
      g.boundingBox = new THREE.Box3(lo, hi); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); m.matrixAutoUpdate = false; m.updateMatrix(); return m;
    };
    for (const c of h.cells) { const m = mk(c, c.vl ? (c.ds ? mats.ds : mats.vl) : mats.lm); m.userData.ds = c.ds; L.group.add(m); }
    for (const d of h.dyn) { const m = mk(d, mats.dyn()); m.matrixAutoUpdate = true; const e = L.ents.find(e => e.k === 'dyn' && e.id === d.id)!; L.dyn.set(d.id, { mesh: m, ent: e, off: new V3(), solid: true, boxes: e.boxes.map((b: number[]) => new THREE.Box3(new V3(b[0], b[1], b[2]), new V3(b[3], b[4], b[5]))) }); L.group.add(m); }
    const ci = new Int32Array(undelta(buf, B, h.col).buffer); const cp = new Float32Array(ci.length); for (let i = 0; i < ci.length; i++) cp[i] = ci[i] / 200;
    L.kinds = new Uint8Array(buf, B + h.colk[0], h.colk[1]).slice();
    L.colGeo = new THREE.BufferGeometry(); L.colGeo.setAttribute('position', new THREE.BufferAttribute(cp, 3)); const id = new Uint32Array(cp.length / 3); for (let i = 0; i < id.length; i++) id[i] = i; L.colGeo.setIndex(new THREE.BufferAttribute(id, 1));
    // keep triangle order for surface kinds
    L.bvh = new MeshBVH(L.colGeo, { indirect: true } as any);
    L.probes = undelta(buf, B, h.probes);
    for (const e of L.ents) if (e.k === 'zone') L.zones.set(e.id, new THREE.Box3(new V3(...e.lo as [number, number, number]), new V3(...e.hi as [number, number, number])));
    const b = h.meta.bounds; L.bounds = new THREE.Box3(new V3(b[0], b[2], -b[4]), new V3(b[3], b[5], -b[1]));
    return L;
  }
  // ---- queries
  private ray = new THREE.Ray();
  /** nearest world hit. mask: ignore clip surfaces (kind 1) when bullets=true */
  cast(o: THREE.Vector3, d: THREE.Vector3, far: number, bullets = true): { t: number, p: THREE.Vector3, n: THREE.Vector3, kind: number } | null {
    this.ray.origin.copy(o); this.ray.direction.copy(d); let best: any = null, k = 0;
    if (bullets) { const hs = this.bvh.raycast(this.ray, THREE.DoubleSide, 0, far) as any[]; for (const h of hs) { const kk = this.kinds[h.faceIndex]; if (kk === 1) continue; if (!best || h.distance < best.distance) { best = h; k = kk; } } }
    else { best = this.bvh.raycastFirst(this.ray, THREE.DoubleSide, 0, far); if (best) k = this.kinds[best.faceIndex]; }
    let t = best ? best.distance : far, n = best ? best.face.normal.clone() : null;
    for (const D of this.dyn.values()) if (D.solid) for (const b of D.boxes) { const r = rayBox(o, d, b, t); if (r) { t = r.t; n = r.n; k = 3; } }
    if (!n) return null; if (n.dot(d) > 0) n.negate(); return { t, p: d.clone().multiplyScalar(t).add(o), n, kind: k };
  }
  los(a: THREE.Vector3, b: THREE.Vector3) { const d = b.clone().sub(a), L = d.length(); if (L < .01) return true; d.divideScalar(L); return !this.cast(a, d, L - .05); }
  ground(x: number, y: number, z: number, far = 30) { const h = this.cast(new V3(x, y, z), new V3(0, -1, 0), far, false); return h ? h.p.y : -1e9; }
  /** ambient cube at p, writes 18 floats */
  ambient(p: THREE.Vector3, out: Float32Array) {
    const q = this.h.probe, n = q.n, R = this.h.rng, P = this.probes; let f = [0, 0, 0], i0 = [0, 0, 0]; const v = [p.x, p.y, p.z];
    for (let a = 0; a < 3; a++) { let t = (v[a] - q.o[a]) / q.d[a]; t = Math.max(0, Math.min(n[a] - 1.001, t)); i0[a] = Math.floor(t); f[a] = t - i0[a]; }
    out.fill(0);
    for (let c = 0; c < 8; c++) { const x = c & 1, y = c >> 1 & 1, z = c >> 2; const w = (x ? f[0] : 1 - f[0]) * (y ? f[1] : 1 - f[1]) * (z ? f[2] : 1 - f[2]); if (w < 1e-3) continue; const b = (((i0[0] + x) * n[1] + i0[1] + y) * n[2] + i0[2] + z) * 18; for (let k = 0; k < 18; k++) out[k] += GAM[P[b + k]] * w; }
    for (let k = 0; k < 18; k++) out[k] = out[k] * R + (this.h.meta.amb?.[k % 3] ?? .018);
  }
}
const GAM = new Float32Array(256); for (let i = 0; i < 256; i++) GAM[i] = Math.pow(i / 255, 3.2);
export function rayBox(o: THREE.Vector3, d: THREE.Vector3, b: THREE.Box3, far: number) {
  let t0 = 0, t1 = far, ax = -1, sg = 0; const O = [o.x, o.y, o.z], D = [d.x, d.y, d.z], A = [b.min.x, b.min.y, b.min.z], B = [b.max.x, b.max.y, b.max.z];
  for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-9) { if (O[i] < A[i] || O[i] > B[i]) return null; continue; } let a = (A[i] - O[i]) / D[i], c = (B[i] - O[i]) / D[i], s = -1; if (a > c) { const t = a; a = c; c = t; s = 1; } if (a > t0) { t0 = a; ax = i; sg = s; } if (c < t1) t1 = c; if (t0 > t1) return null; }
  if (ax < 0) return null; const n = new V3(); n.setComponent(ax, sg); return { t: t0, n };
}
// ---------------- walkable grid + flow fields
const CS = .5;
export class Nav {
  x0: number; z0: number; w: number; d: number; heads: Int32Array; // per column start index
  cy: number[] = []; ccol: number[] = []; links!: Int32Array; clear!: Uint8Array; n = 0; colN: Uint8Array; reach!: Uint8Array;
  constructor(public L: Level, seeds: THREE.Vector3[]) {
    const b = L.bounds; this.x0 = b.min.x; this.z0 = b.min.z; this.w = Math.ceil((b.max.x - b.min.x) / CS); this.d = Math.ceil((b.max.z - b.min.z) / CS); this.heads = new Int32Array(this.w * this.d).fill(-1); this.colN = new Uint8Array(this.w * this.d);
    const top = b.max.y + 2, o = new V3(), dn = new V3(0, -1, 0), dirs: THREE.Vector3[] = []; for (let i = 0; i < 8; i++) dirs.push(new V3(Math.cos(i * Math.PI / 4), 0, Math.sin(i * Math.PI / 4))); const ray = new THREE.Ray();
    for (let z = 0; z < this.d; z++) for (let x = 0; x < this.w; x++) {
      const c = z * this.w + x; o.set(this.x0 + (x + .5) * CS, top, this.z0 + (z + .5) * CS); ray.origin.copy(o); ray.direction.copy(dn);
      const hs = (L.bvh.raycast(ray, THREE.DoubleSide) as any[]).map(h => ({ y: h.point.y, up: h.face.normal.y })).sort((a, b) => b.y - a.y); let ceil = 1e9; let first = -1, cnt = 0, last = 1e9;
      for (const h of hs) { if (h.up > .62 && h.y > b.min.y && ceil - h.y > 1.75 && last - h.y > .3) { 
          let ok = true; const p = new V3(o.x, 0, o.z); for (const hh of [.55, 1.3]) { p.y = h.y + hh; ray.origin.copy(p); for (const dd of dirs) { ray.direction.copy(dd); if (L.bvh.raycastFirst(ray, THREE.DoubleSide, 0, .36)) { ok = false; break; } } if (!ok) break; }
          if (ok) { if (first < 0) first = this.cy.length; this.cy.push(h.y); this.ccol.push(c); cnt++; last = h.y; } }
        ceil = Math.min(ceil, h.up < -.01 ? h.y : ceil); if (h.up > .01) ceil = h.y; }
      this.heads[c] = first; this.colN[c] = cnt;
    }
    this.n = this.cy.length; this.links = new Int32Array(this.n * 8).fill(-1);
    for (let i = 0; i < this.n; i++) { const c = this.ccol[i], x = c % this.w, z = (c / this.w) | 0; for (let k = 0; k < 8; k++) { const nx = x + DX[k], nz = z + DZ[k]; if (nx < 0 || nz < 0 || nx >= this.w || nz >= this.d) continue; const nc = nz * this.w + nx; let bj = -1, bd = k & 1 ? .62 : .46; for (let m = 0; m < this.colN[nc]; m++) { const j = this.heads[nc] + m, dy = Math.abs(this.cy[j] - this.cy[i]); if (dy < bd) { bd = dy; bj = j; } } this.links[i * 8 + k] = bj; } }
    for (let i = 0; i < this.n; i++) for (let k = 1; k < 8; k += 2) if (this.links[i * 8 + k] >= 0 && (this.links[i * 8 + (k + 7) % 8] < 0 || this.links[i * 8 + (k + 1) % 8] < 0)) this.links[i * 8 + k] = -1;
    this.clear = new Uint8Array(this.n); for (let i = 0; i < this.n; i++) { let c = 0; for (let k = 0; k < 8; k++) if (this.links[i * 8 + k] >= 0) c++; this.clear[i] = c; }
    this.reach = new Uint8Array(this.n); const st: number[] = []; for (const s of seeds) { const i = this.cell(s.x, s.y, s.z); if (i >= 0 && !this.reach[i]) { this.reach[i] = 1; st.push(i); } }
    while (st.length) { const i = st.pop()!; for (let k = 0; k < 8; k++) { const j = this.links[i * 8 + k]; if (j >= 0 && !this.reach[j]) { this.reach[j] = 1; st.push(j); } } }
  }
  cell(x: number, y: number, z: number, rad = 2): number {
    const cx = Math.floor((x - this.x0) / CS), cz = Math.floor((z - this.z0) / CS); let best = -1, bd = 1e9;
    for (let r = 0; r <= rad; r++) { for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; const X = cx + dx, Z = cz + dz; if (X < 0 || Z < 0 || X >= this.w || Z >= this.d) continue; const c = Z * this.w + X; for (let m = 0; m < this.colN[c]; m++) { const j = this.heads[c] + m, dy = this.cy[j] - y; if (dy > 1.2 || dy < -4) continue; const dd = Math.abs(dy) + r * .6; if (dd < bd) { bd = dd; best = j; } } } if (best >= 0) return best; }
    return best;
  }
  /** like cell(), but only ground that can be walked to: an objective may stand on a plinth */
  near(x: number, y: number, z: number, rad = 10): number {
    const cx = Math.floor((x - this.x0) / CS), cz = Math.floor((z - this.z0) / CS); let best = -1, bd = 1e9;
    for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) { const X = cx + dx, Z = cz + dz; if (X < 0 || Z < 0 || X >= this.w || Z >= this.d) continue; const c = Z * this.w + X; for (let m = 0; m < this.colN[c]; m++) { const j = this.heads[c] + m, dy = this.cy[j] - y; if (!this.reach[j] || this.blocked[j] || dy > 1.2 || dy < -6.5) continue; const dd = Math.abs(dy) * .8 + Math.hypot(dx, dz) * .5; if (dd < bd) { bd = dd; best = j; } } }
    return best >= 0 ? best : this.cell(x, y, z, 6);
  }
  pos(i: number, o = new V3()) { const c = this.ccol[i]; return o.set(this.x0 + (c % this.w + .5) * CS, this.cy[i], this.z0 + (((c / this.w) | 0) + .5) * CS); }
  /** Dijkstra distance field from a cell; closed: extra blocked test */
  field(start: number, max = 90, out?: Float32Array): Float32Array {
    const D = out ?? new Float32Array(this.n); D.fill(1e9); if (start < 0) return D; const nb = Math.ceil(max * 4) + 8; const bk: number[][] = []; D[start] = 0; bk[0] = [start];
    for (let b = 0; b < nb; b++) { const q = bk[b]; if (!q) continue; for (let qi = 0; qi < q.length; qi++) { const i = q[qi]; const d = D[i]; if (((d * 4) | 0) !== b) continue; for (let k = 0; k < 8; k++) { const j = this.links[i * 8 + k]; if (j < 0 || this.blocked[j]) continue; const e = d + (k & 1 ? .707 : .5) * (this.clear[j] < 8 ? 1.7 : 1); if (e < D[j] - 1e-3 && e < max) { D[j] = e; const nbk = (e * 4) | 0; (bk[nbk] ??= []).push(j); } } } }
    return D;
  }
  blocked = new Uint8Array(0);
  block(boxes: THREE.Box3[]) { this.blocked = new Uint8Array(this.n); const p = new V3(); for (let i = 0; i < this.n; i++) { this.pos(i, p); for (const b of boxes) if (p.x > b.min.x - .3 && p.x < b.max.x + .3 && p.z > b.min.z - .3 && p.z < b.max.z + .3 && p.y > b.min.y - 1.5 && p.y < b.max.y) this.blocked[i] = 1; } }
  /** straight walk test on the grid */
  walk(a: THREE.Vector3, b: THREE.Vector3) { let i = this.cell(a.x, a.y, a.z, 1); if (i < 0) return false; const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), n = Math.ceil(L / .4); let y = this.cy[i]; for (let s = 1; s <= n; s++) { const x = a.x + dx * s / n, z = a.z + dz * s / n; const cx = Math.floor((x - this.x0) / CS), cz = Math.floor((z - this.z0) / CS); if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.d) return false; const c = cz * this.w + cx; let ok = false; for (let m = 0; m < this.colN[c]; m++) { const j = this.heads[c] + m; if (Math.abs(this.cy[j] - y) < .5 && !this.blocked[j]) { y = this.cy[j]; ok = true; break; } } if (!ok) return false; } return true; }
}
const DX = [1, 1, 0, -1, -1, -1, 0, 1], DZ = [0, 1, 1, 1, 0, -1, -1, -1];
