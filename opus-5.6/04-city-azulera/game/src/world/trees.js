import * as THREE from 'three';
import { rng, hex, clamp } from '../util.js';
import { shared } from '../gfx/materials.js';

const N = 4, C = 256; // atlas cells
function leafAtlas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = N * C; const x = cv.getContext('2d'); const r = rng(31);
  const cell = (i, fn) => { x.save(); x.translate((i % N) * C, Math.floor(i / N) * C); x.beginPath(); x.rect(1, 1, C - 2, C - 2); x.clip(); fn(); x.restore(); };
  const leaf = (px, py, a, l, w, col) => { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .45, -w, l, 0); x.quadraticCurveTo(l * .45, w, 0, 0); x.fill(); x.strokeStyle = 'rgba(255,255,220,.18)'; x.lineWidth = 1; x.beginPath(); x.moveTo(2, 0); x.lineTo(l * .9, 0); x.stroke(); x.restore(); };
  const shade = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
  cell(0, () => { for (let k = 0; k < 1; k++) for (let i = 0; i < 46; i++) { const t = i / 46, py = C - 6 - t * (C - 14); const L = 112 * Math.pow(Math.sin(Math.PI * clamp(t * .86 + .12, 0, 1)), .55) * (.88 + .2 * r()); for (const s of [-1, 1]) { const a = s > 0 ? -.62 - .25 * t : Math.PI + .62 + .25 * t; leaf(C / 2, py, a + (r() - .5) * .14, L, 3.4, shade(74 + r() * 18, 40 + r() * 14, 25 + r() * 17)); } } x.fillStyle = '#a99a55'; x.beginPath(); x.moveTo(C / 2 - 4, C); x.lineTo(C / 2 + 4, C); x.lineTo(C / 2 + 1, 6); x.lineTo(C / 2 - 1, 6); x.fill(); });
  const cluster = (n, L, W, cols, R = 100) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R, px = C / 2 + Math.cos(a) * d, py = C / 2 + Math.sin(a) * d; const c = cols[Math.floor(r() * cols.length)]; leaf(px, py, a + (r() - .5) * 2.2, L * (.7 + .6 * r()), W * (.8 + .4 * r()), shade(c[0] + r() * 10, c[1], c[2] + r() * 12)); } };
  cell(1, () => { for (let i = 0; i < 520; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 92, px = C / 2 + Math.cos(a) * d, py = C / 2 + Math.sin(a) * d; x.strokeStyle = shade(88 + r() * 26, 32 + r() * 12, 20 + r() * 20); x.lineWidth = 2.2; x.beginPath(); x.moveTo(px, py); const b = a + (r() - .5) * 2; x.lineTo(px + Math.cos(b) * 26, py + Math.sin(b) * 26); x.stroke(); } });
  cell(2, () => { cluster(230, 34, 9, [[92, 42, 24], [84, 44, 30], [100, 38, 21]]); for (let i = 0; i < 7; i++) { x.fillStyle = '#f08a1c'; x.beginPath(); x.arc(40 + r() * 176, 40 + r() * 176, 10, 0, 7); x.fill(); x.fillStyle = 'rgba(255,230,160,.6)'; x.beginPath(); x.arc(38 + r() * 3 + 0, 0, 0, 0, 7); x.fill(); } });
  cell(3, () => { cluster(90, 24, 5, [[88, 36, 32]]); cluster(330, 17, 6, [[262, 46, 58], [270, 44, 64], [255, 42, 52]], 104); });
  cell(4, () => { cluster(90, 26, 8, [[96, 40, 28]]); cluster(260, 20, 8.5, [[322, 72, 46], [330, 74, 54], [314, 62, 42]], 104); });
  cell(5, () => cluster(260, 30, 8, [[96, 34, 24], [82, 38, 30], [110, 28, 26]]));
  cell(6, () => { for (let i = 0; i < 3; i++) { } const g = x.createLinearGradient(0, 0, C, 0); g.addColorStop(.25, '#5f7d63'); g.addColorStop(.5, '#8fae8c'); g.addColorStop(.75, '#4f6b55'); x.fillStyle = g; x.beginPath(); x.moveTo(C / 2 - 44, C); x.quadraticCurveTo(C / 2 - 66, C * .45, C / 2, 4); x.quadraticCurveTo(C / 2 + 66, C * .45, C / 2 + 44, C); x.fill(); x.strokeStyle = '#cfc88c'; x.lineWidth = 3; x.stroke(); });
  cell(7, () => { for (let i = 0; i < 90; i++) { const px = C / 2 + (r() - .5) * 90; x.strokeStyle = shade(52 + r() * 34, 34, 34 + r() * 26); x.lineWidth = 2.6; x.beginPath(); x.moveTo(px, C); x.quadraticCurveTo(px + (r() - .5) * 40, C * .5, px + (r() - .5) * 190, 14 + r() * 120); x.stroke(); } });
  cell(8, () => { x.fillStyle = '#7d6148'; x.fillRect(0, 0, C, C); for (let i = 0; i < 26; i++) { x.fillStyle = i % 2 ? '#94755a' : '#6a503b'; x.beginPath(); const y = i * 10; x.moveTo(0, y); for (let a = 0; a <= 8; a++) x.lineTo(a * 32, y + (a % 2 ? 5 : -3) + r() * 3); x.lineTo(C, y + 8); x.lineTo(0, y + 8); x.fill(); } });
  cell(9, () => { x.fillStyle = '#6c5140'; x.fillRect(0, 0, C, C); for (let i = 0; i < 90; i++) { x.strokeStyle = r() > .5 ? '#8b6a52' : '#4d392c'; x.lineWidth = 2 + r() * 4; const px = r() * C; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + 14, 80, px - 14, 160, px + (r() - .5) * 20, C); x.stroke(); } });
  cell(10, () => cluster(420, 15, 5, [[104, 32, 18], [96, 34, 23]], 104));
  // bleed leaf colour into the transparent texels so mip-maps do not go dark at the edges
  const im = x.getImageData(0, 0, N * C, N * C), d = im.data; for (let k = 0; k < N * N; k++) { const X = (k % N) * C, Y = Math.floor(k / N) * C; let s = [0, 0, 0, 0]; for (let j = 0; j < C; j += 2) for (let i = 0; i < C; i += 2) { const o = ((Y + j) * N * C + X + i) * 4; if (d[o + 3] > 128) { s[0] += d[o]; s[1] += d[o + 1]; s[2] += d[o + 2]; s[3]++; } } if (!s[3]) continue; for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { const o = ((Y + j) * N * C + X + i) * 4; if (d[o + 3] < 8) { d[o] = s[0] / s[3]; d[o + 1] = s[1] / s[3]; d[o + 2] = s[2] / s[3]; d[o + 3] = 0; } } }
  const tex = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), N * C, N * C, THREE.RGBAFormat); // unpremultiplied, so the bleed survives
  tex.flipY = true; tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 4; tex.needsUpdate = true; return tex;
}

