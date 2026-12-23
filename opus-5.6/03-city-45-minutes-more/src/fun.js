// Driving for the joy of it: chains, boost, stunt ramps, Bastian's upgrades, your own car and people who shout back.
import { THREE, G, GB, M, clamp, hyp, damp, col, wrapA, RNG } from './core.js';
import * as L from './layout.js';
import { pl, cam } from './player.js';
import { cars, makeCar, removeCar, speed, fwdSpeed, heat } from './vehicles.js';
import { MODELS } from './cars.js';
import { peds } from './peds.js';
import { puff, sparks } from './fx.js';
import { S } from './audio.js';
import { I } from './input.js';
import { H, target, sub, toast, big, $ } from './hud.js';
import { mats } from './ground.js';

/** everything here is written to the save file */
export const F = { leaps: [], chain: 0, far: 0, kit: { engine: 0, tyres: 0, body: 0, boost: 0 }, own: null, fares: 0, wins: {}, streak: 0 };
export const KIT = {
  engine: { n: 'Engine', d: 'pulls harder in any car', cost: [350, 900, 1800] },
  tyres: { n: 'Tyres', d: 'more grip, shorter slides', cost: [300, 750, 1500] },
  body: { n: 'Bodywork', d: 'crashes cost less', cost: [250, 600, 1200] },
  boost: { n: 'Boost bottle', d: 'boost lasts longer', cost: [400, 900, 1700] },
};
let onSave = () => { }; export const saveWith = f => { onSave = f; };

// ---------- stunt ramps ----------
export const LEAPS = [['Corniche', -240, 285, 6], ['Low Sands', 230, 302, 6], ['Tarpit Docks', 376, 140, 0], ['Signal Square', 32, -44, 6], ['West Wall', -462, 110, 4], ['Ridge', -60, -420, 6], ['Harbour Edge', 428, -200, 0], ['Mauve Gardens', -120, 2, 6]];
export function buildRamps(scene) {
  const wood = new GB(), paint = new GB(), post = new GB(); const planks = ['#a5825c', '#b08d66', '#97744f'].map(col), am = col('#f0ac3c'), pu = col('#4a2f63'), dk = col('#5a4636');
  for (const [name, x, z, q] of LEAPS) {
    const h = q * Math.PI / 4, r = { name, x, z, h, s: Math.sin(h), k: Math.cos(h), len: 8.4, w: 4.6, H: 2.05, y: L.groundH(x, z) }; r.k = Math.abs(r.k) < 1e-9 ? 0 : r.k; r.s = Math.abs(r.s) < 1e-9 ? 0 : r.s;
    const top = f => { const t = f / r.len; return r.y + r.H * (.55 * t + .45 * t * t); }, P = (f, l, y) => [r.x + r.s * f + r.k * l, y, r.z + r.k * f - r.s * l], n = 14;
    for (let i = 0; i < n; i++) { const a = i / n * r.len, b = (i + .94) / n * r.len; wood.quad(P(a, -2.3, top(a) + .02), P(a, 2.3, top(a) + .02), P(b, 2.3, top(b) + .02), P(b, -2.3, top(b) + .02), planks[i % 3]); }
    for (let i = 0; i < 4; i++) { const a = 2.2 + i * 1.5, e = .5; for (const s of [-1, 1]) paint.quad(P(a, 0, top(a) + .05), P(a - .9, s * 1.5, top(a - .9) + .05), P(a - .9 + e, s * 1.5, top(a - .9 + e) + .05), P(a + e, 0, top(a + e) + .05), am), paint.quad(P(a + e, 0, top(a + e) + .05), P(a - .9 + e, s * 1.5, top(a - .9 + e) + .05), P(a - .9, s * 1.5, top(a - .9) + .05), P(a, 0, top(a) + .05), am); }
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = i / 7 * r.len, b = (i + 1) / 7 * r.len, l = s * 2.32, c = i % 2 ? am : pu; const A = P(a, l, r.y - .1), B = P(b, l, r.y - .1), C = P(b, l, top(b) + .06), D = P(a, l, top(a) + .06); paint.quad(A, B, C, D, c); paint.quad(B, A, D, C, c); }
    for (let i = 0; i < 6; i++) { const l0 = -2.32 + i * .7733, l1 = l0 + .7733, c = i % 2 ? am : pu, y1 = top(r.len) + .04; const A = P(r.len, l0, r.y - .1), B = P(r.len, l1, r.y - .1), C = P(r.len, l1, y1), D = P(r.len, l0, y1); paint.quad(A, B, C, D, c); paint.quad(B, A, D, C, c); }
    for (const s of [-1, 1]) { const [px, , pz] = P(r.len, s * 2.6, 0), y1 = top(r.len) + 1.5; post.cyl(px, r.y - .1, pz, .07, y1, .05, dk, 7); const f = (a, b, c) => { paint.quad(a, b, c, c, am); paint.quad(b, a, c, c, am); }; f([px, y1 - .05, pz], [px, y1 - .6, pz], [px - r.s * 1.0, y1 - .33, pz - r.k * 1.0]); }
    // the sides and the back are solid, but low enough that a car on the deck clears them
    const box = (f0, f1, l0, l1, y1) => L.addPoly([P(f0, l0, 0), P(f0, l1, 0), P(f1, l1, 0), P(f1, l0, 0)].map(p => [p[0], p[2]]), r.y, y1, { soft: 1 });
    for (const s of [-1, 1]) for (let i = 1; i < 4; i++) box(i * 2.1, (i + 1) * 2.1, Math.min(s * 2.12, s * 2.3), Math.max(s * 2.12, s * 2.3), top(i * 2.1) - .05);
    box(r.len - .3, r.len, -2.3, 2.3, r.y + r.H * .5); L.ramps.push(r);
  }
  scene.add(wood.mesh(mats.curb), paint.mesh(M({ vertexColors: true, roughness: .55, side: THREE.DoubleSide }, { key: 'prop' })), post.mesh(mats.curb));
}

