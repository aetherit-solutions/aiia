import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Room } from './room.js';
import { Sheet } from './sheet.js';
import { Wind } from './wind.js';
import { SHEET_PATCHES } from './lighting.js';
import { ARTWORKS, artCanvas } from './textures.js';
import { h, slider, segment, check, choose, colour, pad, fromWord } from './ui.js';

const $ = (id) => document.getElementById(id);
const VMAX = 6;

// Typical trade values: weight g/m2, bending length cm (BS 3356), openness of the weave, light through, look.
const FABRICS = {
  organza: { name: 'Silk organza', gsm: 30, stiff: 3.6, porosity: .4, trans: .75, cover: .42, rough: .6, slub: .2, friction: .004, shear: 30 },
  voile: { name: 'Cotton voile', gsm: 65, stiff: 1.8, porosity: .25, trans: .55, cover: .72, rough: .85, slub: .35, friction: .005, shear: 25 },
  silk: { name: 'Silk satin', gsm: 90, stiff: 1.6, porosity: .02, trans: .28, cover: .995, rough: .42, slub: .15, friction: .004, shear: 20 },
  flag: { name: 'Polyester flag', gsm: 115, stiff: 2.2, porosity: .05, trans: .4, cover: .99, rough: .62, slub: .1, friction: .005, shear: 40 },
  muslin: { name: 'Cotton muslin', gsm: 150, stiff: 2.2, porosity: .08, trans: .26, cover: .995, rough: .88, slub: .5, friction: .007, shear: 40 },
  linen: { name: 'Linen', gsm: 200, stiff: 3.0, porosity: .08, trans: .2, cover: .995, rough: .85, slub: .9, friction: .008, shear: 55 },
  canvas: { name: 'Cotton canvas', gsm: 400, stiff: 5.0, porosity: .01, trans: .04, cover: 1, rough: .9, slub: .45, friction: .012, shear: 120 },
  velvet: { name: 'Cotton velvet', gsm: 380, stiff: 2.7, porosity: .01, trans: 0, cover: 1, rough: .95, slub: 0, pile: true, friction: .014, shear: 45 },
  felt: { name: 'Wool felt, 3 mm', gsm: 600, stiff: 5.2, porosity: .03, trans: 0, cover: 1, rough: 1, slub: 0, pile: true, friction: .018, shear: 200 },
};
const START = () => ({
  wind: { source: 'draft', speed: .7, dir: 25, tilt: 0, gust: .5, fan: [1.6, 1.6], sweep: false },
  fabric: 'muslin', gsm: 150, stiff: 2.2, trans: .26, cover: .995,
  width: 3.2, height: 3.3, extra: 12, hem: 0,
  art: 'dye', plain: '#d9d4c8', fit: 'fill', front: false,
  mode: 'rail', hooks: 6, topY: 3.8, wallGap: 2.6, tie: false,
  room: { w: 9, d: 7, h: 4.6 }, light: 'day', wall: '#e6e5e1', person: true, reach: false, air: false, detail: 'auto',
});
const KEY = 'fabric-preview-1';
let S = START();
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.room && o.wind) S = { ...S, ...o, wind: { ...S.wind, ...o.wind } }; } catch {}
if (S.art === 'photo') S.art = 'dye';
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

// ---- derived numbers ------------------------------------------------------
const lin = (hex) => new THREE.Color(hex).toArray();
function layout() {
  const canopy = S.mode === 'canopy', f = 1 + S.extra / 100, room = S.room;
  const width = Math.min(S.width, (room.w - .15) * (canopy ? 1 : f)), topY = Math.min(S.topY, room.h - .04);
  const deep = canopy ? Math.min(S.height, (room.d - .15) * f) : S.height, half = canopy ? deep / f / 2 : 0;
  const railZ = Math.min(room.d / 2 - half - .06, Math.max(-room.d / 2 + half + .06, -room.d / 2 + S.wallGap));
  return { canopy, f, width, height: canopy ? deep / f : deep, drop: deep, topY, railZ, span: canopy ? width : width / f, room, cut: width < S.width - .001 || deep < S.height - .001 };
}
const NODES = [2600, 4500, 7500, 12000];
let autoLevel = 2;
const nodes = () => (S.detail === 'auto' ? NODES[autoLevel] : +S.detail);
function clothParams() {
  const L = layout(), F = FABRICS[S.fabric];
  return { width: L.width, height: L.drop, fullness: L.f, mode: S.mode, hooks: S.hooks, topY: L.topY, railZ: L.railZ, hem: S.hem, tie: S.tie, nodes: nodes(), gsm: S.gsm, bend: S.stiff / 100, shear: F.shear, porosity: F.porosity, friction: F.friction, stretch: 2500, room: S.room };
}
function windParams() {
  const L = layout(), w = S.wind;
  return { source: w.source, speed: w.speed, dir: w.dir, tilt: w.tilt, gust: w.gust, sweep: w.sweep, fan: w.fan, aim: [0, L.canopy ? L.topY : Math.max(.6, L.topY - L.drop * .55), L.railZ] };
}

// ---- renderer -------------------------------------------------------------
const canvas = $('view');
const fail = (t) => { $('load').textContent = t; $('load').hidden = false; $('load').style.opacity = 1; };
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); }
catch (e) { fail('This browser cannot show 3D graphics (WebGL 2 is off or missing). Try a current Chrome, Edge, Firefox or Safari.'); throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xcfd2d2);
const camera = new THREE.PerspectiveCamera(42, 1, .1, 80);
const controls = new OrbitControls(camera, canvas); controls.enableDamping = true; controls.dampingFactor = .09; controls.maxPolarAngle = Math.PI * .54; controls.minDistance = .4; controls.maxDistance = 22; controls.zoomSpeed = .8;
controls.keyRotateSpeed = 1; controls.listenToKeyEvents(canvas);
const room = new Room(scene), sheet = new Sheet(scene);

