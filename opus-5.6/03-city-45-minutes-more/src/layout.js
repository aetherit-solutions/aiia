// City plan: roads, junctions, lanes, blocks, terrain, colliders. No rendering here.
import { THREE, clamp, lerp, sstep, hyp, fbm, noise2, RNG, PI, TAU } from './core.js';
export const AV = 8.1, ST = 5.6, SW = 4.5, CURB = .16;
export const XS = [-450, -345, -240, -130, -20, 80, 190, 300, 410], ZS = [-400, -305, -205, -110, -10, 90, 180, 270];
export const XW = [ST, ST, AV, ST, AV, ST, AV, ST, ST], ZW = [ST, ST, AV, ST, ST, AV, ST, AV];
export const RECT = { x0: -475, x1: 435, z0: -425, z1: 292 };
export const SEA = -1.9;
// removed road pieces: vertical road i between rows j and j+1 ('v') / horizontal road j between cols i,i+1 ('h')
const NOROAD = new Set(['v3,4', 'h7,6', 'h7,5', 'v1,0']);
export const vRoad = (i, j) => j >= 0 && j < ZS.length - 1 && !NOROAD.has('v' + i + ',' + j);
export const hRoad = (i, j) => i >= 0 && i < XS.length - 1 && !NOROAD.has('h' + i + ',' + j);

// ---------- districts ----------
export const DIST = { OLD: 'Tilers Quarter', DOWN: 'Lanternhead', RES: 'Upper Sorrel', HARB: 'Tarpit Docks', SEAF: 'The Corniche', PARK: 'Mauve Gardens', PLAZA: 'Signal Square', HILL: 'Kestrel Hills', BEACH: 'Low Sands' };
export function blockKind(i, j) {
  if ((i === 2 || i === 3) && j === 4) return 'PARK';
  if (i === 4 && j === 3) return 'PLAZA';
  if (i === 7 && j >= 4) return 'HARB';
  if (i === 6 && j === 5) return 'HARB';
  if (j === 6) return 'SEAF';
  if (j <= 1) return 'RES';
  if (i <= 1) return 'OLD';
  if (i >= 3 && i <= 5 && j >= 2 && j <= 4) return 'DOWN';
  if (i === 7) return 'RES';
  if (i === 2 || i === 3) return j >= 4 ? 'OLD' : 'DOWN2';
  return 'DOWN2';
}
export function districtAt(x, z) {
  if (z > RECT.z1) return DIST.BEACH;
  if (x < RECT.x0 || x > RECT.x1 || z < RECT.z0) return DIST.HILL;
  let i = 0, j = 0; while (i < 7 && x > XS[i + 1]) i++; while (j < 6 && z > ZS[j + 1]) j++;
  const k = blockKind(i, j); return DIST[k === 'DOWN2' ? 'DOWN' : k];
}

