import * as THREE from 'three';
import { rng, C, smooth, Batch, patch } from './util.js';
import { planePos, planeQuat } from './path.js';
const V3 = THREE.Vector3;
function paperTex() { const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), r = rng(3); x.fillStyle = '#fbf8f1'; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 14000; i++) { x.fillStyle = `rgba(${r() < .5 ? '120,100,80' : '255,255,255'},${r() * .06})`; x.fillRect(r() * 1024, r() * 1024, 1 + r() * 5, 1 + r()); } x.fillStyle = 'rgba(70,120,190,.42)'; for (let y = 24; y < 1024; y += 51.2) x.fillRect(0, y, 1024, 4.5); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t; }
export function makePlane(scene) {
  const L = 1.4, HS = .47, p = [], uv = [], col = [], id = [], flex = [];
  const patchGrid = (fn, uvf, shade, ns, nr) => { const o = p.length / 3; for (let i = 0; i <= ns; i++) for (let j = 0; j <= nr; j++) { const s = i / ns, r = j / nr, v = fn(s, r); p.push(...v); uv.push(...uvf(v)); const k = shade(s, r); col.push(k, k, k); flex.push(Math.abs(v[0]) / HS * Math.max(0, .5 - v[2] / L)); } for (let i = 0; i < ns; i++) for (let j = 0; j < nr; j++) { const a = o + i * (nr + 1) + j; id.push(a, a + nr + 1, a + 1, a + 1, a + nr + 1, a + nr + 2); } };
  for (const sd of [-1, 1]) {
    const inX = s => .008 + .034 * s, wing = (s, r, up = 0) => { const x = inX(s) + (HS - .034) * s * r; return [sd * x, .085 * s * r + .02 * Math.sin(Math.PI * r) * s + up, L / 2 - L * s]; };
    patchGrid((s, r) => wing(s, r), v => [v[0] * 1.0 + .5, v[2] * 1.0], (s, r) => 1 - .22 * Math.exp(-r * 9), 14, 8);
    // folded-over layer on the wing: ruled lines run at the mirrored angle, as on a real folded sheet
    patchGrid((s, r) => wing(s * (1 - .30 * r), r * .56, .007), v => { const a = 1.15; return [(v[0] * sd * Math.cos(a) + v[2] * Math.sin(a)), (-v[0] * sd * Math.sin(a) + v[2] * Math.cos(a))]; }, (s, r) => .955 - .14 * Math.exp(-r * 9) + (r > .95 ? .04 : 0), 14, 5);
    // keel side
    patchGrid((s, r) => [sd * (inX(s) * (1 - r) + .003), -.235 * s * r, L / 2 - L * s], v => [v[1] * 1.0 + .2, v[2] * 1.0], (s, r) => .80 + .17 * r, 14, 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(id);
  const base = Float32Array.from(p), m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ map: paperTex(), vertexColors: true, roughness: .78, color: '#eceae6', side: THREE.DoubleSide, emissive: new THREE.Color(.17, .155, .175) }), { occMin: .92, trans: .34, transTint: '1.0,0.74,0.45' })); m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
  return t => { const a = g.attributes.position.array; for (let i = 0; i < flex.length; i++) a[i * 3 + 1] = base[i * 3 + 1] + flex[i] * flex[i] * (.012 * Math.sin(t * 17 + base[i * 3 + 2] * 5 + (base[i * 3] > 0 ? 0 : 1.3)) + .014 * Math.sin(t * 4.1)); g.attributes.position.needsUpdate = true; g.computeVertexNormals(); m.material.emissiveIntensity = smooth(2.6, 3.8, t) * (1 - smooth(4.4, 5.0, t)); m.position.copy(planePos(t)); /* soft fill light in the street's shade */ m.quaternion.copy(planeQuat(t)); };
}