class T { // tree geometry writer
  constructor() { this.P = []; this.Nn = []; this.U = []; this.K = []; this.S = []; this.I = []; }
  v(p, n, cell, u, v, k = 1, s = 0) { const e = .006; u = e + u * (1 - 2 * e); v = e + v * (1 - 2 * e); this.P.push(...p); this.Nn.push(...n); this.U.push(((cell % N) + u) / N, 1 - (Math.floor(cell / N) + 1 - v) / N); this.K.push(k, k, k); this.S.push(s); return this.P.length / 3 - 1; }
  q(a, b, c, d) { this.I.push(a, b, c, a, c, d); }
  tube(pts, rad, cell, seg = 7, vr = 1) { let prev; for (let i = 0; i < pts.length; i++) { const row = []; for (let j = 0; j <= seg; j++) { const a = (j / seg) * 6.2832, c = Math.cos(a), s = Math.sin(a); const vv = ((i * vr) % 2); row.push(this.v([pts[i][0] + c * rad[i], pts[i][1], pts[i][2] + s * rad[i]], [c, 0.1, s], cell, j / seg, vv > 1 ? 2 - vv : vv, i === 0 ? .7 : 1, 0)); } if (prev) for (let j = 0; j < seg; j++) this.q(prev[j + 1], prev[j], row[j], row[j + 1]); prev = row; } }
  card(p, n, size, cell, rot, r, k, s, cen) { const N0 = new THREE.Vector3(...n).normalize(), up = Math.abs(N0.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0); const X = new THREE.Vector3().crossVectors(up, N0).normalize(), Y = new THREE.Vector3().crossVectors(N0, X); const c = Math.cos(rot), t = Math.sin(rot); const ax = X.clone().multiplyScalar(c).addScaledVector(Y, t), ay = Y.clone().multiplyScalar(c).addScaledVector(X, -t); const id = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = [p[0] + (ax.x * a + ay.x * b) * size, p[1] + (ax.y * a + ay.y * b) * size, p[2] + (ax.z * a + ay.z * b) * size]; const m = [q[0] - cen[0], (q[1] - cen[1]) * 1.1 + .15, q[2] - cen[2]]; const l = Math.hypot(...m) || 1; id.push(this.v(q, [m[0] / l, m[1] / l, m[2] / l], cell, (a + 1) / 2, (b + 1) / 2, k, s)); } this.q(...id); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.K, 3)); g.setAttribute('aSway', new THREE.Float32BufferAttribute(this.S, 1)); g.setIndex(this.I); return g; }
}
function crown(t, r, cen, rad, n, size, cell, squash = .8, sway = .4, inner = .55) { for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996 + r() * .5, h = Math.sqrt(1 - y * y), d = r.range(inner, 1); const dir = [Math.cos(a) * h, y, Math.sin(a) * h]; const p = [cen[0] + dir[0] * rad * d, cen[1] + dir[1] * rad * squash * d, cen[2] + dir[2] * rad * d]; const n0 = [dir[0] + (r() - .5) * .9, dir[1] + (r() - .5) * .9, dir[2] + (r() - .5) * .9]; t.card(p, n0, size * r.range(.8, 1.2), cell, r() * 6.28, r, .55 + .45 * d * (.65 + .35 * (y * .5 + .5)), sway, cen); } }