// ---------- the chain ----------
export const chain = { pts: 0, n: 0, t: 0, last: '', live: '', shown: 0 };
export const boost = { v: .5, on: 0 };
export function score(label, pts, fill = pts / 420) {
  chain.pts += pts; chain.n++; chain.t = 4.2; chain.last = `${label} +${pts}`; chain.pop = G.t; boost.v = Math.min(1, boost.v + fill); S.style(chain.n);
}
const mult = () => Math.min(8, 1 + Math.floor(chain.n / 2));
function bank() {
  const total = chain.pts * mult(), cash = Math.round(total / 22); if (total > F.chain) { F.chain = total; if (total > 600) toast(`Best chain yet: ${total.toLocaleString('en-US')}`); }
  if (cash > 4) { pl.money += cash; toast(`Chain banked. + ₳ ${cash}`); S.pick(); if (cash > 40) onSave(); } chain.pts = chain.n = chain.t = 0; chain.live = '';
}
export function breakChain(why) { if (chain.pts > 60) { chain.lost = G.t; chain.why = why; S.lose(); } chain.pts = chain.n = chain.t = 0; chain.live = ''; drift = 0; leap = null; }

let drift = 0, dOff = 0, air = 0, leap = null, hp = 100, carId = 0;
function driving(dt, c) {
  const s = Math.sin(c.h), k = Math.cos(c.h), v = speed(c), vf = fwdSpeed(c), vl = c.vx * k - c.vz * s;
  if (carId !== c.id) { carId = c.id; hp = c.hp; drift = air = 0; leap = null; }
  if (c.hp < hp) c.hp += (hp - c.hp) * (1 - (1 - .22 * F.kit.body) * (G.tough ? .35 : 1)); hp = c.hp;
  // near misses: alongside a moving vehicle, close and fast, and still untouched a moment later
  for (const o of cars) {
    if (o === c || !o.near) continue;
    if (o.nmT && G.t > o.nmT) { o.nmT = 0; o.nmC = G.t + 5; score(o.nmG < .45 ? 'Whisker' : 'Near miss', o.nmG < .45 ? 90 : 50); }
    if (o.mode === 'parked' || (o.nmC || 0) > G.t || o.nmT || v < 13) continue;
    const dx = c.x - o.x, dz = c.z - o.z; if (Math.abs(dx) > 8 || Math.abs(dz) > 8) continue; const rel = hyp(c.vx - o.vx, c.vz - o.vz); if (rel < 9) continue;
    const a = Math.sin(o.h), b = Math.cos(o.h), al = Math.abs(Math.sin(c.h - o.h)), ca = Math.abs(Math.cos(c.h - o.h)), f = Math.abs(dx * a + dz * b) - (o.m.L + c.m.L * ca + c.m.W * al) / 2, l = Math.abs(dx * b - dz * a) - (o.m.W + c.m.W * ca + c.m.L * al) / 2;
    const gap = Math.max(f, l); if (gap > 0 && gap < 1.05) { o.nmT = G.t + .35; o.nmG = gap; }
  }
  // drifts
  const ang = Math.atan2(Math.abs(vl), Math.max(1, Math.abs(vf)));
  if (c.ground && ang > .26 && v > 8.5) { drift += dt; dOff = 0; chain.live = drift > .4 ? `Drift ${drift.toFixed(1)} s` : ''; if (drift > .4) { chain.t = Math.max(chain.t, 1.5); boost.v = Math.min(1, boost.v + dt * .16); } }
  else if (drift > 0 && (dOff += dt) > .3) { if (drift > .7) score('Drift', Math.min(400, Math.round(drift * 7) * 10), .05); drift = 0; chain.live = ''; }
  // air and stunt leaps
  if (!c.ground) { if (!air) { const r = L.ramps.find(r => { const dx = c.x - r.x, dz = c.z - r.z, f = dx * r.s + dz * r.k; return f > r.len - 5 && f < r.len + 5 && Math.abs(dx * r.k - dz * r.s) < 3.4; }); leap = r && c.vx * r.s + c.vz * r.k > 8 ? { r, x: c.x, z: c.z } : null; } air += dt; if (leap && air > .16) chain.live = `${hyp(c.x - leap.x, c.z - leap.z).toFixed(0)} m`; }
  else if (air) {
    if (leap) { const d = hyp(c.x - leap.x, c.z - leap.z), i = L.ramps.indexOf(leap.r); if (d > 9) { score('Leap', Math.round(d) * 10, .4); F.far = Math.max(F.far, d); } if (d >= 20 && !F.leaps[i]) { F.leaps[i] = 1; const n = F.leaps.filter(Boolean).length, all = n === LEAPS.length; pl.money += all ? 1200 : 120; big(all ? 'Every leap landed' : `${leap.r.name} leap`, `${d.toFixed(0)} metres. Leap ${n} of ${LEAPS.length}. + ₳ ${all ? '1,200' : 120}`, 4); S.win(); onSave(); } else if (d > 9 && d < 20 && !F.leaps[i]) toast(`${d.toFixed(0)} m. Land 20 m to clear this leap`); }
    else if (air > .55) score('Air', Math.round(air * 10) * 10); air = 0; leap = null; chain.live = '';
  }
  G.slowT = leap && air > .12 && G.slowOk ? .42 : 1;
  if (v > 8) boost.v = Math.min(1, boost.v + dt * .008);
}
/** called by the player code each frame: is the boost pushing? */
export function boosting(c, want, dt) {
  const on = want && c.hp > 0 && boost.v > (boost.on ? 0 : .06) && speed(c) > 2; if (on && !boost.on) { S.boost(); cam.shake = Math.max(cam.shake, .25); } boost.on = on ? 1 : 0; if (!on) return false;
  boost.v = Math.max(0, boost.v - dt / (2.6 + F.kit.boost * .9)); const s = Math.sin(c.h), k = Math.cos(c.h); for (const q of [-.5, .5]) for (let i = 0; i < 2; i++) puff(c.x - s * (c.m.L / 2 + .1) + k * q, c.y + .36, c.z - k * (c.m.L / 2 + .1) - s * q, { vx: c.vx - s * (2 + i * 5), vz: c.vz - k * (2 + i * 5), vy: .05, sp: .5, s: .2, gr: -.9, life: .13, c: Math.random() < .4 ? [.55, .45, 1] : [1, .6, .2], a: .95, glow: 1, dr: .5 }); return true;
}
export const tune = () => ({ tune: 1 + F.kit.engine * .11, grip: 1 + F.kit.tyres * .05 });

