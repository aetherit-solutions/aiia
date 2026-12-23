import * as THREE from 'three';
import { clamp } from './util.js';
export const DUR = 10;
// flight line: over the roofs, down into the cross street, right turn into the avenue, climb out over the waterfront
const P = [[98, 41, 50], [82, 38.5, 48.5], [66, 33.5, 46.5], [50, 27.8, 43.8], [34, 20.2, 41.2], [20, 13, 40.2], [9, 8.6, 37], [2.6, 7.0, 29], [.4, 6.5, 18], [.1, 6.2, 6], [.5, 6.3, -6], [.3, 8.2, -18], [.1, 12.8, -30], [.6, 19.4, -42], [1.4, 26, -54], [2.2, 31.5, -66], [3, 36, -78], [4, 40, -92]].map(p => new THREE.Vector3(...p));
const curve = new THREE.CatmullRomCurve3(P, false, 'centripetal'); curve.arcLengthDivisions = 4000;
const LEN = curve.getLength(); const S0 = (() => { let u = 0, b = 1e9; for (let i = 0; i < 4000; i++) { const d = curve.getPointAt(i / 4000).distanceTo(P[2]); if (d < b) { b = d; u = i / 4000; } } return u * LEN; })();
const speed = y => 13.9 - (y - 6) * 0.07; // a little faster low down, slower when climbing; never abrupt
const HZ = 240, T0 = -1.5, T1 = DUR + 1.5, N = Math.round((T1 - T0) * HZ) + 1;
const raw = new Array(N); { let s = S0; const i0 = Math.round(-T0 * HZ); for (let i = i0; i < N; i++) { const p = curve.getPointAt(clamp(s / LEN)); raw[i] = p; s += speed(p.y) / HZ; } s = S0; for (let i = i0; i >= 0; i--) { const p = curve.getPointAt(clamp(s / LEN)); raw[i] = p; s -= speed(p.y) / HZ; } }
function gauss(a, sig) { const r = Math.ceil(sig * 3 * HZ), w = []; let W = 0; for (let i = -r; i <= r; i++) { const q = Math.exp(-.5 * (i / HZ / sig) ** 2); w.push(q); W += q; } return a.map((_, i) => { const o = new THREE.Vector3(); for (let k = -r; k <= r; k++) o.addScaledVector(a[clamp(i + k, 0, a.length - 1)], w[k + r] / W); return o; }); }
const pos = gauss(raw, .22);
const vel = pos.map((_, i) => pos[Math.min(N - 1, i + 1)].clone().sub(pos[Math.max(0, i - 1)]).multiplyScalar(HZ / 2));
const acc = gauss(vel.map((_, i) => vel[Math.min(N - 1, i + 1)].clone().sub(vel[Math.max(0, i - 1)]).multiplyScalar(HZ / 2)), .16);
const at = (a, t) => { const x = clamp((t - T0) * HZ, 0, N - 1.001), i = Math.floor(x); return a[i].clone().lerp(a[i + 1], x - i); };
const UP = new THREE.Vector3(0, 1, 0);
export const planePos = t => at(pos, t).add(new THREE.Vector3(Math.sin(t * 1.3) * .10, Math.sin(t * 2.1 + .6) * .13, Math.sin(t * 1.7 + 1) * .08));
export function planeQuat(t) {
  const f = at(vel, t).normalize(), a = at(acc, t); const right = new THREE.Vector3().crossVectors(f, UP).normalize();
  const bank = Math.atan2(a.dot(right), 11) * .95 + Math.sin(t * 2.6) * .07 + Math.sin(t * 4.3 + 1) * .035; // roll right for a right turn
  f.y += Math.sin(t * 2.1 + 1.4) * .035; f.normalize();
  const m = new THREE.Matrix4(), x = new THREE.Vector3().crossVectors(UP, f).normalize(), y = new THREE.Vector3().crossVectors(f, x); m.makeBasis(x, y, f);
  return new THREE.Quaternion().setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), bank));
}
// camera orbit around the plane: azimuth from behind (+ = right side), elevation, distance, look-ahead, look-up
const K = [[-1, 160, 3, 3.2, 0, .1], [0, 138, 5, 3.2, .1, .1], [1.0, 114, 7, 3.4, .2, .1], [2.0, 80, 11, 3.6, .4, .15], [3.0, 42, 15, 3.7, .7, .2], [4.0, 26, 25, 3.3, .9, .15], [5.0, 11, 22, 3.4, .9, .15], [6.2, 11, 18, 3.6, 1.4, .3], [7.4, 14, 11, 3.7, 1.5, .4], [8.6, 8, -4, 4.0, 1.3, -.1], [10, -4, -9, 4.9, 1.2, -.75], [11.5, -10, -10, 6, 1.2, -1]];
function key(t) { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const p = K[Math.max(0, i - 1)], a = K[i], b = K[i + 1], c = K[Math.min(K.length - 1, i + 2)], h = b[0] - a[0], u = clamp((t - a[0]) / h, 0, 1); return a.map((_, j) => { const m0 = i ? (b[j] - p[j]) / (b[0] - p[0]) : (b[j] - a[j]) / h, m1 = (c[j] - a[j]) / (c[0] - a[0] || 1), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * b[j] + (u3 - u2) * h * m1; }); }
const slow = gauss(vel, .35);
const camRaw = [], tgtRaw = [];
for (let i = 0; i < N; i++) { const t = T0 + i / HZ, k = key(clamp(t, -1, 11.5)), f = at(slow, t - .22).setY(0).normalize(), fl = at(slow, t).normalize(), r = new THREE.Vector3().crossVectors(f, UP), az = k[1] * Math.PI / 180, el = k[2] * Math.PI / 180, d = k[3], p = pos[i];
  camRaw.push(p.clone().addScaledVector(f, -d * Math.cos(az) * Math.cos(el)).addScaledVector(r, d * Math.sin(az) * Math.cos(el)).addScaledVector(UP, d * Math.sin(el)));
  tgtRaw.push(p.clone().addScaledVector(fl.setY(fl.y * .5), k[4]).addScaledVector(UP, k[5])); }
const cam = gauss(camRaw, .20), tgt = gauss(tgtRaw, .16);
export const camPos = t => at(cam, t).add(new THREE.Vector3(Math.sin(t * 1.9) * .03 + Math.sin(t * 4.1) * .008, Math.sin(t * 2.3 + 1) * .03 + Math.sin(t * 5.3) * .007, Math.sin(t * 1.6 + 2) * .03));
export const camTgt = t => at(tgt, t);
export const camRoll = t => { const f = at(slow, t).setY(0).normalize(), a = at(acc, t - .1), r = new THREE.Vector3().crossVectors(f, UP); return -clamp(a.dot(r) / 9.8, -1, 1) * .11; };
export const samplePts = () => { const o = []; for (let t = 0; t <= DUR; t += .25) { const p = at(pos, t); o.push({ x: p.x, z: p.z }); } return o; };
