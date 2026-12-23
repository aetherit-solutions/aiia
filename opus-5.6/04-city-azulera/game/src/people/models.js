// Quaternius "Animated Men" and "Animated Women" (CC0), merged to one mesh per person with a
// slot per garment, so every townsperson can be dressed differently in a single draw call.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import mCasual from './models/Smooth_Male_Casual.glb'; import mLong from './models/Smooth_Male_LongSleeve.glb'; import mShirt from './models/Smooth_Male_Shirt.glb'; import mSuit from './models/Smooth_Male_Suit.glb';
import fAlt from './models/Smooth_Female_Alternative.glb'; import fCasual from './models/Smooth_Female_Casual.glb'; import fDress from './models/Smooth_Female_Dress.glb'; import fTank from './models/Smooth_Female_TankTop.glb';
import { lighter } from '../gfx/lod.js';
import { rng } from '../util.js';

export const SLOT = { skin: 0, eyes: 1, hair: 2, top: 3, bottom: 4, socks: 5, shoes: 6, inner: 7, acc: 8, acc2: 9 };
const FILES = { mCasual, mLong, mShirt, mSuit, fAlt, fCasual, fDress, fTank };
const slotOf = (n, y) => ({ Skin: 0, Eyes: y < 1 ? 6 : 1, Eyebrows: 2, Hair: 2, Hair2: 2, HairBase: 2, Shirt: 3, Shirt2: 7, Jacket: 3, LightJacket: 3, Dress: 3, Pants: 4, Socks: 5, Shoes: 6, TieTexture: 8, Details: 7 }[n] ?? 7);
const models = {};
export const SCALE = 0.3625;

