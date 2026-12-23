import * as THREE from 'three';
import { NOISE, HEAT, SHATTER, SIM_V, SIM_F, PT_V, PT_F, DOWN_F, UP_F, FINAL_F, HOLE_F } from './glsl.js';
import { F, RUNS, barX, barH } from './forms.js';
const V3 = THREE.Vector3;
const q = new URLSearchParams(location.search);
export const G = { ok: false, t: 0, frames: 0 };
const raw = (vs, fs, uniforms, extra = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, ...extra });
const VS = 'precision highp float;precision highp int;';

export function init(canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('capture') }); } catch (e) { return false; }
  const gl = renderer.getContext();
  if (!gl.getExtension('EXT_color_buffer_float')) { renderer.dispose(); return false; }
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const name = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '';
  const soft = /swiftshader|llvmpipe|software|basic render/i.test(name);
  const small = Math.min(innerWidth, innerHeight) < 560;
  const qual = q.get('q') || (soft ? 'low' : small ? 'mid' : 'high');
  const side = { low: 230, mid: 330, high: 400, ultra: 560 }[qual] || 400;
  Object.assign(G, { ok: true, renderer, qual, side, N: side * side, soft, gpu: name, res: qual === 'low' ? .75 : 1, holeRes: qual === 'low' ? .3 : .55, steps: 1 });
  renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const fsMesh = new THREE.Mesh(tri); fsMesh.frustumCulled = false; const fsScene = new THREE.Scene(); fsScene.add(fsMesh); const fsCam = new THREE.Camera();
  const pass = (mat, target) => { fsMesh.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); };

  // ---- simulation
  const N = G.N, ft = { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false };
  const mk = () => new THREE.WebGLRenderTarget(side, side, { ...ft, count: 2 }); let A = mk(), B = mk();
  const dt4 = d => { const t = new THREE.DataTexture(d, side, side, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
  const sd = new Float32Array(N * 4); for (let i = 0; i < sd.length; i++) sd[i] = Math.random();
  const seedT = dt4(sd), targetT = dt4(new Float32Array(N * 4));
  const sim = raw(SIM_V, SIM_F, { tP: null, tV: null, tT: targetT, tS: seedT, uDt: .016, uTime: 0, uT: 0, uK: 3, uTurb: 2, uStag: .6, uKick: 0, uA: 1, uB: 0, uSnap: 1, uWind: 0, uMode: 0, uPtr: new V3(), uKickPos: new V3() });
  const cache = new Map();
  const form = k => { if (!cache.has(k)) { const f = k === 'barsLog' ? F.bars(false) : k === 'barsLin' ? F.bars(true) : F[k]; cache.set(k, f(N)); } return cache.get(k); };
  G.warm = k => form(k);

  // ---- scene
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(40, 1, .05, 400); G.cam = cam; G.scene = scene;
  const refs = new Float32Array(N * 2); for (let i = 0; i < N; i++) { refs[i * 2] = (i % side + .5) / side; refs[i * 2 + 1] = (Math.floor(i / side) + .5) / side; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('ref', new THREE.BufferAttribute(refs, 2)); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); pg.setDrawRange(0, N);
  const pm = raw(PT_V, PT_F, { tP: null, tV: null, tS: seedT, uSize: .05, uPx: 900, uFocus: 14, uAp: 1, uBright: 1, uHot: 0, uTime: 0 }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: true });
  const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; pts.renderOrder = 10; scene.add(pts);

  const X = extras(scene); G.X = X;

  // ---- post
  let W = 0, H = 0, sceneRT, holeRT, chain = [];
  const hf = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false };
  const down = raw(SIM_V, DOWN_F, { t: null, px: new THREE.Vector2(), first: 0 }), up = raw(SIM_V, UP_F, { t: null, b: null, px: new THREE.Vector2(), w: 1 });
  const fin = raw(SIM_V, FINAL_F, { tS: null, tB: null, tH: null, uTime: 0, uAsp: 1, uBloom: .5, uShR: 9, uShA: 0, uStreak: 0, uPinch: 0, uPaper: 0, uFlash: 0, uExp: 1, uHole: 0, uChroma: 0, uWarm: .2, uDim: 1, uScrim: .7, uPort: 0, uGlow: new V3(.5, .5, 1), uPaperC: new V3(.9, .85, .76), uC: new THREE.Vector2(.5, .5) });
  const hole = raw(SIM_V, HOLE_F, { uTime: 0, uAsp: 1, uDist: 17, uTilt: .13, uShift: new THREE.Vector2() });
  G.fin = fin.uniforms; G.sim = sim.uniforms; G.pt = pm.uniforms;
  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2); const cap = Math.min(1, Math.sqrt(3.2e6 / (innerWidth * innerHeight * dpr * dpr)));
    const w = Math.max(2, Math.round(innerWidth * dpr * cap * G.res)), h = Math.max(2, Math.round(innerHeight * dpr * cap * G.res)); if (w === W && h === H) return; W = w; H = h;
    renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    [sceneRT, holeRT, ...chain.flatMap(c => [c.d, c.u])].forEach(r => r && r.dispose());
    sceneRT = new THREE.WebGLRenderTarget(W, H, { ...hf, depthBuffer: true, samples: G.qual === 'low' ? 0 : 4 });
    holeRT = new THREE.WebGLRenderTarget(Math.round(W * G.holeRes), Math.round(H * G.holeRes), hf);
    chain = []; let cw = W, ch = H; for (let i = 0; i < 6; i++) { cw = Math.max(2, cw >> 1); ch = Math.max(2, ch >> 1); chain.push({ w: cw, h: ch, d: new THREE.WebGLRenderTarget(cw, ch, hf), u: new THREE.WebGLRenderTarget(cw, ch, hf) }); }
    cam.aspect = W / H; pm.uniforms.uPx.value = H * 1.374; fin.uniforms.uAsp.value = hole.uniforms.uAsp.value = W / H;
  }
  addEventListener('resize', size); size(); G.size = size;

  // ---- springs. Camera, look, and every dial move on the same critically damped curve, so nothing starts or stops abruptly.
  const spr = (n, w) => ({ x: new Float64Array(n), v: new Float64Array(n), g: new Float64Array(n), w });
  const step = (s, dt) => { const w = s.w, e = 1 / (1 + w * dt * 2 + w * w * dt * dt); for (let i = 0; i < s.x.length; i++) { s.v[i] = (s.v[i] + dt * w * w * (s.g[i] - s.x[i])) * e; s.x[i] += s.v[i] * dt; } };
  const S = { pos: spr(3, 2.1), look: spr(3, 2.4), sh: spr(2, 2.4), roll: spr(1, 2), dial: spr(9, 2.6) };
  const DK = ['size', 'bright', 'ap', 'focus', 'bloom', 'glowx', 'glowy', 'glow', 'scrim']; G.springs = S;
  const D = { size: .05, bright: 1, ap: 1, focus: 14, bloom: .55, glowx: .62, glowy: .55, glow: 1, scrim: .72 };
  let cur = {}; const vis = {}; const ptr = { x: 0, y: 0, sx: 0, sy: 0, last: -9 }; G.ptr = ptr; G.swarm = new V3();
  const fx = { paper: 0, paperT: 0, flash: 0, sh: 9, sha: 0, streak: 0, streakT: 0, pinch: 0, pinchT: 0, holeT: 0, hole: 0, kick: 0, dim: 1, dimT: 1 }; G.fx = fx;
  G.set = (o, snap) => {
    const c = { ...o }; if (c.form !== cur.form || c.mode !== cur.mode || snap) {
      if (c.form !== cur.form || snap) { targetT.image.data = form(c.form); targetT.needsUpdate = true; }
      sim.uniforms.uT.value = snap ? 9 : 0; sim.uniforms.uMode.value = c.mode;
      sim.uniforms.uK.value = c.k ?? 3.2; sim.uniforms.uTurb.value = c.turb ?? 3; sim.uniforms.uStag.value = c.stag ?? .5;
    }
    if (c.kick && !snap) fx.kick = c.kick;
    cur = c; G.cur = c; if (snap) snapNext = 2;
    fx.paperT = c.paper ? 1 : 0; if (c.paperC) fin.uniforms.uPaperC.value.set(...c.paperC); fx.holeT = c.hole ? 1 : 0; fx.streakT = c.streak || 0; fx.dimT = c.dim ?? 1;
    if (snap) { fx.paper = fx.paperT; fx.hole = fx.holeT; }
  };
  let snapNext = 2; const tmp = new V3(), L = new V3();
  G.shock = (a = 1) => { fx.sh = 0; fx.sha = a; }; G.flash = v => { fx.flash = v; };
  const ease = (a, b, dt, r) => a + (b - a) * (1 - Math.exp(-dt * r));
  G.project = (x, y, z) => { tmp.set(x, y, z).project(cam); return [(tmp.x * .5 + .5) * innerWidth, (-tmp.y * .5 + .5) * innerHeight, tmp.z]; };

  G.frame = dt => {
    const t = G.t += dt; const port = innerWidth < innerHeight; size();
    // targets
    const c = cur.cam ? cur.cam(t) : [0, 0, 18, 0, 0, 0]; const back = port ? (cur.portBack ?? 1.7) : Math.max(1, 1.62 / (innerWidth / innerHeight));
    ptr.sx = ease(ptr.sx, ptr.x, dt, 3); ptr.sy = ease(ptr.sy, ptr.y, dt, 3);
    L.set(c[3], c[4], c[5]); tmp.set(c[0], c[1], c[2]).sub(L).multiplyScalar(back); const pa = cur.par ?? .035, d = tmp.length();
    S.pos.g.set([L.x + tmp.x + ptr.sx * d * pa, L.y + tmp.y + ptr.sy * d * pa * .6, L.z + tmp.z]); S.look.g.set([L.x, L.y, L.z]);
    const sh = port ? (cur.shiftP || [0, .2]) : (cur.shift || [0, 0]); S.sh.g.set(sh); S.roll.g[0] = cur.roll || 0;
    for (let i = 0; i < 9; i++) S.dial.g[i] = cur[DK[i]] ?? D[DK[i]];
    if (cur.focus === undefined) S.dial.g[3] = d;
    S.pos.w = cur.camW ?? 2.1; S.look.w = (cur.camW ?? 2.1) * 1.12;
    for (const k in S) { if (snapNext) { S[k].x.set(S[k].g); S[k].v.fill(0); } else step(S[k], dt); }
    const [px, py, pz] = S.pos.x; cam.position.set(px, py, pz); cam.up.set(Math.sin(S.roll.x[0]), Math.cos(S.roll.x[0]), 0); cam.lookAt(...S.look.x);
    cam.setViewOffset(W, H, -S.sh.x[0] * W, S.sh.x[1] * H, W, H); cam.updateMatrixWorld();
    // sim
    const u = sim.uniforms; u.uTime.value = t; u.uT.value += dt; u.uDt.value = Math.min(dt, .05); u.uSnap.value = snapNext ? 1 : 0; u.uKick.value = fx.kick; fx.kick = 0;
    u.uA.value = cur.a ?? 1; u.uB.value = cur.bfn ? cur.bfn(dt, t) : (cur.b ?? 0);
    if (cur.ptr) { // world position under the pointer, or a ghost hand when nobody touches the mouse
      const idle = t - ptr.last > 2.5; const gx = Math.sin(t * .9) * .55, gy = Math.sin(t * 1.37 + 1) * .42; const tx = idle ? gx : ptr.x, ty = idle ? gy : ptr.y;
      const hh = Math.tan(20 * Math.PI / 180) * 17; G.swarm.x = ease(G.swarm.x, (tx - S.sh.x[0] * 2) * hh * cam.aspect, dt, idle ? 2 : 7); G.swarm.y = ease(G.swarm.y, (ty - S.sh.x[1] * 2) * hh, dt, idle ? 2 : 7); u.uPtr.value.copy(G.swarm);
    }
    const n = dt > .04 ? 2 : 1; u.uDt.value /= n;
    for (let i = 0; i < n; i++) { u.tP.value = A.textures[0]; u.tV.value = A.textures[1]; pass(sim, B); [A, B] = [B, A]; u.uKick.value = 0; }
    if (snapNext) snapNext--;
    const m = pm.uniforms; m.tP.value = A.textures[0]; m.tV.value = A.textures[1]; m.uTime.value = t; const Dv = S.dial.x; m.uSize.value = Dv[0]; m.uBright.value = Dv[1] * (400 / side) ** 2 * (N / pg.drawRange.count); m.uAp.value = Dv[2]; m.uFocus.value = Dv[3];
    // effects
    fx.sh += dt * 1.15; fx.sha *= Math.exp(-dt * 1.3); fx.flash *= Math.exp(-dt * 2.4); if (fx.flash < .003) fx.flash = 0;
    fx.paper += Math.sign(fx.paperT - fx.paper) * Math.min(Math.abs(fx.paperT - fx.paper), dt / (cur.burn || 1.7)); fx.streak = ease(fx.streak, fx.streakT, dt, 2.2); fx.pinch = ease(fx.pinch, fx.pinchT, dt, 2.4); fx.hole = ease(fx.hole, fx.holeT, dt, 1.8); fx.dim = ease(fx.dim, fx.dimT, dt, 2);
    X.update(t, dt, cur, snapNext > 0, cam);
    renderer.setRenderTarget(sceneRT); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, cam);
    if (fx.hole > .002) { const h = hole.uniforms; h.uTime.value = t; h.uShift.value.set(S.sh.x[0], S.sh.x[1]); h.uTilt.value = .14 + Math.sin(t * .11) * .05 + ptr.sy * .05; h.uDist.value = (cur.holeDist || 17) * (port ? 1.7 : 1) + 14 * (1 - fx.hole); pass(hole, holeRT); }
    let src = sceneRT.texture; chain.forEach((l, i) => { down.uniforms.t.value = src; down.uniforms.px.value.set(1 / l.w, 1 / l.h).multiplyScalar(.5); down.uniforms.first.value = i ? 0 : 1; pass(down, l.d); src = l.d.texture; });
    for (let i = chain.length - 2; i >= 0; i--) { const l = chain[i], lo = i === chain.length - 2 ? chain[i + 1].d : chain[i + 1].u; up.uniforms.t.value = lo.texture; up.uniforms.b.value = l.d.texture; up.uniforms.px.value.set(.5 / chain[i + 1].w, .5 / chain[i + 1].h); up.uniforms.w.value = 1.05; pass(up, l.u); }
    const f = fin.uniforms; f.tS.value = sceneRT.texture; f.tB.value = chain[0].u.texture; f.tH.value = holeRT.texture; f.uTime.value = t; f.uBloom.value = Dv[4] * .3; f.uGlow.value.set(Dv[5], Dv[6], Dv[7]);
    f.uShR.value = fx.sh; f.uShA.value = fx.sha; f.uStreak.value = fx.streak; f.uPinch.value = fx.pinch; f.uPaper.value = fx.paper; f.uFlash.value = Math.min(fx.flash, 1); f.uHole.value = fx.hole; f.uDim.value = fx.dim; f.uScrim.value = Dv[8]; f.uPort.value = port ? 1 : 0; f.uC.value.set(.5 + S.sh.x[0], .5 + S.sh.x[1]); f.uWarm.value = cur.warm ?? .22; f.uChroma.value = fx.streak * .5;
    pass(fin, null); G.frames++;
  };
  // auto quality: watch real frame times and trade resolution first, then particle count
  let acc = 0, cnt = 0, bad = 0, good = 0; G.perf = 0;
  G.tune = ms => { if (q.has('q') || document.hidden) return; acc += ms; if (++cnt < 40) return; const a = acc / cnt; G.perf = a; acc = cnt = 0;
    if (a > 23) { good = 0; if (++bad >= 2) { bad = 0; if (G.res > .56) G.res *= .85; else if (pg.drawRange.count > N * .4) pg.setDrawRange(0, Math.floor(pg.drawRange.count * .75)); G.holeRes = Math.max(.25, G.holeRes * .85); } } else bad = 0; };
  G.dispose = () => { };
  return true;
}

