import { L } from '../gfx/textures.js';
import { rng, hex, mul, clamp } from '../util.js';
import { Path, band, sweep, wall, cap, hipRoof } from './geo.js';
import { baseY, addBox, addCircle, KERB } from './layout.js';
import { SHOPS, signUV, cellUV, posterUV } from './signs.js';

const WHITES = ['#f7f0e2', '#f3e7d2', '#efe6da', '#faf5ea', '#f1dfc4', '#e9e2d4'];
const TERRA = ['#d98a5e', '#cf7650', '#e2a274', '#c9694a', '#dc9568', '#e6b487', '#d9a05f'];
const SHUT = ['#1f4f9a', '#2b6c74', '#3d6b4a', '#7a4a2c', '#1d3f7c', '#5c7f86', '#8a3a28', '#e8e0cf'];
const FRAME = ['#f4eee0', '#efe7d6', '#3a2a1f', '#274b73', '#e9e2d2'];
const AWN = ['#2456a0', '#c4532f', '#1f7278', '#d98e2b', '#7c2f2c', '#4a7a4f', '#e0a08a'];
const STONE = '#efe2c8';
const P3 = (a, o, y) => [a.x + a.nx * o, y, a.z + a.nz * o];
let shopCursor = 0; const shopOrder = [0, 1, 6, 3, 9, 2, 10, 13, 4, 5, 8, 7, 14, 17, 15, 11, 12, 16, 19, 18];
export const anchors = { shopDoors: [], cafes: [], roofs: [] };

function railing(D, path, s0, s1, y, o, style, col, ret = 0) {
  if (style === 'stone') {
    D.set(L.STONE, STONE); band(D, path, s0, s1, y, y + 0.08, o - 0.16, o); band(D, path, s0, s1, y + 0.78, y + 0.9, o - 0.19, o + 0.03);
    const n = Math.max(2, Math.round((s1 - s0) / 0.3)); for (let i = 0; i <= n; i++) { const a = path.at(s0 + 0.08 + ((s1 - s0 - 0.16) * i) / n); D.lathe(a.x + a.nx * (o - 0.08), a.z + a.nz * (o - 0.08), [[0.05, 0.08], [0.075, 0.25], [0.035, 0.55], [0.055, 0.78]], 6, y); }
    return;
  }
  D.set(L.SMOOTH, col); band(D, path, s0, s1, y + 0.95, y + 1.0, o - 0.05, o); band(D, path, s0, s1, y + 0.08, y + 0.11, o - 0.035, o - 0.01, { noCaps: true });
  const n = Math.max(2, Math.round((s1 - s0) / 0.15)); const t = 0.011;
  const bar = (x, z) => D.box(x - t, x + t, y + 0.1, y + 0.95, z - t, z + t, 'TB');
  for (let i = 0; i <= n; i++) { const a = path.at(s0 + 0.02 + ((s1 - s0 - 0.04) * i) / n); bar(a.x + a.nx * (o - 0.025), a.z + a.nz * (o - 0.025)); }
  if (ret) for (const s of [s0, s1]) { const sg = s === s0 ? 1 : -1, a = path.at(s + sg * 0.025); band(D, path, Math.min(s, s + sg * 0.05), Math.max(s, s + sg * 0.05), y + 0.95, y + 1.0, 0, o); const k = Math.round(o / 0.15); for (let i = 1; i < k; i++) bar(a.x + a.nx * ((i * o) / k), a.z + a.nz * ((i * o) / k)); }
}
function balcony(ch, path, s0, s1, y, o, st, r) {
  const { big: B, det: D } = ch; B.set(L.STONE, STONE); band(B, path, s0, s1, y - 0.16, y, 0, o); B.set(L.PLASTER, mul(hex(STONE), 0.95)); band(B, path, s0 + 0.08, s1 - 0.08, y - 0.24, y - 0.16, 0, o - 0.1, { noTop: true });
  // brackets
  D.set(L.STONE, STONE); const n = Math.max(2, Math.round((s1 - s0) / 1.4)); for (let i = 0; i < n; i++) { const s = s0 + 0.25 + ((s1 - s0 - 0.5) * i) / (n - 1); band(D, path, s - 0.07, s + 0.07, y - 0.6, y - 0.24, 0, 0.12, {}); band(D, path, s - 0.07, s + 0.07, y - 0.42, y - 0.24, 0.12, o * 0.6, { y0b: y - 0.55 }); }
  railing(D, path, s0, s1, y, o - 0.02, st.rail, st.railCol, 1);
  if (r.chance(0.65)) for (let k = 0; k < r.int(1, 4); k++) { const a = path.at(r.range(s0 + 0.3, s1 - 0.3)), x = a.x + a.nx * (o - 0.26), z = a.z + a.nz * (o - 0.26); pot(D, x, y, z, r.range(0.7, 1), r); ch.plant(r.chance(0.35) ? 'bougain' : 'potplant', x, y + 0.24, z, r.range(0.4, 0.7)); }
}
export function pot(D, x, y, z, s, r) { D.set(L.TERRA, r && r.chance(0.3) ? '#6d8fc4' : '#d9875c'); D.lathe(x, z, [[0.1 * s, 0], [0.16 * s, 0.24 * s], [0.18 * s, 0.24 * s], [0.18 * s, 0.3 * s], [0.14 * s, 0.3 * s], [0.13 * s, 0.24 * s]], 8, y); D.set(L.SCRUB, '#5b4634'); D.disc(x, y + 0.255 * s, z, 0.135 * s, 8); }