// floor reflection
const mirror = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 0 });
const mcam = new THREE.PerspectiveCamera(); room.floorU.tRefl.value = mirror.texture;
let quality = 2; // 2 full, 1 no reflection, 0 also low resolution
function drawMirror() {
  camera.updateMatrixWorld();
  const p = camera.position, d = camera.getWorldDirection(new THREE.Vector3());
  mcam.position.set(p.x, -p.y, p.z); mcam.up.set(0, 1, 0); mcam.lookAt(p.x + d.x, -p.y - d.y, p.z + d.z);
  mcam.projectionMatrix.copy(camera.projectionMatrix); mcam.updateMatrixWorld(); mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert();
  room.floorU.uReflVP.value.multiplyMatrices(mcam.projectionMatrix, mcam.matrixWorldInverse);
  const hide = [room.floor, streaks, reach].map((o) => [o, o.visible]); for (const [o] of hide) o.visible = false;
  const tm = renderer.toneMapping, au = renderer.shadowMap.autoUpdate; renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(mirror); renderer.render(scene, mcam); renderer.setRenderTarget(null);
  renderer.toneMapping = tm; renderer.shadowMap.autoUpdate = au; for (const [o, v] of hide) o.visible = v;
}
function resize() {
  for (const l of [room.sun, ...room.spots]) { const n = quality === 0 ? 1024 : l === room.sun ? 2048 : 1536; if (l.shadow.mapSize.x !== n) { l.shadow.mapSize.set(n, n); l.shadow.map?.dispose(); l.shadow.map = null; } }
  const s = $('stage'), w = s.clientWidth, hh = s.clientHeight; if (!w || !hh) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality === 0 ? 1 : 2)); renderer.setSize(w, hh, false);
  camera.aspect = w / hh; camera.updateProjectionMatrix(); mirror.setSize(Math.min(1024, w >> 1), Math.min(1024, hh >> 1));
}
new ResizeObserver(resize).observe($('stage'));

// ---- air streaks ----------------------------------------------------------
const NS = 340, air = new Wind(), sp = new Float32Array(NS * 6), sc = new Float32Array(NS * 8), seeds = Array.from({ length: NS }, () => ({ x: 0, y: 0, z: 0, age: 9, life: 1 }));
const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 4));
const streaks = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })); streaks.frustumCulled = false; streaks.renderOrder = 3; scene.add(streaks);
let airShow = 0, airUntil = 0;
function drawAir(dt) {
  const want = S.air || performance.now() < airUntil ? 1 : 0; airShow += (want - airShow) * Math.min(1, dt * 4);
  streaks.visible = airShow > .02; if (!streaks.visible) return;
  const L = layout(), o = [0, 0, 0], dark = room.L?.dark, c = dark ? [.75, .85, 1] : [.05, .13, .22], R = S.room;
  seeds.forEach((p, i) => {
    p.age += dt;
    if (p.age > p.life || Math.abs(p.x) > R.w / 2 || Math.abs(p.z) > R.d / 2 || p.y < .05 || p.y > R.h) {
      if (S.wind.source === 'fan') { const s = Math.random() * 2.5, r = .3 + .18 * s, f = air.fanPos; p.x = f[0] + air.d[0] * s + (Math.random() - .5) * r; p.y = f[1] + air.d[1] * s + (Math.random() - .5) * r; p.z = f[2] + air.d[2] * s + (Math.random() - .5) * r; }
      else { p.x = (Math.random() - .5) * Math.min(R.w, L.span + 3); p.y = .2 + Math.random() * (R.h - .4); p.z = L.railZ + (Math.random() - .5) * Math.min(R.d, 5); }
      p.age = 0; p.life = .8 + Math.random() * 1.4;
    }
    air.at(p.x, p.y, p.z, o); p.x += o[0] * dt; p.y += o[1] * dt; p.z += o[2] * dt;
    const k = .13, a = Math.sin(Math.PI * Math.min(1, p.age / p.life)) * airShow * Math.min(1, Math.hypot(...o) / .5) * (dark ? .55 : .5), q = i * 6, w = i * 8;
    sp[q] = p.x; sp[q + 1] = p.y; sp[q + 2] = p.z; sp[q + 3] = p.x - o[0] * k; sp[q + 4] = p.y - o[1] * k; sp[q + 5] = p.z - o[2] * k;
    for (const e of [0, 4]) { sc[w + e] = c[0]; sc[w + e + 1] = c[1]; sc[w + e + 2] = c[2]; } sc[w + 3] = a; sc[w + 7] = 0;
  });
  sg.attributes.position.needsUpdate = sg.attributes.color.needsUpdate = true;
}

// ---- floor area the fabric sweeps -----------------------------------------
const rc = artCanvas(2, 2), rg = rc.getContext('2d'), rt = new THREE.CanvasTexture(rc); rt.colorSpace = THREE.SRGBColorSpace;
const reach = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: rt, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); reach.rotation.x = -Math.PI / 2; reach.position.y = .004; scene.add(reach);
const PXM = 24;
function clearReach() { rc.width = Math.round(S.room.w * PXM); rc.height = Math.round(S.room.d * PXM); rt.dispose(); rt.needsUpdate = true; reach.scale.set(S.room.w, S.room.d, 1); }
function markReach(pos) { rg.fillStyle = '#c93a26'; for (let i = 0; i < pos.length; i += 9) rg.fillRect((pos[i] + S.room.w / 2) * PXM - 1.2, (pos[i + 2] + S.room.d / 2) * PXM - 1.2, 2.4, 2.4); rt.needsUpdate = true; }