// ---------- blocks (merge across removed roads) ----------
export const blocks = [];
{
  const used = new Set();
  for (let j = 0; j < ZS.length - 1; j++) for (let i = 0; i < XS.length - 1; i++) {
    if (used.has(i + ',' + j)) continue; let i1 = i, j1 = j;
    while (i1 + 1 < XS.length - 1 && NOROAD.has('v' + (i1 + 1) + ',' + j)) i1++;
    while (j1 + 1 < ZS.length - 1 && NOROAD.has('h' + i + ',' + (j1 + 1))) j1++;
    for (let a = i; a <= i1; a++) for (let b = j; b <= j1; b++) used.add(a + ',' + b);
    blocks.push({ i, j, i1, j1, kind: blockKind(i, j), x0: XS[i] + XW[i], x1: XS[i1 + 1] - XW[i1 + 1], z0: ZS[j] + ZW[j], z1: ZS[j1 + 1] - ZW[j1 + 1], r: 4.5, id: blocks.length });
  }
}
/** rounded rectangle, counter-clockwise seen from above (x right, z down => clockwise on screen) */
export function rrect(x0, z0, x1, z1, r, n = 6) {
  const p = []; const c = [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 1], [x0 + r, z0 + r, 2], [x1 - r, z0 + r, 3]];
  for (const [cx, cz, q] of c) for (let k = 0; k <= n; k++) { const a = (q + k / n) * PI / 2; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
  return p;
}
// ---------- hill road spline ----------
const HR = [[80, -392], [80, -432], [70, -470], [20, -500], [-60, -512], [-140, -535], [-176, -580], [-140, -622], [-50, -622], [50, -604], [140, -612], [196, -655], [180, -710], [110, -738], [30, -742], [-40, -765], [-60, -815], [-20, -855], [40, -862]];
const hc = new THREE.CatmullRomCurve3(HR.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
export const hillRoad = []; { const L = hc.getLength(), n = Math.round(L / 3); const pts = hc.getSpacedPoints(n); let len = 0; pts.forEach((p, i) => { const q = pts[Math.min(n, i + 1)], o = pts[Math.max(0, i - 1)]; const d = hyp(q.x - o.x, q.z - o.z); hillRoad.push({ x: p.x, z: p.z, tx: (q.x - o.x) / d, tz: (q.z - o.z) / d, s: i * L / n, y: 0 }); });
  hillRoad.forEach(p => { const t = clamp((p.s - 38) / (L - 38)); p.y = 86 * (t * t * (3 - 2 * t) * .25 + t * .75); if (p.s < 38) p.y = 0; }); }
export const HILLTOP = { x: 40, z: -885, y: 86, r: 34 };
const hrGrid = new Map(); hillRoad.forEach((p, i) => { const k = Math.floor(p.x / 30) + ',' + Math.floor(p.z / 30); (hrGrid.get(k) || hrGrid.set(k, []).get(k)).push(i); });
export function nearHill(x, z) { // nearest point on hill road within ~30-60 m
  const gx = Math.floor(x / 30), gz = Math.floor(z / 30); let b = null, bd = 1e9;
  for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const l = hrGrid.get((gx + a) + ',' + (gz + c)); if (l) for (const i of l) { const p = hillRoad[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = i; } } }
  if (b === null) return null; const p = hillRoad[b]; const along = (x - p.x) * p.tx + (z - p.z) * p.tz, q = hillRoad[clamp(b + (along > 0 ? 1 : -1), 0, hillRoad.length - 1)];
  const t = clamp(Math.abs(along) / 3); const lat = (x - p.x) * -p.tz + (z - p.z) * p.tx; return { i: b, d: Math.abs(along) > 4 ? Math.sqrt(bd) : Math.abs(lat), lat, y: lerp(p.y, q.y, t), p };
}
export const ROADW = 4.8;
function rawHill(x, z) {
  const dn = Math.max(0, RECT.z0 - z), dw = Math.max(0, RECT.x0 - x), de = Math.max(0, x - RECT.x1);
  const south = sstep(330, 60, z), edge = Math.min(1, hyp(dn, dw, de) / 60);
  const n = fbm(x * .0045 + 9, z * .0045 + 3, 4), n2 = fbm(x * .02, z * .02, 3) - .5;
  const up = sstep(0, 420, dn) * 112 * (.55 + .9 * n) + sstep(380, 700, dn) * 60 * n;
  const side = sstep(10, 330, Math.max(dw, de)) * 58 * (.4 + 1.1 * n) * south;
  let h0 = Math.max(up, side * (1 - sstep(0, 400, dn)) + up * sstep(0, 400, dn)) + n2 * 9 * edge * sstep(5, 80, hyp(dn, dw, de)) * Math.max(.15, south); let h = h0;
  { // keep the view from the observatory down to the bay open
    const t = clamp((RECT.z0 - z) / 440), cap = 3 + 74 * Math.pow(t, 1.15) + n2 * 6, w = (1 - sstep(170, 330, Math.abs(x - 40))) * (z < RECT.z0 && z > -880 ? 1 : 0); if (h > cap) h = lerp(h, cap + (h - cap) * .06, w * (1 - sstep(-850, -905, z))); }
  return h;
}
export function beachH(x, z) { const d = z - RECT.z1; return -1.0 - .1 * sstep(0, 12, d) - d * .021 - sstep(38, 130, d) * 9 + (noise2(x * .06, z * .06) - .5) * .3; }
/** terrain height outside the city slab */
export function terrainH(x, z) {
  const inX = sstep(RECT.x0 - 90, RECT.x0 - 10, x) * sstep(RECT.x1 + 90, RECT.x1 + 10, x);
  let h;
  if (z > RECT.z1) { const b = beachH(x, z); h = b; }
  else {
    h = rawHill(x, z);
    // side lands fall to the sea in the south
    const dside = Math.max(RECT.x0 - x, x - RECT.x1); if (dside > 0) { const k = sstep(170, RECT.z1, z); const b = -1.0 - .1 * 0; h = lerp(h, b + (noise2(x * .06, z * .06) - .5) * .3 * sstep(0, 5, dside), k * sstep(0, 14, dside)); }
  }
  // hill top plateau and road corridor
  const dt = hyp(x - HILLTOP.x, z - HILLTOP.z); if (dt < 90) h = lerp(HILLTOP.y, h, sstep(HILLTOP.r, 88, dt));
  const r = z < RECT.z0 + 4 ? nearHill(x, z) : null;
  if (r && r.d < 32) h = lerp(r.y, h, sstep(ROADW + 1.6, 30, r.d));
  return h;
}
export const PIER = { x0: -31, x1: -9, z0: RECT.z1, z1: 452, y: .5, hx: -20, hz: 430, hr: 30 };
export const MOLE = { x0: -404, x1: -396, z0: RECT.z1 - 1, z1: 420, y: .6 };
/** walkable / drivable ground height */
export const ramps = []; // stunt ramps: {x, z (foot of the ramp), h, len, w, H, s, k}
export const rampAt = (x, z) => { for (const r of ramps) { const dx = x - r.x, dz = z - r.z; if (dx * dx + dz * dz > 110) continue; const f = dx * r.s + dz * r.k, l = dx * r.k - dz * r.s; if (f >= 0 && f <= r.len && Math.abs(l) <= r.w / 2) return r; } return null; };
export function groundH(x, z) { const g = groundBase(x, z); if (!ramps.length) return g; const r = rampAt(x, z); if (!r) return g; const t = ((x - r.x) * r.s + (z - r.z) * r.k) / r.len; return Math.max(g, r.y + r.H * (.55 * t + .45 * t * t)); }
function groundBase(x, z) {
  if (x >= RECT.x0 && x <= RECT.x1 && z >= RECT.z0 && z <= RECT.z1) {
    const b = blockAt(x, z); if (b) return CURB; if (z > ZS[7] + AV) return CURB; // promenade
    if (x < XS[0] - ST || x > XS[8] + ST || z < ZS[0] - ST) { const r = z < ZS[0] && Math.abs(x - 80) < ROADW + 2; return r ? 0 : CURB; }
    return 0;
  }
  if (z > RECT.z1) {
    if ((x > PIER.x0 && x < PIER.x1 && z < PIER.z1) || hyp(x - PIER.hx, z - PIER.hz) < PIER.hr) return PIER.y;
    if (x > MOLE.x0 && x < MOLE.x1 && z < MOLE.z1 || hyp(x + 400, z - 426) < 14) return MOLE.y;
  }
  const r = z < RECT.z0 ? nearHill(x, z) : null; if (r && r.d < ROADW) return r.y;
  return terrainH(x, z);
}
export function blockAt(x, z) {
  for (const b of blocks) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) {
    const r = b.r, dx = Math.max(b.x0 + r - x, x - (b.x1 - r), 0), dz = Math.max(b.z0 + r - z, z - (b.z1 - r), 0);
    return dx * dx + dz * dz <= r * r ? b : null;
  }
  return null;
}
export function onRoad(x, z) { if (z < RECT.z0) { const r = nearHill(x, z); return !!r && r.d < ROADW; } return x > XS[0] - ST && x < XS[8] + ST && z > ZS[0] - ST && z < ZS[7] + AV && !blockAt(x, z); }