function frame(D, G, path, o, col, room, st) {
  const { s0, s1, y0, y1 } = o, a = -0.15, b = -0.09, t = 0.065; D.set(L.SMOOTH, col);
  band(D, path, s0, s0 + t, y0, y1, a, b, { noTop: true, noBottom: true }); band(D, path, s1 - t, s1, y0, y1, a, b, { noTop: true, noBottom: true });
  band(D, path, s0 + t, s1 - t, y1 - t - (o.arch ? o.arch * 0.2 : 0), y1, a, b, { noCaps: true, noTop: true }); band(D, path, s0 + t, s1 - t, y0, y0 + t * 1.2, a, b, { noCaps: true, noBottom: true });
  const w = s1 - s0, n = w > 2.1 ? 3 : w > 0.8 ? 2 : 1; for (let i = 1; i < n; i++) { const m = s0 + (w * i) / n; band(D, path, m - 0.04, m + 0.04, y0 + t, y1 - t, a, b + 0.015, { noTop: true, noBottom: true }); }
  const tr = o.tall ? y0 + (y1 - y0) * 0.76 : y0 + (y1 - y0) * 0.66; band(D, path, s0 + t, s1 - t, tr - 0.025, tr + 0.025, a, b, { noCaps: true });
  if (o.tall) { const k = y0 + 0.42; band(D, path, s0 + t, s1 - t, y0, k, a, b - 0.01, { noCaps: true, noBottom: true }); }
  G.pane(path, s0, s1, y0, y1, -0.13, room);
}
function window_(ch, path, o, st, r, fine) {
  const { big: B, det: D, glass: G } = ch; const m = 0.5; const lit = r.chance(0.2) ? r.range(0.45, 1) : 0;
  frame(D, G, path, o, st.frame, { s0: o.s0 - m, s1: o.s1 + m, y0: o.tall ? o.y0 : o.y0 - 0.9, y1: o.y1 + 0.35, type: 8, seed: r.int(0, 255), lit }, st);
  if (!fine) return;
  if (!o.tall) { D.set(L.STONE, STONE); band(D, path, o.s0 - 0.1, o.s1 + 0.1, o.y0 - 0.09, o.y0, -0.12, 0.11); }
  if (st.surround) { D.set(st.surround === 'tile' ? st.tile : L.STONE, st.surround === 'tile' ? '#ffffff' : STONE); const w = 0.16, k = 0.035; if (!o.arch) band(D, path, o.s0 - w, o.s1 + w, o.y1, o.y1 + w, 0, k); band(D, path, o.s0 - w, o.s0, o.y0, o.y1, 0, k, { noTop: true }); band(D, path, o.s1, o.s1 + w, o.y0, o.y1, 0, k, { noTop: true }); }
  if (st.shut && !o.curve && !o.noShut) { const w = (o.s1 - o.s0) / 2 - 0.02, y1 = o.y1 - (o.arch || 0); D.set(L.SLATS, st.shut); for (const [a, b] of [[o.s0 - w - 0.05, o.s0 - 0.05], [o.s1 + 0.05, o.s1 + w + 0.05]]) { D.set(L.SLATS, st.shut); band(D, path, a + 0.06, b - 0.06, o.y0 + 0.08, y1 - 0.08, 0.03, 0.055, { noCaps: true }); D.set(L.SMOOTH, st.shut); band(D, path, a, a + 0.06, o.y0 + 0.02, y1, 0.02, 0.07); band(D, path, b - 0.06, b, o.y0 + 0.02, y1, 0.02, 0.07); band(D, path, a + 0.06, b - 0.06, o.y0 + 0.02, o.y0 + 0.09, 0.02, 0.07, { noCaps: true }); band(D, path, a + 0.06, b - 0.06, y1 - 0.07, y1, 0.02, 0.07, { noCaps: true }); } }
  if (!o.tall && fine && !o.curve && r.chance(0.2)) { // window box
    D.set(L.TERRA, '#c97a50'); band(D, path, o.s0 + 0.08, o.s1 - 0.08, o.y0 + 0.0, o.y0 + 0.2, 0.0, 0.2); const a = path.at((o.s0 + o.s1) / 2); for (const k of [-0.3, 0.3]) { const p = path.at((o.s0 + o.s1) / 2 + k); ch.plant('potplant', p.x + p.nx * 0.12, o.y0 + 0.17, p.z + p.nz * 0.12, 0.42); }
  }
}
function awning(ch, path, s0, s1, y, out, col, striped, r) {
  const D = ch.big; D.set(L.FABRIC, col, 0, striped ? 1 : 0); band(D, path, s0, s1, y - 0.62, y - 0.59, 0.02, out, { y0b: y - 0.03, y1b: y, back: false }); band(D, path, s0, s1, y - 0.86, y - 0.6, out - 0.02, out + 0.005, { back: true });
  for (const s of [s0 + 0.01, s1 - 0.01]) { const a = path.at(s); const A = P3(a, 0.02, y - 0.03), B = P3(a, out, y - 0.61), C = P3(a, 0.02, y - 0.61); const q = [0, 0, out, 0, out, 0, 0, 0.6]; D.quad(C, B, B, A, q); D.quad(B, C, A, B, q); }
  const E = ch.det; E.set(L.SMOOTH, '#3a3a3a'); for (const s of [s0 + 0.12, s1 - 0.12]) { const a = path.at(s); E.tube([P3(a, 0.02, y - 0.75), P3(a, out - 0.04, y - 0.66)], 0.016, 4); }
}
function wallLamp(ch, path, s, y) { const D = ch.det, a = path.at(s); D.set(L.SMOOTH, '#2b2f33'); D.tube([P3(a, 0, y), P3(a, 0.16, y + 0.1), P3(a, 0.26, y + 0.02)], 0.014, 4); const p = P3(a, 0.26, 0); D.lathe(p[0], p[2], [[0.09, -0.02], [0.02, 0.05]], 6, y); D.set(L.SMOOTH, '#ffdf9e', 110); D.lathe(p[0], p[2], [[0.03, -0.2], [0.07, -0.12], [0.07, -0.03]], 6, y); }