// ---- workers --------------------------------------------------------------
const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: 'text/javascript' }));
const mk = () => { const w = new Worker(url); w.onerror = (e) => { fail('The fabric calculation could not start: ' + (e.message || 'this browser blocked it') + '. Try a current Chrome, Edge, Firefox or Safari.'); }; return w; };
const sim = mk(), lamp = mk();
let busy = false, owed = 0, last = null, frames = 0, waiting = [];
sim.postMessage({ type: 'init', p: clothParams(), wind: windParams() });
sim.onmessage = ({ data: m }) => {
  busy = false; last = m; frames++;
  sheet.frame(m); Object.assign(air, { t: m.wind.t, U: m.wind.U, d: m.wind.d, adv: m.wind.adv, push: m.wind.push, fanPos: m.wind.fanPos, target: m.wind.target });
  if (S.reach && frames % 4 === 0) markReach(m.pos);
  track(m); const key = JSON.stringify([m.stats.clipsAt, rigKey]); if (key !== rigDone) { rigDone = key; rig(); }
  for (const f of waiting.splice(0)) f(m);
};
let rigKey = '', rigDone = null;
function rig() { const L = layout(); room.buildRig({ mode: S.mode, span: L.span, topY: L.topY, railZ: L.railZ, clips: last.stats.clipsAt.map(([x, z]) => [x, z - (L.canopy ? L.railZ : 0)]) }); }

let lightBusy = false, lightAgain = false, lightTimer = 0, lit = false, onLit = [];
function relight(now) { clearTimeout(lightTimer); lightTimer = setTimeout(solveLight, now ? 0 : 90); }
function solveLight() {
  if (lightBusy) { lightAgain = true; return; }
  const L = layout(); lightBusy = true;
  const s = { span: L.span, height: L.height, topY: L.topY, railZ: L.railZ, canopy: L.canopy, open: Math.max(0, 1 - S.cover) * .9, trans: S.trans, color: artPatches };
  room.setLamps(S.light, s); renderer.toneMappingExposure = room.L.exposure; scene.background.set(room.L.dark ? 0x26292c : 0xcfd2d2);
  lamp.postMessage({ type: 'light', job: { room: S.room, sheet: s, wall: lin(S.wall), mode: S.light } });
  lamp.onmessage = ({ data }) => { lightBusy = false; room.applyLight(data.sol); sheet.applyLight(data.sol, s); lit = true; if (lightAgain) { lightAgain = false; solveLight(); } else for (const f of onLit.splice(0)) f(); };
}

