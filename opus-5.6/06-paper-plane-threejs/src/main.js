import * as THREE from 'three';
import { SUN } from './util.js';
import { makeSky, makeWater } from './sky.js';
import { buildCity } from './city.js';
import { makePlane, makeCars, makePeople, makeBirds, MOVING, carAt } from './actors.js';
import { camPos, camTgt, camRoll, planePos, planeQuat, samplePts, DUR } from './path.js';
const W = 1280, H = 720, Q = new URLSearchParams(location.search), SUB = +(Q.get('sub') || 1);
const canvas = document.createElement('canvas'); document.body.style.margin = 0; document.body.append(canvas);
const R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); R.setSize(W, H, false);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.NoToneMapping; R.autoClear = false;
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xffffff, .00155);
const cam = new THREE.PerspectiveCamera(50, W / H, .25, 4000), timeU = { value: 0 };
const skyTex = makeSky(R, scene); scene.add(makeWater(skyTex, timeU)); scene.environmentIntensity = 1.15;
const city = buildCity(scene, samplePts());
const acts = [makePlane(scene), makeCars(scene), makePeople(scene), makeBirds(scene)];
const sun = new THREE.DirectionalLight(new THREE.Color(1, .61, .33), 9.2); sun.castShadow = true; const c0 = new THREE.Vector3(8, 8, 18); sun.position.copy(c0).addScaledVector(SUN, 320); sun.target.position.copy(c0); scene.add(sun, sun.target);
{ const s = sun.shadow; s.mapSize.set(8192, 4096); const c = s.camera; c.left = -125; c.right = 125; c.top = 48; c.bottom = -38; c.near = 60; c.far = 620; s.bias = -.0004; s.normalBias = .05; s.radius = 1.6; }
scene.updateMatrixWorld();

// ---- post ------------------------------------------------------------------
const hf = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }, RT = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { ...hf, ...o });
const rtS = RT(W, H, { depthBuffer: true, samples: +(Q.get('msaa') ?? 4) }), rtA = RT(W, H, { type: THREE.FloatType }), NB = 6, dn = [], up = []; for (let i = 0; i < NB; i++) { const w = W >> (i + 1), h = H >> (i + 1); dn.push(RT(w, h)); up.push(RT(w, h)); } const rays = RT(W / 2, H / 2), rays2 = RT(W / 2, H / 2);
const fs = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), oc = new THREE.Camera(); fs.frustumCulled = false;
const pass = (u, f, o = {}) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;\n' + f, ...o });
const run = (m, t, clear = false) => { fs.material = m; R.setRenderTarget(t); if (clear) { R.setClearColor(0, 0); R.clear(); } R.render(fs, oc); };
const mAdd = pass({ t: null, k: 1 }, 'uniform sampler2D t; uniform float k; void main(){ vec4 c=texture2D(t,u); c.rgb=min(c.rgb,vec3(40.)); gl_FragColor=c*k; }', { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, transparent: true });
const mDown = pass({ t: null, px: new THREE.Vector2(), first: 0 }, `uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(vec2 o){ vec3 c=texture2D(t,u+o*px).rgb; if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.9,2.4,l); c/=1.+l*.02; } return c; }
 void main(){ vec3 c=(s(vec2(-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.)))*.125 + (s(vec2(-2.))+s(vec2(2.,-2.))+s(vec2(-2.,2.))+s(vec2(2.)))*.03125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625+s(vec2(0.))*.125; gl_FragColor=vec4(c,1.); }`);
