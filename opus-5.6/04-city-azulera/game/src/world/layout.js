// The town plan. x grows towards the sea, z runs along the coast (metres).
import { clamp, smooth, lerp, fbm2, noise2 } from '../util.js';

export const SEA_Y = -2.2;
export const KERB = 0.13;
export const S1 = 0, S2 = -75, S3 = -150, S4 = -225;      // streets parallel to the coast
export const ZS = [-210, -126, -42, 42, 126, 210];          // streets climbing the hill
export const AVE = { x0: -9.6, x1: 7.2 };                   // avenue carriageway
export const ROAD_HALF = { s2: 5, s3: 5, s4: 4.2, cross: 4, end: 4.2 };
export const FRONT = { avenue: -16, promenade: 17 };        // building line / sea wall
export const Z0 = -217, Z1 = 217;

// Blocks: slab = pavement outline (kerb line), lot = building line
const cols = [
  { slab: [-70, -9.6], lot: [-67, -16] },
  { slab: [-145, -80], lot: [-142, -83] },
  { slab: [-220.8, -155], lot: [-217.6, -158] },
];
export const BLOCKS = [];
for (let c = 0; c < 3; c++) for (let r = 0; r < 5; r++) {
  const zl = r === 0 ? ZS[0] + ROAD_HALF.end : ZS[r] + ROAD_HALF.cross;
  const zh = r === 4 ? ZS[5] - ROAD_HALF.end : ZS[r + 1] - ROAD_HALF.cross;
  BLOCKS.push({ c, r, x0: cols[c].slab[0], x1: cols[c].slab[1], z0: zl, z1: zh, lx0: cols[c].lot[0], lx1: cols[c].lot[1], lz0: zl + 3, lz1: zh - 3, rad: 3.2 });
}

// street-level height profile: flat across each coast-parallel street, a steady climb between
function ramp(x, xa, xb, ha, hb) { // xa > xb (going inland)
  const t = clamp((xa - x) / (xa - xb), 0, 1), e = 0.14;
  let u; const k = 1 / (1 - e); // eased linear
  if (t < e) u = (k * t * t) / (2 * e); else if (t > 1 - e) u = 1 - (k * (1 - t) * (1 - t)) / (2 * e); else u = k * (t - e / 2);
  return lerp(ha, hb, u);
}
export function streetH(x) {
  if (x > -18) return 0;
  if (x > -67) return ramp(x, -18, -67, 0, 1.6);
  if (x > -83) return 1.6;
  if (x > -142) return ramp(x, -83, -142, 1.6, 7);
  if (x > -158) return 7;
  if (x > -217) return ramp(x, -158, -217, 7, 14.5);
  return 14.5;
}
export const shoreX = (z) => 72 + 5 * Math.sin(z * 0.021 + 0.6) + 3 * Math.sin(z * 0.051);

// natural ground outside the street grid
export function landH(x, z) {
  if (x > 17.4 && z > Z0 - 60 && z < 201) { // beach
    const sx = shoreX(z), t = (x - 17.4) / (sx - 17.4);
    let y = t < 1 ? lerp(-0.55, SEA_Y, Math.pow(clamp(t, 0, 1), 1.5)) : SEA_Y - (x - sx) * 0.075;
    y += (noise2(x * 0.32, z * 0.32) - 0.5) * 0.16 * smooth(18, 24, x) * (1 - smooth(sx - 14, sx - 4, x));
    if (z < Z0) y = lerp(y, headland(x, z), smooth(Z0, Z0 - 40, z));
    return Math.max(y, -9);
  }
  if (z >= 201 && x > 40) return -9; // harbour basin
  if (z < Z0) { const b = streetH(x), h = headland(x, z); return lerp(b, h, smooth(Z0 - 22, Z0 - 60, z)); }
  if (x < -248 || z > Z1 + 24) return hill(x, z);
  return streetH(x);
}
function headland(x, z) {
  const d = clamp((Z0 - 20 - z) / 170, 0, 1);
  const base = 34 * Math.sin(Math.min(1, d * 1.25) * Math.PI * 0.5) * smooth(118, 20, x + 30 * (noise2(z * 0.02, 4.4) - 0.5)) + (fbm2(x * 0.02, z * 0.02) - 0.45) * 14 * smooth(0, 0.3, d);
  const inland = streetH(x) + smooth(-240, -460, x) * 60;
  return Math.max(-9, base * 0.9 + inland * smooth(80, -10, x) - 9 * smooth(60, 125, x));
}
function hill(x, z) {
  const b = streetH(x);
  const up = smooth(-246, -520, x), n = fbm2(x * 0.011 + 5, z * 0.011);
  let h = b + up * (58 + 66 * n) + smooth(-250, -300, x) * (n - 0.4) * 22;
  if (z > Z1 + 24) h = lerp(h, b + smooth(Z1 + 24, Z1 + 160, z) * 40 * smooth(-60, -200, x), smooth(-300, -240, x));
  return h;
}

