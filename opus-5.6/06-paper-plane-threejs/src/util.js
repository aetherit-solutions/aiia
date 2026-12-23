import * as THREE from 'three';
export const SUN_EL = 10.5 * Math.PI / 180, SUN_AZ = 5.0 * Math.PI / 180; // azimuth to the left (-x) of straight down the avenue (-z)
export const SUN = new THREE.Vector3(-Math.sin(SUN_AZ) * Math.cos(SUN_EL), Math.sin(SUN_EL), -Math.cos(SUN_AZ) * Math.cos(SUN_EL));
export function rng(seed) { let a = seed >>> 0; const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f(); f.i = (a, b) => Math.floor(f.r(a, b + 1)); f.pick = a => a[Math.floor(f() * a.length)]; f.ch = p => f() < p; return f; }
export const C = h => new THREE.Color(h);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// ---------- fog: distance haze that turns golden towards the sun ----------
const v = n => n.toFixed(5);
export const HAZE_GLSL = `
const vec3 SUNDIR = vec3(${v(SUN.x)},${v(SUN.y)},${v(SUN.z)});
vec3 hazeColor(vec3 d){
  float s = max(dot(normalize(vec3(d.x,d.y*0.6,d.z)), normalize(vec3(SUNDIR.x,SUNDIR.y*0.6,SUNDIR.z))),0.0);
  vec3 cool = vec3(0.36,0.29,0.44);
  vec3 warm = vec3(1.02,0.40,0.17);
  return mix(cool, warm, 0.14+0.56*pow(s,3.0)) + vec3(1.25,0.52,0.14)*0.50*pow(s,24.0);
}`;
THREE.ShaderChunk.fog_pars_vertex = `varying vec3 vFogV;`;
THREE.ShaderChunk.fog_vertex = `vFogV = mvPosition.xyz;`;
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\nvarying vec3 vFogV; uniform vec3 fogColor; uniform float fogDensity; ${HAZE_GLSL}\n#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  float fd = length(vFogV); vec3 fdir = (vec4(vFogV/fd,0.0)*viewMatrix).xyz;
  float ff = 1.0-exp(-max(fd-6.0,0.0)*fogDensity);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeColor(fdir), ff*0.93);
#endif`;
THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG\nvarying vec3 vFogV;\n#endif`;
THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG\nvFogV = mvPosition.xyz;\n#endif`;

// ---------- city map: R = height (canyon occlusion, soft), G = street-lamp light, B = contact shade ----------
export const MAP = 512; // metres covered
export const cityU = { cityMap: { value: null } };
// Every standard material goes through here so all surfaces share occlusion + lamp light.
export function patch(m, { occMin = 0, trans = 0, transTint = '1.0,1.0,1.0', vert = null, uniforms = {}, head = '', color = '' } = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, cityU, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; ${vert?.head || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vert?.body || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q=vec4(transformed,1.0);
        #ifdef USE_INSTANCING
        q=instanceMatrix*q;
        #endif
        vWP=(modelMatrix*q).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWP; uniform sampler2D cityMap; ${head}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${color}`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        vec3 wN = inverseTransformDirection(normal, viewMatrix);
        vec2 cuv = (vWP.xz + wN.xz*2.5)/${MAP}.0 + 0.5;
        vec4 cm = texture2D(cityMap, cuv);
        float over = max(cm.r*40.0 - vWP.y, 0.0);
        float occ = 1.0/(1.0+over*0.13);
        float low = 1.0 - smoothstep(0.05,0.6,vWP.y);
        occ = max(occ, ${occMin.toFixed(2)}); occ *= 1.0 - cm.b*0.75*low;
        reflectedLight.indirectDiffuse *= occ;
        reflectedLight.indirectSpecular *= occ*occ;
        reflectedLight.directDiffuse *= 1.0 - cm.b*0.5*low;
        float lh = clamp(1.0 - vWP.y/9.0, 0.0, 1.0);
        reflectedLight.indirectDiffuse += diffuseColor.rgb*vec3(1.0,0.56,0.24)*cm.g*lh*lh*0.95*(1.0-cm.b*0.4*low);
        ${trans ? `reflectedLight.directDiffuse += ${trans.toFixed(2)}*vec3(${transTint})*diffuseColor.rgb*RECIPROCAL_PI*directLight.color*max(dot(-normal,directLight.direction),0.0);` : ''}`);
  };
  m.customProgramCacheKey = () => 'p' + occMin + '_' + trans + transTint + head.length + color.length + (vert?.body?.length || 0);
  return m;
}

