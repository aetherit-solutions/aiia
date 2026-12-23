import * as THREE from 'three';
import { clamp, damp, angDiff, lerp } from '../util.js';
import { groundY, resolveCircle, near, landH, SEA_Y } from '../world/layout.js';

export class Player {
  constructor(person, scene) { this.p = person; scene.add(person.group); Object.assign(this, { x: 0, y: 0, z: 0, yaw: Math.PI, v: 0, vy: 0, air: false, car: null, anim: null, step: 0, bounds: null, busy: 0 }); }
  play(n, fade = 0.2, rate = 1) { const a = this.p.act[n]; if (this.anim === a) { a.timeScale = rate; return; } a.reset(); a.timeScale = rate; if (n === 'Jump') { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } a.play(); if (this.anim) a.crossFadeFrom(this.anim, fade, false); this.anim = a; }
  set(x, z, yaw, y = 40) { this.x = x; this.z = z; this.y = groundY(x, z, y); this.yaw = yaw ?? this.yaw; this.v = 0; this.vy = 0; this.air = false; }
  walk(dt, mx, mz, run, jump, others) { // mx, mz: wished direction in world space
    const l = Math.hypot(mx, mz), want = l > 0.05 ? (run ? 5.6 : 2.3) * Math.min(1, l) : 0; const wet = this.y < SEA_Y + 0.25 ? 0.55 : 1; this.v = damp(this.v, want * wet, want > this.v ? 7 : 11, dt); if (l > 0.05) this.yaw += angDiff(this.yaw, Math.atan2(mx, mz)) * Math.min(1, dt * 11);
    let nx = this.x + Math.sin(this.yaw) * this.v * dt, nz = this.z + Math.cos(this.yaw) * this.v * dt; const q = resolveCircle(nx, nz, 0.33, this.y + 0.3, this.y + 1.7); nx = q.x; nz = q.z;
    for (const c of others) { const dx = nx - c.x, dz = nz - c.z; if (dx * dx + dz * dz > (c.r + 0.5) ** 2 || Math.abs(c.y - this.y) > 1.5) continue; const f = Math.cos(c.yaw), g = -Math.sin(c.yaw); let a = dx * f + dz * g, b = dx * -g + dz * f; const I = c.info, m = 0.33; if (a > I.xT - m && a < I.xN + m && Math.abs(b) < I.hw + m) { const e = [a - I.xT + m, I.xN + m - a, I.hw + m - Math.abs(b)], k = e.indexOf(Math.min(...e)); if (k === 0) a = I.xT - m; else if (k === 1) a = I.xN + m; else b = Math.sign(b || 1) * (I.hw + m); nx = c.x + f * a - g * b; nz = c.z + g * a + f * b; } }
    if (this.bounds) { const b = this.bounds; nx = clamp(nx, b.x0, b.x1); nz = clamp(nz, b.z0, b.z1); }
    const h = groundY(nx, nz, this.y); if (!this.air && (h < this.y - 0.95 || h > this.y + 0.75 || (h < SEA_Y - 1.0 && h < this.y - 0.004))) { this.v *= 0.6; } else { this.x = nx; this.z = nz; }
    const gy = groundY(this.x, this.z, this.y + 0.2); if (this.air) { this.vy -= 15 * dt; this.y += this.vy * dt; if (this.y <= gy) { this.y = gy; this.air = false; this.landed = true; } } else { this.y = damp(this.y, gy, 18, dt); if (jump) { this.vy = 5.0; this.air = true; this.y += 0.02; } }
    if (this.air) this.play('Jump', 0.1, 1.15); else if (this.v > 3.4) this.play('Run', 0.18, this.v / 5.2); else if (this.v > 0.25) this.play('Walk', 0.2, this.v / 1.5); else this.play('Idle', 0.25);
    this.step += this.v * dt; if (this.step > (this.v > 3.4 ? 1.25 : 0.78) && !this.air) { this.step = 0; this.foot = true; }
  }
  render(dt) { const g = this.p.group; g.visible = !this.car; if (this.car) return; this.p.mixer.update(dt); g.position.set(this.x, this.y, this.z); g.rotation.y = this.yaw; g.updateMatrix(); }
}

