// page-side bot: plays with the same inputs a person has
window.mkBot = (o = {}) => {
  const G = window.G, V = G.pl.p.constructor, b = G.input.bot; const st = { D: null, t: 0, tc: -1, last: new V(), stuck: 0, jt: 0, str: 1, strT: 0, foe: null, react: 0, log: [], stage: -1, obj: '', err: o.err ?? .03, ex: 0, ey: 0 };
  G.guns.muzzle = () => G.pl.eyePos().addScaledVector(G.pl.dir(), .5); // headless: the view camera only moves when frames are drawn
  const act = a => b.hit.add(a);
  return (n) => {
    for (let i = 0; i < n; i++) {
      const pl = G.pl, dt = 1 / 60; if (G.mode !== 'play') { if (G.mode === 'dead') { st.deaths = (st.deaths ?? 0) + 1; st.log.push('DIED st' + G.stage + ' ' + G.objective + ' t' + G.stats.time.toFixed(0)); G.respawn(); G.mode = 'play'; st.foe = null; continue; } break; }
      b.down.clear(); b.mx = b.my = 0; b.use = true; const e = pl.eyePos();
      if (G.objective !== st.obj || G.stage !== st.stage) { st.obj = G.objective; st.stage = G.stage; st.D = null; st.log.push(`${G.stats.time.toFixed(0)}s st${G.stage} "${G.objective}" hp${pl.hp.toFixed(0)}`); }
      // target
      let best = null, bs = 1e9; for (const f of G.foes.list) { if (!f.alive || f.asm < .9) continue; const m = f.mid(), d = m.distanceTo(e); if (d > (f.def.t === 'lamplighter' ? 80 : 45) || !G.L.los(e, m)) continue; const s = d - (f === st.foe ? 6 : 0) - (f.def.t === 'matron' ? 8 : 0) - (f.def.t === 'tureen' ? 5 : 0); if (s < bs) { bs = s; best = f; } }
      if (best !== st.foe) { st.foe = best; st.react = .18; } st.react -= dt; let aim = null, foe = best, goalOff = false;
      if (foe) { aim = foe.def.hum && foe.def.t !== 'matron' ? foe.eye() : foe.mid(); if (foe.shield > 0) { aim = foe.p.clone(); aim.y += .5; } aim.addScaledVector(foe.v, .03); }
      else if (G.boss?.active && G.boss.st !== 'rise') { const n = G.boss.nodes.find(n => n.on); aim = n ? G.boss.jt(n.bone, n.l) : G.boss.jt(9); goalOff = true; }
      const drums = G.targets.filter(t => t.alive); if (!aim && drums.length && !G.foes.alive) { const t = drums.sort((a,b)=>a.c.distanceTo(e)-b.c.distanceTo(e))[0]; const dd = t.c.clone().sub(e).normalize(); const h = G.rayProps(e, dd, 40); const w = G.L.cast(e, dd, 40); if (h && h.o === t && (!w || w.t > h.t - .4)) { aim = t.c.clone(); goalOff = true; } }
      // move goal
      st.t -= dt; let goal = G.hunt ?? G.mark; if (!goal || G.foes.alive && !best) { let q = null, d = 1e9; for (const f of G.foes.list) if (f.alive) { const k = f.p.distanceTo(pl.p); if (k < d) { d = k; q = f.p; } } if (q && (!goal || G.objective.match(/Clear|Hold|Break|Cross|Fight/) )) goal = q; }
      if (/gantry/.test(G.objective) && G.mark && pl.p.y < G.waterY + .3) { goal = G.mark; foe = null; best = null; st.up = 1; } else st.up = 0;
      if (pl.hp < 45) { let q = null, d = 25; for (const p of G.picks) if (p.t === 'health' || p.t === 'gold') { const k = p.p.distanceTo(pl.p); if (k < d) { d = k; q = p.p; } } if (q) goal = q; }
      if (G.boss?.active && !pl.dead) { const H = G.hazards.find(h => h.k === 'ring'); if (H) { const q = H.p.distanceTo(pl.p) - H.r; if (q > 0 && q < 1.6 && pl.ground) act('jump'); } if (G.boss.doorHeat >= 100 && aim && aim.distanceTo(e) < 26 && G.guns.qch >= 1) act('quench'); }
      let dir = null; if (goalOff && !G.boss && aim.distanceTo(e) < 14) dir = null; else if (goal && (!foe || foe.p.distanceTo(pl.p) > 28 || o.rush)) {
        const N = G.L.nav; if (st.t <= 0 || !st.D) { st.t = .5; const c = N.near(goal.x, goal.y, goal.z); if (c !== st.tc || !st.D) { st.tc = c; st.D = N.field(c, 400, st.D ?? undefined); } }
        let c = N.cell(pl.p.x, pl.p.y + .3, pl.p.z, 2); let tgt = null; if (c >= 0 && st.D[c] < 1e8) { let j = c; const path = []; for (let s = 0; s < 8; s++) { let bj = -1, bd = st.D[j]; for (let k = 0; k < 8; k++) { const q = N.links[j * 8 + k]; if (q >= 0 && !N.blocked[q] && st.D[q] < bd) { bd = st.D[q]; bj = q; } } if (bj < 0) break; j = bj; path.push(j); } for (let k = path.length - 1; k >= 0; k--) { const q = N.pos(path[k]); if (k < 2 || N.walk(pl.p, q)) { tgt = q; break; } } }
        else { let bj = -1, bd = 1e9; if (c >= 0) st.off = (st.off ?? 0) + dt; tgt = goal; }
        if (tgt) { dir = tgt.clone().sub(pl.p); dir.y = 0; if (dir.length() < .3 && goal.distanceTo(pl.p) < 1.5) dir = null; else dir.normalize(); }
      } else if (foe || aim) { st.strT -= dt; if (st.strT < 0) { st.strT = .6 + Math.random(); st.str = Math.random() < .5 ? -1 : 1; } const t = aim.clone().sub(e); t.y = 0; const d = t.length(); t.normalize(); dir = new V(-t.z * st.str, 0, t.x * st.str); const want = G.boss && !foe ? 17 : foe && foe.def.t === 'warden' ? 9 : 10; dir.addScaledVector(t, d > want + 4 ? .7 : d < want - 3 ? -.8 : 0).normalize();
        // stay on ground
        const N = G.L.nav, q = pl.p.clone().addScaledVector(dir, 1.2); if (!N.walk(pl.p, q)) { st.str *= -1; dir = null; } if (foe && d < 4 && pl.dash >= 1 && Math.random() < .03) act('dash'); }
      // look
      let wy, wp; if (aim) { const t = aim.clone().sub(e); st.ex += (Math.random() - .5) * st.err * .6 - st.ex * .08; st.ey += (Math.random() - .5) * st.err * .4 - st.ey * .08; wy = Math.atan2(-t.x, -t.z) + st.ex; wp = Math.atan2(t.y, Math.hypot(t.x, t.z)) + st.ey; } else if (dir) { wy = Math.atan2(-dir.x, -dir.z); wp = 0; } else { wy = pl.yaw; wp = 0; }
      let dy = Math.atan2(Math.sin(wy - pl.yaw), Math.cos(wy - pl.yaw)); const k = Math.min(1, dt * 9); pl.yaw += Math.max(-7 * dt, Math.min(7 * dt, dy * k * 1.6)); pl.pitch += (wp - pl.pitch) * k;
      if (dir) { const s = Math.sin(pl.yaw), c = Math.cos(pl.yaw); b.mx = dir.x * c - dir.z * s; b.my = -dir.x * s - dir.z * c; if (!foe) { /* sprint */ if (Math.abs(dy) < .5) b.down.add('dash'); } }
      // jump when stuck or at a gap
      st.jt -= dt; const sp = Math.hypot(pl.v.x, pl.v.z); if (dir && sp < 1.5) st.stuck += dt; else st.stuck = Math.max(0, st.stuck - dt * 2); if (dir && st.jt < 0) { const q = pl.p.clone().addScaledVector(dir, .9); q.y += .5; const h = G.L.cast(q, new V(0, -1, 0), 1.8, false); if ((!h && pl.ground && !foe) || st.stuck > .4) { act('jump'); st.jt = .35; } } if (!pl.ground && st.jt < .05 && pl.v.y < 0 && !foe && dir && !G.L.cast(pl.p.clone().addScaledVector(dir, .6).setY(pl.p.y + .3), new V(0, -1, 0), 3, false)) { act('jump'); st.jt = .5; }
      if (st.stuck > 3) { st.log.push(`stuck @${pl.p.x.toFixed(1)},${(-pl.p.z).toFixed(1)},${pl.p.y.toFixed(1)}`); st.stuck = 0; pl.yaw += 2; act('dash'); }
      // shoot
      if (aim && st.react < 0) { const d = aim.distanceTo(e), off = Math.hypot(dy, wp - pl.pitch), g = G.guns; const has = q => g.s[q].have && (g.s[q].mag > 0 || g.s[q].res > 0); let w = 0; if (foe?.heat >= 100 && d < 9 && g.qch >= 1 && off < .2) act('quench'); else if (foe?.cold > 0 && d < 3) act('hammer');
        if (d > 25 && has(3)) w = 3; else if (d < 9 && has(1)) w = 1; else if (has(2)) w = 2; else if (d < 14 && has(1)) w = 1; else if (has(3)) w = 3; if (G.boss?.active && has(4) && Math.random() < .5) w = g.cur === 4 ? 4 : w; if (drums.length && !foe && has(4)) w = 4; st.swT = (st.swT ?? 0) - dt; if (w !== g.cur && g.next < 0 && st.swT < 0) { act('w' + (w + 1)); st.swT = 1.2; }
        const tol = Math.max(.012, .3 / d); if (off < tol * 1.5) { b.down.add('fire'); if (G.time * 60 % (g.cur === 0 ? 11 : 6) < 1) act('fire'); } if (d > 14) b.down.add('aim'); if (g.pots > 0 && foe && d > 6 && d < 13 && G.foes.alive > 3 && Math.random() < .01) act('pot'); }
      else if (!aim && G.guns.c.mag < G.guns.c.def.mag * .5) act('reload');
      window.step(1);
    }
    return JSON.stringify({ mode: G.mode, st: G.stage, obj: G.objective, t: +G.stats.time.toFixed(1), hp: +G.pl.hp.toFixed(0), p: [G.pl.p.x, -G.pl.p.z, G.pl.p.y].map(x => +x.toFixed(1)), foes: G.foes.list.filter(f => f.alive).map(f => f.def.t.slice(0, 4) + [f.p.x, -f.p.z, f.p.y].map(x => x.toFixed(0))).join(' ').slice(0, 200), boss: G.boss ? [G.boss.phase, G.boss.st, G.boss.door, +G.boss.doorHeat.toFixed(0), +(G.boss.core / G.boss.coreMax).toFixed(2), G.boss.nodes.filter(n => n.on).length].join(' ') : undefined, kills: G.stats.kills, shocks: G.stats.shocks, deaths: st.deaths ?? 0, log: st.log.splice(0) });
  };
};