// ---- artwork --------------------------------------------------------------
let photo = null, artPatches = null, artTimer = 0;
function paintArt() {
  const W = S.width, H = S.height, big = S.art === 'grid' || S.art === 'photo' ? 2048 : 1100, k = big / Math.max(W, H), c = artCanvas(Math.max(64, Math.round(W * k)), Math.max(64, Math.round(H * k))), g = c.getContext('2d');
  if (S.art === 'photo' && photo) {
    g.fillStyle = '#f1efea'; g.fillRect(0, 0, c.width, c.height);
    const q = S.fit === 'stretch' ? null : S.fit === 'fill' ? Math.max(c.width / photo.width, c.height / photo.height) : Math.min(c.width / photo.width, c.height / photo.height);
    const w = q ? photo.width * q : c.width, hh = q ? photo.height * q : c.height; g.imageSmoothingQuality = 'high'; g.drawImage(photo, (c.width - w) / 2, (c.height - hh) / 2, w, hh);
  } else if (S.art === 'plain') { g.fillStyle = S.plain; g.fillRect(0, 0, c.width, c.height); } else ARTWORKS[S.art].draw(g, c.width, c.height, W, H);
  sheet.setArt(c);
  const n = SHEET_PATCHES, s = artCanvas(n, n), q = s.getContext('2d', { willReadFrequently: true }); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, n, n);
  const d = q.getImageData(0, 0, n, n).data, f = new THREE.Color(); artPatches = new Float32Array(n * n * 3);
  for (let i = 0; i < n * n; i++) { f.setRGB(d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255, THREE.SRGBColorSpace); f.toArray(artPatches, i * 3); }
  relight();
}
const repaint = () => { clearTimeout(artTimer); artTimer = setTimeout(paintArt, 60); };
async function loadPhoto(file) {
  if (!file) return;
  if (!/^image\//.test(file.type)) return note('That file is not a picture. Use a JPG, PNG, WebP or SVG.');
  try {
    const u = URL.createObjectURL(file), im = new Image(); im.src = u; await im.decode();
    const w = im.naturalWidth || 1200, hh = im.naturalHeight || 1200, k = Math.min(1, 3000 / Math.max(w, hh)), c = artCanvas(Math.round(w * k), Math.round(hh * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
    photo = c; S.art = 'photo'; paintArt(); sync();
  } catch { note('That picture could not be opened. Try saving it as JPG or PNG.'); }
}

// ---- measurements ---------------------------------------------------------
let peak = null;
const fresh = () => { peak = null; if (S.reach) clearReach(); };
function track(m) {
  const s = m.stats, L = layout(), p = peak ||= { since: 0, fwd: 0, back: 0, low: 9, up: 0, pull: 0, hook: 0, touch: 0, now: s.pull, hnow: s.hook, air: s.air };
  p.since += m.dt; if (p.since < .4) return; // let a change settle in first
  const half = L.canopy ? L.height / 2 : 0;
  p.now += (s.pull - p.now) * .12; p.hnow += (s.hook - p.hnow) * .12; p.air += (s.air - p.air) * .05;
  p.fwd = Math.max(p.fwd, s.box[5] - L.railZ - half); p.back = Math.max(p.back, L.railZ - half - s.box[4]); p.low = Math.min(p.low, s.box[2]); p.up = Math.max(p.up, s.box[3] - L.topY); p.pull = Math.max(p.pull, p.now); p.hook = Math.max(p.hook, p.hnow); p.touch |= s.touch; p.t = s.touch;
}
const cells = {};
for (const [k, t] of [['weight', 'Hangs from the ceiling'], ['pull', 'Pull on the rail'], ['move', 'Moves out'], ['low', 'Bottom edge'], ['air', 'Air at the fabric']]) { const b = h('b'), s = h('span'), d = h('div', {}, h('h3', {}, t), b, s); $('read').append(d); cells[k] = { d, b, s, t: d.firstChild }; }
const cm = (v) => (Math.abs(v) < .995 ? `${Math.max(0, Math.round(v * 100))} cm` : `${v.toFixed(2)} m`);
function readout() {
  if (!last || !peak || peak.since < .4) return;
  const L = layout(), p = peak, kg = (n) => (n / 9.81).toFixed(n < 98 ? 1 : 0) + ' kg', put = (k, t, b, s, w = false) => { const c = cells[k]; c.t.textContent = t; c.b.textContent = b; c.s.textContent = s; c.d.className = w ? 'warn' : ''; };
  put('weight', 'Fabric weighs', `${last.stats.kg.toFixed(last.stats.kg < 1 ? 2 : 1)} kg`, S.hem && !L.canopy ? 'with hem weight' : `${(L.width * L.drop).toFixed(1)} m² of cloth`);
  if (S.mode === 'rail') put('pull', 'Pull on the rail', kg(p.now), `peak ${kg(p.pull)}`); else put('pull', 'Heaviest clip carries', kg(p.hnow), `peak ${kg(p.hook)}, all clips ${kg(p.now)}`);
  if (L.canopy) put('move', 'Drifts past the clips', cm(Math.max(p.fwd, p.back, 0)), p.up > .03 ? `lifts ${cm(p.up)} above them` : 'stays below them');
  else put('move', 'Swings to the front', cm(p.fwd), `${cm(p.back)} to the back`);
  const wall = p.touch & 2, floor = p.touch & 1;
  put('low', L.canopy ? 'Lowest point' : floor ? 'Bottom edge' : 'Bottom edge clears floor by', floor ? (p.t & 1 ? 'On the floor' : 'Brushed floor') : cm(p.low), wall ? 'touched a wall' : floor ? '' : 'at the lowest', !!(wall || floor));
  put('air', 'Air at the fabric', `${p.air.toFixed(1)} m/s`, 'average over the sheet');
}
setInterval(readout, 200);

// ---- settings -> scene ----------------------------------------------------
let noteTimer = 0;
function note(t) { const n = $('note'); n.textContent = t; n.hidden = !t; clearTimeout(noteTimer); if (t) noteTimer = setTimeout(() => { n.hidden = true; }, 7000); }
let wasCut = false;
function applyCloth({ art = false, light = true } = {}) {
  sim.postMessage({ type: 'set', p: clothParams() }); sim.postMessage({ type: 'wind', wind: windParams() });
  const L = layout(); sheet.setSize(L.width, L.drop); rigKey = [L.span, L.topY, L.railZ, S.mode, S.room.h].join(); fresh();
  if (L.cut && !wasCut) note('The sheet is larger than the room, so it is cut to fit. Make the room bigger or gather the fabric more.'); wasCut = L.cut;
  if (art) repaint(); else if (light) relight(); store(); lazySync();
}
function applyLook() { const F = FABRICS[S.fabric]; sheet.setLook({ ...F, trans: S.trans, cover: S.cover }); sheet.u.uFade.value = S.front ? 1 : 0; }
function applyWind(w, show = true) { Object.assign(S.wind, w); sim.postMessage({ type: 'wind', wind: windParams() }); room.fan.visible = S.wind.source === 'fan'; if (show) airUntil = performance.now() + 2600; fresh(); store(); lazySync(); }
function applyRoom() {
  room.build(S.room, lin(S.wall)); for (const p of [room.person, room.fan]) room.ghost(p); S.wind.fan = [Math.max(-S.room.w / 2 + .35, Math.min(S.room.w / 2 - .35, S.wind.fan[0])), Math.max(-S.room.d / 2 + .35, Math.min(S.room.d / 2 - .35, S.wind.fan[1]))];
  clearReach(); applyCloth();
}
function pickFabric(k) { const F = FABRICS[k]; Object.assign(S, { fabric: k, gsm: F.gsm, stiff: F.stiff, trans: F.trans, cover: F.cover }); applyLook(); applyCloth(); }

// ---- panel ----------------------------------------------------------------
const all = []; const add = (e) => { all.push(e); return e; };
let syncQueued = false; const lazySync = () => { if (!syncQueued) { syncQueued = true; requestAnimationFrame(() => { syncQueued = false; sync(); }); } };
function sync() { for (const e of all) e.sync(); for (const [e, f] of when) e.hidden = !f(); for (const [e, f] of sums) e.textContent = f(); readout(); }
const when = [], sums = []; const only = (e, f) => { when.push([e, f]); return e; };
const feel = (v) => v < .05 ? 'Still air' : v < .35 ? 'Closed room, you would not feel it' : v < .8 ? 'Air conditioning or people passing' : v < 1.8 ? 'A door or window left open' : v < 3.5 ? 'Through draught, or a light breeze outside' : v < 5.6 ? 'Breezy, small branches move' : 'Strong wind, take care with light fixings';
const num = (o) => add(slider(o));
function group(title, sum, open, ...kids) { const s = h('small'); sums.push([s, sum]); const d = h('details', { open }, h('summary', {}, title, s), h('div', { class: 'body' }, ...kids)); return d; }
const set = (k, opt) => (v) => { S[k] = v; applyCloth(opt); };
const arts = (() => {
  const mkb = (k, name, paint) => { const i = h('i'), b = h('button', { type: 'button', onclick: () => { S.art = k; paintArt(); store(); sync(); } }, i, name); b.dataset.k = k; paint(i); return b; };
  const el = h('div', { class: 'arts', role: 'group', 'aria-label': 'Artwork' }, ...Object.entries(ARTWORKS).map(([k, a]) => mkb(k, a.name, (i) => { const c = artCanvas(k === 'grid' ? 240 : 80, k === 'grid' ? 300 : 100); a.draw(c.getContext('2d'), c.width, c.height, k === 'grid' ? 1.2 : 2.4, k === 'grid' ? 1.5 : 3); i.style.backgroundImage = `url(${c.toDataURL()})`; })), mkb('plain', 'Plain', () => {}));
  el.sync = () => { for (const b of el.children) b.setAttribute('aria-pressed', String(S.art === b.dataset.k)); el.lastChild.firstChild.style.background = S.plain; }; return el;
})();
const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { loadPhoto(file.files[0]); file.value = ''; } });

$('panel').append(
  h('section', { class: 'wind' }, h('h2', {}, 'Wind'),
    add(segment({ label: 'Source of the air', options: [['draft', 'Moving air'], ['fan', 'Fan']], get: () => S.wind.source, set: (v) => applyWind({ source: v }) })),
    add(pad({ state: () => S.wind, layout, onwind: applyWind, vmax: VMAX })),
    num({ label: 'Strength', unit: 'm/s', min: 0, max: VMAX, step: .1, get: () => S.wind.speed, set: (v) => applyWind({ speed: v }), say: (v) => S.wind.source === 'fan' ? (v ? 'Speed right at the fan, it fades with distance' : 'Fan off') : feel(v) }),
    only(num({ label: 'Comes from', unit: '°', min: 0, max: 359, step: 1, get: () => S.wind.dir, set: (v) => applyWind({ dir: v }), say: (v) => { const w = fromWord(v); return w[0].toUpperCase() + w.slice(1); } }), () => S.wind.source === 'draft'),
    num({ label: 'Gusts', unit: '%', min: 0, max: 100, step: 1, get: () => Math.round(S.wind.gust * 100), set: (v) => applyWind({ gust: v / 100 }), say: (v) => v < 8 ? 'Steady stream' : v < 55 ? 'Comes and goes' : 'Restless, strong swells and lulls' }),
    only(num({ label: 'Blows up or down', unit: '°', min: -60, max: 60, step: 1, get: () => S.wind.tilt, set: (v) => applyWind({ tilt: v }), say: (v) => v > 3 ? 'Rising' : v < -3 ? 'Falling, as from a ceiling vent' : 'Level' }), () => S.wind.source === 'draft'),
    only(add(check({ label: 'Fan turns from side to side', get: () => S.wind.sweep, set: (v) => applyWind({ sweep: v }) })), () => S.wind.source === 'fan'),
    add(check({ label: 'Always show the air', get: () => S.air, set: (v) => { S.air = v; store(); } }))),
  group('Fabric', () => `${FABRICS[S.fabric].name}, ${S.width.toFixed(1)} × ${S.height.toFixed(1)} m`, true,
    add(choose({ label: 'Material', options: Object.entries(FABRICS).map(([k, f]) => [k, `${f.name}, ${f.gsm} g/m²`]), get: () => S.fabric, set: pickFabric })),
    num({ label: 'Width', unit: 'm', min: .5, max: 10, step: .05, get: () => S.width, set: set('width', { art: true }) }),
    num({ label: 'Height', unit: 'm', min: .5, max: 8, step: .05, get: () => S.height, set: set('height', { art: true }) }),
    num({ label: 'Weight', unit: 'g/m²', min: 15, max: 900, step: 5, get: () => S.gsm, set: set('gsm', { light: false }) }),
    num({ label: 'Stiffness', unit: 'cm', min: 1, max: 9, step: .1, get: () => S.stiff, set: set('stiff', { light: false }), say: (v) => (v < 1.9 ? 'Limp, falls in soft folds' : v < 3.2 ? 'Soft' : v < 4.6 ? 'Crisp, holds a curve' : 'Firm, resists folding') + '. Bending length on data sheets' }),
    num({ label: 'Light shining through', unit: '%', min: 0, max: 80, step: 1, get: () => Math.round(S.trans * 100), set: (v) => { S.trans = v / 100; applyLook(); relight(); store(); } }),
    num({ label: 'See-through', unit: '%', min: 0, max: 80, step: 1, get: () => Math.round((1 - S.cover) * 100), set: (v) => { S.cover = 1 - v / 100; applyLook(); relight(); store(); } })),
  group('Artwork', () => S.art === 'photo' ? 'Your picture' : S.art === 'plain' ? 'Plain' : ARTWORKS[S.art].name, true, arts,
    h('button', { type: 'button', class: 'btn', onclick: () => file.click() }, 'Use your own picture'), file,
    only(add(segment({ label: 'Fit of the picture', options: [['fill', 'Fill sheet'], ['fit', 'Show all'], ['stretch', 'Stretch']], get: () => S.fit, set: (v) => { S.fit = v; paintArt(); store(); } })), () => S.art === 'photo'),
    only(h('button', { type: 'button', class: 'btn', onclick: () => { S.width = Math.min(10, Math.max(.5, Math.round(S.height * photo.width / photo.height * 100) / 100)); applyCloth({ art: true }); } }, 'Match sheet width to picture'), () => S.art === 'photo'),
    only(add(colour({ label: 'Cloth colour', get: () => S.plain, set: (v) => { S.plain = v; repaint(); store(); arts.sync(); } })), () => S.art === 'plain'),
    add(check({ label: 'Printed on the front only', get: () => S.front, set: (v) => { S.front = v; applyLook(); store(); } }))),
  group('Hanging', () => ({ rail: 'Rail', hooks: `${S.hooks} clips`, canopy: 'Canopy' })[S.mode] + `, top at ${S.topY.toFixed(1)} m`, true,
    add(segment({ label: 'How it hangs', options: [['rail', 'Rail'], ['hooks', 'Clips'], ['canopy', 'Canopy']], get: () => S.mode, set: (v) => { S.mode = v; if (v !== 'rail' && S.extra === 0 && v === 'canopy') S.extra = 6; applyCloth(); go(viewName); } })),
    only(num({ label: 'Clips along each edge', unit: '', min: 2, max: 20, step: 1, get: () => S.hooks, set: set('hooks') }), () => S.mode !== 'rail'),
    num({ label: 'Extra fabric for folds', unit: '%', min: 0, max: 150, step: 1, get: () => S.extra, set: set('extra'), say: (v) => S.mode === 'canopy' ? (v ? 'Slack that lets the canopy sag' : 'Pulled flat') : v ? `${S.width.toFixed(2)} m of cloth on ${(S.width / (1 + v / 100)).toFixed(2)} m of rail` : 'Hangs flat' }),
    num({ label: 'Top edge above floor', unit: 'm', min: .5, max: () => S.room.h - .05, step: .05, get: () => S.topY, set: set('topY') }),
    num({ label: 'Distance to back wall', unit: 'm', min: .06, max: () => S.room.d - .1, step: .01, get: () => S.wallGap, set: set('wallGap') }),
    only(num({ label: 'Weight in the bottom hem', unit: 'g/m', min: 0, max: 1000, step: 10, get: () => S.hem, set: set('hem', { light: false }) }), () => S.mode !== 'canopy'),
    only(add(check({ label: 'Tie the bottom corners', get: () => S.tie, set: set('tie', { light: false }) })), () => S.mode !== 'canopy')),
  group('Room and light', () => `${S.room.w} × ${S.room.d} × ${S.room.h} m`, true,
    add(segment({ label: 'Light', options: [['day', 'Daylight'], ['gallery', 'Spotlights'], ['back', 'From behind']], get: () => S.light, set: (v) => { S.light = v; relight(true); store(); } })),
    ...[['w', 'Room width', 3, 20], ['d', 'Room depth', 3, 20], ['h', 'Ceiling height', 2.2, 9]].map(([k, l, a, b]) => num({ label: l, unit: 'm', min: a, max: b, step: .1, get: () => S.room[k], set: (v) => { S.room = { ...S.room, [k]: v }; if (k === 'h' && S.topY > v - .05) S.topY = v - .05; applyRoom(); } })),
    add(colour({ label: 'Wall colour', get: () => S.wall, set: (v) => { S.wall = v; for (const n of ['back', 'front', 'left', 'right']) room.mats[n].color.setRGB(...lin(v)); relight(); store(); } })),
    add(check({ label: 'Person for scale, 1.70 m', get: () => S.person, set: (v) => { S.person = room.person.visible = v; store(); } })),
    add(check({ label: 'Mark the floor area it sweeps', get: () => S.reach, set: (v) => { S.reach = reach.visible = v; clearReach(); store(); } })),
    add(choose({ label: 'Cloth detail', options: [['auto', 'Automatic'], ['2600', 'Low'], ['4500', 'Medium'], ['7500', 'High'], ['12000', 'Very high']], get: () => S.detail, set: (v) => { S.detail = v; applyCloth({ light: false }); } })),
    h('button', { type: 'button', class: 'btn', onclick: () => { const p = S.art === 'photo'; S = START(); room.person.position.set(2.3, 0, .1); if (p) S.art = 'dye'; applyLook(); applyWind({}, false); room.person.visible = true; reach.visible = false; applyRoom(); sim.postMessage({ type: 'reset' }); paintArt(); sync(); go('room'); } }, 'Reset all settings')),
);
if (innerWidth <= 860) document.querySelectorAll('#panel details').forEach((d) => { d.open = false; });

// ---- camera ---------------------------------------------------------------
let fly = null, viewName = 'room';
function go(name, instant) {
  viewName = name; const L = layout(), mid = L.canopy ? L.topY : Math.max(.5, L.topY - L.drop / 2), t = new THREE.Vector3(0, mid, L.railZ), p = new THREE.Vector3();
  let fov = 42; const a = camera.aspect, tan = () => Math.tan(fov * Math.PI / 360);
  // Distance that fits w x hh. If the room is too short for it, widen the lens (to a point) before stepping outside.
  const fit = (w, hh, space = 99) => { const need = Math.max(hh / 2, w / 2 / a); if (need / tan() > space) fov = Math.min(62, Math.atan(need / Math.max(.5, space)) * 360 / Math.PI); return need / tan(); };
  const D2 = S.room.d / 2 - .12, W2 = S.room.w / 2 - .12;
  const top = L.topY, tall = top + .3;
  if (name === 'room') { t.set(.25, Math.min(S.room.h / 2, mid + .1), L.railZ + .3); const d = fit(L.span * 1.2 + 1.9, S.room.h * 1.0, (D2 - t.z) / 1.02); p.set(t.x + d * .30, 1.9, t.z + d * 1.02); }
  if (name === 'front') { t.y = tall / 2; p.set(0, Math.max(1.2, t.y * .85), L.railZ + (L.canopy ? L.height / 2 : 0) + fit(L.span * 1.25, tall * 1.1, D2 - L.railZ - (L.canopy ? L.height / 2 : 0))); }
  if (name === 'back') { t.y = tall / 2; p.set(0, Math.max(1.2, t.y * .85), L.railZ - (L.canopy ? L.height / 2 : 0) - fit(L.span * 1.25, tall * 1.1, D2 + L.railZ - (L.canopy ? L.height / 2 : 0))); }
  if (name === 'side') { t.y = tall / 2; p.set(fit(Math.max(4, L.height * (L.canopy ? 1.3 : 0)), tall * 1.1, W2 - L.span / 2) + L.span / 2, Math.max(1.2, t.y * .8), L.railZ + .02); }
  if (name === 'eye') { p.set(.5, 1.6, L.railZ + (L.canopy ? 0.6 : 2.1)); t.set(0, L.canopy ? top : 1.9, L.canopy ? L.railZ - .2 : L.railZ); if (!L.canopy) t.y = Math.min(2.2, mid + .2); }
  if (name === 'top') { t.set(0, 0, 0); p.set(0, fit(S.room.w * 1.08, S.room.d * 1.12) + S.room.h * .6, .01); }
  if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) { camera.position.copy(p); controls.target.copy(t); camera.fov = fov; camera.updateProjectionMatrix(); controls.update(); fly = null; }
  else fly = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p, q: t, f0: camera.fov, f: fov };
  for (const b of $('views').children) b.setAttribute('aria-pressed', String(b.dataset.v === name));
}
for (const [v, t] of [['room', 'Room'], ['front', 'Front'], ['side', 'Side'], ['back', 'Behind'], ['eye', 'Up close'], ['top', 'From above']]) { const b = h('button', { type: 'button', onclick: () => go(v) }, t); b.dataset.v = v; $('views').append(b); }
controls.addEventListener('start', () => { fly = null; for (const b of $('views').children) b.setAttribute('aria-pressed', 'false'); });

