import * as THREE from 'three'; import type { Game } from './game';
const V3 = THREE.Vector3; const seg = new THREE.Line3(), box = new THREE.Box3(), tp = new V3(), cp = new V3();
export const RAD = .36;
export class Player {
  wade = 0;
  p = new V3(); v = new V3(); yaw = 0; pitch = 0; h = 1.78; ground = false; air = 0; jbuf = 0; crouch = false; slideT = 0; dashT = 0; dash = 2; dashD = new V3(); hp = 100; maxHp = 100; coat = 0; dead = false; eye = 1.62; bob = 0; bobA = 0; shake = 0; kick = new THREE.Vector2(); kickV = new THREE.Vector2(); land = 0; tilt = 0; mant: { a: THREE.Vector3, b: THREE.Vector3, t: number } | null = null; stepD = 0; kind = 0; lastHurt = 9; ix = 0; sprint = false; inv = 0; burn = 0; fallY = 0; djump = false;
  constructor(public g: Game) { }
  spawn(p: number[] | THREE.Vector3, yaw: number) { if (Array.isArray(p)) this.p.set(p[0], p[1] + .05, p[2]); else this.p.copy(p); this.v.set(0, 0, 0); this.yaw = yaw; this.pitch = 0; this.dead = false; this.mant = null; this.slideT = 0; this.crouch = false; this.h = 1.78; this.inv = 1; this.dash = 2; this.burn = 0; }
  eyePos(o = new V3()) { return o.set(this.p.x, this.p.y + this.eye, this.p.z); }
  dir(o = new V3()) { const c = Math.cos(this.pitch); return o.set(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c); }
  /** push capsule out of geometry; returns true if standing */
  resolve(p: THREE.Vector3, h: number, vel: THREE.Vector3 | null, r = RAD) {
    const L = this.g.L; let gr = false; for (let it = 0; it < 4; it++) {
      seg.start.set(p.x, p.y + r, p.z); seg.end.set(p.x, p.y + h - r, p.z); box.makeEmpty(); box.expandByPoint(seg.start); box.expandByPoint(seg.end); box.min.addScalar(-r); box.max.addScalar(r); let mx = 0; const push = new V3();
      L.bvh.shapecast({ intersectsBounds: b => b.intersectsBox(box), intersectsTriangle: (t: any, i: number) => { const d = t.closestPointToSegment(seg, tp, cp); if (d < r) { const dep = r - d, dir = cp.clone().sub(tp); if (d > 1e-5) dir.divideScalar(d); else t.getNormal(dir); if (dep > mx) { mx = dep; push.copy(dir).multiplyScalar(dep); } if (dir.y > .55) { gr = true; this.kind = L.kinds[(L.bvh as any).resolveTriangleIndex ? (L.bvh as any).resolveTriangleIndex(i) : i] ?? 0; } } return false; } });
      for (const D of L.dyn.values()) if (D.solid) for (const b of D.boxes) { const cx = Math.max(b.min.x, Math.min(b.max.x, p.x)), cz = Math.max(b.min.z, Math.min(b.max.z, p.z)); if (p.y + h < b.min.y || p.y > b.max.y) continue; const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d < r) { const e = r - d; if (e > mx) { mx = e; if (d > 1e-4) push.set(dx / d * e, 0, dz / d * e); else { const ax = Math.min(p.x - b.min.x, b.max.x - p.x), az = Math.min(p.z - b.min.z, b.max.z - p.z); if (ax < az) push.set(p.x - b.min.x < b.max.x - p.x ? -ax - r : ax + r, 0, 0); else push.set(0, 0, p.z - b.min.z < b.max.z - p.z ? -az - r : az + r); } } } }
      if (mx < 1e-4) break; if (push.y / mx > .55) { p.y += mx / Math.max(.55, push.y / mx) * .98; if (vel && vel.y < 0) vel.y = 0; } else { p.add(push); if (vel) { const n = push.clone().normalize(); const k = vel.dot(n); if (k < 0) vel.addScaledVector(n, -k); } } }
    return gr;
  }
  free(p: THREE.Vector3, h: number) { const q = p.clone(); q.y += .04; seg.start.set(q.x, q.y + RAD, q.z); seg.end.set(q.x, q.y + h - RAD, q.z); box.makeEmpty(); box.expandByPoint(seg.start); box.expandByPoint(seg.end); box.min.addScalar(-RAD); box.max.addScalar(RAD); let hit = false; this.g.L.bvh.shapecast({ intersectsBounds: b => b.intersectsBox(box), intersectsTriangle: (t: any) => { if (t.closestPointToSegment(seg, tp, cp) < RAD - .06) { hit = true; return true; } return false; } }); return !hit; }
  hurt(d: number, from?: THREE.Vector3, burn = 0) {
    const g = this.g; if (this.dead || this.inv > 0 || g.god) return; d *= g.dmgK; if (this.dashT > 0) d *= .4; if (this.coat > 0) { const a = Math.min(this.coat, d * .7); this.coat -= a; d -= a; } this.hp -= d; this.lastHurt = 0; this.shake = Math.min(1, this.shake + d * .018); this.burn = Math.max(this.burn, burn); g.R.fx.dmg = Math.min(1, g.R.fx.dmg + d * .03 + .15); g.stats.taken += d; if (from) g.hud.dmgDir(from); g.audio.play('hurt', { vol: Math.min(1, .5 + d * .02), rate: .92 + Math.random() * .16 });
    if (this.hp <= 0) { this.hp = 0; this.dead = true; g.onDeath(); }
  }
  heal(a: number) { const o = this.hp; this.hp = Math.min(this.maxHp, this.hp + a); return this.hp > o; }
  step(dt: number) {
    const g = this.g, I = g.input; this.inv -= dt; this.lastHurt += dt; if (this.dead) { this.eye += (.35 - this.eye) * Math.min(1, dt * 5); this.v.x *= .9; this.v.z *= .9; this.v.y -= 20 * dt; this.p.addScaledVector(this.v, dt); this.resolve(this.p, 1, this.v); this.tilt += (.5 - this.tilt) * dt * 3; return; }
    if (this.burn > 0) { this.burn -= dt; if (!g.god) { this.hp = Math.max(1, this.hp - 5 * g.dmgK * dt); } } if (this.lastHurt > 5 && this.hp < 35) this.hp = Math.min(35, this.hp + 7 * dt);
    if (this.dash < 2 + g.up('dash')) this.dash = Math.min(2 + g.up('dash'), this.dash + dt / 2.1);
    if (this.mant) { const m = this.mant; m.t += dt * 4.4; const k = Math.min(1, m.t), u = Math.min(1, k * 1.5), w = Math.max(0, k * 1.6 - .6); this.p.set(m.a.x + (m.b.x - m.a.x) * w, m.a.y + (m.b.y - m.a.y) * u, m.a.z + (m.b.z - m.a.z) * w); if (k >= 1) { this.mant = null; const f = this.dir(); this.v.set(f.x * 4, 0, f.z * 4); this.ground = true; } this.cam(dt); return; }
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw); let wx = I.mx * cy - I.my * sy, wz = -I.mx * sy - I.my * cy; const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; } this.ix += (I.mx - this.ix) * Math.min(1, dt * 9);
    if (I.press('jump')) this.jbuf = .13; else this.jbuf -= dt; const aiming = g.guns.aimK > .5; this.sprint = I.is('dash') && I.my > .3 && !aiming && !this.crouch; let sp = this.crouch ? 3.4 : aiming ? 4.3 : this.sprint ? 9.2 : 7.0; if (this.p.y < g.waterY - .12) { sp *= .64; if (this.ground && wl > .1 && (this.wade -= dt) < 0) { this.wade = .42; g.audio.play('splash', { vol: .22, rate: 1.5 + Math.random() * .3 }); g.fx.puff(this.p.clone().setY(g.waterY), 4, .4, [.75, .9, .95], 1.2, .3, .5); } }
    if (I.press('dash') && this.dash >= 1 && this.dashT <= 0 && wl > .1) { this.dash--; this.dashT = .17; this.dashD.set(wx, 0, wz).normalize(); this.v.y = Math.max(this.v.y, 0); g.audio.play('dash', { vol: .7 }); this.slideT = 0; g.stats.dashes++; }
    const hs = Math.hypot(this.v.x, this.v.z);
    if (I.press('slide') && this.ground && hs > 4.5 && this.slideT <= 0) { this.slideT = .85; const k = Math.max(hs, 10.6) / hs; this.v.x *= k; this.v.z *= k; g.audio.play('slide', { vol: .5 }); }
    const wantC = I.is('slide') || this.slideT > 0; if (wantC) this.crouch = true; else if (this.crouch && this.free(this.p, 1.78)) this.crouch = false; this.h = this.crouch ? 1.1 : 1.78;
    if (this.dashT > 0) { this.dashT -= dt; if (g.up('heel') && Math.random() < .3) g.fire(this.p.clone(), 1.1, 2.6, true); this.v.x = this.dashD.x * 21; this.v.z = this.dashD.z * 21; if (this.dashT <= 0) { this.v.x = this.dashD.x * 9.5; this.v.z = this.dashD.z * 9.5; } }
    else if (this.slideT > 0) { this.slideT -= dt; const f = Math.max(0, 1 - dt * (this.ground ? .85 : .1)); this.v.x = this.v.x * f + wx * dt * 5; this.v.z = this.v.z * f + wz * dt * 5; if (hs < 4 || !I.is('slide') && this.slideT < .45) this.slideT = 0; }
    else if (this.ground) { const ac = 13; this.v.x += (wx * sp - this.v.x) * Math.min(1, ac * dt); this.v.z += (wz * sp - this.v.z) * Math.min(1, ac * dt); }
    else { const ax = wx * 30 * dt, az = wz * 30 * dt; const nx = this.v.x + ax, nz = this.v.z + az, nl = Math.hypot(nx, nz), cap = Math.max(hs, sp); const k = nl > cap ? cap / nl : 1; this.v.x = nx * k; this.v.z = nz * k; }
    if (this.jbuf > 0 && (this.ground || this.air < .12)) { this.jbuf = 0; this.v.y = 7.7; this.ground = false; this.air = 1; this.slideT = 0; g.audio.play('jump', { vol: .35 }); this.djump = true; }
    else if (this.jbuf > .12 && !this.ground && this.djump && this.air > .12) { this.djump = false; this.jbuf = 0; this.v.y = 7.2; if (wl > .1) { const k = Math.max(hs, 6.5); this.v.x = this.v.x * .4 + wx * k * .6; this.v.z = this.v.z * .4 + wz * k * .6; } g.audio.play('djump', { vol: .5 }); const q = this.p.clone(); g.fx.puff(q, 8, .5, [.95, .85, .7], 1.5); }
    // mantle
    if (!this.ground && I.my > .3 && this.v.y < 5) { const f = new V3(-sy, 0, -cy); const o = this.p.clone().addScaledVector(f, .78); o.y += 2.35; const h = g.L.cast(o, new V3(0, -1, 0), 2.0, false); if (h && h.n.y > .7 && h.kind !== 1) { const dy = h.p.y - this.p.y; const over = new V3(this.p.x, h.p.y + .3, this.p.z), up = this.p.clone(); up.y += 1; if (dy > .42 && dy < 2.2 && !g.L.cast(over, f, .8, false) && (over.y <= up.y || !g.L.cast(up, new V3(0, 1, 0), over.y - up.y, false))) { const b = new V3(o.x, h.p.y + .02, o.z); const c = this.p.clone(); c.y += .9; if (this.free(b, 1.15) && (g.L.cast(c, f, .9, false) || dy > .9)) { this.mant = { a: this.p.clone(), b, t: 0 }; g.audio.play('mantle', { vol: .5 }); this.djump = true; } } } }
    this.v.y -= (this.v.y > 0 ? 20 : 24) * dt; if (this.dashT > 0) this.v.y = Math.max(this.v.y, 0); const was = this.ground, vy = this.v.y; const n = Math.max(1, Math.ceil(this.v.length() * dt / .16)); let gr = false;
    for (let i = 0; i < n; i++) { this.p.addScaledVector(this.v, dt / n); if (this.resolve(this.p, this.h, this.v)) gr = true; }
    if (!gr && was && this.v.y <= 0 && this.dashT <= 0) { const h = g.L.cast(new V3(this.p.x, this.p.y + .3, this.p.z), new V3(0, -1, 0), .75, false); if (h && h.n.y > .6) { this.p.y = h.p.y; gr = true; this.v.y = 0; } }
    g.foes.block(this.p, RAD, this.v); this.resolve(this.p, this.h, null);
    if (gr && !was) { this.land = Math.min(1, -vy / 14); if (vy < -5) { g.audio.play('land', { vol: Math.min(1, -vy / 16) }); } } this.ground = gr; if (gr) { this.air = 0; this.v.y = Math.max(this.v.y, -1); this.djump = true; } else this.air += dt;
    if (gr && this.slideT <= 0) { this.stepD += Math.hypot(this.v.x, this.v.z) * dt; if (this.stepD > (this.crouch ? 1.5 : 2.35)) { this.stepD = 0; g.audio.step(this.kind); } }
    if (this.p.y < g.waterY - 1.2 || this.p.y < g.L.bounds.min.y - 6) g.drown();
    this.cam(dt);
  }
  cam(dt: number) {
    const te = this.crouch ? .92 : 1.62; this.eye += (te - this.eye) * Math.min(1, dt * 12); this.land *= Math.exp(-dt * 8); const hs = Math.hypot(this.v.x, this.v.z); const mv = this.ground && this.slideT <= 0 ? Math.min(1, hs / 7) : 0; this.bobA += (mv - this.bobA) * Math.min(1, dt * 8); this.bob += dt * (6 + hs * .75) * (mv > .05 ? 1 : 0); this.shake *= Math.exp(-dt * 5); const sp = 190, dp = 18; this.kickV.x += (-this.kick.x * sp - this.kickV.x * dp) * dt; this.kickV.y += (-this.kick.y * sp - this.kickV.y * dp) * dt; this.kick.x += this.kickV.x * dt; this.kick.y += this.kickV.y * dt; const tt = (this.slideT > 0 ? .06 : 0) - this.ix * .016; this.tilt += (tt - this.tilt) * Math.min(1, dt * 8);
  }
  apply(cam: THREE.PerspectiveCamera, t: number) {
    const k = this.g.opt.shake, s = this.shake * this.shake * .5 * k, n = (f: number, o: number) => Math.sin(t * f + o) * .6 + Math.sin(t * f * 1.73 + o * 2) * .4; cam.position.set(this.p.x, this.p.y + this.eye - this.land * .16 + Math.sin(this.bob * 2) * .028 * this.bobA * k, this.p.z); const bx = Math.sin(this.bob) * .022 * this.bobA * k; cam.position.x += Math.cos(this.yaw) * bx; cam.position.z -= Math.sin(this.yaw) * bx;
    cam.rotation.set(this.pitch + this.kick.y + n(31, 0) * s * .12, this.yaw + this.kick.x + n(27, 3) * s * .12, this.tilt + n(23, 5) * s * .1, 'YXZ');
  }
}
