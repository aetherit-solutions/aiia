import * as THREE from 'three';
import { Parts, material, BOX, iSection, trs, strut, U, rng } from './shared.js';

export const BEAM_L = 36, BEAM_D = 2.4;
export const RED = '#de3014';
const FONT = '"Mona Sans Variable"';

export const beamGlow = { value: 0 };
const paint = () => material({ color: RED, roughness: 0.52, metalness: 0.0, envMapIntensity: 0.45 }, {
  uniforms: { uGlowB: beamGlow }, fragPars: 'uniform float uGlowB;varying vec3 vLoc;', vertPars: 'varying vec3 vLoc;',
  vertMain: `
#ifdef USE_INSTANCING
 vLoc=(instanceMatrix*vec4(position,1.)).xyz;
#else
 vLoc=position;
#endif`,
  // brushed-on primer: soft mottling, a few scuffs down to grey steel, dust on top
  fragColor: `{ float n=nbFbm(vLoc.xy*vec2(.9,2.2)+vLoc.z), s=nbN(vLoc.xy*vec2(3.,26.)+vLoc.z*9.);
    diffuseColor.rgb*=.86+.3*n; float sc=smoothstep(.72,.80,nbN(vLoc.xy*vec2(5.,9.)+31.)*(.35+n)*nbN(vLoc.xy*22.)*1.6); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.36,.34),sc*.6);
    diffuseColor.rgb*=.96+.06*s; }`,
  fragRough: 'roughnessFactor=clamp(roughnessFactor+.25*(nbFbm(vLoc.xy*3.)-.45),.2,.9);',
  fragEmissive: 'totalEmissiveRadiance+=vec3(1.,.10,.03)*uGlowB;',
});

function steelGeometry() {
  const p = new Parts();
  p.box(0, BEAM_D / 2 - 0.045, 0, BEAM_L, 0.09, 1.0); p.box(0, -BEAM_D / 2 + 0.045, 0, BEAM_L, 0.09, 1.0);
  p.box(0, 0, 0, BEAM_L, BEAM_D - 0.18, 0.05);
  for (const x of [-17.6, -13.4, -10.2, -7.15, 7.15, 17.6]) for (const s of [-1, 1]) p.box(x, 0, s * 0.24, 0.05, BEAM_D - 0.18, 0.42);
  return p;
}
function bolts() {
  const p = new Parts();
  for (const e of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) for (const s of [-1, 1])
    p.add(trs(e * (16.2 + i * 0.32), -0.78 + j * 0.26, s * 0.05, 0.12, 0.09, 0.12, Math.PI / 2));
  for (const x of [-6, 6]) for (const s of [-1, 1]) for (const k of [-1, 1]) p.add(trs(x + k * 0.22, BEAM_D / 2 + 0.03, s * 0.3, 0.12, 0.08, 0.12));
  return p;
}

const LET_W = 13.4, LET_H = 1.75;
function drawLetters(canvas, text) {
  const c = canvas.getContext('2d'), W = canvas.width, Hh = canvas.height, r = rng(9);
  c.clearRect(0, 0, W, Hh); c.fillStyle = '#fff'; c.textBaseline = 'alphabetic';
  let size = Hh * 1.13;
  const set = () => { c.font = `900 expanded ${size}px ${FONT}`; };
  set();
  const track = 0.045;
  const chars = [...text];
  const width = () => chars.reduce((a, ch) => a + c.measureText(ch).width + size * track, -size * track);
  const max = W * 0.985; let w = width();
  if (w > max) { size *= max / w; set(); w = width(); }
  const cap = size * 0.729; let x = (W - w) / 2; const y = (Hh + cap) / 2;
  for (const ch of chars) {
    const cw = c.measureText(ch).width;
    c.fillText(ch, x, y);
    // stencil bridges
    if ('OQDRBAPG0689&'.includes(ch)) {
      c.save(); c.globalCompositeOperation = 'destination-out';
      const at = { O: 0.5, Q: 0.5, 0: 0.5, 8: 0.5, D: 0.5, R: 0.46, B: 0.5, P: 0.48, A: 0.5, G: 0.5, 6: 0.5, 9: 0.5, '&': 0.45 }[ch];
      c.fillRect(x + cw * at - size * 0.021, y - cap * 1.1, size * 0.042, cap * 1.25); c.restore();
    }
    x += cw + size * track;
  }
  // paint wear
  c.save(); c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 1500; i++) { c.globalAlpha = 0.15 + r() * 0.5; const s = r() * r() * r() * 9 + 0.8; c.beginPath(); c.ellipse(r() * W, r() * Hh, s * (1 + r() * 1.6), s * 0.6, r() * 3, 0, 7); c.fill(); }
  c.restore();
}