// ---- actions --------------------------------------------------------------
let paused = false, rec = null;
const gust = () => { if (paused) setPause(false); sim.postMessage({ type: 'gust' }); airUntil = performance.now() + 3200; };
const setPause = (v) => { paused = v; bp.textContent = v ? 'Play' : 'Pause'; };
const save = (blob, name) => { const a = h('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const stamp = () => new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-');
const snap = () => { render(); canvas.toBlob((b) => b ? save(b, `fabric-${stamp()}.png`) : note('The picture could not be saved.')); };
function record() {
  if (rec) { rec.stop(); return; }
  const type = ['video/mp4;codecs=avc1.640028', 'video/webm;codecs=vp9', 'video/webm'].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!type || !canvas.captureStream) return note('This browser cannot record video. Try a current Chrome, Edge, Firefox or Safari.');
  const parts = []; rec = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 14e6 });
  rec.ondataavailable = (e) => parts.push(e.data);
  rec.onstop = () => { save(new Blob(parts, { type }), `fabric-${stamp()}.${type.includes('mp4') ? 'mp4' : 'webm'}`); rec = null; bv.textContent = 'Record video'; bv.setAttribute('aria-pressed', 'false'); };
  rec.start(500); bv.textContent = 'Stop recording'; bv.setAttribute('aria-pressed', 'true');
}
const bg = h('button', { type: 'button', class: 'gust', onclick: gust, title: 'Key: G' }, 'Send a gust'), bp = h('button', { type: 'button', onclick: () => setPause(!paused), title: 'Key: space' }, 'Pause'),
  bs = h('button', { type: 'button', onclick: () => { sim.postMessage({ type: 'reset' }); fresh(); if (paused) step(.02); } }, 'Hang straight'), bi = h('button', { type: 'button', onclick: snap }, 'Save picture'), bv = h('button', { type: 'button', onclick: record }, 'Record video');
