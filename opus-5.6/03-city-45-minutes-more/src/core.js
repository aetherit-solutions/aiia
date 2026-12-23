import * as THREE from 'three';
export { THREE };
export const PI = Math.PI, TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrapA = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
export const dampA = (a, b, k, dt) => a + wrapA(b - a) * (1 - Math.exp(-k * dt));
export const hyp = Math.hypot;
export function RNG(seed) {
  let a = seed >>> 0;
  const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.range = (a, b) => a + f() * (b - a);
  f.int = (a, b) => Math.floor(a + f() * (b - a + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() < p;
  return f;
}
export const rnd = RNG(90210 ^ 0x5a17);
// value noise
const P = new Uint8Array(512); { const r = RNG(77); const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1));[p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let xf = x - xi, yf = y - yi;
  xf = xf * xf * xf * (xf * (xf * 6 - 15) + 10); yf = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const h = (a, b) => P[(a & 255) + P[b & 255]] / 255;
  return lerp(lerp(h(xi, yi), h(xi + 1, yi), xf), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), xf), yf);
}
export function fbm(x, y, o = 4) { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * noise2(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 5.7; a *= .5; } return s / n; }

// ---- shared game state ----
export const G = {
  t: 0, hour: 17.4, dayRate: 24 / (48 * 60), night: 0, quality: 'high', rain: 0, wet: 0, slow: 1, flash: 0,
  scene: null, camera: null, renderer: null,
  updates: [],
};
export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uFogCol: { value: new THREE.Color(.7, .7, .8) }, uFogSun: { value: new THREE.Color(1, .7, .4) }, uFogD: { value: .00075 },
  uLamp: { value: null }, uGM: { value: null }, uPet: { value: null }, uLampK: { value: 0 }, uWet: { value: 0 },
  uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() },
};
export const WORLD_LM = 1200; // metres covered by the lamp map (centred)
const LM_GLSL = `
uniform float uTime,uNight,uFogD,uLampK,uWet; uniform vec3 uSunDir,uFogCol,uFogSun; uniform sampler2D uLamp;
varying vec3 vWPos;
vec3 lampAt(vec3 p){ vec2 q=p.xz/${WORLD_LM.toFixed(1)}+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return vec3(0.);
  vec3 l=texture2D(uLamp,q).rgb; l=l*l*uLampK*exp(-max(p.y-1.,0.)*.2); return l/(1.+.2*l.r); }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
vec3 fogMix(vec3 c, vec3 wp){ vec3 vd=wp-cameraPosition; float d=length(vd); vec3 dir=vd/max(d,.001);
  float hf=exp(-max(wp.y,0.)*.006); float f=1.-exp(-pow(d*uFogD,1.35)*mix(.45,1.,hf));
  float s=pow(max(dot(dir,uSunDir),0.),5.); return mix(c,mix(uFogCol,uFogSun,s*.8),clamp(f,0.,1.)); }
`;
let matN = 0;
const GROUND_GLSL = `uniform sampler2D uGM,uPet; void groundLitter(inout vec3 c){ vec2 g=vWPos.xz/${WORLD_LM.toFixed(1)}+.5; if(g.x<0.||g.y<0.||g.x>1.||g.y>1.||vWPos.y>.6||vWPos.y<-.3) return; vec2 m=texture2D(uGM,g).rg; c*=1.-.62*smoothstep(.0,.55,m.y); vec3 p=texture2D(uPet,vWPos.xz*.27).rgb; float k=p.g*smoothstep(-.02,.08,m.x*1.25-p.r); c=mix(c,mix(vec3(.36,.22,.50),vec3(.62,.44,.72),p.b),k*.9); c*=mix(1.,.6,uWet); }`;
/** Standard material with the game's shared fog, street-light map and optional extra shader code. */
export function M(params = {}, x = {}) {
  const { base = 'standard' } = x;
  const m = base === 'physical' ? new THREE.MeshPhysicalMaterial(params) : base === 'basic' ? new THREE.MeshBasicMaterial(params) : new THREE.MeshStandardMaterial(params);
  const lit = base !== 'basic';
  const uni = x.uniforms || {};
  const key = 'M' + (x.key || (x.vHead || x.vMain || x.fHead || x.fColor || x.fRough || x.fEmis || x.fNormal ? 'x' + (matN++) : 'plain')) + base;
  m.userData.uni = uni;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, uni); if (x.ground) x.fHead = (x.fHead || '') + (x._g ? '' : GROUND_GLSL); x._g = 1;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos; uniform float uTime;\n' + (x.vHead || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (x.vMain || ''))
      .replace('#include <fog_vertex>', `vec4 wp_=vec4(transformed,1.);
#ifdef USE_INSTANCING
 wp_=instanceMatrix*wp_;
#endif
 vWPos=(modelMatrix*wp_).xyz;`);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + LM_GLSL + (x.fHead || ''));
    if (x.ground) f = f.replace('#include <alphamap_fragment>', 'groundLitter(diffuseColor.rgb);\n#include <alphamap_fragment>'); if (x.fColor) f = f.replace('#include <color_fragment>', (x.ownColor ? '' : '#include <color_fragment>\n') + x.fColor);
    if (x.ground) { // rain: a dark sheen everywhere, near-mirror puddles where the noise says the ground dips
      const w = `{ float pd=smoothstep(.50,.60,texture2D(uNoise,vWPos.xz*.017).r+.10*(texture2D(uNoise,vWPos.xz*.11).b-.5)); roughnessFactor=mix(roughnessFactor,mix(${x.dull ? '.75,.6' : '.40,.05'},pd),uWet); }`; x.fRough0 ??= x.fRough || ''; x.fRough = x.fRough0 + w; if (!x.dull) x.fEmis = `{ vec3 Vw=normalize(vWPos-cameraPosition); float up=max(-Vw.y,.045); vec3 lr=lampAt(vWPos+vec3(Vw.x,0.,Vw.z)*(4.8/up)); float pd=smoothstep(.46,.62,texture2D(uNoise,vWPos.xz*.017).r+.10*(texture2D(uNoise,vWPos.xz*.11).b-.5)); float fz=.05+.95*pow(1.-up,4.); totalEmissiveRadiance+=lr*lr*fz*uWet*(.10+.55*pd)*.55; }`; }
    if (x.fRough) f = f.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + x.fRough);
    if (x.fNormal) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + x.fNormal);
    if (lit) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb*lampAt(vWPos)' + (x.noLamp ? '*0.' : x.lamp ? '*' + x.lamp.toFixed(2) : '') + ';\n' + (x.fEmis || ''));
    f = f.replace('#include <fog_fragment>', (x.fEnd || '') + (x.noFog ? '' : '\n gl_FragColor.rgb=fogMix(gl_FragColor.rgb,vWPos);'));
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => key;
  return m;
}
export const col = h => new THREE.Color(h); // sRGB hex -> linear
export function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; }
export function tex(c, { srgb = true, repeat = true, aniso = 8, mip = true } = {}) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (!mip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } return t;
}
/** Height canvas (grey) -> tangent-space normal map canvas. */
export function normalFrom(hc, k = 2) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const [c, x] = canvas(w, h), o = x.createImageData(w, h), d = o.data;
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
    const g = (a, b) => src[(((b + h) % h) * w + ((a + w) % w)) * 4];
    let nx = (g(i - 1, y) - g(i + 1, y)) / 255 * k, ny = -(g(i, y - 1) - g(i, y + 1)) / 255 * k; const l = 1 / hyp(nx, ny, 1), p = (y * w + i) * 4;
    d[p] = (nx * l * .5 + .5) * 255; d[p + 1] = (ny * l * .5 + .5) * 255; d[p + 2] = (l * .5 + .5) * 255; d[p + 3] = 255;
  }
  x.putImageData(o, 0, 0); return c;
}
/** Growable geometry builder: position, normal, uv, colour, seed. */
export class GB {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.s = []; this.i = []; }
  v(x, y, z, nx, ny, nz, u, v, c, s = 0) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c.r, c.g, c.b); this.s.push(s); return this.p.length / 3 - 1; }
  /** quad a,b,c,d counter-clockwise */
  quad(a, b, c, d, col, uv = [0, 0, 1, 0, 1, 1, 0, 1], seed = 0, colTop) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = 1 / (hyp(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
    const t = colTop || col;
    const i = this.v(...a, nx, ny, nz, uv[0], uv[1], col, seed); this.v(...b, nx, ny, nz, uv[2], uv[3], col, seed); this.v(...c, nx, ny, nz, uv[4], uv[5], t, seed); this.v(...d, nx, ny, nz, uv[6], uv[7], t, seed);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** axis-aligned (optionally yaw-rotated) box; faces mask string e.g. 'xXyYzZ' to skip nothing */
  box(cx, cy, cz, sx, sy, sz, c, yaw = 0, skip = '', cTop) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2, s = Math.sin(yaw), k = Math.cos(yaw);
    const q = (x, y, z) => [cx + x * k + z * s, cy + y, cz - x * s + z * k];
    const A = q(-hx, -hy, hz), B = q(hx, -hy, hz), C = q(hx, hy, hz), D = q(-hx, hy, hz), E = q(-hx, -hy, -hz), F = q(hx, -hy, -hz), Gg = q(hx, hy, -hz), H = q(-hx, hy, -hz);
    const uv = (a, b) => [0, 0, a, 0, a, b, 0, b];
    if (!skip.includes('Z')) this.quad(A, B, C, D, c, uv(sx, sy)); if (!skip.includes('z')) this.quad(F, E, H, Gg, c, uv(sx, sy));
    if (!skip.includes('X')) this.quad(B, F, Gg, C, c, uv(sz, sy)); if (!skip.includes('x')) this.quad(E, A, D, H, c, uv(sz, sy));
    if (!skip.includes('Y')) this.quad(D, C, Gg, H, cTop || c, uv(sx, sz)); if (!skip.includes('y')) this.quad(E, F, B, A, c, uv(sx, sz));
  }
  /** vertical-ish tapered cylinder */
  cyl(x, y0, z, r0, y1, r1, c, n = 10, cap = true, x1 = x, z1 = z) {
    const base = this.p.length / 3; const sl = (r0 - r1) / Math.max(.001, y1 - y0);
    for (let i = 0; i <= n; i++) { const a = i / n * TAU, s = Math.sin(a), k = Math.cos(a), l = 1 / hyp(1, sl); this.v(x + s * r0, y0, z + k * r0, s * l, sl * l, k * l, i / n, 0, c); this.v(x1 + s * r1, y1, z1 + k * r1, s * l, sl * l, k * l, i / n, 1, c); }
    for (let i = 0; i < n; i++) { const a = base + i * 2; this.i.push(a, a + 2, a + 3, a, a + 3, a + 1); }
    if (cap && r1 > .001) { const m = this.v(x1, y1, z1, 0, 1, 0, .5, .5, c); for (let i = 0; i <= n; i++) { const a = i / n * TAU; this.v(x1 + Math.sin(a) * r1, y1, z1 + Math.cos(a) * r1, 0, 1, 0, 0, 0, c); } for (let i = 0; i < n; i++) this.i.push(m, m + 1 + i, m + 2 + i); }
  }
  /** tube through points with radii */
  tube(pts, r, c, n = 7) {
    const V = THREE.Vector3; let prevU = null; const base = this.p.length / 3;
    pts.forEach((p, i) => {
      const a = new V(...pts[Math.max(0, i - 1)]), b = new V(...pts[Math.min(pts.length - 1, i + 1)]); const t = b.sub(a).normalize();
      let u = prevU ? prevU.clone().addScaledVector(t, -prevU.dot(t)) : new V(Math.abs(t.y) > .9 ? 1 : 0, Math.abs(t.y) > .9 ? 0 : 1, 0).cross(t); u.normalize(); prevU = u; const w = new V().crossVectors(t, u); const R = Array.isArray(r) ? r[i] : r;
      for (let k = 0; k <= n; k++) { const a = k / n * TAU, s = Math.sin(a), q = Math.cos(a), nx = u.x * q + w.x * s, ny = u.y * q + w.y * s, nz = u.z * q + w.z * s; this.v(p[0] + nx * R, p[1] + ny * R, p[2] + nz * R, nx, ny, nz, k / n, i, c); }
    });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const a = base + i * (n + 1) + k, b = a + n + 1; this.i.push(a, a + 1, b + 1, a, b + 1, b); }
  }
  /** flat polygon at y (points [x,z]); uv in metres/scale */
  poly(pts, y, c, sc = 1, holes = [], down = false) {
    const V = pts.map(p => new THREE.Vector2(p[0], p[1])), H = holes.map(h => h.map(p => new THREE.Vector2(p[0], p[1])));
    if (THREE.ShapeUtils.isClockWise(V)) V.reverse(); H.forEach(h => { if (!THREE.ShapeUtils.isClockWise(h)) h.reverse(); });
    const f = THREE.ShapeUtils.triangulateShape(V, H), all = V.concat(...H), b = this.p.length / 3;
    all.forEach(p => this.v(p.x, y, p.y, 0, down ? -1 : 1, 0, p.x / sc, -p.y / sc, c));
    f.forEach(t => down ? this.i.push(b + t[0], b + t[1], b + t[2]) : this.i.push(b + t[0], b + t[2], b + t[1]));
  }
  add(g2, m4) { // append another builder transformed
    const b = this.p.length / 3, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m4);
    for (let i = 0; i < g2.p.length; i += 3) { v.set(g2.p[i], g2.p[i + 1], g2.p[i + 2]).applyMatrix4(m4); this.p.push(v.x, v.y, v.z); v.set(g2.n[i], g2.n[i + 1], g2.n[i + 2]).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(g2.c[i], g2.c[i + 1], g2.c[i + 2]); }
    for (const a of g2.u) this.u.push(a); for (const a of g2.s) this.s.push(a); for (const a of g2.i) this.i.push(a + b);
  }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(this.s, 1));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); return g;
  }
  mesh(mat, { cast = true, recv = true } = {}) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = recv; m.matrixAutoUpdate = false; return m; }
  get empty() { return !this.i.length; }
}