// ---------- your own car ----------
let ownCar = null, callT = -99;
export const ownMark = () => ownCar && !ownCar.gone && pl.car !== ownCar ? ownCar : null;
export function callCar() {
  if (!F.own) { toast('No car of your own yet. Keep one at Bastian’s garage'); return; } if (pl.car) return; if (G.t - callT < 12) { toast('Bastian is still on his way'); return; }
  if (pl.z < L.RECT.z0 - 5 || pl.z > L.RECT.z1 + 8) { toast('Bastian only delivers inside the city'); return; }
  let b = null; for (const l of L.lanes) for (let s = 8; s < l.len - 8; s += 6) { const x = l.x0 + l.dx * s, z = l.z0 + l.dz * s, d = hyp(x - pl.x, z - pl.z); if (d < 7 || d > 70 || cars.some(o => hyp(o.x - x, o.z - z) < 7)) continue; const seen = ((x - pl.x) * G.camDir.x + (z - pl.z) * G.camDir.z) / d > .3 ? 18 : 0, w = d + seen; if (!b || w < b.w) b = { w, x: x - l.dz * 1.2 * (l.av ? 0 : 1), z: z + l.dx * 1.2 * (l.av ? 0 : 1), h: l.head }; }
  if (!b) { toast('No room to stop here. Try the next street'); return; } if (ownCar && !ownCar.gone) removeCar(ownCar); callT = G.t; const c = ownCar = makeCar(F.own.type, b.x, b.z, b.h, { color: '#' + F.own.color }); c.keep = true; c.moved = 1; c.ind = 1; S.honk(); toast('Bastian left your car round the corner. Look for the green mark');
}
export function keepCar(c) { if (ownCar && ownCar !== c && !ownCar.gone) ownCar.keep = false; F.own = { type: c.type, color: c.color.getHexString() }; ownCar = c; c.keep = true; }