$('tools').append(bg, bp, bs, bi, bv);
addEventListener('keydown', (e) => { if (e.target.closest('input,select,button,summary,#pad') || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'g' || e.key === 'G') gust(); if (e.key === ' ') { e.preventDefault(); setPause(!paused); } });

// ---- pointer: pull the cloth, move the fan or the person -------------------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(), hit = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
let drag = null, hover = 0;
const aim = (e) => { const b = canvas.getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(ndc, camera); };
function pick(e) {
  if (!last) return null; aim(e); const list = [sheet.mesh]; if (room.person.visible) list.push(room.person.children[0]); if (room.fan.visible) list.push(room.fan);
  const q = ray.intersectObjects(list, true)[0]; if (!q) return null; let o = q.object; while (o && !o.userData.drag && o !== sheet.mesh) o = o.parent; return { q, o };
}
canvas.addEventListener('pointerdown', (e) => {
  if (e.button || !e.isPrimary) return; const k = pick(e); if (!k) return;
  controls.enabled = false; canvas.setPointerCapture(e.pointerId); canvas.classList.add('pull'); $('hint').style.opacity = 0;
  if (k.o === sheet.mesh) { plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).negate(), k.q.point); drag = { cloth: true, u: k.q.uv.x, v: 1 - k.q.uv.y }; move(e); }
  else { plane.setFromNormalAndCoplanarPoint(up, k.q.point); drag = { o: k.o, off: k.o.position.clone().sub(k.q.point) }; }
}, true);
function move(e) {
  aim(e); if (!ray.ray.intersectPlane(plane, hit)) return;
  if (drag.cloth) sim.postMessage({ type: 'grab', u: drag.u, v: drag.v, to: hit.toArray() });
  else { const p = hit.add(drag.off), o = drag.o; if (o.userData.drag === 'fan') { const w = S.room; applyWind({ fan: [Math.max(-w.w / 2 + .35, Math.min(w.w / 2 - .35, p.x)), Math.max(-w.d / 2 + .35, Math.min(w.d / 2 - .35, p.z))] }); } else { o.position.set(p.x, 0, p.z); room.ghost(o); room.lightProp(o); } }
}
canvas.addEventListener('pointermove', (e) => { if (drag) return move(e); if (e.buttons || e.pointerType === 'touch' || performance.now() - hover < 90) return; hover = performance.now(); canvas.classList.toggle('over', !!pick(e)); });
const drop = () => { if (!drag) return; if (drag.cloth) { sim.postMessage({ type: 'grab', u: null }); fresh(); } drag = null; controls.enabled = true; canvas.classList.remove('pull'); };
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, drop);
controls.addEventListener('start', () => { $('hint').style.opacity = 0; });
addEventListener('dragover', (e) => { e.preventDefault(); $('drop').hidden = false; }); addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('drop').hidden = true; });
addEventListener('drop', (e) => { e.preventDefault(); $('drop').hidden = true; loadPhoto(e.dataTransfer.files[0]); });

