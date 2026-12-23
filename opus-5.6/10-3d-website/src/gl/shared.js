import * as THREE from 'three';

// Uniforms shared by reference across every material in the scene.
const c = (h) => ({ value: new THREE.Color(h) });
const f = (v) => ({ value: v });
export const U = {
  uTime: f(0),
  uSun: { value: new THREE.Vector3(0.7, 0.3, 0.6).normalize() }, uHalo: { value: new THREE.Vector3(0.7, 0.3, 0.6).normalize() },
  uZen: c('#6f93a8'), uHor: c('#cfd3d2'), uGlow: c('#ffb27a'),
  uFogD: f(0.0005), uMist: f(0.01), uMistH: f(14),
  uNight: f(0), uLights: f(0), uDone: f(0),
  uGround: f(0), uFrame: f(0), uFacade: f(0),
};

export const COMMON = /* glsl */`
uniform vec3 uSun,uHalo,uZen,uHor,uGlow;
uniform float uFogD,uMist,uMistH,uNight,uTime,uLights,uDone;
float nbH1(float n){ return fract(sin(n*127.1)*43758.5453); }
float nbH(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float nbN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(nbH(i),nbH(i+vec2(1,0)),f.x),mix(nbH(i+vec2(0,1)),nbH(i+vec2(1,1)),f.x),f.y); }
float nbFbm(vec2 p){ return nbN(p)*.5+nbN(p*2.03+7.1)*.25+nbN(p*4.1+3.7)*.125+nbN(p*8.3+1.9)*.0625; }
vec3 nbSky(vec3 d){
  float h=max(d.y,0.);
  vec3 c=mix(uHor,uZen,1.-exp(-h*3.4));
  float s=max(dot(d,uHalo),0.);
  c+=uGlow*(.34*pow(s,4.)+.55*pow(s,40.))*exp(-h*1.6);
  return c;
}
vec3 nbFog(vec3 col, vec3 wp){
  vec3 v=wp-cameraPosition; float dist=max(length(v),.001); vec3 d=v/dist;
  float a=clamp(v.y/uMistH,-30.,30.);
  float m=abs(a)>1e-3?(1.-exp(-a))/a:1.;
  float od=uFogD*dist+uMist*dist*exp(-max(cameraPosition.y,-8.)/uMistH)*m;
  return mix(col,nbSky(vec3(d.x,max(d.y,0.),d.z)),1.-exp(-od));
}
`;

// Pieces of the building fly in on the GPU: every instance knows when it is
// due (aT.x), how long it takes (aT.y) and where it comes from (aOff).
const ANIM_PARS = /* glsl */`
attribute vec2 aT; attribute vec3 aOff; uniform float uClock;
mat4 nbI; float nbK;
`;
const ANIM_MAIN = /* glsl */`
nbI=instanceMatrix; nbK=clamp((uClock-aT.x)/aT.y,0.,1.);
{ float e=1.-pow(1.-nbK,3.); float s=smoothstep(0.,.14,nbK);
  nbI[3].xyz+=aOff*(1.-e); nbI[0]*=s; nbI[1]*=s; nbI[2]*=s; }
`;
const inst = (s) => s.replaceAll('instanceMatrix', 'nbI');

function patchVertex(src, { anim, worldPos, vertPars = '', vertMain = '' }) {
  src = src
    .replace('#include <common>', `#include <common>\n${anim ? ANIM_PARS : ''}${worldPos ? 'varying vec3 vW;\n' : ''}${vertPars}`)
    .replace('void main() {', `void main() {\n${anim ? ANIM_MAIN : ''}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertMain}`);
  if (anim) {
    for (const n of ['project_vertex', 'worldpos_vertex', 'defaultnormal_vertex'])
      src = src.replace(`#include <${n}>`, inst(THREE.ShaderChunk[n]));
  }
  if (worldPos) {
    const m = anim ? 'nbI' : 'instanceMatrix';
    src = src.replace('#include <fog_vertex>', `
#ifdef USE_INSTANCING
  vW=(modelMatrix*${m}*vec4(transformed,1.)).xyz;
#else
  vW=(modelMatrix*vec4(transformed,1.)).xyz;
#endif
#include <fog_vertex>`);
  }
  return src;
}