// ---------- lane graph ----------
export const nodes = [], lanes = [], conns = [];
export const nodeAt = (i, j) => nodes[j * XS.length + i];
export const BOX = 5.6; // stop line distance beyond the crossing kerb line
{
  for (let j = 0; j < ZS.length; j++) for (let i = 0; i < XS.length; i++) nodes.push({ id: nodes.length, i, j, x: XS[i], z: ZS[j], hx: XW[i], hz: ZW[j], in: [], out: [], arms: {}, signal: XW[i] === AV && ZW[j] === AV, res: [], conns: [], cross: { n: 0, s: 0, e: 0, w: 0 }, off: 0 });
  nodes.forEach(n => { if (n.signal) n.off = ((n.i * 5.5 + n.j * 7) % 36); });
  const edge = (A, B, w, armA, armB) => { // both directions
    for (const [a, b, aa, ab] of [[A, B, armA, armB], [B, A, armB, armA]]) {
      const dx = Math.sign(b.x - a.x), dz = Math.sign(b.z - a.z), rx = -dz, rz = dx; // right-hand side of travel
      const ha = (dx ? a.hx : a.hz) + BOX, hb = (dx ? b.hx : b.hz) + BOX, L = Math.abs(b.x - a.x) + Math.abs(b.z - a.z);
      (w === AV ? [2.95, 6.25] : [1.75]).forEach((o, k, arr) => {
        const l = { id: lanes.length, kind: 'lane', a, b, k, n: arr.length, av: w === AV, dx, dz, head: Math.atan2(dx, dz), x0: a.x + dx * ha + rx * o, z0: a.z + dz * ha + rz * o, len: L - ha - hb, armOut: aa, armIn: ab, cars: [], next: [], v: w === AV ? 13.5 : 9.5 };
        l.at = (s, o) => { o.x = l.x0 + dx * s; o.z = l.z0 + dz * s; o.h = l.head; return o; }; lanes.push(l); a.out.push(l); b.in.push(l); a.arms[aa] = 1; b.arms[ab] = 1;
      });
    }
  };
  for (let j = 0; j < ZS.length; j++) for (let i = 0; i < XS.length; i++) {
    if (hRoad(i, j)) edge(nodeAt(i, j), nodeAt(i + 1, j), ZW[j], 'e', 'w');
    if (vRoad(i, j)) edge(nodeAt(i, j), nodeAt(i, j + 1), XW[i], 's', 'n');
  }
  for (const n of nodes) {
    for (const l of n.in) l.solo = n.out.filter(o => o.b !== l.a).every(o => o.dx !== l.dx || o.dz !== l.dz) && new Set(n.out.filter(o => o.b !== l.a).map(o => o.b.id)).size === 1;
    for (const l of n.in) for (const o of n.out) {
      if (o.b === l.a) continue; const cr = l.dx * o.dz - l.dz * o.dx; // >0 right turn (z down)
      const turn = cr === 0 ? 's' : cr > 0 ? 'r' : 'l';
      if (turn === 's' && l.n === o.n && l.k !== o.k) continue; if (!l.solo) { if (turn === 'r' && (l.k !== l.n - 1 || o.k !== o.n - 1)) continue; if (turn === 'l' && (l.k !== 0 || o.k !== 0)) continue; }
      const ax = l.x0 + l.dx * l.len, az = l.z0 + l.dz * l.len, bx = o.x0, bz = o.z0; const N = 18, pts = []; const d = hyp(bx - ax, bz - az), k = turn === 's' ? d / 3 : d * .39;
      for (let q = 0; q <= N; q++) { const t = q / N, u = 1 - t, c0 = u * u * u, c1 = 3 * u * u * t, c2 = 3 * u * t * t, c3 = t * t * t; pts.push([ax * c0 + (ax + l.dx * k) * c1 + (bx - o.dx * k) * c2 + bx * c3, az * c0 + (az + l.dz * k) * c1 + (bz - o.dz * k) * c2 + bz * c3]); }
      const cum = [0]; for (let q = 1; q <= N; q++) cum.push(cum[q - 1] + hyp(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1]));
      const c = { id: conns.length, kind: 'conn', node: n, from: l, to: o, turn, pts, cum, len: cum[N], cars: [], v: turn === 's' ? l.v : turn === 'l' ? 7.2 : 5.4, conf: new Set(), armIn: l.armIn, armOut: o.armOut };
      c.at = (s, out) => { s = clamp(s, 0, c.len); let q = 1; while (q < N && cum[q] < s) q++; const t = (s - cum[q - 1]) / (cum[q] - cum[q - 1]); const p = pts[q - 1], r = pts[q]; out.x = lerp(p[0], r[0], t); out.z = lerp(p[1], r[1], t);
        const u = s / c.len, v = 1 - u; const ddx = 3 * v * v * l.dx * k + 6 * u * v * ((bx - o.dx * k) - (ax + l.dx * k)) + 3 * u * u * o.dx * k, ddz = 3 * v * v * l.dz * k + 6 * u * v * ((bz - o.dz * k) - (az + l.dz * k)) + 3 * u * u * o.dz * k; out.h = Math.atan2(ddx, ddz); return out; };
      conns.push(c); n.conns.push(c); l.next.push(c);
    }
    for (const a of n.conns) for (const b of n.conns) if (a !== b && a.from !== b.from) { let m = 1e9; for (const p of a.pts) for (const q of b.pts) m = Math.min(m, hyp(p[0] - q[0], p[1] - q[1])); if (m < 2.75) { a.conf.add(b); b.conf.add(a); } }
  }
}
/** signal state for an approach arm: 'g','y','r' ; period 36 s */
export function signal(n, arm, t) { const p = ((t + n.off) % 36 + 36) % 36, ns = arm === 'n' || arm === 's'; const q = ns ? p : (p + 18) % 36; return q < 13 ? 'g' : q < 16 ? 'y' : 'r'; }
/** shortest route over junctions: array of nodes */
export function route(fromN, toN) {
  const D = new Float32Array(nodes.length).fill(1e9), prev = new Int16Array(nodes.length).fill(-1), done = new Uint8Array(nodes.length); D[fromN.id] = 0;
  for (; ;) { let b = -1, bd = 1e9; for (let i = 0; i < D.length; i++) if (!done[i] && D[i] < bd) { bd = D[i]; b = i; } if (b < 0 || b === toN.id) break; done[b] = 1; const n = nodes[b]; for (const l of n.out) { const c = bd + (l.len + 20) * (l.av ? .85 : 1); if (c < D[l.b.id]) { D[l.b.id] = c; prev[l.b.id] = b; } } }
  const r = []; let c = toN.id; while (c >= 0) { r.unshift(nodes[c]); c = prev[c]; } return r;
}
export function nearNode(x, z) { let b = null, bd = 1e9; for (const n of nodes) { const d = hyp(n.x - x, n.z - z); if (d < bd) { bd = d; b = n; } } return b; }
/** nearest lane point */
export function nearLane(x, z, head = null) { let b = null, bd = 1e9, bs = 0; for (const l of lanes) { const s = clamp((x - l.x0) * l.dx + (z - l.z0) * l.dz, 0, l.len), px = l.x0 + l.dx * s, pz = l.z0 + l.dz * s; let d = hyp(px - x, pz - z); if (head !== null && Math.cos(head - l.head) < .3) d += 30; if (d < bd) { bd = d; b = l; bs = s; } } return { lane: b, s: bs, d: bd }; }
/** polyline for the GPS from a to b over the road network */
export function gps(ax, az, bx, bz) {
  const pts = []; const hill = (x, z) => z < RECT.z0; let end = null;
  let sx = ax, sz = az, ex = bx, ez = bz, pre = [], post = [];
  if (hill(ax, az)) { const r = nearHill(ax, az); if (r) for (let i = r.i; i >= 0; i -= 2) pre.push([hillRoad[i].x, hillRoad[i].z]); sx = 80; sz = -400; }
  if (hill(bx, bz)) { const r = nearHill(bx, bz), hi = r ? r.i : hillRoad.length - 1; for (let i = 0; i <= hi; i += 2) post.push([hillRoad[i].x, hillRoad[i].z]); ex = 80; ez = -400; }
  if (pre.length && post.length) { const a = nearHill(ax, az)?.i ?? 0, b = nearHill(bx, bz)?.i ?? hillRoad.length - 1, o = []; for (let i = a; a < b ? i <= b : i >= b; i += a < b ? 2 : -2) o.push([hillRoad[i].x, hillRoad[i].z]); return [[ax, az], ...o, [bx, bz]]; }
  const A = nearLane(sx, sz).lane, B = nearLane(ex, ez).lane; let best = null, bl = 1e9;
  const pr = (l, x, z) => { const s = clamp((x - l.x0) * l.dx + (z - l.z0) * l.dz, 0, l.len); return l.dx ? [l.x0 + l.dx * s, l.a.z] : [l.a.x, l.z0 + l.dz * s]; };
  let pa = pr(A, sx, sz); const pb = pr(B, ex, ez); const N0 = nearNode(sx, sz); let box = Math.abs(sx - N0.x) < N0.hx + 5 && Math.abs(sz - N0.z) < N0.hz + 5;
  if ((A.a === B.a && A.b === B.b) || (A.a === B.b && A.b === B.a)) best = [pa, pb];
  else for (const s of box ? [N0] : [A.a, A.b]) for (const e of [B.a, B.b]) { const r = route(s, e).map(n => [n.x, n.z]); const P = box ? [...(r.length > 1 ? r.slice(1) : []), pb] : [pa, ...r, pb]; if (box) P.unshift([sx, sz]); let L = 0; for (let i = 1; i < P.length; i++) L += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (L < bl) { bl = L; best = P; } }
  return [[ax, az], ...pre, ...best, ...post, [bx, bz]];
}