// ---- loop -----------------------------------------------------------------
function step(dt) { busy = true; sim.postMessage({ type: 'step', dt }); }
function render() { if (quality === 2) { renderer.shadowMap.autoUpdate = true; renderer.shadowMap.needsUpdate = true; } room.floorU.uReflOn.value = quality === 2 ? 1 : 0; if (quality === 2) drawMirror(); renderer.render(scene, camera); }
let t0 = 0, slow = 0, load = .3, simmed = 0, passed = 0, lagShown = false, manual = false;
function tick(t) {
  requestAnimationFrame(tick); if (manual || document.hidden) { t0 = t; return; }
  const raw = (t - t0) / 1000, dt = Math.min(.1, raw); t0 = t; if (dt <= 0) return;
  if (!paused) { owed = Math.min(.12, owed + dt); passed += Math.min(raw, 1); }
  if (!busy && owed > 0.002 && lit) { const d = Math.min(owed, .05); owed -= d; simmed += d; step(d); }
  if (last && last.cost) { load += (last.cost / 1000 / last.dt - load) * .03; last.cost = 0; }
  frame(dt);
  // Trade detail for speed when the computer cannot keep up
  slow += ((raw > .04 ? 1 : 0) - slow) * Math.min(.3, raw / 1.5);
  if (slow > .75 && frames > 20 && quality > 0) { quality--; slow = 0; resize(); }
  if (S.detail === 'auto' && load > .7 && autoLevel > 0) { autoLevel--; load = .3; sim.postMessage({ type: 'set', p: clothParams() }); }
  if (passed > 4) { const r = simmed / passed, lag = r < .8 && frames > 60; if (lag !== lagShown) { lagShown = lag; $('note').hidden || clearTimeout(noteTimer); if (lag) { const n = $('note'); clearTimeout(noteTimer); n.textContent = `This computer is showing the movement at about ${Math.max(5, Math.round(r * 20) * 5)}% of real speed. Lower “Cloth detail” or make the window smaller.`; n.hidden = false; } else $('note').hidden = true; } simmed = passed = 0; }
}
function frame(dt) {
  if (fly) { fly.t = Math.min(1, fly.t + dt / .9); const k = fly.t < .5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2; camera.position.lerpVectors(fly.p0, fly.p, k); controls.target.lerpVectors(fly.t0, fly.q, k); camera.fov = fly.f0 + (fly.f - fly.f0) * k; camera.updateProjectionMatrix(); if (fly.t >= 1) fly = null; }
  controls.update(dt); room.moveRig(dt); room.spinFan(air, paused ? 0 : dt); drawAir(paused ? 0 : dt); render();
}