// ---------- cars: extruded side profile with wheel arches, tapered cabin, separate glass ----------
const TYPES = [
  { L: 4.3, W: 1.74, wb: [-1.3, 1.32], body: [[-2.1, .34], [-2.13, .72], [-2.02, .92], [-1.1, .98], [.95, .93], [1.75, .84], [2.08, .70], [2.12, .36]], cab: [[-1.95, .94], [-1.55, 1.40], [-.95, 1.47], [.05, 1.46], [1.0, .93]], y: 1.47 }, // hatch
  { L: 4.7, W: 1.80, wb: [-1.4, 1.42], body: [[-2.32, .36], [-2.35, .78], [-2.25, .96], [-1.45, 1.0], [1.0, .94], [1.95, .84], [2.28, .70], [2.32, .38]], cab: [[-1.75, .97], [-1.05, 1.40], [-.5, 1.45], [.2, 1.44], [1.12, .94]], y: 1.45 }, // saloon
  { L: 4.9, W: 1.90, wb: [-1.5, 1.55], body: [[-2.42, .40], [-2.45, .9], [-2.42, 1.10], [-1.2, 1.12], [1.2, 1.10], [2.05, .98], [2.38, .82], [2.42, .42]], cab: [[-2.38, 1.08], [-2.25, 1.92], [-2.0, 2.0], [.75, 1.98], [1.55, 1.08]], y: 2.0 }, // van
];
function carGeo(T) {
  const paint = new Batch(), dark = new Batch(), glass = new Batch(), glow = new Batch(), I = new THREE.Matrix4(), R = new THREE.Matrix4().makeRotationY(-Math.PI / 2), wh = C('#ffffff'), bk = C('#141517');
  const ex = (pts, w, bev, arches) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) s.lineTo(...pts[i]); if (arches) { for (const q of [...T.wb].reverse()) { s.lineTo(q + .40, .34); s.absarc(q, .34, .40, 0, Math.PI, false); } } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: w - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, -(w - 2 * bev) / 2); };
  const flat = g => { g = g.index ? g.toNonIndexed() : g; return g; };
  paint.geo(flat(ex(T.body, T.W, .06, true)), R, wh);
  const y0 = T.cab[0][1], top = T.y, tw = .80, wAt = y => T.W * (.93 - (1 - tw) * .75 * (y - y0) / (top - y0)); // cabin leans in
  const cg = ex(T.cab, T.W * .93, .05, false), P = cg.attributes.position; for (let i = 0; i < P.count; i++) { P.setZ(i, P.getZ(i) * wAt(P.getY(i)) / (T.W * .93)); } cg.computeVertexNormals(); paint.geo(flat(cg), R, wh);
  // glass: windscreen, rear screen, side windows. (z = along car, x = across)
  const c = T.cab, gl = C('#0b0f13'), mixp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], pane = (a, b, out) => { const [za, ya] = a, [zb, yb] = b, wa = wAt(ya) / 2 - .10, wb = wAt(yb) / 2 - .10; const nz = (yb - ya), ny = (za - zb), l = Math.hypot(nz, ny), s = out > 0 ? 1 : -1, oz = s * Math.abs(nz) / l * .062, oy = Math.abs(ny) / l * .062; const q = [[-wa, ya + oy, za + oz], [wa, ya + oy, za + oz], [wb, yb + oy, zb + oz], [-wb, yb + oy, zb + oz]]; if (s < 0) glass.quad(q[1], q[0], q[3], q[2], gl); else glass.quad(q[0], q[1], q[2], q[3], gl); };
  const n = c.length; pane(mixp(c[n - 1], c[n - 2], .12), mixp(c[n - 1], c[n - 2], .92), 1); pane(mixp(c[0], c[1], .30), mixp(c[0], c[1], .95), -1);
  const yb = y0 + .10, yt = top - .12, zAt = (a, b, y) => a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), zb0 = zAt(c[0], c[1], yb) + .12, zb1 = zAt(c[n - 1], c[n - 2], yb) - .14, zt0 = zAt(c[0], c[1], Math.min(yt, c[1][1])) + .12, zt1 = zAt(c[n - 1], c[n - 2], yt) - .10, cut = [0, .46, .5, 1];
  for (const s of [-1, 1]) for (const [a, b] of [[cut[0], cut[1]], [cut[2], cut[3]]]) { const o = .058, xb = s * (wAt(yb) / 2 + .006), xt = s * (wAt(yt) / 2 + .006), q = [[xb, yb, zb0 + (zb1 - zb0) * a], [xb, yb, zb0 + (zb1 - zb0) * b], [xt, yt, zt0 + (zt1 - zt0) * b], [xt, yt, zt0 + (zt1 - zt0) * a]]; if (s > 0) glass.quad(q[1], q[0], q[3], q[2], gl); else glass.quad(q[0], q[1], q[2], q[3], gl); }
  for (const z of T.wb) for (const s of [-1, 1]) { const m = new THREE.Matrix4().makeRotationZ(-s * Math.PI / 2).setPosition(s * (T.W / 2 - .10), .33, z); dark.geo(new THREE.CylinderGeometry(.33, .33, .22, 20), m, bk); dark.geo(new THREE.CylinderGeometry(.20, .22, .03, 12), new THREE.Matrix4().makeRotationZ(-s * Math.PI / 2).setPosition(s * (T.W / 2 + .015), .33, z), C('#8d9094')); }
  const zf = T.body[7][0], zr = T.body[0][0]; dark.box(0, .28, zf + .02, T.W * .82, .20, .12, bk, ''); dark.box(0, .30, zr - .02, T.W * .82, .20, .12, bk, ''); dark.box(0, .54, zf + .055, T.W * .42, .13, .03, bk, ''); dark.bb(-T.W / 2 + .12, .22, zr + .1, T.W / 2 - .12, .5, zf - .1, bk, 'U');
  for (const s of [-1, 1]) { dark.box(s * (T.W / 2 + .10), y0 + .02, zAt(c[n - 1], c[n - 2], y0 + .1) - .25, .20, .13, .10, bk, ''); glow.box(s * T.W * .36, .60, zf + .035, .34, .13, .06, new THREE.Color(9, 7.6, 5.2), ''); glow.box(s * T.W * .39, .70, zr - .06, .26, .15, .05, new THREE.Color(3.6, .10, .05), ''); }
  dark.box(0, .55, zr - .065, .5, .12, .02, C('#cfc9b8'), '');
  return { paint, dark, glass, glow };
}
const CARCOL = ['#a8231c', '#e9e4da', '#23446b', '#2f5d4d', '#c98a2a', '#3a3d42', '#8fa3ad', '#6d1f2a', '#d9c9a5', '#4b6f8c'];
// constant speeds for the whole clip, no braking. dir: heading; kind 0-2; v m/s
export const MOVING = [
  ['N', 1.6, 28, 7.4, 0, 0], ['N', 1.6, 9, 7.4, 1, 1], ['N', 1.6, -13, 7.4, 2, 4], ['N', 1.6, -36, 7.4, 0, 6], ['N', 1.6, 91, 7.4, 1, 5], ['N', 1.6, 118, 7.4, 0, 2],
  ['S', -1.6, -57, 8.4, 1, 2], ['S', -1.6, -41, 8.4, 0, 3], ['S', -1.6, -20, 8.4, 0, 8], ['S', -1.6, 48, 8.4, 2, 1], ['S', -1.6, 64, 8.4, 1, 7],
  ['W', 37.8, 27, 7.8, 1, 0], ['W', 37.8, 13, 7.8, 0, 9], ['W', 37.8, -22, 7.8, 2, 1], ['W', 37.8, -48, 7.8, 0, 7], ['W', 37.8, 108, 7.8, 0, 3], ['E', 42.2, -30, 7.8, 0, 4], ['E', 42.2, -14, 7.8, 1, 5], ['E', 42.2, 16, 7.8, 0, 1], ['E', 42.2, 32, 7.8, 2, 2], ['E', 42.2, 90, 7.8, 1, 8],
  ['N', 58.1, 180, 8, 0, 1], ['N', 58.1, 45, 8, 1, 6], ['N', 58.1, 30, 8, 2, 0], ['S', 53.9, 50, 8, 0, 2], ['S', 53.9, 66, 8, 1, 8], ['S', 109.9, 60, 8, 0, 0], ['N', 114.1, 170, 8, 1, 5], ['W', 89.8, 70, 8, 0, 7], ['W', 89.8, 14, 8, 2, 8], ['E', 94.2, 62, 8, 1, 4], ['E', 94.2, -62, 8, 0, 3], ['N', -53.9, 20, 8, 0, 4], ['S', -58.1, 60, 8, 1, 2],
  ['W', -66.2, 126, 8, 0, 1], ['W', -66.2, 150, 8, 1, 3], ['E', -61.8, -108, 8, 0, 0], ['E', -61.8, -126, 8, 2, 5],
];
// northbound cars turn left on to the waterfront road at the end of the avenue, still at constant speed
const TURN_Z = -58, TURN_R = 8.2;
export const carAt = (c, t) => { const [d, l, s, v] = c; if (d === 'N' && l === 1.6 && s - v * t < TURN_Z) { const q = TURN_Z - (s - v * t), a = Math.min(q / TURN_R, Math.PI / 2), e = Math.max(0, q - TURN_R * Math.PI / 2); return [l - TURN_R * (1 - Math.cos(a)) - e, TURN_Z - TURN_R * Math.sin(a), Math.PI + a]; } return d === 'N' ? [l, s - v * t, Math.PI] : d === 'S' ? [l, s + v * t, 0] : d === 'W' ? [s - v * t, l, -Math.PI / 2] : [s + v * t, l, Math.PI / 2]; };
export function makeCars(scene) {
  const r = rng(77), parked = []; for (const s of [-1, 1]) for (const [a, b] of [[-54, -22], [-1, 29], [51, 82]]) for (let z = a + 3; z < b - 2; z += 5.6) if (r.ch(.74)) parked.push([s * 4.1, z + r.r(-.3, .3), s > 0 ? Math.PI : 0, r.i(0, 2), r.i(0, 9)]);
  const mats = { paint: patch(new THREE.MeshStandardMaterial({ roughness: .5, metalness: .1, vertexColors: true })), dark: patch(new THREE.MeshStandardMaterial({ roughness: .7, vertexColors: true })), glass: patch(new THREE.MeshStandardMaterial({ roughness: .06, vertexColors: true })), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  const all = [...MOVING.map(c => ({ c, k: c[4], col: c[5] })), ...parked.map(p => ({ p, k: p[3], col: p[4] }))];
  const shadowTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.filter = 'blur(9px)'; x.fillStyle = '#000'; x.fillRect(14, 16, 36, 96); return new THREE.CanvasTexture(c); })();
  const blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 5.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: .72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), all.length); blob.frustumCulled = false; scene.add(blob);
  const sets = TYPES.map((T, k) => { const g = carGeo(T), list = all.map((a, i) => ({ ...a, i })).filter(a => a.k === k), ms = {}; for (const q in g) { const m = new THREE.InstancedMesh(g[q].geometry(), mats[q], list.length); m.castShadow = q === 'paint'; m.receiveShadow = q !== 'glow'; m.frustumCulled = false; if (q === 'paint') list.forEach((a, i) => m.setColorAt(i, C(CARCOL[a.col]))); scene.add(m); ms[q] = m; } return { list, ms }; });
  const m = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  return t => { for (const { list, ms } of sets) { list.forEach((a, i) => { const [x, z, ry] = a.c ? carAt(a.c, t) : a.p; m.makeRotationY(ry).setPosition(x, .0, z); for (const q in ms) ms[q].setMatrixAt(i, q === 'glow' && a.p ? zero : m); blob.setMatrixAt(a.i, m.makeRotationY(ry).setPosition(x, .03, z)); }); for (const q in ms) ms[q].instanceMatrix.needsUpdate = true; } blob.instanceMatrix.needsUpdate = true; };
}