function flatten(root, alt) {
  const P = [], N = [], SI = [], SW = [], K = []; let skel = null, bind = null; const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  root.updateMatrixWorld(true); let Q = null; // the files are quantised: bring vertices back to model units and fold the scale into the bind matrices
  root.traverse((o) => { if (o.isSkinnedMesh && !Q) { const i = o.skeleton.bones.findIndex((b) => b.name === 'Hips'); Q = o.skeleton.bones[i].matrixWorld.clone().multiply(o.skeleton.boneInverses[i]); if (globalThis.__dbg) o.skeleton.bones.forEach((b, k) => console.log(b.name, b.matrixWorld.clone().multiply(o.skeleton.boneInverses[k]).elements.map((v) => v.toFixed(2)).join(' '))); } });
  root.traverse((o) => {
    if (!o.isSkinnedMesh) return; skel = skel || o.skeleton; const g = o.geometry, p = g.attributes.position, q = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, idx = g.index; bind = o.bindMatrix; nm.getNormalMatrix(Q); const remap = o.skeleton.bones.map((b) => skel.bones.indexOf(b)); const name = o.material.name;
    for (let i = 0; i < idx.count; i++) { const k = idx.getX(i); v.fromBufferAttribute(p, k).applyMatrix4(Q); n.fromBufferAttribute(q, k).applyMatrix3(nm).normalize(); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); SI.push(remap[si.getX(k)], remap[si.getY(k)], remap[si.getZ(k)], remap[si.getW(k)]); const w = [sw.getX(k), sw.getY(k), sw.getZ(k), sw.getW(k)], t = w[0] + w[1] + w[2] + w[3] || 1; SW.push(w[0] / t, w[1] / t, w[2] / t, w[3] / t); let s = slotOf(name, v.y); if (alt && name === 'Shirt') s = 7; K.push(s); }
  });
  const Qi = Q.clone().invert(); skel = { bones: skel.bones, boneInverses: skel.boneInverses.map((m) => m.clone().multiply(Qi)) }; return { P, N, SI, SW, K, skel };
}
export async function loadPeople() {
  await MeshoptDecoder.ready; const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(Object.entries(FILES).map(async ([k, bytes]) => {
    const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), g = await L.parseAsync(buf, ''); const f = flatten(g.scene, k === 'fAlt'); const clips = {}; for (const c of g.animations) clips[c.name.replace(/^(Man|Female)_/, '')] = c;
    models[k] = { ...f, scene: g.scene, clips, female: k[0] === 'f', geos: {} };
  })); return models;
}
// hats, bags and glasses are modelled here in the bind pose and bound to one bone
function addAcc(F, bone, slot, tris) { const bi = F.skel.bones.findIndex((b) => b.name === bone || b.name === bone.replace('.', '')); for (const t of tris) { const a = new THREE.Vector3(...t[0]), b = new THREE.Vector3(...t[1]), c = new THREE.Vector3(...t[2]); const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); for (const p of t) { F.P.push(...p); F.N.push(n.x, n.y, n.z); F.SI.push(bi, 0, 0, 0); F.SW.push(1, 0, 0, 0); F.K.push(slot); } } }
function lathe(prof, c, sx = 1, sz = 1, seg = 16, tilt = 0) { const o = [], P = (r, y, a) => { const x = Math.cos(a) * r * sx, z = Math.sin(a) * r * sz; return [c[0] + x, c[1] + y * Math.cos(tilt) - z * Math.sin(tilt), c[2] + z * Math.cos(tilt) + y * Math.sin(tilt)]; }; for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < seg; j++) { const a = (j / seg) * 6.2832, b = ((j + 1) / seg) * 6.2832, [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; const A = P(r0, y0, b), B = P(r0, y0, a), C = P(r1, y1, a), D = P(r1, y1, b); if (r0 > 1e-4) o.push([A, B, C]); if (r1 > 1e-4) o.push([A, C, D]); } return o; }
function box(x0, x1, y0, y1, z0, z1, r = 0) { const v = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0], q = (a, b, c, d) => [[a, b, c], [a, c, d]]; return [...q(v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)), ...q(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0)), ...q(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)), ...q(v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0)), ...q(v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0)), ...q(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1))]; }
function variant(m, acc) {
  if (m.geos[acc]) return m.geos[acc]; const F = { P: m.P.slice(), N: m.N.slice(), SI: m.SI.slice(), SW: m.SW.slice(), K: m.K.slice(), skel: m.skel }; const top = m.female ? 4.62 : 4.80, cy = top - 0.24;
  if (acc.includes('straw')) { addAcc(F, 'Head', 8, lathe([[0.62, -0.03], [0.58, 0.0], [0.34, 0.04], [0.33, 0.2], [0.27, 0.32], [0, 0.35]], [0, cy, -0.05], 1, 1.12, 20)); addAcc(F, 'Head', 8, lathe([[0.30, 0.03], [0.62, -0.03]].reverse(), [0, cy - .004, -0.05], 1, 1.12, 20).map(([a, b, c]) => [a, c, b])); addAcc(F, 'Head', 9, lathe([[0.352, 0.035], [0.345, 0.11]], [0, cy, -0.05], 1, 1.12, 20)); }
  if (acc.includes('cap')) { addAcc(F, 'Head', 8, lathe([[0.325, -0.05], [0.325, 0.08], [0.27, 0.22], [0.14, 0.30], [0, 0.32]], [0, cy, -0.045], 1, 1.15, 18)); const brim = []; for (let i = 0; i < 8; i++) { const a = 0.45 + (i / 8) * 2.24, b = 0.45 + ((i + 1) / 8) * 2.24; const p = (r, q, y) => [Math.cos(q) * r, cy + y, -0.045 + Math.sin(q) * r * 1.15]; const k = (q) => 0.36 + 0.30 * Math.sin((q - 0.45) / 2.24 * Math.PI); brim.push([p(.31, a, -.02), p(k(b), b, -.07), p(k(a), a, -.07)], [p(.31, a, -.02), p(.31, b, -.02), p(k(b), b, -.07)], [p(.31, a, -.035), p(k(a), a, -.085), p(k(b), b, -.085)], [p(.31, a, -.035), p(k(b), b, -.085), p(.31, b, -.035)]); } addAcc(F, 'Head', 8, brim); addAcc(F, 'Head', 8, brim.map(([a, b, c]) => [a, c, b])); }
  if (acc.includes('pack')) { const y = m.female ? 2.95 : 3.05; addAcc(F, 'Torso', 8, box(-0.30, 0.30, y - 0.42, y + 0.55, -0.78, -0.36)); addAcc(F, 'Torso', 9, box(-0.22, 0.22, y - 0.34, y + 0.05, -0.85, -0.78)); addAcc(F, 'Torso', 8, box(-0.25, 0.25, y + 0.55, y + 0.62, -0.72, -0.4)); }
  if (acc.includes('shades')) { const y = m.female ? 4.30 : 4.465, z = m.female ? 0.245 : 0.235; for (const s of [-1, 1]) addAcc(F, 'Head', 9, box(s * 0.11 - 0.085, s * 0.11 + 0.085, y - 0.05, y + 0.05, z, z + 0.03)); addAcc(F, 'Head', 9, box(-0.03, 0.03, y + 0.01, y + 0.035, z + .005, z + 0.028)); for (const s of [-1, 1]) addAcc(F, 'Head', 9, box(s * 0.20 - 0.012, s * 0.20 + 0.012, y + 0.01, y + 0.04, z - 0.26, z + 0.01)); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(F.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(F.N, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(F.SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(F.SW, 4)); g.setAttribute('aSlot', new THREE.Float32BufferAttribute(F.K, 1)); g = mergeVertices(smoothNormals(g), 1e-3); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2.4, 0), 3.4); g.userData.low = lighter(g, 0.24, 0.02); g.userData.low.userData.low = g.userData.low; m.geos[acc] = g; return g;
}
// the source meshes are faceted: average normals over every face that shares a point
function smoothNormals(g) { const p = g.attributes.position, n = g.attributes.normal, k = g.attributes.aSlot, m = new Map(); const key = (i) => `${Math.round(p.getX(i) * 400)},${Math.round(p.getY(i) * 400)},${Math.round(p.getZ(i) * 400)},${k.getX(i) > 7 ? i : k.getX(i)}`; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); for (let j = 0; j < 3; j++) { const q = key(i + j), v = m.get(q); if (v) v.add(b); else m.set(q, b.clone()); } } for (let i = 0; i < p.count; i++) { const v = m.get(key(i)), l = v.length() || 1; let X = v.x / l, Y = v.y / l, Z = v.z / l; if (k.getX(i) === 2) { a.set(p.getX(i), p.getY(i) - 4.32, p.getZ(i) + 0.05).normalize(); X = X * 0.3 + a.x; Y = Y * 0.3 + a.y; Z = Z * 0.3 + a.z; const q = Math.hypot(X, Y, Z); X /= q; Y /= q; Z /= q; } n.setXYZ(i, X, Y, Z); } return g; }
function material(slots, pattern, hatY, female, env) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0 }); const u = { uC: { value: slots }, uPat: { value: pattern }, uHat: { value: hatY }, uF: { value: female ? 1 : 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSlot; varying float vSl; varying vec3 vB, vBN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSl=aSlot; vB=position; vBN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uC[10]; uniform vec4 uPat; uniform float uHat,uF; varying float vSl; varying vec3 vB,vBN;
      float ph(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }`)
      .replace('#include <map_fragment>', `int sl=int(vSl+.5); if(sl==2&&vB.y>uHat) discard; vec3 col=uC[sl]; float R=.82;
        if(sl==0&&uF>.5&&uHat>9.&&((vB.z<-.06&&vB.y>4.12)||vB.y>4.47)) { col=uC[2]*.5; } else if(sl==0){ R=.55; float ey=uF>.5?4.30:4.465; if(vB.y>ey-.6&&vB.z>.05){ // a drawn face: brows, lips, a little warmth in the cheeks
            vec2 q=vec2(abs(vB.x),vB.y-ey); float br=smoothstep(.016,.004,abs(q.y-.092-.05*smoothstep(.20,.04,q.x)*0.+.14*max(0.,q.x-.12)))*smoothstep(.04,.06,q.x)*smoothstep(.20,.17,q.x); col=mix(col,uC[2]*.8,br*.85);
            float lip=smoothstep(.026,.010,abs(q.y+.215+.35*q.x*q.x))*smoothstep(.095,.07,q.x); col=mix(col,col*mix(vec3(.72,.45,.42),vec3(.80,.36,.36),uF),lip*.9); float mo=smoothstep(.006,.002,abs(q.y+.215-.4*q.x*q.x))*smoothstep(.085,.06,q.x); col*=1.-.55*mo;
            float ch=smoothstep(.10,.0,length(vec2(q.x-.17,q.y+.12))); col=mix(col,col*vec3(1.10,.80,.76),ch*.5); } }
        else if(sl==1) R=.12; else if(sl==2){ R=.78; col*=.72+.45*ph(vec2(floor(atan(vB.x,vB.z)*22.),1.)); }
        else if(sl==3){ vec3 c2=uC[9]; float t=uPat.x; float a=atan(vB.x,vB.z+.0)*.8; vec2 cu=vec2(abs(vB.x)>.62?vB.x:a,vB.y); 
          if(t>.5&&t<1.5) col=mix(col,c2,smoothstep(.45,.55,abs(fract((abs(vB.x)>.75?vB.x:vB.y)*uPat.y)-.5)*2.)); else if(t<2.5&&t>1.5){ col=mix(col,c2,.75*step(.80,fract(cu.x*uPat.y*1.6))); } else if(t<3.5&&t>2.5){ vec2 g=cu*uPat.y*1.4, i=floor(g), f=fract(g)-.5; vec2 o=(vec2(ph(i),ph(i+9.))-.5)*.4; float an=atan(f.y-o.y,f.x-o.x); col=mix(col,c2,step(length(f-o),.22+.08*cos(an*5.))); } else if(t>3.5){ float g=step(.5,fract(cu.x*uPat.y))+step(.5,fract(cu.y*uPat.y)); col=mix(col,c2,g*.42); } }
        else if(sl==4){ R=.9; float seam=smoothstep(.02,.0,abs(vB.z+.03)); col*=1.-.18*seam*step(.05,abs(vB.x)); col*=.93+.10*ph(floor(vB.xy*90.)); } else if(sl==6){ R=.5; if(vB.y<.045) col=mix(col,vec3(.75,.7,.62),uPat.z); }
        diffuseColor.rgb=col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=R;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n if(sl==0) reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*vec3(.9,.35,.2)*smoothstep(-.45,.1,dot(normal,directLight.direction))*(1.-smoothstep(.1,.5,dot(normal,directLight.direction)))*.10;');
  }; m.customProgramCacheKey = () => 'person'; m.userData = u; return m;
}
const lin = (h) => new THREE.Color(h);
const SKIN = ['#eccab0', '#deb193', '#c99a7a', '#ab7c5e', '#86593f', '#64422f', '#d8ab8a', '#9c6c50'], HAIR = ['#1a1310', '#2d1d14', '#4a2f1c', '#6e4524', '#a97b3e', '#c9a46a', '#8f8a86', '#7a2f1a', '#221c22'];
const TOPS = ['#f2ead8', '#d9583a', '#2c5f9e', '#e9b445', '#3f7f6c', '#7c2f3a', '#f4c7b0', '#86a9c4', '#3a4256', '#c98a5a', '#f7f3ea', '#5f8a4a', '#d98aa0'], BOT = ['#2d3d5a', '#e6d9bf', '#4a4038', '#6f8296', '#8a6a4a', '#2a2a30', '#b9a888', '#54663f', '#a34a34'], SHOE = ['#f1ece0', '#3a2519', '#7a4a2a', '#1f1f22', '#b0452f', '#2f5a86'];