const mUp = pass({ t: null, b: null, px: new THREE.Vector2(), k: 1 }, `uniform sampler2D t,b; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) c+=texture2D(t,u+vec2(i,j)*px).rgb*(i==0?2.:1.)*(j==0?2.:1.)/16.; gl_FragColor=vec4(texture2D(b,u).rgb+c*k,1.); }`);
const mRay = pass({ t: null, s: new THREE.Vector2(), st: 1, pre: 1 }, `uniform sampler2D t; uniform vec2 s; uniform float st,pre; void main(){ vec3 c=vec3(0.); vec2 d=(s-u)*st/16.; float w=0.; for(int i=0;i<16;i++){ vec2 p=u+d*float(i); vec4 q=texture2D(t,p); vec3 v=q.rgb; if(pre>.5){ vec2 a=(p-s)*vec2(1.777,1.); v=min(q.rgb,vec3(6.))*(1.-q.a)*exp(-dot(a,a)*7.); } float e=pre>.5?1.-float(i)/22.:1.; c+=v*e; w+=e; } gl_FragColor=vec4(c/w,1.); }`);
const mFin = pass({ t: rtA.texture, b: up[0].texture, r: rays.texture, ray: 0, sun: new THREE.Vector2(), vis: 0, seed: 0, fade: 1 }, `uniform sampler2D t,b,r; uniform float ray,seed,vis,fade; uniform vec2 sun;
 float h(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
 vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537, b=v*(.983729*v+.4329510)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
 void main(){ vec3 c=texture2D(t,u).rgb; c+=texture2D(b,u).rgb*.085; c+=texture2D(r,u).rgb*ray; 
  vec2 q=(u-.5); c*=1.-dot(q,q)*.62; c=aces(c*1.02); 
  c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.10); c+=vec3(-.010,.0,.022)*(1.-smoothstep(0.,.5,l)); c=mix(c,c*c*(3.-2.*c),.18);
  c+=(h(u*vec2(1280.,720.)*.013+seed)-.5)*.018*(1.-l*.6); gl_FragColor=vec4(c*fade,1.); }`);

function pose(t) { timeU.value = t; for (const a of acts) a(t); const sg = t < 4.95; scene.getObjectByName('sigA').visible = sg; scene.getObjectByName('sigB').visible = !sg; cam.position.copy(camPos(t)); cam.up.set(0, 1, 0); cam.lookAt(camTgt(t)); cam.rotateZ(camRoll(t)); cam.updateMatrixWorld(); }
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
window.renderAt = (t, sub = SUB, fps = 60) => {
  R.setClearColor(0, 0); R.setRenderTarget(rtA); R.clear();
  for (let i = 0; i < sub; i++) { // sub-frames inside a 216-degree shutter: true motion blur + extra anti-aliasing
    pose(t + ((i + .5) / sub - .5) * .6 / fps); if (i === 0) R.shadowMap.needsUpdate = true;
    if (sub > 1) cam.setViewOffset(W, H, halton(i + 1, 2) - .5, halton(i + 1, 3) - .5, W, H); else cam.clearViewOffset();
    R.setRenderTarget(rtS); R.setClearColor(0, 1); R.clear(); R.render(scene, cam); mAdd.uniforms.t.value = rtS.texture; mAdd.uniforms.k.value = 1 / sub; run(mAdd, rtA);
  }
  cam.clearViewOffset(); pose(t);
  let src = rtA; for (let i = 0; i < NB; i++) { const u = mDown.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; run(mDown, dn[i]); src = dn[i]; }
  let prev = dn[NB - 1]; for (let i = NB - 2; i >= 0; i--) { const u = mUp.uniforms; u.t.value = prev.texture; u.b.value = dn[i].texture; u.px.value.set(1 / prev.width, 1 / prev.height); u.k.value = 1; run(mUp, up[i]); prev = up[i]; }
  const s = cam.position.clone().add(SUN).project(cam), f = cam.getWorldDirection(new THREE.Vector3()).dot(SUN), sx = s.x * .5 + .5, sy = s.y * .5 + .5, off = Math.max(Math.abs(s.x), Math.abs(s.y)), k = f > .2 ? .42 * Math.max(0, Math.min(1, (1.7 - off) / .8)) : 0;
  if (k > 0) { let u = mRay.uniforms; u.s.value.set(sx, sy); u.t.value = rtA.texture; u.st.value = .75; u.pre.value = 1; run(mRay, rays2); u.t.value = rays2.texture; u.st.value = .75 / 16; u.pre.value = 0; run(mRay, rays); }
  mFin.uniforms.ray.value = k; mFin.uniforms.seed.value = (t * 7.31) % 1; run(mFin, null); R.getContext().finish();
};
window.grab = type => canvas.toDataURL(type || 'image/png').split(',')[1];
window.renderFrame = i => window.renderAt(i / 60);
window.api = { THREE, city, camPos, camTgt, planePos, planeQuat, MOVING, carAt, DUR, cam, R, info: () => R.info.render };
window.READY = true;