// ---------- merged geometry, one draw call per material ----------
export class Batch {
  constructor(mat) { this.mat = mat; this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(a, b, c, d, col, uv) { // counter-clockwise
    const o = this.p.length / 3, e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let e3 = e2; if (Math.hypot(...e2) < 1e-6) e3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [e1[1] * e3[2] - e1[2] * e3[1], e1[2] * e3[0] - e1[0] * e3[2], e1[0] * e3[1] - e1[1] * e3[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
    const w = Math.hypot(...e1), h = Math.hypot(...e2); uv = uv || [0, 0, w, 0, w, h, 0, h];
    for (const q of [a, b, c, d]) { this.p.push(...q); this.n.push(...n); this.c.push(col.r, col.g, col.b); }
    this.u.push(...uv); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  // box from min corner to max corner; skip = string of faces to leave out
  bb(x0, y0, z0, x1, y1, z1, col, skip = 'D') {
    const s = f => !skip.includes(f);
    if (s('S')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, [x0, y0, x1, y0, x1, y1, x0, y1]);
    if (s('N')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, [-x1, y0, -x0, y0, -x0, y1, -x1, y1]);
    if (s('E')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, [-z1, y0, -z0, y0, -z0, y1, -z1, y1]);
    if (s('W')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, [z0, y0, z1, y0, z1, y1, z0, y1]);
    if (s('U')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col, [x0, -z1, x1, -z1, x1, -z0, x0, -z0]);
    if (s('D')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col);
  }
  box(cx, y0, cz, w, h, d, col, skip) { this.bb(cx - w / 2, y0, cz - d / 2, cx + w / 2, y0 + h, cz + d / 2, col, skip); }
  geo(g, m4, col) { // append any BufferGeometry
    g = g.index ? g : g; const o = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, a = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m4);
    for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(m4); this.p.push(a.x, a.y, a.z); a.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(a.x, a.y, a.z); this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); this.c.push(col.r, col.g, col.b); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(o + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(o + i);
  }
  cyl(x, y0, z, r0, r1, h, col, seg = 8) { this.geo(new THREE.CylinderGeometry(r1, r0, h, seg, 1), new THREE.Matrix4().makeTranslation(x, y0 + h / 2, z), col); }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
  mesh(cast = true, recv = true) { const m = new THREE.Mesh(this.geometry(), this.mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
}

// ---------- canvas textures (sizes in metres per tile) ----------
function tex(size, metres, draw, srgb = true) { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); draw(x, size); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / metres, 1 / metres); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
function speck(x, s, r, n, a, rad = 1.5) { for (let i = 0; i < n; i++) { const v = r() < .5 ? 0 : 255; x.fillStyle = `rgba(${v},${v},${v},${a * r()})`; const q = rad * (0.4 + r()); x.fillRect(r() * s, r() * s, q, q); } }
function blotch(x, s, r, n, a, rad) { for (let i = 0; i < n; i++) { const v = r() < .5 ? 0 : 255, cx = r() * s, cy = r() * s, R = rad * (.4 + r()); for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { if (cx + ox + R < 0 || cx + ox - R > s || cy + oy + R < 0 || cy + oy - R > s) continue; const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, R); g.addColorStop(0, `rgba(${v},${v},${v},${a})`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(cx + ox - R, cy + oy - R, 2 * R, 2 * R); } } }
export function textures() {
  const r = rng(5);
  return {
    brick: tex(512, 2.56, (x, s) => { x.fillStyle = '#cfc6bc'; x.fillRect(0, 0, s, s); const bh = 16, bw = 51.2; for (let j = 0; j < s / bh; j++) for (let i = -1; i < 11; i++) { const g = 185 + r() * 60; x.fillStyle = `rgb(${g},${g * .96},${g * .93})`; if (i === 10 && j % 2 === 0) continue; x.fillRect(i * bw + (j % 2) * bw / 2 + 2, j * bh + 2, bw - 3, bh - 3); } blotch(x, s, r, 30, .08, 120); }),
    plaster: tex(512, 6, (x, s) => { x.fillStyle = '#ececec'; x.fillRect(0, 0, s, s); blotch(x, s, r, 90, .045, 110); speck(x, s, r, 9000, .07); }),
    tile: tex(256, 1.6, (x, s) => { x.fillStyle = '#6a6a6a'; x.fillRect(0, 0, s, s); const n = 8, q = s / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const g = 170 + r() * 80; const gr = x.createLinearGradient(i * q, 0, i * q + q, 0); gr.addColorStop(0, `rgb(${g * .6},${g * .6},${g * .6})`); gr.addColorStop(.5, `rgb(${g},${g},${g})`); gr.addColorStop(1, `rgb(${g * .6},${g * .6},${g * .6})`); x.fillStyle = gr; x.fillRect(i * q, j * q + 3, q, q - 3); } }),
    gravel: tex(256, 4, (x, s) => { x.fillStyle = '#cfcfcf'; x.fillRect(0, 0, s, s); speck(x, s, r, 9000, .25, 2); blotch(x, s, r, 20, .1, 70); }),
    asphalt: tex(512, 8, (x, s) => { x.fillStyle = '#d2d2d2'; x.fillRect(0, 0, s, s); blotch(x, s, r, 40, .10, 90); speck(x, s, r, 16000, .22, 2); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; for (let k = 0; k < 3; k++) { let a = r() * s, b = r() * s; x.beginPath(); x.moveTo(a, b); for (let i = 0; i < 8; i++) { a += r.r(-30, 30); b += r.r(5, 30); x.lineTo(a, b); } x.stroke(); } }),
    paving: tex(256, 2.4, (x, s) => { x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, s, s); const n = 4, q = s / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const g = 205 + r() * 40; x.fillStyle = `rgb(${g},${g},${g})`; x.fillRect(i * q + 1.5, j * q + 1.5, q - 3, q - 3); } speck(x, s, r, 3000, .15); }),
    grass: tex(256, 5, (x, s) => { x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, s, s); blotch(x, s, r, 60, .14, 50); speck(x, s, r, 9000, .3, 2); }),
  };
}
const SIGNS = ['CAFÉ LUNA', 'BAKERY', 'BOOKS', 'FLOWERS', 'PIZZERIA', 'HOTEL', 'CINEMA', 'PHARMACY', 'BARBER', 'GROCERY', 'TEA HOUSE', 'RECORDS', 'TOYS', 'BICYCLES', 'GALLERY', 'TAILOR'];
export const SIGN_N = SIGNS.length;
export function signAtlas() { const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d'); const bg = ['#1f3d36', '#5a1f1a', '#1d2c4a', '#33421f', '#6e1d14', '#2a1c3c', '#111111', '#0f4a35']; SIGNS.forEach((s, i) => { const X = (i % 2) * 512, Y = Math.floor(i / 2) * 128; x.fillStyle = bg[i % 8]; x.fillRect(X, Y, 512, 128); x.strokeStyle = '#e8c98a'; x.lineWidth = 4; x.strokeRect(X + 10, Y + 10, 492, 108); x.fillStyle = '#ffe6b8'; x.font = 'bold 70px Georgia, "DejaVu Serif", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, X + 256, Y + 68, 460); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
