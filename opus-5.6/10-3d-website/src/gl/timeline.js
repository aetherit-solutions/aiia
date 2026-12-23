import * as THREE from 'three';
// One unit of t is one chapter of the page. t = 0 hero ... t = 9 contact.

/** Keyframed values. 'mono' never overshoots, 'spline' keeps velocity through keys, 'lin' is linear. */
export function track(keys, mode = 'mono') {
  const T = keys.map((k) => k[0]), Y = keys.map((k) => [].concat(k[1])), n = T.length, dim = Y[0].length;
  const M = Y.map(() => new Array(dim).fill(0));
  for (let d = 0; d < dim; d++) {
    const s = []; for (let i = 0; i < n - 1; i++) s.push((Y[i + 1][d] - Y[i][d]) / (T[i + 1] - T[i]));
    for (let i = 0; i < n; i++) {
      if (mode === 'mono') M[i][d] = i === 0 || i === n - 1 || s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i]);
      else if (i === 0) M[i][d] = s[0]; else if (i === n - 1) M[i][d] = s[n - 2];
      else { const a = T[i] - T[i - 1], b = T[i + 1] - T[i]; M[i][d] = (s[i - 1] * b + s[i] * a) / (a + b); }
    }
  }
  const out = new Array(dim);
  return (t) => {
    if (t <= T[0]) return dim === 1 ? Y[0][0] : Y[0].slice();
    if (t >= T[n - 1]) return dim === 1 ? Y[n - 1][0] : Y[n - 1].slice();
    let i = 0; while (t > T[i + 1]) i++;
    const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u;
    for (let d = 0; d < dim; d++) out[d] = mode === 'lin' ? Y[i][d] + (Y[i + 1][d] - Y[i][d]) * u
      : (2 * u3 - 3 * u2 + 1) * Y[i][d] + (u3 - 2 * u2 + u) * h * M[i][d] + (3 * u2 - 2 * u3) * Y[i + 1][d] + (u3 - u2) * h * M[i + 1][d];
    return dim === 1 ? out[0] : out.slice();
  };
}
const colorTrack = (keys) => { const f = track(keys.map(([t, h]) => { const c = new THREE.Color(h); return [t, [c.r, c.g, c.b]]; })); return (t, c) => { const v = f(t); c.setRGB(v[0], v[1], v[2]); return c; }; };

// Camera: [t, position, target, portrait pull-back weight, sideways shift, vertical shift]
const CAM = [
  [0.00, [-2.6, 21.6, 45.6], [0.1, 22.9, 30], 0.86, 0.00, 0.13],
  [0.45, [-20, 33, 82], [0, 15, 22], 0.40, 0.08, 0.02],
  [1.00, [30, 36, 62], [0, -3, 0], 0.22, 0.17, 0],
  [1.50, [66, 30, 72], [0, 10, 0], 0.22, 0.17, 0],
  [2.00, [84, 42, 92], [0, 40, -2], 0.22, 0.18, 0],
  [2.55, [62, 84, 104], [4, 74, 10], 0.24, 0.05, 0],
  [3.00, [15, 91, 51], [8.2, 88.6, 29], 0.55, 0.02, 0.20],
  [3.25, [7, 121, 58], [2, 119, 18], 0.45, -0.04, 0.10],
  [3.45, [-8, 143, 62], [0, 129, 0], 0.40, -0.14, 0],
  [4.00, [-92, 40, 124], [0, 70, -4], 0.20, -0.18, 0],
  [4.50, [-70, 24, 215], [0, 62, 0], 0.18, -0.02, 0],
  [5.00, [38, 13, 272], [0, 53, 0], 0.14, 0.17, 0],
  [5.50, [50, 14, 262], [70, 50, 70], 0.14, 0.17, 0],
  [6.00, [28, 14, 236], [176, 37, 172], 0.20, 0.17, 0],
  [6.50, [-40, 22, 240], [-10, 34, 120], 0.24, 0, 0],
  [7.00, [-104, 15, 226], [-200, 13, 122], 0.24, -0.20, 0],
  [7.50, [-66, 72, 420], [-134, 14, 250], 0.26, 0, 0],
  [8.00, [2, 92, 606], [-46, 20, 385], 0.26, 0.21, 0],
  [8.50, [52, 62, 480], [36, 26, 340], 0.30, 0.02, 0.03],
  [9.00, [86.6, 33.0, 358.6], [89.6, 33.9, 340], 0.80, 0, 0.15],
];
/** Low-pass the path so the camera glides through its keys instead of pulsing at each one. */
function glide(f, sigma = 0.15, step = 0.03, end = 9) {
  const n = Math.round(end / step), r = Math.ceil((sigma * 3) / step), raw = [], out = [];
  for (let i = 0; i <= n; i++) raw.push(f(i * step));
  const at = (i, d) => (i < 0 ? 2 * raw[0][d] - raw[-i][d] : i > n ? 2 * raw[n][d] - raw[2 * n - i][d] : raw[i][d]);
  for (let i = 0; i <= n; i++) out.push([i * step, raw[0].map((_, d) => { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const g = Math.exp(-0.5 * ((k * step) / sigma) ** 2); s += g * at(i + k, d); w += g; } return s / w; })]);
  return track(out, 'spline');
}
export const camPos = glide(track(CAM.map((k) => [k[0], k[1]]), 'spline'));
export const camTgt = glide(track(CAM.map((k) => [k[0], k[2]]), 'spline'));
export const camW = track(CAM.map((k) => [k[0], k[3]]));
export const camShift = track(CAM.map((k) => [k[0], [k[4], k[5]]]));
export const camFov = track([[0, 34], [2, 38], [3, 36], [4, 44], [5, 40], [6, 40], [7, 38], [8, 38], [9, 34]]);