export function makePerson(seed, opt = {}) {
  const r = rng(seed * 31 + 7), keys = Object.keys(models), key = opt.model || r.pick(keys), M = models[key]; const acc = opt.acc ?? (key === 'mSuit' ? 'none' : r.pick(['none', 'none', 'none', 'straw', 'cap', 'pack', 'shades', 'straw shades', 'none', 'cap pack']));
  const c = Array.from({ length: 10 }, () => new THREE.Color()); const set = (s, v) => c[s].copy(lin(v)); set(0, opt.skin || r.pick(SKIN)); set(1, '#1c120c'); set(2, opt.hair || r.pick(HAIR)); set(3, opt.top || (key === 'mSuit' ? r.pick(['#2a3244', '#5a4a3c', '#b8a888', '#3c3c40', '#6b7480']) : r.pick(TOPS))); set(4, opt.bottom || r.pick(BOT)); if (key === 'mSuit' && !opt.bottom) c[4].copy(c[3]).multiplyScalar(0.92); set(5, r.pick(['#f2ede2', '#5a6470', '#c9b99a'])); set(6, opt.shoes || r.pick(SHOE)); set(7, opt.inner || '#f3ecdf'); set(8, opt.acc1 || (acc.includes('straw') ? r.pick(['#e6cf98', '#d9b874', '#f0e2bd']) : r.pick(['#2c5f9e', '#b7412a', '#3a3f45', '#d9a03c', '#efe6d2']))); set(9, opt.acc2 || r.pick(['#1f2a3c', '#f4eedf', '#8a2f24', '#2d5f8f']));
  const pat = opt.pat ?? (key === 'mSuit' ? 0 : r.pick([0, 0, 1, 3, 4, 2, 0])); const hat = acc.includes('straw') || acc.includes('cap') ? (M.female ? 4.44 : 4.62) : 99; const g = variant(M, acc); const mat = material(c, new THREE.Vector4(pat, r.pick([5, 7, 9]), r() > .4 ? 1 : 0, 0), hat, M.female);
  // own skeleton, shared geometry
  const bones = M.skel.bones, map = new Map(); let rootB = bones[0]; const clone = (o) => { const b = new (o.isBone ? THREE.Bone : THREE.Object3D)(); b.name = o.name; b.position.copy(o.position); b.quaternion.copy(o.quaternion); b.scale.copy(o.scale); map.set(o, b); for (const k of o.children) if (!k.isSkinnedMesh && !k.isMesh) b.add(clone(k)); return b; };
  let top = bones[0]; while (top.parent && top.parent !== M.scene && top.parent.parent) top = top.parent; const arm = clone(top); const group = new THREE.Group(); group.add(arm); const skel = new THREE.Skeleton(bones.map((b) => map.get(b)), M.skel.boneInverses);
  const mesh = new THREE.SkinnedMesh(g, mat); mesh.bind(skel, new THREE.Matrix4()); mesh.castShadow = mesh.receiveShadow = true; mesh.layers.enable(2); mesh.frustumCulled = true; group.add(mesh);
  const h = opt.height ?? r.range(0.92, 1.06); group.scale.setScalar(SCALE * h); const mixer = new THREE.AnimationMixer(arm); const act = {}; for (const k of ['Idle', 'Walk', 'Run', 'Sitting', 'Standing', 'Clapping', 'Jump']) if (M.clips[k]) { act[k] = mixer.clipAction(M.clips[k]); act[k].enabled = true; }
  return { lod(d) { const w = d > 24 ? g.userData.low : g; if (mesh.geometry !== w) mesh.geometry = w; mesh.castShadow = d < 50; }, group, mesh, mixer, act, key, female: M.female, h, map, bone: (n) => skel.bones.find((b) => b.name === n || b.name === n.replace('.', '')) };
}
export { models };