function shopFront(ch, path, s0, s1, y, h, st, r) { // one shop bay: returns its openings
  const w = s1 - s0, idx = shopOrder[shopCursor++ % shopOrder.length], shop = SHOPS[idx]; const ops = []; const dl = r.chance(0.5), dw = 1.15, arch = st.archShop && w > 3.4; const pad = 0.28;
  const ds0 = dl ? s0 + pad : s1 - pad - dw, ws0 = dl ? ds0 + dw + 0.34 : s0 + pad, ws1 = dl ? s1 - pad : ds0 - 0.34; const top = y + 2.75;
  const door = { s0: ds0, s1: ds0 + dw, y0: y, y1: top - (arch ? 0 : 0.0), door: 1, arch: arch ? 0.5 : 0, reveal: 0.35 }; const win = { s0: ws0, s1: ws1, y0: y + 0.5, y1: top, arch: arch ? 0.6 : 0, reveal: 0.22 };
  ops.push(door, win);
  return { ops, finish() {
    const { det: D, glass: G, sign: S } = ch, col = shop.fg === '#ffffff' ? '#333' : shop.bg; const fr = hex(['#2f2620', '#1f3a5c', '#245048', '#6b2f22', '#f0e8d8'][idx % 5]); const lit = 0.85; const room = { s0: s0 + 0.1, s1: s1 - 0.1, y0: y, y1: y + 3.05, type: shop.t, seed: idx * 9 + 3, lit };
    D.set(L.SMOOTH, fr); const a = -0.19, b = -0.11, t = 0.08; const cols = Math.max(2, Math.round((ws1 - ws0) / 1.3));
    for (let i = 0; i <= cols; i++) { const m = ws0 + t / 2 + ((ws1 - ws0 - t) * i) / cols; band(D, path, m - t / 2, m + t / 2, win.y0, win.y1, a, b, { noTop: true, noBottom: true }); }
    band(D, path, ws0, ws1, win.y0, win.y0 + 0.1, a, b + 0.03, { noCaps: true }); band(D, path, ws0, ws1, top - 0.62, top - 0.55, a, b, { noCaps: true }); band(D, path, ws0, ws1, top - 0.08, top, a, b, { noCaps: true });
    G.pane(path, ws0, ws1, win.y0, win.y1, -0.15, room);
    // door
    band(D, path, ds0, ds0 + 0.1, y, top, -0.32, -0.25, { noTop: true }); band(D, path, ds0 + dw - 0.1, ds0 + dw, y, top, -0.32, -0.25, { noTop: true }); band(D, path, ds0 + 0.1, ds0 + dw - 0.1, y, y + 0.34, -0.32, -0.26, { noCaps: true }); band(D, path, ds0 + 0.1, ds0 + dw - 0.1, y + 2.08, y + 2.17, -0.32, -0.25, { noCaps: true }); band(D, path, ds0 + 0.1, ds0 + dw - 0.1, top - 0.08, top, -0.32, -0.25, { noCaps: true });
    G.pane(path, ds0, ds0 + dw, y, top, -0.29, room);
    D.set(L.SMOOTH, '#c9a050'); { const p = path.at(dl ? ds0 + dw - 0.17 : ds0 + 0.17); D.tube([P3(p, -0.22, y + 0.85), P3(p, -0.22, y + 1.3)], 0.016, 5); }
    D.set(L.STONE, '#e9ddc6'); band(D, path, ds0 - 0.12, ds0 + dw + 0.12, y - 0.1, y + 0.02, -0.3, 0.16);
    band(D, path, ws0 - 0.06, ws1 + 0.06, win.y0 - 0.08, win.y0, -0.1, 0.09);
    // fascia sign: a real board, lettering from the atlas
    const bw = Math.min(w - 0.5, 4.6), bh = bw / 8, m = (s0 + s1) / 2, by = y + (arch ? 3.02 : 2.98); D.set(L.WOOD, fr); band(D, path, m - bw / 2 - 0.05, m + bw / 2 + 0.05, by - 0.05, by + bh + 0.05, 0, 0.07);
    const A = path.at(m - bw / 2), Bb = path.at(m + bw / 2); S.quad(P3(A, 0.078, by), P3(Bb, 0.078, by), P3(Bb, 0.078, by + bh), P3(A, 0.078, by + bh), signUV(idx), 0.35);
    if (st.awn && w > 3) { const c = AWN[idx % AWN.length]; awning(ch, path, s0 + 0.15, s1 - 0.15, by - 0.07, 1.45, c, r.chance(0.6), r); }
    else { wallLamp(ch, path, s0 + 0.2, y + 2.4); wallLamp(ch, path, s1 - 0.2, y + 2.4); }
    // projecting sign
    if (r.chance(0.45)) { const p = path.at(s0 + 0.06), q = [p.x + p.nx * 0.16, p.z + p.nz * 0.16], e = [p.x + p.nx * 0.96, p.z + p.nz * 0.96], u = signUV(idx), uc = [(u[0] + u[2]) / 2 - .11, u[1], (u[0] + u[2]) / 2 + .11, u[3]]; const y0 = y + 3.62, y1 = y0 + 0.36; const tx = p.nz * 0.03, tz = -p.nx * 0.03; D.set(L.SMOOTH, '#2b2b2b'); D.tube([P3(p, 0, y1 + 0.06), P3(p, 1.02, y1 + 0.06)], 0.018, 5); S.quad([q[0] + tx, y0, q[1] + tz], [e[0] + tx, y0, e[1] + tz], [e[0] + tx, y1, e[1] + tz], [q[0] + tx, y1, q[1] + tz], uc, 0.3); S.quad([e[0] - tx, y0, e[1] - tz], [q[0] - tx, y0, q[1] - tz], [q[0] - tx, y1, q[1] - tz], [e[0] - tx, y1, e[1] - tz], uc, 0.3); }
    const p = path.at((ds0 * 2 + dw) / 2); anchors.shopDoors.push({ x: p.x + p.nx * 1.0, z: p.z + p.nz * 1.0, nx: p.nx, nz: p.nz, y, name: shop.n, idx });
    const q = path.at((ws0 + ws1) / 2); anchors.cafes.push({ x: q.x, z: q.z, nx: q.nx, nz: q.nz, y, w: ws1 - ws0, t: shop.t, name: shop.n });
  } };
}