const NAMES = ['Ines O.', 'Big Tom', 'Rafael', 'J. Okafor', 'Mia + Dad', 'Yusuf', 'Hanne', 'crew 4!!', 'D. Quist', 'Sorrel', 'L. Marsh', 'Petra', 'Kofi', 'Nan would love this', 'Ade', 'Wen Li', 'Bea', 'level 30 :)', 'M. Reyes', 'Oskar'];
function drawNames(canvas, from, seed) {
  const c = canvas.getContext('2d'), W = canvas.width, Hh = canvas.height, r = rng(seed);
  const cols = ['#ffffff', '#ffffff', '#fff3c4', '#1b1414', '#ffffff'];
  let i = from, n = 0;
  for (let row = 0; row < 3; row++) {
    let x = 30 + r() * 90;
    while (x < W - 260) {
      const t = NAMES[i++ % NAMES.length], big = 88 + r() * 58, f = n % 3 ? 'Reenie Beanie' : 'Nothing You Could Do';
      const s = f === 'Reenie Beanie' ? big * 1.3 : big * 0.72;
      c.font = `${s}px "${f}"`; const w = c.measureText(t).width; if (x + w > W - 20) break;
      c.save(); c.translate(x, 135 + row * (Hh / 3.15) + (r() - 0.5) * 26); c.rotate((r() - 0.5) * 0.17);
      c.fillStyle = c.strokeStyle = cols[n % cols.length]; c.lineWidth = 2.4; c.fillText(t, 0, 0); c.strokeText(t, 0, 0); c.restore();
      x += w + 50 + r() * 90; n++;
    }
  }
}

export const signed = { value: 0 };
function decal(tex, w, h, x, z, back, uniforms) {
  const m = material({ map: tex, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false },
    uniforms ? { uniforms: { uSigned: uniforms }, fragPars: 'uniform float uSigned;', fragColor: 'diffuseColor.a*=1.-smoothstep(uSigned*1.15-.1,uSigned*1.15,vMapUv.x);' } : {});
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.position.set(x, 0, back ? -z : z); if (back) mesh.rotation.y = Math.PI;
  mesh.receiveShadow = true;
  return mesh;
}

function tex(w, h, aniso) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}

export function buildBeam(text, { aniso = 8, names = false, res = 4096 } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(), rig = new THREE.Group();
  g.add(body, rig);
  const mat = paint();
  body.add(steelGeometry().build(BOX, mat));
  body.add(bolts().build(new THREE.CylinderGeometry(0.5, 0.5, 1, 6), mat));
  const T = tex(res, Math.round(res * LET_H / LET_W), aniso);
  const setText = (s) => { drawLetters(T.image, s); T.needsUpdate = true; };
  setText(text);
  body.add(decal(T, LET_W, LET_H, 0, 0.032, false), decal(T, LET_W, LET_H, 0, 0.032, true));
  if (names) {
    const a = tex(2048, 460, aniso), b = tex(2048, 460, aniso);
    drawNames(a.image, 0, 5); drawNames(b.image, 9, 8);
    body.add(decal(a, 9.8, 2.1, 12.4, 0.034, false, signed), decal(b, 2.9 * 2.6, 1.75, -11.4, 0.034, false, signed));
  }
  // slings and hook block
  const rp = new Parts(), dark = material({ color: '#23282b', roughness: 0.5, metalness: 0.4 });
  for (const x of [-6, 6]) for (const z of [-0.3, 0.3]) rp.add(strut([x, BEAM_D / 2, z], [0, 8.2, 0], 0.075));
  for (const x of [-6, 6]) rp.box(x, BEAM_D / 2 + 0.08, 0, 0.7, 0.12, 0.8);
  rp.box(0, 8.6, 0, 0.35, 1.0, 0.35);
  rig.add(rp.build(BOX, dark));
  const block = new Parts();
  block.box(0, 9.7, 0, 1.1, 1.5, 0.5); block.box(0, 10.5, 0, 1.5, 0.25, 0.7);
  rig.add(block.build(BOX, material({ color: '#e4e6e3', roughness: 0.5 })));
  g.userData = { body, rig, setText, hook: 10.6 };
  return g;
}