export const KINDS = {
  palm: { d: 900, make(t, r) { const H = 9, pts = [], rad = []; for (let i = 0; i <= 9; i++) { const k = i / 9; pts.push([.55 * k * k, H * k, .12 * Math.sin(k * 3)]); rad.push(i === 0 ? .31 : .21 - .055 * k + (i === 9 ? .05 : 0)); } t.tube(pts, rad, 8, 8, 1); const top = [.55, H, .12 * Math.sin(3)];
    const nF = 23; for (let f = 0; f < nF; f++) { const tier = f / nF, az = f * 2.39996, up = 1.18 - 1.75 * tier + r.range(-.12, .12), L = r.range(3.3, 3.9) * (1 - .12 * (tier < .2 ? 1 : 0)), seg = 7; const ca = Math.cos(az), sa = Math.sin(az); let px = 0, py = 0, el = up; let prev = null; const W = .72; for (let i = 0; i <= seg; i++) { const u = i / seg; const w = W, sag = .16 + .10 * u; const c = [top[0] + ca * px, top[1] + py, top[2] + sa * px]; const nrm = [-Math.sin(el) * ca, Math.cos(el), -Math.sin(el) * sa]; const sx = -sa, sz = ca; const dr = w * .42; const k = .55 + .45 * Math.min(1, u * 2.5); const L1 = this_v(t, [c[0] + sx * w, c[1] - dr, c[2] + sz * w], [nrm[0] + sx * .5, nrm[1], nrm[2] + sz * .5], 0, u, k, u), M = this_v(t, c, nrm, .5, u, k, u), R1 = this_v(t, [c[0] - sx * w, c[1] - dr, c[2] - sz * w], [nrm[0] - sx * .5, nrm[1], nrm[2] - sz * .5], 1, u, k, u); if (prev) { t.q(prev[0], prev[1], M, L1); t.q(prev[1], prev[2], R1, M); } prev = [L1, M, R1]; const st = L / seg; px += Math.cos(el) * st; py += Math.sin(el) * st; el -= sag * (1 + .9 * u); } } } },
  pine: { d: 900, make(t, r) { const H = 7.2; t.tube([[0, 0, 0], [.12, 2, .05], [.3, 4.2, .1], [.38, H - .8, .1]], [.3, .22, .19, .14], 9, 8); for (let i = 0; i < 6; i++) { const a = i * 1.05; t.tube([[.33, 4.6 + (i % 3) * .3, .1], [.33 + Math.cos(a) * 1.3, 5.9, .1 + Math.sin(a) * 1.3], [.33 + Math.cos(a) * 2.2, 6.8, .1 + Math.sin(a) * 2.2]], [.1, .07, .04], 9, 5); } crown(t, r, [.38, H, .1], 3.2, 120, .95, 1, .34, .3, .35); } },
  jacaranda: { d: 900, make(t, r) { t.tube([[0, 0, 0], [.05, 1.3, .03], [.1, 2.5, 0]], [.22, .16, .15], 9, 8); const br = [[1.3, 4.3, .4], [-1.0, 4.5, .9], [-.4, 4.7, -1.2], [.8, 4.9, -.8]]; for (const b of br) { t.tube([[.1, 2.4, 0], [b[0] * .55, 3.4, b[2] * .55], b], [.12, .085, .05], 9, 6); crown(t, r, [b[0] * 1.15, b[1] + .45, b[2] * 1.15], 1.5, 30, .78, 3, .8, .4, .4); } crown(t, r, [0, 5.3, 0], 1.7, 30, .8, 3, .7, .4, .4); crown(t, r, [0, 4.5, 0], 1.6, 14, .7, 5, .7, .4, .2); } },
  orange: { d: 500, make(t, r) { t.tube([[0, 0, 0], [.03, 1.0, 0], [.02, 1.9, 0]], [.1, .075, .07], 9, 6); crown(t, r, [0, 2.75, 0], 1.12, 54, .52, 2, .95, .25, .55); } },
  cypress: { d: 900, make(t, r) { t.tube([[0, 0, 0], [0, 1, 0]], [.16, .13], 9, 6); for (let i = 0; i < 78; i++) { const k = i / 78, y = .5 + k * 8.2, R = .95 * Math.pow(Math.sin(Math.PI * clamp(.12 + k * .88, 0, 1)), .8) + .05, a = i * 2.4; t.card([Math.cos(a) * R * .7, y, Math.sin(a) * R * .7], [Math.cos(a), .25, Math.sin(a)], .72 * (1 - k * .35), 10, r() * 6, r, .6 + .4 * k, .25 * k, [0, y - .3, 0]); } } },
  bush: { d: 260, make(t, r) { crown(t, r, [0, .42, 0], .62, 26, .36, 5, .75, .12, .5); } },
  bougain: { d: 320, make(t, r) { crown(t, r, [0, 0, 0], .58, 20, .36, 4, .55, .15, .4); for (let i = 0; i < 6; i++) t.card([(r() - .5) * .9, -.45 - r() * .35, (r() - .5) * .3], [(r() - .5) * .6, .1, r() > .5 ? 1 : -1], .3, 4, r() * 6, r, .85, .15, [0, 0, 0]); } },
  potplant: { d: 130, make(t, r) { crown(t, r, [0, .32, 0], .36, 14, .26, 5, 1, .1, .4); } },
  agave: { d: 160, make(t, r) { for (let i = 0; i < 17; i++) { const a = i * 2.4, el = .35 + (i / 17) * .95, L = .85, w = .13; const d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)], s = [-Math.sin(a), 0, Math.cos(a)]; const n = [-Math.cos(a) * Math.sin(el), Math.cos(el), -Math.sin(a) * Math.sin(el)]; const P = (l, u, dy) => [d[0] * l + s[0] * u, d[1] * l + dy, d[2] * l + s[2] * u]; const ids = [t.v(P(0, -w, 0), n, 6, .1, 0, .6), t.v(P(0, w, 0), n, 6, .9, 0, .6), t.v(P(L, w, -.07), n, 6, .9, 1, 1), t.v(P(L, -w, -.07), n, 6, .1, 1, 1)]; t.q(...ids); } } },
  grass: { d: 120, make(t, r) { for (let i = 0; i < 5; i++) { const a = i * 1.26, s = .45; const c = Math.cos(a) * s, q = Math.sin(a) * s, o = [(r() - .5) * .3, 0, (r() - .5) * .3]; t.q(t.v([o[0] - c, 0, o[2] - q], [0, 1, 0], 7, 0, 0, .7), t.v([o[0] + c, 0, o[2] + q], [0, 1, 0], 7, 1, 0, .7), t.v([o[0] + c, s * 1.7, o[2] + q], [0, 1, 0], 7, 1, 1, 1, .2), t.v([o[0] - c, s * 1.7, o[2] - q], [0, 1, 0], 7, 0, 1, 1, .2)); } } },
};
function this_v(t, p, n, u, v, k, s) { const l = Math.hypot(...n); return t.v(p, [n[0] / l, n[1] / l, n[2] / l], 0, u, v, k, s); }