/* spec: { x0,x1,z0,z1, base, seed, front:{E,N,W,S} in 'shop' | 'door' | 'plain' | 'blind', r:[..4], floors, set:[...], top:'terrace'|'hip', kind } */
export function building(ch, b) {
  const r = rng(b.seed); const { big: B, det: D } = ch;
  const terra = b.color ? b.color === 'terra' : r.chance(0.42); const base = b.base; let lo = base; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) if (i % 8 === 0 || j % 8 === 0) lo = Math.min(lo, baseY(b.x0 - 0.4 + ((b.x1 - b.x0 + 0.8) * i) / 8, b.z0 - 0.4 + ((b.z1 - b.z0 + 0.8) * j) / 8));
  const st = {
    wall: hex(r.pick(terra ? TERRA : WHITES)), layer: r.chance(0.45) ? L.WORN : L.PLASTER, tile: r.pick([L.TILE_A, L.TILE_B, L.TILE_C]), shut: r.chance(0.68) ? hex(r.pick(SHUT)) : null, frame: r.pick(FRAME),
    surround: r.chance(0.35) ? 'tile' : r.chance(0.5) ? 'stone' : null, rail: r.chance(0.25) ? 'stone' : 'iron', railCol: r.pick(['#23303c', '#1f4a86', '#f1ece0', '#2a2a2a']), arch: r.chance(0.35), archShop: r.chance(0.5), awn: r.chance(0.72),
    ground: r.pick(['tile', 'tile', 'stone', 'same', 'same']), band: r.chance(0.7), upper: r.chance(0.2) ? 'tile' : 'same', bal: r.range(0.25, 0.75),
  };
  if (b.style) Object.assign(st, b.style); if (st.surround === 'tile' && (st.upper === 'tile')) st.surround = 'stone';
  const gh = b.gh || 4.15, fh = b.fh || 3.25; let y = base; let rect = [b.x0, b.x1, b.z0, b.z1]; const floors = b.floors; const plan = b.set || (floors >= 3 && r.chance(0.7) ? [floors - 1] : []); // floor numbers at which the front steps back
  const parap = 0.85; let path = null, rad = b.r;
  const levelTop = (p, yy, last) => { // terrace or flat roof with parapet
    B.set(L.TERRA, last ? '#ead9c2' : '#ffffff'); cap(B, p, yy + 0.02, -0.05);
    B.set(st.layer, st.wall); band(B, p, 0, p.len, yy - 0.05, yy + parap, -0.2, 0, { back: true, noTop: true, noBottom: true }); B.set(L.STONE, STONE); band(B, p, 0, p.len, yy + parap, yy + parap + 0.09, -0.25, 0.05);
  };
  for (let f = 0; f < floors; f++) {
    const stepped = plan.includes(f);
    if (f === 0 || stepped) {
      if (stepped) {
        levelTop(path, y, false); const old = rect.slice(), d = b.inset || r.range(2.6, 3.4); rect = rect.slice();
        if (b.front.E && b.front.E !== 'blind' && !(b.noStep || '').includes('E')) rect[1] -= d; if (b.front.W && b.front.W !== 'blind') rect[0] += d; if (b.front.N && b.front.N !== 'blind') rect[2] += d; if (b.front.S && b.front.S !== 'blind') rect[3] -= d; if (rect[1] - rect[0] < 6 || rect[3] - rect[2] < 5.5) { rect = [Math.min(old[1] - 6, old[0] + 1.2), old[1] - 1.2, Math.min(old[3] - 5.5, old[2] + 1.2), old[3] - 1.2]; }
        rad = rad.map((q) => Math.max(0.5, q * 0.8)); terraceProps(ch, old, rect, y + 0.02, r, st);
        addBox(rect[0], rect[1], rect[2], rect[3], y, y + 40, { r: Math.min(...rad) });
      }
      path = new Path(...rect, rad);
    }
    const h = f === 0 ? gh : fh, y1 = y + h; const ops = [], shops = []; const bals = [];
    for (const side of ['E', 'N', 'W', 'S']) {
      const kind = b.front[side] || 'plain', [sa, sb] = path.side[side], len = sb - sa; if (len < 1.6) continue;
      if (f === 0 && kind === 'shop') { const n = Math.max(1, Math.round((len - 0.6) / 5.4)), w = (len - 0.5) / n; for (let i = 0; i < n; i++) { const s = shopFront(ch, path, sa + 0.25 + i * w + 0.12, sa + 0.25 + (i + 1) * w - 0.12, y, h, st, r); shops.push(s); ops.push(...s.ops); } continue; }
      if (kind === 'blind') { if (f > 0 && f >= floors - 1 && r.chance(0.6)) { const m = sa + len * r.range(0.3, 0.7); ops.push({ s0: m - 0.45, s1: m + 0.45, y0: y + 1.1, y1: y + 2.3, noShut: 1 }); } continue; }
      const n = Math.max(1, Math.floor((len - 0.5) / (st.shut ? 3.1 : 2.7))), w = len / n; let doorAt = -1;
      if (f === 0 && kind === 'door') { let bd = 9; for (let i = 0; i < n; i++) { const a = path.at(sa + (i + 0.5) * w), e = Math.abs(baseY(a.x + a.nx * 0.8, a.z + a.nz * 0.8) - y); if (e < bd - 0.02) { bd = e; doorAt = i; } } if (bd > 0.3) doorAt = -1; }
      for (let i = 0; i < n; i++) {
        const c = sa + (i + 0.5) * w, a = path.at(c), g = baseY(a.x + a.nx * 0.8, a.z + a.nz * 0.8);
        if (i === doorAt) { ops.push({ s0: c - 0.6, s1: c + 0.6, y0: y, y1: y + 2.6, arch: 0.45, door: 1, entry: 1, reveal: 0.3 }); continue; }
        const ww = clamp(w * 0.38, 0.95, 1.25) / 2; let o;
        if (f === 0) o = { s0: c - ww, s1: c + ww, y0: y + 1.25, y1: y + 2.95, arch: st.arch ? 0.35 : 0 };
        else { const tall = kind !== 'back' && kind !== 'plain' && r.chance(st.bal); o = { s0: c - ww, s1: c + ww, y0: tall ? y + 0.12 : y + 0.95, y1: y + 2.45, tall, arch: st.arch && f === floors - 1 ? 0.4 : 0 }; if (tall) bals.push([c - ww - 0.45, c + ww + 0.45, stepped]); }
        if (o.y0 < g + 0.35) continue; o.fine = kind !== 'back'; ops.push(o);
      }
    }
    // windows that wrap the rounded street corners
    if (b.corner) for (const cn of b.corner) { const nxt = { EN: ['E', 'N'], NW: ['N', 'W'], WS: ['W', 'S'], SE: ['S', 'E'] }[cn]; const s0 = path.side[nxt[0]][1]; let s1 = path.side[nxt[1]][0]; if (s1 < s0) s1 += path.len; const len = s1 - s0; if (len < 3.2) continue; const m = (s0 + s1) / 2, hw = Math.min(1.25, len * 0.28); const a = path.at(m), g = baseY(a.x + a.nx, a.z + a.nz);
      if (f === 0) { if (Math.abs(g - y) < 0.3) { ops.push({ s0: m - 0.75, s1: m + 0.75, y0: y, y1: y + 2.8, arch: 0.6, door: 1, entry: 1, reveal: 0.3, curve: 1 }); } else if (y + 1.2 > g + 0.4) ops.push({ s0: m - hw, s1: m + hw, y0: y + 1.2, y1: y + 2.9, curve: 1, fine: 1 }); } else { const bal = f === 1 || r.chance(0.6); ops.push({ s0: m - hw, s1: m + hw, y0: bal ? y + 0.12 : y + 0.95, y1: y + 2.45, tall: bal, curve: 1, fine: 1 }); if (bal) bals.push([m - hw - 0.7, m + hw + 0.7, stepped]); } }
    // walls
    const tiled = f === 0 ? st.ground === 'tile' : st.upper === 'tile'; const stone = f === 0 && st.ground === 'stone';
    B.set(tiled ? st.tile : stone ? L.STONE : st.layer, tiled ? '#ffffff' : stone ? '#f3e6cd' : st.wall);
    wall(B, path, f === 0 ? lo - 0.35 : y, y1, ops, { aoFoot: f === 0 || stepped, reveal: 0.2, revealSet: () => B.set(L.PLASTER, tiled || stone ? STONE : st.wall) });
    if (f === 0) { // plinth, broken at every opening that reaches the ground
      const cutsO = ops.filter((o) => o.y0 < y + 0.55).map((o) => [o.s0 - 0.02, o.s1 + 0.02]).sort((p, q) => p[0] - q[0]); D.set(L.STONE, '#d8c8aa'); let s = cutsO.length ? cutsO[0][1] : 0; const end = cutsO.length ? cutsO[0][0] + path.len : path.len;
      const rest = cutsO.slice(1); rest.push([end, end]); for (const [p, q] of rest) { if (p - s > 0.08) band(D, path, s, p, lo - 0.35, y + 0.42, 0, 0.05, { noBottom: true }); s = Math.max(s, q); }
    }
    for (const s of shops) s.finish();
    for (const o of ops) {
      if (o.entry) entry(ch, path, o, y, r, st); else if (!o.door && !(f === 0 && shops.some((s) => s.ops.includes(o)))) window_(ch, path, o, st, r, o.fine);
    }
    bals.sort((p, q) => p[0] - q[0]); for (let i = 0; i < bals.length; i++) { let [a, c, onT] = bals[i]; if (onT) continue; while (i + 1 < bals.length && bals[i + 1][0] - c < 0.75 && r.chance(0.7)) c = bals[++i][1]; balcony(ch, path, a, c, y + 0.1, r.range(0.85, 1.1), st, r); }
    // trims: one closed loop each, so they meet cleanly at every corner
    if (f === 0) { B.set(L.STONE, STONE); const yy = y1 - 0.12; sweep(B, path, [[0, yy - 0.1], [0.07, yy - 0.04], [0.07, yy + 0.05], [0.16, yy + 0.1], [0.16, yy + 0.19], [0, yy + 0.24]]); }
    else if (f < floors - 1 || b.top !== 'hip') { if (st.band && f < floors - 1) { D.set(st.tile, '#ffffff'); band(D, path, 0, path.len, y1 - 0.42, y1 - 0.02, 0, 0.03); D.set(L.STONE, STONE); band(D, path, 0, path.len, y1 - 0.02, y1 + 0.06, 0, 0.08); } }
    y = y1;
    if (f === floors - 1 || plan.includes(f + 1)) { B.set(L.STONE, STONE); sweep(B, path, [[0, y - 0.34], [0.05, y - 0.28], [0.05, y - 0.2], [0.14, y - 0.12], [0.24, y - 0.08], [0.24, y + 0.02], [0, y + 0.08]]); if (st.ground === 'tile' || st.band) { D.set(st.tile, '#ffffff'); band(D, path, 0, path.len, y - 0.62, y - 0.36, 0, 0.03); } }
  }
  // roof
  if (b.top === 'hip') { const s = Math.min(rect[1] - rect[0], rect[3] - rect[2]); B.set(L.ROOF, '#ffffff'); hipRoof(B, path, y + 0.1, s * 0.24, 0.5); D.set(L.PLASTER, st.wall); const cx = rect[0] + (rect[1] - rect[0]) * r.range(0.25, 0.4), cz = rect[2] + (rect[3] - rect[2]) * r.range(0.3, 0.7); D.cbox(cx, y + s * 0.2, cz, 0.7, s * 0.28 + 0.9, 0.7, 'B'); D.set(L.STONE, STONE); D.cbox(cx, y + s * 0.34 + 0.5, cz, 0.9, 0.12, 0.9); addBox(rect[0], rect[1], rect[2], rect[3], y, y + s * 0.15); }
  else { levelTop(path, y, true); if (!b.bareRoof) roofProps(ch, rect, y + 0.03, r, st, floors); }
  addBox(b.x0, b.x1, b.z0, b.z1, lo - 1, (plan.length ? base + gh + (plan[0] - 1) * fh : y) + parap, { r: Math.min(...b.r), tag: 'bld' });
  return { top: y, rect, st, path };
}
function entry(ch, path, o, y, r, st) {
  const D = ch.det, a = -0.3, b = -0.24; const col = r.pick(['#1f4f9a', '#2b6c4c', '#7a3a24', '#1c3c5c', '#8c5a2e']); D.set(L.WOOD, col); band(D, path, o.s0, o.s1, y, o.y1 - 0.52, a, b, { noCaps: true }); D.set(L.SMOOTH, hex(col).map((v) => v * 0.75)); const w = o.s1 - o.s0;
  for (const [p, q] of [[0.08, 0.46], [0.54, 0.92]]) for (const [u, v] of [[0.18, 0.85], [1.0, 1.95]]) { const s0 = o.s0 + p * w, s1 = o.s0 + q * w; band(D, path, s0, s1, y + u, y + v, b, b + 0.03); }
  ch.glass.pane(path, o.s0, o.s1, o.y1 - 0.56, o.y1, -0.27, { s0: o.s0 - 0.5, s1: o.s1 + 0.5, y0: y, y1: y + 3, type: 8, seed: r.int(0, 255), lit: 0.8 }); D.set(L.SMOOTH, col); band(D, path, o.s0, o.s1, o.y1 - 0.6, o.y1 - 0.52, a, b + 0.03, { noCaps: true });
  D.set(L.SMOOTH, '#d8b060'); const m = path.at((o.s0 + o.s1) / 2 + 0.08); D.cbox(m.x + m.nx * -0.2, y + 1.02, m.z + m.nz * -0.2, 0.05, 0.05, 0.05); D.set(L.STONE, STONE); band(D, path, o.s0 - 0.2, o.s1 + 0.2, y - 0.12, y + 0.03, -0.25, 0.25);
  band(D, path, o.s0 - 0.17, o.s0, y, o.y1 - 0.1, 0, 0.05); band(D, path, o.s1, o.s1 + 0.17, y, o.y1 - 0.1, 0, 0.05); wallLamp(ch, path, o.s0 - 0.38, y + 2.2); wallLamp(ch, path, o.s1 + 0.38, y + 2.2);
}
const parasolCols = ['#f0e2c4', '#2f63a8', '#d9734a', '#e9b05a', '#3f8f8a'];
export function parasol(D, x, y, z, r, s = 1) { D.set(L.WOOD, '#b98a58'); D.cyl(x, z, 0.03, y, y + 2.45 * s, 6, false); const col = r.pick(parasolCols), n = 8, R = 1.45 * s, yb = y + 2.05 * s, yt = y + 2.55 * s; D.set(L.FABRIC, col, 0, r.chance(0.35) ? 1 : 0); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, A = [x + Math.cos(a) * R, yb, z + Math.sin(a) * R], C = [x + Math.cos(b) * R, yb, z + Math.sin(b) * R], T = [x, yt, z]; const u = [0, 0, 0.88, 0, 0.44, 1.4, 0.44, 1.4]; D.quad(C, A, T, T, [0.88, 0, 0, 0, 0.44, 1.4, 0.44, 1.4]); D.quad(A, C, T, T, u, 0.55); const A2 = [A[0], yb - 0.17, A[2]], C2 = [C[0], yb - 0.17, C[2]]; D.quad(C2, A2, A, C); D.quad(A2, C2, C, A); } }
export function cafeSet(D, x, y, z, a, r) { // round table and two chairs facing each other along angle a
  D.set(L.SMOOTH, '#39424a'); D.cyl(x, z, 0.035, y, y + 0.72, 6, false); D.lathe(x, z, [[0.24, 0], [0.22, 0.03], [0.04, 0.05]], 10, y); D.set(L.STONE, '#f7f1e4'); D.cyl(x, z, 0.36, y + 0.72, y + 0.75, 14); D.disc(x, y + 0.72, z, 0.36, 14, true);
  D.set(L.SMOOTH, '#f8f4ea'); D.lathe(x + 0.12, z + 0.08, [[0.02, 0], [0.04, 0.07]], 7, y + 0.75); D.set(L.SMOOTH, '#c97f3a'); D.lathe(x - 0.13, z - 0.1, [[0.03, 0], [0.035, 0.13]], 7, y + 0.75);
  for (const s of [0, Math.PI]) chair(D, x + Math.cos(a + s) * 0.72, y, z + Math.sin(a + s) * 0.72, a + s, r.pick ? SEAT[r.int(0, 2)] : SEAT[0]);
}
const SEAT = ['#c98f55', '#2d5f9c', '#e9e0cc'];
export function chair(D, x, y, z, a, col) { // back towards direction a
  const c = Math.cos(a), s = Math.sin(a), P = (f, u, v) => [x + c * f - s * u, y + v, z + s * f + c * u]; D.set(L.SMOOTH, col); const t = 0.016;
  for (const [f, u] of [[-0.19, -0.19], [-0.19, 0.19]]) D.tube([P(f, u, 0), P(f, u, 0.41)], t, 5); for (const u of [-0.19, 0.19]) D.tube([P(0.24, u, 0), P(0.19, u, 0.41), P(0.25, u, 0.86)], t, 5); D.tube([P(0.25, -0.19, 0.86), P(0.27, 0, 0.89), P(0.25, 0.19, 0.86)], t, 5);
  const q = (f0, f1, v0, v1) => { const A = P(f0, -0.21, v0), B = P(f0, 0.21, v0), C = P(f1, 0.21, v1), E = P(f1, -0.21, v1); D.quad(A, B, C, E); D.quad(B, A, E, C); }; q(-0.21, 0.2, 0.42, 0.41); q(0.205, 0.245, 0.56, 0.82);
}
function terraceProps(ch, o, n, y, r, st) {
  const D = ch.det; const zones = []; if (o[1] - n[1] > 1.8) zones.push([n[1] + 0.3, o[1] - 0.35, o[2] + 0.5, o[3] - 0.5]); if (n[0] - o[0] > 1.8) zones.push([o[0] + 0.35, n[0] - 0.3, o[2] + 0.5, o[3] - 0.5]); if (n[2] - o[2] > 1.8) zones.push([n[0], n[1], o[2] + 0.35, n[2] - 0.3]); if (o[3] - n[3] > 1.8) zones.push([n[0], n[1], n[3] + 0.3, o[3] - 0.35]);
  for (const [x0, x1, z0, z1] of zones) {
    const lx = x1 - x0, lz = z1 - z0, L0 = Math.max(lx, lz), along = lz > lx; const at = (t, k) => (along ? [x0 + lx * k, z0 + lz * t] : [x0 + lx * t, z0 + lz * k]);
    if (r.chance(0.5) && L0 > 5) { const t0 = r.range(0.05, 0.3), t1 = t0 + 3.6 / L0; const A = at(t0, 0.02), C = at(t1, 0.95); const X0 = Math.min(A[0], C[0]), X1 = Math.max(A[0], C[0]), Zz0 = Math.min(A[1], C[1]), Zz1 = Math.max(A[1], C[1]); D.set(L.WOOD, '#caa27a'); for (const X of [X0, X1]) for (const Z of [Zz0, Zz1]) D.cbox(X, y + 1.2, Z, 0.11, 2.4, 0.11, 'B'); for (let i = 0; i <= 6; i++) { if (along) D.cbox((X0 + X1) / 2, y + 2.5, Zz0 + ((Zz1 - Zz0) * i) / 6, X1 - X0 + 0.4, 0.1, 0.07); else D.cbox(X0 + ((X1 - X0) * i) / 6, y + 2.5, (Zz0 + Zz1) / 2, 0.07, 0.1, Zz1 - Zz0 + 0.4); } D.cbox((X0 + X1) / 2, y + 2.41, Zz0, along ? X1 - X0 : X1 - X0 + 0.3, 0.1, 0.09); D.cbox((X0 + X1) / 2, y + 2.41, Zz1, X1 - X0 + 0.1, 0.1, 0.09); for (let i = 0; i < 4; i++) ch.plant('bougain', r.range(X0, X1), y + 2.35, r.range(Zz0, Zz1), r.range(0.8, 1.2)); const m = [(X0 + X1) / 2, (Zz0 + Zz1) / 2]; cafeSet(D, m[0], y, m[1], along ? Math.PI / 2 : 0, r); }
    else if (r.chance(0.6)) { const p = at(r.range(0.25, 0.5), 0.5); parasol(D, p[0], y, p[1], r); cafeSet(D, p[0] + (along ? 0 : 0.5), y, p[1] + (along ? 0.5 : 0), along ? 1.57 : 0, r); }
    const k = r.int(2, 5); for (let i = 0; i < k; i++) { const p = at(r.range(0.02, 0.98), 0.93); pot(D, p[0], y, p[1], 1.4, r); ch.plant(r.pick(['potplant', 'agave', 'bougain', 'potplant']), p[0], y + 0.36, p[1], r.range(0.7, 1.1)); }
  }
}
function roofProps(ch, q, y, r, st, floors) {
  const D = ch.det, w = q[1] - q[0], d = q[3] - q[2]; const at = (a, b) => [q[0] + w * a, q[2] + d * b]; const hx = r.pick([0.22, 0.75]), hz = r.pick([0.25, 0.72]); const h = at(hx, hz);
  D.set(L.PLASTER, st.wall); D.cbox(h[0], y + 1.15, h[1], 2.4, 2.3, 2.6, 'B'); D.set(L.STONE, STONE); D.cbox(h[0], y + 2.36, h[1], 2.7, 0.14, 2.9); D.set(L.WOOD, '#3f6f92'); D.cbox(h[0] + (hx < 0.5 ? 1.21 : -1.21), y + 0.98, h[1], 0.06, 1.95, 0.85, 'B');
  const others = [[1 - hx, hz], [1 - hx, 1 - hz], [hx, 1 - hz]]; for (const [a, b] of others) { const p = at(a, b), k = r();
    if (k < 0.28) { D.set(L.SMOOTH, '#d9dbd8'); for (const [i, j] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) D.cbox(p[0] + i, y + 0.35, p[1] + j, 0.08, 0.7, 0.08); D.set(L.STONE, '#e8e4da'); D.lathe(p[0], p[1], [[0.75, 0.7], [0.75, 1.9], [0.7, 2.0], [0, 2.12]], 14, y); }
    else if (k < 0.55) { D.set(L.SMOOTH, '#8a8d90'); for (const s of [-1.5, 1.5]) D.cyl(p[0] + s, p[1], 0.025, y, y + 1.8, 5); D.tube([[p[0] - 1.5, y + 1.75, p[1]], [p[0], y + 1.66, p[1]], [p[0] + 1.5, y + 1.75, p[1]]], 0.006, 3); let x = p[0] - 1.3; while (x < p[0] + 1.0) { const ww = r.range(0.35, 0.6), hh = r.range(0.5, 1.0); D.set(L.FABRIC, r.pick(['#f6f1e6', '#e9d3b4', '#7fa6cc', '#d9744f', '#f2ead8', '#b9c9c0'])); const A = [x, y + 1.7 - hh, p[1] + 0.05], B = [x + ww, y + 1.7 - hh, p[1] + 0.03], C = [x + ww, y + 1.7, p[1]], E = [x, y + 1.7, p[1]]; D.quad(A, B, C, E); D.quad(B, A, E, C); x += ww + 0.07; } }
    else if (k < 0.8) { parasol(D, p[0], y, p[1], r); cafeSet(D, p[0] + 0.55, y, p[1], 1.57, r); } else { for (let i = 0; i < 4; i++) { const x = p[0] + r.range(-1.2, 1.2), z = p[1] + r.range(-0.6, 0.6); pot(D, x, y, z, 1.4, r); ch.plant(r.pick(['potplant', 'agave']), x, y + 0.36, z, 0.9); } } }
  if (r.chance(0.6)) { const p = at(0.5, 0.5); D.set(L.SMOOTH, '#9a9da0'); D.cyl(p[0], p[1], 0.02, y, y + 2.6, 4); for (let i = 0; i < 4; i++) D.cbox(p[0], y + 2.0 + i * 0.16, p[1], 0.9 - i * 0.15, 0.015, 0.015); }
  anchors.roofs.push({ x: q[0], z: q[2], w, d, y });
}
export function garden(ch, x0, x1, z0, z1, r) { // wall closing the gap between two houses
  const y = Math.min(baseY(x0, z0), baseY(x1, z1)), t = Math.max(baseY(x0, z0), baseY(x1, z1)) + 3.0; const c = hex(r.pick(WHITES)); ch.big.set(L.WORN, c); ch.big.box(x0, x1, y - 0.5, t, z0, z1, 'BT'); ch.big.set(L.TERRA, '#d98a60'); ch.big.box(x0 - 0.05, x1 + 0.05, t, t + 0.09, z0 - 0.05, z1 + 0.05); addBox(x0, x1, z0, z1, y - 1, t);
  if (r.chance(0.55)) { const n = Math.max(1, Math.round(Math.max(x1 - x0, z1 - z0) / 2.2)); for (let i = 0; i < n; i++) ch.plant('bougain', x0 + (x1 - x0) * r(), t + 0.05, z0 + (z1 - z0) * r(), r.range(0.8, 1.3)); }
}