export const beamPos = track([[0, [0, 24, 30]], [0.45, [0, 14, 33]], [0.85, [4, 2.5, 36]], [2.45, [4, 2.5, 36]], [2.75, [2, 54, 34]], [3.0, [0, 90, 29]], [3.25, [0, 121, 20]], [3.45, [0, 134, 6]], [3.6, [0, 133, -6]], [3.72, [0, 129.2, -6]], [9, [0, 129.2, -6]]]);
export const clocks = {
  ground: track([[0.42, 0], [1.42, 1]], 'lin'),
  frame: track([[1.42, 0], [3.02, 1.09]], 'lin'),
  facade: track([[3.70, 0], [4.72, 1.06]], 'lin'),
  lights: track([[4.50, 0], [5.08, 1.05]], 'lin'),
  done: track([[4.25, 0], [4.7, 1]], 'lin'),
  signed: track([[2.66, 0], [2.98, 1]], 'lin'),
  night: track([[4.4, 0], [4.95, 1], [8.05, 1], [8.8, 0]]),
};

// ---- a day, a night and the next morning ----
const el = (a, e) => { const A = (a * Math.PI) / 180, E = (e * Math.PI) / 180; return [Math.sin(A) * Math.cos(E), Math.sin(E), -Math.cos(A) * Math.cos(E)]; }; // compass azimuth, 0 = north (-z)
export const sunDir = track([[0, el(128, 15)], [1, el(138, 34)], [2, el(172, 50)], [3, el(208, 40)], [4, el(238, 16)], [4.55, el(252, 3)], [4.8, el(256, -9)], [7.9, el(80, -9)], [8.4, el(92, -2)], [9, el(126, 13)]]);
export const haloDir = track([[0, el(38, 5)], [1, el(100, 28)], [2, el(172, 50)], [3, el(208, 40)], [4, el(238, 16)], [4.55, el(252, 3)], [4.8, el(256, -9)], [7.9, el(48, -5)], [8.4, el(42, 0)], [9, el(36, 5)]]);
export const sunInt = track([[0, 3.0], [1, 4.4], [2, 4.7], [3, 4.4], [4, 4.8], [4.45, 1.2], [4.66, 0], [8.35, 0], [9, 3.6]]);
export const sunCol = colorTrack([[0, '#ffdcbc'], [1, '#fff0dc'], [2, '#fff8ee'], [3, '#fff0d8'], [4, '#ffb676'], [4.6, '#ff7a48'], [8.4, '#ff9a6a'], [9, '#ffd0a8']]);
export const zenith = colorTrack([[0, '#6a94b4'], [1, '#5b93bd'], [2, '#3f7fb4'], [3, '#4583b4'], [4, '#3d78b3'], [4.5, '#35568c'], [4.75, '#182a55'], [5, '#0b1430'], [7.6, '#0a1230'], [8.3, '#2f5388'], [9, '#5f8cab']]);
export const horizon = colorTrack([[0, '#d3d3d2'], [1, '#d3e0e3'], [2, '#cde0e9'], [3, '#d6e1e3'], [4, '#efcdae'], [4.5, '#dba58f'], [4.75, '#7c6c8c'], [5, '#2b3556'], [7.6, '#27365a'], [8.35, '#a596b0'], [9, '#e4d5cb']]);
export const glowC = colorTrack([[0, '#c98458'], [1, '#e8c79c'], [2, '#7f7a70'], [3, '#a08e74'], [4, '#ff9f55'], [4.5, '#e8703f'], [4.78, '#6e3a34'], [5.05, '#120f1a'], [7.8, '#101225'], [8.4, '#cf7a5c'], [9, '#d59673']]);
export const ambient = track([[0, 0.75], [1, 1.0], [2, 1.05], [3, 1.0], [4, 0.85], [4.6, 0.5], [5, 0.2], [8, 0.2], [9, 0.75]]);
export const fogD = track([[0, 0.0011], [1, 0.0005], [2, 0.0004], [4, 0.0005], [5, 0.00055], [8, 0.00055], [9, 0.0005]]);
export const mist = track([[0, 0.024], [0.6, 0.008], [1, 0.0012], [2, 0], [4.5, 0.0005], [5, 0.0008], [7.4, 0.0004], [8, 0.0004], [8.6, 0.0016], [9, 0.0055]]);
export const exposure = track([[0, 1.0], [1, 1.06], [2, 1.08], [3, 1.06], [4, 1.0], [5, 1.12], [8, 1.12], [9, 1.0]]);
export const shadowR = track([[0, 26], [0.45, 60], [1, 60], [1.6, 85], [2.2, 170], [2.8, 150], [3.0, 90], [3.45, 190], [4, 230], [8, 230], [8.6, 60], [9, 28]]);
export const paper = track([[0, [226, 231, 231]], [2, [231, 238, 241]], [3, [231, 238, 240]], [4, [246, 232, 216]], [4.44, [240, 214, 196]], [4.56, [22, 26, 46]], [5, [12, 17, 36]], [8.36, [18, 26, 46]], [8.62, [238, 226, 216]], [9, [242, 231, 222]]], 'lin');
export const isDark = (t) => t > 4.5 && t < 8.49;