// ---------- static colliders ----------
const CS = 16, grid = new Map(); let stamp = 1;
export const colliders = [];
function put(c) { colliders.push(c); for (let gx = Math.floor(c.x0 / CS); gx <= Math.floor(c.x1 / CS); gx++) for (let gz = Math.floor(c.z0 / CS); gz <= Math.floor(c.z1 / CS); gz++) { const k = gx * 4096 + gz; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(c); } return c; }
export function addPoly(pts, y0, y1, extra) { // convex
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  let A = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; } if (A < 0) pts = pts.slice().reverse();
  const ax = pts.map((p, i) => { const q = pts[(i + 1) % pts.length], l = hyp(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; }); // outward normals
  return put({ t: 0, pts, ax, x0, x1, z0, z1, y0, y1, st: 0, ...extra });
}
export const addBox = (x0, z0, x1, z1, y0, y1, e) => addPoly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, e);
export const addCirc = (x, z, r, y0, y1, e) => put({ t: 1, x, z, r, x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0, y1, st: 0, ...e });
export function query(x0, z0, x1, z1, out = []) { out.length = 0; stamp++; for (let gx = Math.floor(x0 / CS); gx <= Math.floor(x1 / CS); gx++) for (let gz = Math.floor(z0 / CS); gz <= Math.floor(z1 / CS); gz++) { const l = grid.get(gx * 4096 + gz); if (l) for (const c of l) if (c.st !== stamp && !c.dead) { c.st = stamp; if (c.x1 >= x0 && c.x0 <= x1 && c.z1 >= z0 && c.z0 <= z1) out.push(c); } } return out; }
export function insidePoly(c, x, z) { if (c.t === 1) return hyp(x - c.x, z - c.z) < c.r; for (let i = 0; i < c.pts.length; i++) if ((x - c.pts[i][0]) * c.ax[i][0] + (z - c.pts[i][1]) * c.ax[i][1] > 0) return false; return true; }
/** push a circle out of the static world; returns [x,z,hit] */
const qb = [];
export function pushOut(x, z, r, y0, y1) {
  let hit = null; query(x - r, z - r, x + r, z + r, qb);
  for (const c of qb) {
    if (c.y1 < y0 || c.y0 > y1) continue;
    if (c.t === 1) { const dx = x - c.x, dz = z - c.z, d = hyp(dx, dz) || .001, R = r + c.r; if (d < R) { x = c.x + dx / d * R; z = c.z + dz / d * R; hit = c; } continue; }
    let best = -1e9, bi = -1; for (let i = 0; i < c.pts.length; i++) { const d = (x - c.pts[i][0]) * c.ax[i][0] + (z - c.pts[i][1]) * c.ax[i][1]; if (d > best) { best = d; bi = i; } }
    if (best >= r) continue;
    if (best <= 0) { x += c.ax[bi][0] * (r - best); z += c.ax[bi][1] * (r - best); hit = c; continue; }
    const p = c.pts[bi], q = c.pts[(bi + 1) % c.pts.length], ex = q[0] - p[0], ez = q[1] - p[1], t = clamp(((x - p[0]) * ex + (z - p[1]) * ez) / (ex * ex + ez * ez)), cx = p[0] + ex * t, cz = p[1] + ez * t, d = hyp(x - cx, z - cz) || .001;
    if (d < r) { x = cx + (x - cx) / d * r; z = cz + (z - cz) / d * r; hit = c; }
  }
  return [x, z, hit];
}
/** first solid hit distance along a ray (for the camera) */
export function rayStatic(ox, oy, oz, dx, dy, dz, max, step = .35) {
  query(Math.min(ox, ox + dx * max), Math.min(oz, oz + dz * max), Math.max(ox, ox + dx * max), Math.max(oz, oz + dz * max), qb); const L = qb.filter(c => !c.soft);
  for (let t = step; t < max; t += step) { const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t; for (const c of L) if (y > c.y0 && y < c.y1 && insidePoly(c, x, z)) return t - step; }
  return max;
}