// ---------- pedestrians ----------
export function makePeople(scene) {
  const r = rng(41), list = []; const add = (x, z, ry) => list.push({ x, z, ry, v: r.r(1.1, 1.5), ph: r() * 6.28, h: r.r(.92, 1.06), top: C(r.pick(['#a83a32', '#2d4a6b', '#d9c7a0', '#47614a', '#6a4a6b', '#c78a3a', '#3a3f46', '#dcd6cc', '#7a8fa0'])), leg: C(r.pick(['#2b3040', '#3a332d', '#51555c', '#6b5a48'])), hair: C(r.pick(['#2a1c14', '#4a2f1c', '#7a5530', '#1a1818', '#b8925a'])), skin: C(r.pick(['#e0b090', '#c98f6a', '#8d5a3c', '#f0c8a8', '#6b4430'])), still: false });
  for (const s of [-1, 1]) { for (const [a, b] of [[-58, -20], [-5, 33]]) for (let i = 0; i < 9; i++) { const d = r.ch(.5); const z = d ? r.r(a, b - 15) : r.r(a + 15, b); add(s * r.r(8.5, 9.35), z, d ? 0 : Math.PI); } }
  for (const zz of [33.0, 47.0]) for (const [a, b] of [[7, 49], [-49, -7]]) for (let i = 0; i < 6; i++) { const d = r.ch(.5), x = d ? r.r(a, b - 15) : r.r(a + 15, b); add(x, zz + r.r(-.4, .4), d ? Math.PI / 2 : -Math.PI / 2); }
  for (let i = 0; i < 16; i++) { const d = r.ch(.5); add(r.r(-50, 55), r.r(-78, -76), d ? Math.PI / 2 : -Math.PI / 2); }
  const mt = patch(new THREE.MeshStandardMaterial({ roughness: .85 })), mk = (g, n) => { const m = new THREE.InstancedMesh(g, mt, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; }, n = list.length;
  const leg = mk(new THREE.CapsuleGeometry(.075, .70, 3, 8).translate(0, -.42, 0), n * 2), foot = mk(new THREE.BoxGeometry(.10, .08, .25).translate(0, -.85, .05), n * 2), arm = mk(new THREE.CapsuleGeometry(.05, .5, 3, 8).translate(0, -.28, 0), n * 2), torso = mk(new THREE.CapsuleGeometry(.17, .36, 4, 12).scale(1.12, 1, .72).translate(0, 1.18, 0), n), head = mk(new THREE.SphereGeometry(.115, 14, 10).scale(.92, 1.12, 1).translate(0, 1.66, .01), n), hair = mk(new THREE.SphereGeometry(.128, 14, 8, 0, 6.29, 0, 1.75).scale(.95, 1.08, 1.05).rotateX(-.35).translate(0, 1.675, -.012), n), neck = mk(new THREE.CylinderGeometry(.05, .055, .14, 8).translate(0, 1.50, 0), n);
  list.forEach((p, i) => { torso.setColorAt(i, p.top); head.setColorAt(i, p.skin); neck.setColorAt(i, p.skin); hair.setColorAt(i, p.hair); for (const k of [0, 1]) { leg.setColorAt(i * 2 + k, p.leg); foot.setColorAt(i * 2 + k, C('#1f1b18')); arm.setColorAt(i * 2 + k, p.top); } });
  const M = new THREE.Matrix4(), q = new THREE.Matrix4(), e = new THREE.Matrix4();
  return t => { list.forEach((p, i) => { const x = p.x + Math.sin(p.ry) * p.v * t, z = p.z + Math.cos(p.ry) * p.v * t, w = p.ph + t * p.v * 4.3, sw = Math.sin(w) * .46; M.makeRotationY(p.ry).scale(new V3(p.h, p.h, p.h)).setPosition(x, .15 + .02 * Math.abs(Math.cos(w)), z); for (const o of [torso, head, hair, neck]) o.setMatrixAt(i, M); for (const k of [0, 1]) { const s = k ? 1 : -1; q.copy(M).multiply(e.makeRotationX(s * sw).setPosition(s * .095, .90, 0)); leg.setMatrixAt(i * 2 + k, q); foot.setMatrixAt(i * 2 + k, q); q.copy(M).multiply(e.makeRotationX(-s * sw * .8).setPosition(s * .235, 1.42, 0)); arm.setMatrixAt(i * 2 + k, q); } }); for (const o of [leg, foot, arm, torso, head, hair, neck]) o.instanceMatrix.needsUpdate = true; };
}

// ---------- gulls over the waterfront ----------
export function makeBirds(scene) {
  const n = 13, r = rng(8), mt = patch(new THREE.MeshStandardMaterial({ color: '#e9e2da', roughness: .8, side: THREE.DoubleSide }), { trans: .5 }), g = s => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .16, s * .5, .1, .12, 0, 0, -.12, s * .5, .1, .12, s * 1.05, 0, -.10, s * .46, .08, -.10, 0, 0, -.12, s * .5, .1, .12, s * .46, .08, -.10], 3)); b.computeVertexNormals(); return b; };
  const W = [-1, 1].map(s => new THREE.InstancedMesh(g(s), mt, n)), body = new THREE.InstancedMesh(new THREE.SphereGeometry(.1, 10, 8).scale(1, .9, 3.4), mt, n); for (const o of [...W, body]) { o.frustumCulled = false; scene.add(o); }
  const L = Array.from({ length: n }, () => ({ R: r.r(12, 26), a: r() * 6.28, y: r.r(20, 31), w: r.r(.24, .34), p: r() * 6.28, f: r.r(8, 11), cx: r.r(-14, 26), cz: r.r(-112, -92) })), M = new THREE.Matrix4(), q = new THREE.Matrix4(), e = new THREE.Matrix4();
  return t => { L.forEach((b, i) => { const a = b.a + b.w * t; M.makeRotationY(-a).multiply(e.makeRotationZ(.35)).setPosition(b.cx + Math.cos(a) * b.R, b.y + Math.sin(t * .9 + b.p) * .8, b.cz + Math.sin(a) * b.R); body.setMatrixAt(i, M); const env = .35 + .65 * (.5 + .5 * Math.sin(t * 1.1 + b.p)), f = Math.sin(t * b.f + b.p) * .55 * env + .12; W[0].setMatrixAt(i, q.copy(M).multiply(e.makeRotationZ(-f))); W[1].setMatrixAt(i, q.copy(M).multiply(e.makeRotationZ(f))); }); for (const o of [...W, body]) o.instanceMatrix.needsUpdate = true; };
}