// ------------------------------------------------------------------ solid things
function extras(scene) {
  const all = {}; const add = (k, m) => { m.frustumCulled = false; m.visible = false; scene.add(m); (all[k] ||= { v: 0, m: [] }).m.push(m); return m; };
  const box = new THREE.BoxGeometry(1, 1, 1); const solid = { depthTest: true, depthWrite: true };
  const inst = (geo, n, attrs) => { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; g.setAttribute('position', geo.attributes.position); if (geo.attributes.normal) g.setAttribute('normal', geo.attributes.normal); if (geo.attributes.uv) g.setAttribute('uv', geo.attributes.uv); for (const k in attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(attrs[k][0], attrs[k][1])); g.instanceCount = n; return g; };
  const HV = `${VS} in vec3 position,normal; in vec2 uv; uniform mat4 modelViewMatrix,projectionMatrix; uniform float uTime,uV;`;
  const HF = `precision highp float; out vec4 o; uniform float uTime,uV;`;

  // compute towers
  const bx = new Float32Array(RUNS.map(r => barX(r[1]))), bh = new Float32Array(RUNS.length).fill(.01);
  const bg = inst(box, RUNS.length, { ix: [bx, 1], ih: [bh, 1] });
  const bars = add('bars', new THREE.Mesh(bg, raw(`${HV} in float ix,ih; out vec3 vN,vP;out float vY,vZ; void main(){vec3 p=position*vec3(1.,ih,1.);p.y+=ih*.5;p.x+=ix;vP=position;vY=p.y;vN=normal;vec4 m=modelViewMatrix*vec4(p,1.);vZ=-m.z;gl_Position=projectionMatrix*m;}`,
    `${HF} in vec3 vN,vP;in float vY,vZ;uniform float uTop;${NOISE}${HEAT} void main(){float h=clamp(vY/uTop,0.,1.);float e=max(smoothstep(.44,.5,abs(vP.x)),smoothstep(.44,.5,abs(vP.z)));if(abs(vN.y)>.5)e=1.;
      float fl=fract(vY/1.02);float slab=smoothstep(.0,.06,fl)*smoothstep(1.,.9,fl);float side=abs(vN.x)>.5?.45:1.;
      float g=vn2(vec2(vP.x*6.+vP.z*6.,vY*1.2-uTime*1.4));vec3 c=heat(.12+h*.85)*(.10+.9*h*h)*slab*side*(.55+.7*g);c+=heat(.3+h*.75)*e*(.25+1.5*h);o=vec4(c*uV,1.);}`, { uTime: 0, uV: 0, uTop: 11 }, solid)));

  // server aisle
  const rn = 60 * 2, rp = new Float32Array(rn * 3); for (let i = 0; i < rn; i++) { rp[i * 3] = i % 2 ? 1 : -1; rp[i * 3 + 1] = Math.floor(i / 2); rp[i * 3 + 2] = Math.random(); }
  const rackV = `${HV} in vec3 ir; out vec3 vN,vP,vW;out vec2 vI; uniform float uFlip,uScroll; void main(){vec3 p=position;vP=p;vN=normal;float z=mod(ir.y*1.62+uScroll,97.2);vW=vec3(ir.x*(2.9+.9)+p.x*1.8,(p.y+.5)*5.2,p.z*1.5+z-86.);vI=vec2(ir.y+ir.x*77.,ir.z);if(uFlip>.5)vW.y=-vW.y;vec4 m=modelViewMatrix*vec4(vW,1.);gl_Position=projectionMatrix*m;}`;
  const rackF = `${HF} in vec3 vN,vP,vW;in vec2 vI;uniform float uFlip,uLoad;${NOISE}${HEAT} void main(){vec3 c=vec3(.006,.005,.005);vec2 f=vec2(vP.z+.5,vP.y+.5);float dep=clamp((-vW.z)/80.,0.,1.);
    if(abs(vN.x)>.5){float rows=26.;vec2 g=vec2(f.x*14.,f.y*rows);vec2 id=floor(g);vec2 q=fract(g);float n=h21(id+vI.x*13.1);
      float edge=step(.06,f.x)*step(f.x,.94)*step(.03,f.y)*step(f.y,.97);
      float vent=smoothstep(.2,.35,q.y)*smoothstep(.9,.75,q.y);c+=vec3(.028,.021,.017)*vent*edge;
      float bl=step(.35,fract(n*17.+uTime*(1.+n*7.)*(.5+uLoad)));float led=step(1.-.16-.5*uLoad,n)*bl*smoothstep(.42,.2,length((q-.5)*vec2(.55,1.)));
      float wave=.5+.5*sin(vW.z*.35+uTime*(2.+uLoad*6.)+id.y*.2);
      c+=heat(.4+.75*h21(id.yx+vI.x)*(.5+.8*uLoad))*led*edge*(1.2+2.4*wave*uLoad+.6);
      float seam=smoothstep(.02,.0,abs(f.x-.02))+smoothstep(.02,.0,abs(f.x-.98));c+=heat(.75)*seam*(.35+.5*uLoad);
    } else if(vN.y>.5)c+=heat(.5)*.03; else c+=vec3(.015,.01,.008);
    c*=exp(-dep*2.4)*1.25;c+=heat(.5+.3*uLoad)*dep*dep*(.10+.25*uLoad);
    if(uFlip>.5){c*=.32*exp(vW.y*.35);} o=vec4(c*uV,1.);}`;
  const rg = inst(box, rn, { ir: [rp, 3] }); const ru = f => ({ uTime: 0, uV: 0, uFlip: f, uScroll: 0, uLoad: 0 });
  add('racks', new THREE.Mesh(rg, raw(rackV, rackF, ru(0), solid))); add('racks', new THREE.Mesh(rg, raw(rackV, rackF, ru(1), { ...solid, side: THREE.BackSide })));

  // replicating works: 64x64 plots, born in doublings outward from one
  const S = 64, fn = S * S, fp = new Float32Array(fn * 4); const ord = [...Array(fn).keys()].map(i => { const x = i % S - S / 2 + .5, z = Math.floor(i / S) - S / 2 + .5; return [x, z, Math.hypot(x, z) + Math.sin(x * 12.9 + z * 78.2) * .5 + .5]; }).sort((a, b) => a[2] - b[2]);
  ord.forEach(([x, z], i) => { const g = i === 0 ? 0 : Math.floor(Math.log2(i)) + 1; const r = Math.abs(Math.sin(x * 127.1 + z * 311.7) * 43758.5) % 1; fp.set([x, z, g + r * .55, .35 + r * r * 2.6], i * 4); });
  add('works', new THREE.Mesh(inst(box, fn, { ip: [fp, 4] }), raw(`${HV} in vec4 ip; uniform float uGen; out vec3 vN,vP;out vec4 vI;out float vAge,vH,vD; void main(){float age=uGen-ip.z;float s=smoothstep(0.,.5,age);s=s+sin(s*3.14)*.12;vH=ip.w*s;vec3 p=position*vec3(.78,max(vH,.001),.78);p.y+=vH*.5;p.xz+=ip.xy;vP=position;vN=normal;vI=ip;vAge=age;vec4 m=modelViewMatrix*vec4(p,1.);vD=-m.z;gl_Position=age<0.?vec4(9.,9.,9.,1.):projectionMatrix*m;}`,
    `${HF} in vec3 vN,vP;in vec4 vI;in float vAge,vH,vD;${NOISE}${HEAT} void main(){float hot=exp(-vAge*1.5);vec3 c=vec3(.035,.026,.021)*(abs(vN.x)>.5?.55:1.)*(vN.y>.5?1.6:1.);
      vec2 w=vN.y>.5?vP.xz:vec2(abs(vN.x)>.5?vP.z:vP.x,vP.y*vH*.8);vec2 g=w*vec2(7.,9.);float n=h21(floor(g)+vI.xy*3.7);float win=step(.62,n)*step(.25,fract(g.x))*step(.35,fract(g.y));
      if(vN.y<.5)c+=heat(.42+.3*n)*win*(1.15+.6*sin(uTime*2.+n*30.));else{float e=smoothstep(.4,.5,max(abs(vP.x),abs(vP.z)));c+=heat(.55)*e*.35;}
      c+=heat(.3+.55*hot)*hot*1.0;c=mix(c,vec3(.05,.015,.006),1.-exp(-max(vD-34.,0.)*.016));o=vec4(c*uV,1.);}`, { uTime: 0, uV: 0, uGen: 0 }, solid)));

  // the sun and its panels
  const sg = new THREE.SphereGeometry(3, 96, 64);
  add('sun', new THREE.Mesh(sg, raw(`${HV} out vec3 vP,vN; void main(){vP=position;vN=normalize(mat3(modelViewMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    `${HF} in vec3 vP,vN;${NOISE}${HEAT} uniform float uFill;void main(){vec3 n=normalize(vP);float g=fbm3(n*7.+vec3(0,uTime*.12,0)+fbm3(n*3.+uTime*.05)*1.6);float s=smoothstep(.22,.36,fbm3(n*2.3+9.));float mu=clamp(vN.z,0.,1.);float h=.42+.75*g*s;float dk=1.-.72*uFill;vec3 c=heat(h*.8)*(.10+3.0*pow(g,2.6)*s)*(.3+.7*pow(mu,.7))*dk;c+=heat(.32)*pow(1.-mu,2.5)*.9;o=vec4(c*uV,1.);}`, { uTime: 0, uV: 0, uFill: 0 }, solid)));
  const pn = 5200, pa = new Float32Array(pn * 4); for (let i = 0; i < pn; i++) { pa[i * 4] = 3.9 + Math.floor(Math.random() * 6) * .5; pa[i * 4 + 1] = (Math.floor(Math.random() * 11) / 11 - .5) * 3; pa[i * 4 + 2] = Math.random() * 6.283; pa[i * 4 + 3] = i / pn; }
  const hex = new THREE.CircleGeometry(.1, 6);
  add('sun', new THREE.Mesh(inst(hex, pn, { ip: [pa, 4] }), raw(`${HV} in vec4 ip; uniform float uFill; out vec3 vP;out float vF,vE; ${NOISE} void main(){float a=ip.z+uTime*1.1/pow(ip.x,1.5);float s=smoothstep(ip.w,ip.w+.02,uFill);vec3 c=vec3(cos(a)*ip.x,0.,sin(a)*ip.x);float nd=floor(ip.w*977.)*.41;mat2 A=rot(ip.y),B=rot(nd);
      vec3 t=vec3(-sin(a),0.,cos(a)),b=vec3(0,1,0);vec3 p=c+(t*position.x+b*position.y)*s*1.15;p.yz=A*p.yz;p.xz=B*p.xz;vec3 n=-normalize(c);n.yz=A*n.yz;n.xz=B*n.xz;vP=p;vec4 m=modelViewMatrix*vec4(p,1.);vF=dot(mat3(modelViewMatrix)*n,normalize(-m.xyz));vE=length(position)*10.;gl_Position=projectionMatrix*m;}`,
    `${HF} in vec3 vP;in float vF,vE;${HEAT} void main(){float e=smoothstep(.72,.95,vE);vec3 c=vF>0.?heat(.62)*(.35+.5*vF)+heat(.9)*e*.8:vec3(.012,.008,.007)+heat(.3)*e*.35;o=vec4(c*uV,1.);}`, { uTime: 0, uV: 0, uFill: 0 }, { ...solid, side: THREE.DoubleSide })));

  // earth body
  add('earth', new THREE.Mesh(new THREE.SphereGeometry(4.93, 96, 64), raw(`${HV} out vec3 vN,vV; void main(){vN=normalize(mat3(modelViewMatrix)*normal);vec4 m=modelViewMatrix*vec4(position,1.);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
    `${HF} in vec3 vN,vV;${HEAT} void main(){float f=1.-max(dot(vN,vV),0.);float l=max(dot(vN,normalize(vec3(-.7,.55,-.25))),0.);vec3 c=vec3(.006,.006,.009)+vec3(.10,.16,.26)*pow(f,3.2)*(.5+2.5*l);c+=heat(.7)*pow(f,7.)*l*3.;o=vec4(c*uV,1.);}`, { uTime: 0, uV: 0 }, solid)));
  // glass
  const gn = 2600, ga = new Float32Array(gn * 4); for (let i = 0; i < gn; i++) { const t = Math.pow(Math.random(), .8), y = -2.4 + t * 6.05, cy = 1.15; let r; if (y > -.35) r = Math.sqrt(Math.max(6.5 - (y - cy) ** 2, 0)); else { const k = (y + 2.6) / 2.25; r = .95 + 1.12 * k * k * (3 - 2 * k); } const a = Math.random() * 6.283; ga.set([Math.cos(a) * r, y, Math.sin(a) * r, Math.random()], i * 4); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, -.4, 0, .55, -.25, 0, -.05, .6, 0]), 3));
  add('glass', new THREE.Mesh(inst(tg, gn, { ip: [ga, 4] }), raw(`${VS} in vec3 position; in vec4 ip; uniform mat4 modelViewMatrix,projectionMatrix; uniform float uTime,uV,uB; out vec3 vN,vP,vB;${NOISE}${SHATTER}
      void main(){vec3 n=normalize(vec3(ip.x,(ip.y-1.15)*step(-.35,ip.y),ip.z));vec3 t=normalize(cross(n,vec3(.01,1,0))),b=cross(n,t);float a=ip.w*6.283;float s=.16+.3*fract(ip.w*17.);vec2 q=rot(a)*position.xy*s;vec3 l=ip.xyz+t*q.x+b*q.y;
      vec3 p=shatter(l,uB);vec3 e1=shatter(l+t*.01,uB)-p,e2=shatter(l+b*.01,uB)-p;p.xz=rot(uTime*.05)*p.xz;vec3 nn=normalize(cross(e1,e2));nn.xz=rot(uTime*.05)*nn.xz;vB=position;vec4 m=modelViewMatrix*vec4(p,1.);vN=normalize(mat3(modelViewMatrix)*nn);vP=m.xyz;gl_Position=projectionMatrix*m;}`,
    `${HF} in vec3 vN,vP,vB;${HEAT} void main(){vec3 n=normalize(vN),v=normalize(-vP);float f=pow(1.-abs(dot(n,v)),2.5);vec3 r=reflect(-v,n);float k=pow(max(dot(r,normalize(vec3(.4,.7,.6))),0.),24.)+.5*pow(max(dot(r,normalize(vec3(-.8,.2,.3))),0.),12.);float back=pow(max(dot(v,normalize(vec3(0,.1,1.))),0.),4.);
      o=vec4((heat(.55)*f*.32+vec3(1.,.93,.86)*k*.6+heat(.5)*.018*back)*uV,1.);}`, { uTime: 0, uV: 0, uB: 0 }, { depthTest: true, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })));

  const st = { gen: 0, fill: 0, load: .1, scroll: 0, top: 11 };
  return { st, all, update(t, dt, cur, snap) {
    const e = (a, b, r) => snap ? b : a + (b - a) * (1 - Math.exp(-dt * r));
    for (const k in all) { const g = all[k]; g.v = e(g.v, cur.solid === k ? 1 : 0, cur.solid === k ? 1.6 : 4); if (g.v < .004 && cur.solid !== k) g.v = 0; g.m.forEach(m => { m.visible = g.v > 0; g.gain = e(g.gain ?? 1, cur.solid === k ? cur.solidGain ?? 1 : g.gain ?? 1, 2); m.material.uniforms.uV.value = g.v * g.gain; m.material.uniforms.uTime.value = t; }); }
    if (all.bars.v) { const lin = !!cur.lin; RUNS.forEach((r, i) => { const h = barH(r[2], lin); bh[i] = e(bh[i], h, lin ? 1.1 + i * .1 : 1.6); }); bg.attributes.ih.needsUpdate = true; st.top = e(st.top, lin ? 46 : 11, 1.2); bars.material.uniforms.uTop.value = st.top; } else bh.fill(.01);
    if (all.racks.v) { st.load = e(st.load, cur.load ?? .1, 1.5); st.scroll += dt * (.7 + st.load * 1.6); all.racks.m.forEach(m => { m.material.uniforms.uLoad.value = st.load; m.material.uniforms.uScroll.value = st.scroll; }); }
    if (all.works.v) all.works.m[0].material.uniforms.uGen.value = st.gen;
    if (all.sun.v) { st.fill = e(st.fill, cur.fill ?? 0, .8); all.sun.m[1].material.uniforms.uFill.value = st.fill * 1.03; all.sun.m[0].material.uniforms.uFill.value = st.fill; }
    if (all.glass.v) all.glass.m[0].material.uniforms.uB.value = G.sim.uB.value;
  } };
}
