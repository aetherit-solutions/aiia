// Air movement in the room. Shared by the cloth solver (worker) and the air-streak overlay (page).
// Coordinates: x along the rail, y up, z towards the viewer. Metres, seconds.

const N = 32, MASK = N - 1;
let noise = null;

function buildNoise() {
  // Three independent smooth random fields on a repeating 32^3 lattice.
  let s = 1234567;
  const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  noise = new Float32Array(N * N * N * 3);
  for (let i = 0; i < noise.length; i++) noise[i] = rnd() * 2 - 1;
}

export function noise3(x, y, z, out) {
  if (!noise) buildNoise();
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const x0 = xi & MASK, x1 = (xi + 1) & MASK, y0 = (yi & MASK) * N, y1 = ((yi + 1) & MASK) * N,
    z0 = (zi & MASK) * N * N, z1 = ((zi + 1) & MASK) * N * N;
  const a = (x0 + y0 + z0) * 3, b = (x1 + y0 + z0) * 3, c = (x0 + y1 + z0) * 3, d = (x1 + y1 + z0) * 3,
    e = (x0 + y0 + z1) * 3, f = (x1 + y0 + z1) * 3, g = (x0 + y1 + z1) * 3, h = (x1 + y1 + z1) * 3;
  const gx = 1 - fx, gy = 1 - fy, gz = 1 - fz;
  const wa = gx * gy * gz, wb = fx * gy * gz, wc = gx * fy * gz, wd = fx * fy * gz,
    we = gx * gy * fz, wf = fx * gy * fz, wg = gx * fy * fz, wh = fx * fy * fz, n = noise;
  out[0] = n[a] * wa + n[b] * wb + n[c] * wc + n[d] * wd + n[e] * we + n[f] * wf + n[g] * wg + n[h] * wh;
  out[1] = n[a + 1] * wa + n[b + 1] * wb + n[c + 1] * wc + n[d + 1] * wd + n[e + 1] * we + n[f + 1] * wf + n[g + 1] * wg + n[h + 1] * wh;
  out[2] = n[a + 2] * wa + n[b + 2] * wb + n[c + 2] * wc + n[d + 2] * wd + n[e + 2] * we + n[f + 2] * wf + n[g + 2] * wg + n[h + 2] * wh;
  return out;
}

const tmp = [0, 0, 0], tmp2 = [0, 0, 0];

// Gust strength over time, roughly -1..1, mixing slow swells and quicker puffs.
function gustSignal(t) {
  noise3(t / 2.9 + 3.1, 7.5, 1.5, tmp);
  const a = tmp[0];
  noise3(t / 1.1 + 9.7, 2.5, 5.5, tmp);
  return 1.05 * a + 0.5 * tmp[1];
}

// One push of air: quick rise, slow fall. s = seconds since it started.
const pushShape = (s) => (s <= 0 || s > 5 ? 0 : (1 - Math.exp(-s / 0.18)) * Math.exp(-s / 0.75) * 1.5);

export const FAN_DIAMETER = 0.5;
export const FAN_HUB_Y = 1.25;

export class Wind {
  constructor() {
    this.t = 0;
    this.target = { source: 'draft', speed: 1, dir: 0, tilt: 0, gust: 0.4, fan: [1, 2.5], aim: [0, 1.6, 0], sweep: false };
    this.U = 0;                 // smoothed speed
    this.d = [0, 0, -1];        // smoothed unit direction
    this.adv = [0, 0, 0];       // how far turbulence has drifted with the air
    this.push = [];             // start times of manual gusts
    this.fanPos = [1, FAN_HUB_Y, 2.5];
    this.k = 0;
  }

  setTarget(t) { Object.assign(this.target, t); }
  snap() { this.advance(0, true); }
  gustNow() { this.push.push(this.t); if (this.push.length > 6) this.push.shift(); }