// first solid thing between a and b (buildings, walls, big props), as a fraction 0..1
export function sweep(ax, ay, az, bx, by, bz, pad = 0.28) {
  let best = 1; const mx = (ax + bx) / 2, mz = (az + bz) / 2, R = Math.hypot(bx - ax, bz - az) / 2 + 1, dx = bx - ax, dy = by - ay, dz = bz - az;
  near(mx, mz, R, (c) => { if (!c.cam) return; const X0 = c.t ? c.x - c.r : c.x0, X1 = c.t ? c.x + c.r : c.x1, Z0 = c.t ? c.z - c.r : c.z0, Z1 = c.t ? c.z + c.r : c.z1; let t0 = 0, t1 = 1; for (const [o, d, lo, hi] of [[ax, dx, X0 - pad, X1 + pad], [ay, dy, c.y0 - pad, c.y1 + pad], [az, dz, Z0 - pad, Z1 + pad]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) return; continue; } let p = (lo - o) / d, q = (hi - o) / d; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) return; } if (t0 < best) best = t0; });
  for (let i = 1; i <= 8; i++) { const t = i / 8, h = groundY(ax + dx * t, az + dz * t, ay + dy * t); if (ay + dy * t < h + 0.22) { best = Math.min(best, Math.max(0.05, t - 0.125)); break; } } return best;
}
export class Camera {
  constructor(cam) { this.cam = cam; this.yaw = 0; this.pitch = 0.16; this.dist = 4.2; this.cur = 4.2; this.idle = 9; this.pos = new THREE.Vector3(); this.look = new THREE.Vector3(); this.shake = 0; this.mode = 0; this.fx = this.fy = this.fz = null; }
  turn(dx, dy) { this.yaw -= dx; this.pitch = clamp(this.pitch + dy, -0.45, 1.2); this.idle = 0; }
  update(dt, t, car, snap) {
    this.idle += dt; const cam = this.cam; let fx, fy, fz, D, fov = 60;
    if (car) { fx = car.x; fz = car.z; const big = car.info.h; fy = car.y + big * 0.55 + 0.62; const sp = Math.hypot(car.vx, car.vz); D = car.info.len * 0.92 + 2.3 + sp * 0.045; fov = 60 + clamp(sp * 0.42, 0, 14); if (this.idle > 0.9 && sp > 1.5) { const back = car.v < -1 && this.idle > 1.6 ? car.yaw : car.yaw + Math.PI; const want = Math.atan2(Math.cos(back), -Math.sin(back)); this.yaw += angDiff(this.yaw, want) * (1 - Math.exp(-dt * (1.6 + sp * 0.07))); this.pitch = damp(this.pitch, 0.17, 1.8, dt); } }
    else { fx = t.x; fz = t.z; fy = t.y + 1.52; D = 3.7; const s = 0.42; fx += Math.cos(this.yaw) * s; fz += -Math.sin(this.yaw) * s; }
    if (this.fx === null || snap) { this.fx = fx; this.fy = fy; this.fz = fz; } const k = car ? 26 : 20; this.fx = damp(this.fx, fx, k, dt); this.fz = damp(this.fz, fz, k, dt); this.fy = damp(this.fy, fy, 11, dt); fx = this.fx; fy = this.fy; fz = this.fz;
    this.dist = damp(this.dist, D, 4, dt); const cp = Math.cos(this.pitch), dx = Math.sin(this.yaw) * cp, dz = Math.cos(this.yaw) * cp, dy = Math.sin(this.pitch); const tx = car ? fx : t.x, tz = car ? fz : t.z; const s0 = car ? 1 : sweep(tx, fy, tz, fx, fy, fz, 0.2); if (s0 < 1) { fx = lerp(tx, fx, s0 * 0.9); fz = lerp(tz, fz, s0 * 0.9); }
    const f = sweep(fx, fy, fz, fx + dx * this.dist, fy + dy * this.dist, fz + dz * this.dist), want = Math.max(0.55, this.dist * f - (f < 1 ? 0.12 : 0)); this.cur = snap || want < this.cur ? want : damp(this.cur, want, 5, dt); this.pos.set(fx + dx * this.cur, fy + dy * this.cur, fz + dz * this.cur); const gy = groundY(this.pos.x, this.pos.z, this.pos.y) + 0.25; if (this.pos.y < gy) this.pos.y = gy;
    this.shake = damp(this.shake, 0, 7, dt); const j = this.shake * 0.05; cam.position.copy(this.pos); cam.position.x += (Math.random() - 0.5) * j; cam.position.y += (Math.random() - 0.5) * j; this.look.set(fx - dx * 6, fy - dy * 6 + (car ? 0.1 : 0), fz - dz * 6); cam.lookAt(this.look); if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = snap ? fov : damp(cam.fov, fov, 4, dt); cam.updateProjectionMatrix(); }
  }
}