export function inSlab(b, x, z) {
  if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return false;
  const r = b.rad, dx = Math.max(b.x0 + r - x, 0, x - (b.x1 - r)), dz = Math.max(b.z0 + r - z, 0, z - (b.z1 - r));
  return dx * dx + dz * dz <= r * r;
}
// walkable extras (stairs, roof terraces, piers, decks) registered by the builders
export const platforms = [];
export function platformY(x, z, y) {
  let best = -Infinity;
  for (const p of platforms) {
    if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue;
    const py = p.ramp ? (p.ramp === 'x' ? lerp(p.ya, p.yb, (x - p.x0) / (p.x1 - p.x0)) : lerp(p.ya, p.yb, (z - p.z0) / (p.z1 - p.z0))) : p.y;
    if (py <= y + 0.75 && py > best) best = py;
  }
  return best;
}
export function baseY(x, z) {
  if (x > AVE.x1 && x <= 17.4 && z > Z0 - 8 && z < 201) return KERB;             // promenade
  if (z >= 201 && z < 332 && x > (z > 214.2 ? -16 : AVE.x1) && x <= 40) return KERB;     // quay
  if (x <= AVE.x1 && x > S4 - ROAD_HALF.s4 && z > Z0 + 2.8 && z < Z1 - 2.8) {
    const c = x > -72 ? 0 : x > -148 ? 1 : 2;
    const r = clamp(Math.floor((z + 210) / 84), 0, 4);
    const b = BLOCKS[c * 5 + r];
    return streetH(x) + (inSlab(b, x, z) ? KERB : 0);
  }
  if (x > -248 && x < AVE.x1 && z > Z0 - 22 && z < Z1 + 24) return streetH(x) + KERB; // outer pavements and gardens
  return landH(x, z);
}
export function groundY(x, z, y = 1e9) {
  const b = baseY(x, z);
  if (!platforms.length) return b;
  return Math.max(b, platformY(x, z, y));
}
export function surfaceKind(x, z) {
  if (x > 17.4 && z < 201 && z > Z0) return 'sand';
  if (x <= AVE.x1 && x > S4 - ROAD_HALF.s4 && z > Z0 + 2.8 && z < Z1 - 2.8) {
    const c = x > -72 ? 0 : x > -148 ? 1 : 2, r = clamp(Math.floor((z + 210) / 84), 0, 4);
    return inSlab(BLOCKS[c * 5 + r], x, z) ? 'pave' : 'road';
  }
  if (x < -248 || z < Z0 - 22) return 'grass';
  return 'pave';
}

// ---- static colliders in a hash grid ----
const CELL = 8, grid = new Map();
const key = (i, j) => i * 4096 + j;
function put(c, x0, x1, z0, z1) {
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
    const k = key(i + 1024, j + 1024); let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(c);
  }
}
export const colliders = [];
export function addBox(x0, x1, z0, z1, y0, y1, opt = {}) { const c = { t: 0, x0, x1, z0, z1, y0, y1, r: opt.r || 0, cam: opt.cam !== false, soft: !!opt.soft, tag: opt.tag }; colliders.push(c); put(c, x0, x1, z0, z1); return c; }
export function addCircle(x, z, r, y0, y1, opt = {}) { const c = { t: 1, x, z, r, y0, y1, cam: !!opt.cam, soft: !!opt.soft, tag: opt.tag }; colliders.push(c); put(c, x - r, x + r, z - r, z + r); return c; }
let stamp = 0;
export function near(x, z, rad, fn) {
  stamp++;
  for (let i = Math.floor((x - rad) / CELL); i <= Math.floor((x + rad) / CELL); i++) for (let j = Math.floor((z - rad) / CELL); j <= Math.floor((z + rad) / CELL); j++) {
    const a = grid.get(key(i + 1024, j + 1024)); if (!a) continue;
    for (const c of a) if (c.stamp !== stamp) { c.stamp = stamp; if (fn(c) === true) return true; }
  }
  return false;
}
// push a circle out of static geometry; returns true when something was hit
const _p = { x: 0, z: 0, nx: 0, nz: 0, hit: false };
export function resolveCircle(x, z, rad, y0, y1, skipSoft = false) {
  _p.x = x; _p.z = z; _p.hit = false; _p.nx = 0; _p.nz = 0;
  for (let it = 0; it < 2; it++) near(_p.x, _p.z, rad + 0.1, (c) => {
    if (c.y1 <= y0 || c.y0 >= y1 || (skipSoft && c.soft)) return;
    let qx, qz, rr = rad;
    if (c.t === 1) { qx = c.x; qz = c.z; rr += c.r; }
    else {
      const cr = Math.min(c.r, 6);
      qx = clamp(_p.x, c.x0 + cr, c.x1 - cr); qz = clamp(_p.z, c.z0 + cr, c.z1 - cr); rr += cr;
      if (qx === _p.x && qz === _p.z) { // centre is inside: leave through the nearest side
        const a = _p.x - c.x0, b = c.x1 - _p.x, d = _p.z - c.z0, e = c.z1 - _p.z, m = Math.min(a, b, d, e);
        if (m === a) { _p.x = c.x0 - rad; _p.nx = -1; _p.nz = 0; } else if (m === b) { _p.x = c.x1 + rad; _p.nx = 1; _p.nz = 0; } else if (m === d) { _p.z = c.z0 - rad; _p.nx = 0; _p.nz = -1; } else { _p.z = c.z1 + rad; _p.nx = 0; _p.nz = 1; }
        _p.hit = true; return;
      }
    }
    const dx = _p.x - qx, dz = _p.z - qz, d2 = dx * dx + dz * dz;
    if (d2 >= rr * rr) return;
    const d = Math.sqrt(d2) || 1e-4;
    _p.nx = dx / d; _p.nz = dz / d; _p.x = qx + _p.nx * rr; _p.z = qz + _p.nz * rr; _p.hit = true;
  });
  return _p;
}
export function blocked(x, z, rad, y0 = 0, y1 = 2) {
  return near(x, z, rad, (c) => {
    if (c.y1 <= y0 || c.y0 >= y1) return false;
    if (c.t === 1) return (x - c.x) ** 2 + (z - c.z) ** 2 < (rad + c.r) ** 2;
    const qx = clamp(x, c.x0, c.x1), qz = clamp(z, c.z0, c.z1); return (x - qx) ** 2 + (z - qz) ** 2 < rad * rad;
  });
}