export class Forest {
  constructor() { this.items = {}; this.meshes = []; this.r = rng(9); }
  add(kind, x, y, z, s = 1, rot = null) { (this.items[kind] ||= []).push([x, y, z, s, rot ?? this.r() * 6.283]); }
  build(scene) {
    const map = leafAtlas();
    const mat = new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.78 });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uT = shared.time;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSway; uniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        { vec3 ip=instanceMatrix[3].xyz; float ph=ip.x*.31+ip.z*.17; transformed.x+=aSway*(.10*sin(uT*1.1+ph+position.y*.4)+.045*sin(uT*2.7+ph*2.+position.z)); transformed.y+=aSway*.05*sin(uT*1.9+ph+position.x*.8); }
        #endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 tx=vMapUv*${N * C}.; vec2 a=dFdx(tx), b=dFdy(tx); float lod=.5*log2(max(max(dot(a,a),dot(b,b)),1.)); diffuseColor.a*=1.+lod*.10; } if(vMapUv.y>.0){ float nd=length(vViewPosition); if(nd<3.4 && isOrthographic==false){ float th=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(th>smoothstep(1.3,3.4,nd)*.98+.0) discard; } }`)
        .replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;')
        .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*vec3(1.15,1.15,.55)*(.30*max(dot(-normal,directLight.direction),0.)+.12)*RECIPROCAL_PI*1.6;');
    };
    this.mat = mat; const CELL = 110, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(), P = new THREE.Vector3(), col = new THREE.Color();
    for (const kind in this.items) {
      const t = new T(); KINDS[kind].make(t, rng(kind.length * 7 + 3)); const g = t.geo(); const b = new Map();
      for (const it of this.items[kind]) { const k = Math.floor(it[0] / CELL) + ',' + Math.floor(it[2] / CELL); (b.get(k) || b.set(k, []).get(k)).push(it); }
      for (const list of b.values()) {
        const m = new THREE.InstancedMesh(g, mat, list.length); let cx = 0, cz = 0; list.forEach((it, i) => { P.set(it[0], it[1], it[2]); S.setScalar(it[3]); S.y *= 0.92 + 0.16 * this.r(); m.setMatrixAt(i, M.compose(P, Q.setFromAxisAngle(Y, it[4]), S)); const v = 0.84 + this.r() * 0.3; m.setColorAt(i, col.setRGB(v * (0.94 + this.r() * 0.14), v, v * 0.95)); cx += it[0]; cz += it[2]; });
        m.computeBoundingSphere(); m.receiveShadow = true; m.castShadow = kind !== 'grass'; m.layers.enable(1); m.name = 'tree-' + kind; m.matrixAutoUpdate = false; m.userData = { d: KINDS[kind].d }; scene.add(m); this.meshes.push(m);
      }
    }
  }
  cull(cam) { for (const m of this.meshes) { const s = m.boundingSphere; m.visible = s.center.distanceTo(cam) - s.radius < m.userData.d; } }
}