// ---- start ----------------------------------------------------------------
applyLook(); room.build(S.room, lin(S.wall)); room.person.visible = S.person; reach.visible = S.reach; clearReach(); room.fan.visible = S.wind.source === 'fan'; room.fan.position.set(S.wind.fan[0], 0, S.wind.fan[1]);
resize(); go('room', true); sync();
(async () => {
  await document.fonts?.ready; paintArt(); applyCloth({ light: false });
  await new Promise((r) => { onLit.push(r); }); await new Promise((r) => { waiting.push(r); step(.6); });
  frame(.01); $('load').style.opacity = 0; setTimeout(() => { $('load').hidden = true; }, 500); requestAnimationFrame(tick); app.ready = true;
})();

// Used by the automated checks (test/browser.mjs)
const app = window.app = {
  ready: false, get S() { return S; }, get last() { return last; }, get peak() { return peak; }, camera, controls, room, sheet, scene, renderer, go,
  put(o) { const { wind, fabric, ...r } = o; if (fabric) pickFabric(fabric); Object.assign(S, r); applyLook(); if (wind) applyWind(wind, false); room.person.visible = S.person; reach.visible = S.reach; applyRoom(); paintArt(); sync(); },
  hold(v) { manual = v; }, quality(q) { quality = q; resize(); },
  async run(sec, chunk = 1 / 30) { while (busy) await new Promise((r) => setTimeout(r, 5)); for (let s = 0; s < sec - 1e-6; s += chunk) { await new Promise((r) => { waiting.push(r); step(chunk); }); air.advance(0); drawAir(chunk); room.moveRig(chunk); room.spinFan(air, chunk); } readout(); },
  async light() { if (lightBusy) await new Promise((r) => onLit.push(r)); }, draw() { controls.update(); render(); }, level: () => ({ autoLevel, quality, load }),
};