  // dir is the compass angle the air comes FROM, in degrees: 0 = from the front (viewer side),
  // 90 = from the right, 180 = from behind, 270 = from the left. tilt > 0 blows upwards.
  static vector(dirDeg, tiltDeg) {
    const a = dirDeg * Math.PI / 180, b = tiltDeg * Math.PI / 180;
    return [-Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)];
  }

  advance(dt, snap = false) {
    const g = this.target;
    this.t += dt;
    const k = snap ? 1 : 1 - Math.exp(-dt / 0.35);
    this.U += (g.speed - this.U) * k;
    let v;
    if (g.source === 'fan') {
      const kp = snap ? 1 : 1 - Math.exp(-dt / 0.12);
      this.fanPos[0] += (g.fan[0] - this.fanPos[0]) * kp;
      this.fanPos[2] += (g.fan[1] - this.fanPos[2]) * kp;
      let dx = g.aim[0] - this.fanPos[0], dy = g.aim[1] - this.fanPos[1], dz = g.aim[2] - this.fanPos[2];
      const h = Math.hypot(dx, dz) || 1e-3;
      let yaw = Math.atan2(dx, dz);
      const pitch = Math.max(-0.35, Math.min(0.6, Math.atan2(dy, h)));
      if (g.sweep) yaw += 0.6 * Math.sin(this.t * 2 * Math.PI / 11);
      v = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    } else v = Wind.vector(g.dir, g.tilt);
    const d = this.d;
    if (snap || g.source === 'fan') { d[0] = v[0]; d[1] = v[1]; d[2] = v[2]; }
    else {
      for (let c = 0; c < 3; c++) d[c] += (v[c] - d[c]) * k;
      let l = Math.hypot(d[0], d[1], d[2]);
      if (l < 0.05) { d[0] += 0.1 * v[2]; d[2] -= 0.1 * v[0]; l = Math.hypot(d[0], d[1], d[2]); }
      d[0] /= l; d[1] /= l; d[2] /= l;
    }
    const drift = Math.max(this.U, 0.15) * dt;
    for (let c = 0; c < 3; c++) this.adv[c] += d[c] * drift;
  }

  // Air velocity at a point, written into out.
  at(x, y, z, out) {
    const g = this.target, d = this.d, U = this.U, gust = g.gust;
    if (g.source === 'fan') {
      const px = x - this.fanPos[0], py = y - this.fanPos[1], pz = z - this.fanPos[2];
      const s = px * d[0] + py * d[1] + pz * d[2];
      if (s <= 0) { out[0] = out[1] = out[2] = 0; return out; }
      const r2 = Math.max(0, px * px + py * py + pz * pz - s * s);
      // Round jet: solid core for about 3 diameters, then speed falls with distance while the jet widens.
      const D = FAN_DIAMETER, sig = 0.36 * D + 0.1 * s;
      const core = Math.min(1, 3.2 * D / s);
      const env = core * Math.exp(-r2 / (2 * sig * sig));
      let amp = 1 + 0.6 * gust * gustSignal(this.t - s / Math.max(U, 0.5));
      let extra = 0;
      for (const t0 of this.push) extra += pushShape(this.t - t0 - s / 4);
      const V = env * (U * Math.max(0, amp) + extra * Math.max(2, U));
      const L = 0.25 + 0.12 * s;
      noise3((x - this.adv[0]) / L, (y - this.adv[1]) / L, (z - this.adv[2]) / L, tmp);
      const k = V * (0.2 + 0.4 * gust);
      out[0] = d[0] * V + tmp[0] * k; out[1] = d[1] * V + tmp[1] * k; out[2] = d[2] * V + tmp[2] * k;
      return out;
    }
    const s = x * d[0] + y * d[1] + z * d[2];
    const tau = this.t - s / Math.max(U, 0.6);
    let V = U * Math.max(0, 1 + 1.1 * gust * gustSignal(tau));
    for (const t0 of this.push) V += pushShape(this.t - t0 - (s + 2) / 5) * Math.max(2.2, 1.1 * U);
    // Large lazy eddies plus smaller ones, carried along by the air.
    const ax = x - this.adv[0], ay = y - this.adv[1], az = z - this.adv[2];
    noise3(ax / 1.3, ay / 1.3, az / 1.3, tmp);
    noise3(ax / 0.45 + 11, ay / 0.45, az / 0.45, tmp2);
    const k1 = V * (0.08 + 0.9 * gust), k2 = V * (0.05 + 0.55 * gust);
    out[0] = d[0] * V + tmp[0] * k1 + tmp2[0] * k2;
    out[1] = d[1] * V + tmp[1] * k1 * 0.7 + tmp2[1] * k2;
    out[2] = d[2] * V + tmp[2] * k1 + tmp2[2] * k2;
    return out;
  }
}