/** MeshStandardMaterial with the site's own sky-matched fog, plus optional assembly animation. */
export function material(params, o = {}) {
  const m = new THREE.MeshStandardMaterial(params);
  // materials with the same shader edits share one compiled program
  const key = JSON.stringify([!!o.clock, o.vertPars, o.vertMain, o.fragPars, o.fragColor, o.fragRough, o.fragEmissive, o.fragAO]);
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, o.uniforms);
    if (o.clock) s.uniforms.uClock = o.clock;
    s.vertexShader = patchVertex(s.vertexShader, { anim: !!o.clock, worldPos: true, vertPars: o.vertPars, vertMain: o.vertMain });
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW;\n${COMMON}${o.fragPars || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${o.fragColor || ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.fragRough || ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${o.fragEmissive || ''}`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${o.fragAO || ''}`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.rgb=nbFog(gl_FragColor.rgb,vW);`);
  };
  m.userData.nb = o;
  return m;
}

export function depthMaterial(o) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.customProgramCacheKey = () => 'nb-depth';
  m.onBeforeCompile = (s) => {
    s.uniforms.uClock = o.clock;
    s.vertexShader = patchVertex(s.vertexShader, { anim: true, worldPos: false });
  };
  return m;
}

/** Collects instances and builds one InstancedMesh. */
export class Parts {
  constructor() { this.m = []; this.t = []; this.off = []; this.col = []; this.extra = {}; }
  get count() { return this.m.length; }
  add(matrix, { t = 0, dur = 0.05, off = [0, 0, 0], color = null, ...extra } = {}) {
    this.m.push(matrix); this.t.push(t, dur); this.off.push(...off); this.col.push(color);
    for (const k in extra) (this.extra[k] ??= []).push(...extra[k]);
    return this;
  }
  box(x, y, z, sx, sy, sz, o) { return this.add(trs(x, y, z, sx, sy, sz), o); }
  build(geometry, mat, { shadow = true, receive = true, cull = false } = {}) {
    const g = geometry.clone();
    const mesh = new THREE.InstancedMesh(g, mat, this.m.length);
    this.m.forEach((m, i) => mesh.setMatrixAt(i, m));
    const clock = mat.userData.nb?.clock || mat.uniforms?.uClock;
    if (clock) {
      g.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(this.t), 2));
      g.setAttribute('aOff', new THREE.InstancedBufferAttribute(new Float32Array(this.off), 3));
      if (shadow) mesh.customDepthMaterial = depthMaterial({ clock });
    }
    for (const k in this.extra)
      g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(this.extra[k]), this.extra[k].length / this.m.length));
    if (this.col.some(Boolean)) {
      const cc = new THREE.Color();
      this.col.forEach((v, i) => mesh.setColorAt(i, cc.set(v || '#fff')));
    }
    mesh.castShadow = shadow; mesh.receiveShadow = receive; mesh.frustumCulled = cull;
    return mesh;
  }
}

const _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export function trs(x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
  _q.setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
}
/** Matrix that stretches a unit box (or unit-length profile along Y) from a to b. */
export function strut(a, b, w, d = w, side = new THREE.Vector3(0, 0, 1)) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const y = B.clone().sub(A), len = y.length(); y.normalize();
  let z = side.clone().addScaledVector(y, -side.dot(y));
  if (z.lengthSq() < 1e-4) z = new THREE.Vector3(1, 0, 0).addScaledVector(y, -y.x);
  z.normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  return new THREE.Matrix4().makeBasis(x.multiplyScalar(w), y.clone().multiplyScalar(len), z.multiplyScalar(d))
    .setPosition(A.add(B).multiplyScalar(0.5));
}

export const BOX = new THREE.BoxGeometry(1, 1, 1);

/** Unit I-section running along Y: flanges face ±Z, web lies in the YZ plane. */
export function iSection(tf = 0.09, tw = 0.07) {
  const s = new THREE.Shape(), h = 0.5, w = tw / 2;
  [[-h, -h], [h, -h], [h, -h + tf], [w, -h + tf], [w, h - tf], [h, h - tf], [h, h], [-h, h], [-h, h - tf], [-w, h - tf], [-w, -h + tf], [-h, -h + tf]]
    .forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5); g.rotateX(-Math.PI / 2); g.deleteAttribute('uv');
  return g;
}

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const lerp = (a, b, k) => a + (b - a) * k;