// ---------- people shout ----------
const R = RNG(4711), LINES = { car: ['Pavement! Pavement!', 'Mind my shoes!', 'Who taught you that?', 'I have a cake here!', 'Road’s over there!', 'My knees!', 'Slow down, courier!', 'Unbelievable.'], hi: ['Evening.', 'Lovely bag.', 'Got a parcel for me?', 'Smells like rain.', 'Have you seen my dog?', 'Save the Amberline!', 'The noodles there are good.', 'That jacket, wow.', 'Careful, wet paint.'], rain: ['Typical.', 'No umbrella, of course.', 'My hair!', 'Good for the jacarandas.'], leap: ['Did you see that?!', 'She flew!', 'Again! Again!'], hit: ['Ow!', 'Hey!', 'Call someone!'] };
const barks = []; let hiT = 4; const V = new THREE.Vector3();
export function bark(p, kind) { if (!p || (p.bk || 0) > G.t || barks.length > 3) return; p.bk = G.t + 9; const e = document.createElement('div'); e.textContent = R.pick(LINES[kind]); $('#barks').append(e); barks.push({ p, e, t: 2.6 }); }
export const nearestPed = (x, z, r) => { let b = null, bd = r; for (const p of peds) { if (p.away || p.state === 'down') continue; const d = hyp(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } return b; };
export function funHud(dt) {
  for (let i = barks.length - 1; i >= 0; i--) { const b = barks[i]; b.t -= dt; if (b.t <= 0 || b.p.away) { b.e.remove(); barks.splice(i, 1); continue; } V.set(b.p.x, b.p.y + 2.05, b.p.z); const d = V.distanceTo(G.camera.position); V.project(G.camera); const ok = V.z < 1 && d < 45 && !G.cut; b.e.style.opacity = ok ? Math.min(1, b.t * 3) : 0; if (ok) b.e.style.transform = `translate(${((V.x * .5 + .5) * innerWidth).toFixed(0)}px,${((.5 - V.y * .5) * innerHeight).toFixed(0)}px) translate(-50%,-100%)`; }
  // chain read-out
  const e = $('#chain'), on = pl.car && (chain.pts > 0 || chain.live), lost = chain.lost && G.t - chain.lost < 1.4; e.classList.toggle('on', !!(on || lost)); e.classList.toggle('lost', !!lost && !on);
  if (on || lost) { const a = on ? `${chain.pts}<i>×${mult()}</i>` : 'Chain lost', b = on ? (chain.live || chain.last) : chain.why; if (e._a !== a) { e._a = a; e.children[0].innerHTML = a; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } if (e._b !== b) { e._b = b; e.children[1].textContent = b; } e.children[2].style.width = on ? clamp(chain.t / 4.2) * 100 + '%' : 0; }
  // where to go, drawn over the world
  const w = $('#way'), m = !G.cut && target(); let vis = false; if (m) { const d = hyp(m.x - pl.x, m.z - pl.z); if (d > 14) { V.set(m.x, L.groundH(m.x, m.z) + 3 + Math.min(9, d * .03), m.z); const f = (V.x - G.camera.position.x) * G.camDir.x + (V.z - G.camera.position.z) * G.camDir.z; V.project(G.camera); if (f > 0 && Math.abs(V.x) < .97) { vis = true; w.style.transform = `translate(${((V.x * .5 + .5) * innerWidth).toFixed(1)}px,${(clamp(.5 - V.y * .5, .1, .8) * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; const t = d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 5) * 5 + ' m'; if (w._t !== t) { w._t = t; w.lastChild.textContent = t; } w.style.color = m.c || '#f0ac3c'; } } } w.style.opacity = vis ? 1 : 0;
}
const TIPS = [[1.5, 'Hold Shift to boost. The violet ring round your speed is what is left.'], [9, 'Near misses, drifts and jumps refill it. String them together and the chain pays.'], [20, 'Space is the handbrake. Tap it into a corner to drift.']]; let tipT = 0;
export function stepFun(dt) {
  if (pl.car && (F.tip || 0) < TIPS.length && !G.cut) { tipT += dt; if (tipT > TIPS[F.tip || 0][0]) { sub(null, TIPS[F.tip || 0][1], 5.5); F.tip = (F.tip || 0) + 1; } }
  G.slowT = 1; const c = pl.car; if (c && pl.state === 'car') driving(dt, c); else { boost.on = 0; if (chain.pts) bank(); air = drift = 0; leap = null; }
  if (chain.t > 0 && !leap && !(drift > .4) && (chain.t -= dt) <= 0) bank(); if (I.hit.KeyT && !pl.frozen) callCar();
  if (!c && (hiT -= dt) <= 0) { hiT = 3 + R() * 5; const p = nearestPed(pl.x, pl.z, 5); if (p) bark(p, G.rain > .4 ? 'rain' : 'hi'); }
}
/** things that happen to the player, from the event hub in main.js */
export function funEvent(k, a, v, b) {
  if (k === 'crash' && (a === pl.car || b === pl.car)) { const o = a === pl.car ? b : a; if (o) { o.nmT = 0; o.nmC = G.t + 5; } if (v > 6.5) breakChain('Crash'); else for (const q of cars) q.nmT = 0; }
  else if (k === 'pedhit' && v === pl.car) { breakChain('Mind the people'); bark(a, 'hit'); }
  else if (k === 'landed') bark(nearestPed(a.x, a.z, 40), 'leap');
}
export { LINES };
