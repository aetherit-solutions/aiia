// Draws every car in the town with one instanced mesh per body type and one per wheel design.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { lighter } from '../gfx/lod.js';
import { buildCar, buildWheel, SPECS, labelAtlas } from './model.js';

export const PAINTS = { coupe: ['#c5371f', '#1f5fa8', '#e9b23a', '#2c7a6b', '#f0e8d8', '#6b1f2e'], sedan: ['#24435f', '#7d8c93', '#efe9dc', '#5a2a26', '#2f4d3d', '#b8a588', '#1d1f24'], taxi: ['#e9a21f'], patrol: ['#f3f0e8'], van: ['#f1ebdf', '#7fb0b8', '#d9774a', '#4c6a8c'], truck: ['#2b6a73', '#b7412a', '#d9a43c'] };
const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

export class Fleet {
  constructor(scene, env, cap = 40) {
    const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, map: labelAtlas(), roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.04, envMap: env, envMapIntensity: 1 }); this.time = { value: 0 };
    mat.onBeforeCompile = (s) => {
      s.uniforms.uT = this.time;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK; attribute vec3 aPaint; attribute vec4 aState; flat varying vec4 vK; flat varying vec4 vS; varying vec3 vLP;').replace('#include <color_vertex>', '#include <color_vertex>\n vK=aK; vS=aState; vLP=position; if(aK.w>.9) vColor.rgb*=aPaint;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; flat varying vec4 vK; flat varying vec4 vS; varying vec3 vLP;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vK.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vK.y;')
        .replace('#include <emissivemap_fragment>', `{ float k=vK.z; vec3 e=vec3(0.); if(k>.5){ if(k<1.5) e=vec3(1.,.84,.60)*(.25+2.6*vS.z); else if(k<2.5) e=vec3(1.,.05,.02)*(.12+.55*vS.z+3.2*vS.x); else if(k<3.5) e=vec3(1.,.38,.04)*.10; else if(k<4.5) e=vec3(1.,.72,.30)*1.5; else { float f=step(.5,fract(uT*1.6+(vLP.z>0.?.5:0.))); e=vec3(.10,.35,1.)*(.10+vS.y*f*7.); } } totalEmissiveRadiance+=e; }`)
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat*=step(.2,vK.w); if(vK.w>.2&&vK.w<.3){ material.specularColor=vec3(.09); material.specularColorBlended=vec3(.09); }')
        .replace('#include <aomap_fragment>', 'float cao=smoothstep(-.05,.55,vLP.y)*.55+.45; reflectedLight.indirectDiffuse*=cao; reflectedLight.indirectSpecular*=cao; ');
    };
    this.mat = mat; this.types = {}; this.info = {};
    const mkInst = (g, n, extra, cast) => { { const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(g.index); g = q; } g.setAttribute('aPaint', new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('aState', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); const m = new THREE.InstancedMesh(g, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = true; m.layers.enable(2); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.attributes.aState.setUsage(THREE.DynamicDrawUsage); g.attributes.aPaint.setUsage(THREE.DynamicDrawUsage); m.name = extra; scene.add(m); return m; };
    for (const k in SPECS) { const b = buildCar(k); this.info[k] = b; const hi = mergeVertices(b.geo, 1e-4), lo = lighter(hi, 0.16, 0.03); this.types[k] = [mkInst(hi, 20, 'car-' + k, true), mkInst(lo, 24, 'car-' + k, true), mkInst(lo, cap, 'car-' + k, false)]; } this.wheels = [0, 1].map((k) => { const hi = mergeVertices(buildWheel(k), 1e-4), lo = lighter(hi, 0.12, 0.05); return [mkInst(hi, 120, 'wheel' + k, true), mkInst(lo, 160, 'wheel' + k, true), mkInst(lo, cap * 6, 'wheel' + k, false)]; });
    // soft contact shadow under every car, laid just above the road
    const pg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 u; varying float d; void main(){ u=position.xz*2.; vec4 p=viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); d=-p.z; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 u; varying float d; void main(){ vec2 q=abs(u); float a=(1.-smoothstep(.62,1.,q.x))*(1.-smoothstep(.45,1.,q.y)); gl_FragColor=vec4(.035,.026,.03,a*.80*(1.-smoothstep(70.,130.,d))); }' }); this.blob = new THREE.InstancedMesh(pg, pm, cap * 3); this.blob.frustumCulled = false; this.blob.renderOrder = 1; scene.add(this.blob);
    this.m = new THREE.Matrix4(); this.w = new THREE.Matrix4(); this.q = new THREE.Matrix4(); this.fr = new THREE.Frustum(); this.sp = new THREE.Sphere(); this.sv = new THREE.Vector3();
  }
  // list of cars: { type, paint:[r,g,b], mat:Matrix4, steer, spin, brake, beacon, lights, susp:[4] }
  draw(cars, cam) {
    const n = {}, wn = [[0, 0, 0], [0, 0, 0]]; let bn = 0; for (const k in this.types) n[k] = [0, 0, 0]; this.fr.setFromProjectionMatrix(this.q.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const c of cars) {
      if (c.hidden) continue; const e = c.mat.elements; const dx = e[12] - cam.position.x, dz = e[14] - cam.position.z, d2 = dx * dx + dz * dz; if (d2 > 330 * 330) continue; this.sp.center.set(e[12], e[13] + 1, e[14]); this.sp.radius = d2 < 1600 ? 22 : 6; if (!this.fr.intersectsSphere(this.sp)) continue; // the wide margin keeps shadows of cars just off screen
      const lv = d2 < 26 * 26 ? 0 : d2 < 60 * 60 ? 1 : 2; const I = this.info[c.type], T = this.types[c.type][lv], i = n[c.type][lv]++; if (i >= T.instanceMatrix.count) continue; T.setMatrixAt(i, c.mat); if (bn < this.blob.instanceMatrix.count) { this.w.makeTranslation((I.xN + I.xT) / 2, 0.022, 0); this.w.scale(this.sv.set(I.len * 1.13, 1, I.hw * 2.42)); this.m.multiplyMatrices(c.mat, this.w); this.blob.setMatrixAt(bn++, this.m); } T.geometry.attributes.aPaint.setXYZ(i, ...c.paint); T.geometry.attributes.aState.setXYZW(i, c.brake || 0, c.beacon || 0, c.lights ?? 0.45, 0);
      const W = this.wheels[I.wheel][lv], wc = wn[I.wheel]; for (let k = 0; k < 4; k++) { const f = k < 2, r = k % 2 === 0; if (wc[lv] >= W.instanceMatrix.count) break; this.w.makeTranslation(f ? I.xf : I.xr, I.rw - (c.susp ? c.susp[k] : 0), (r ? 1 : -1) * I.tr); const st = (f ? -(c.steer || 0) : 0) + (r ? 0 : Math.PI); this.w.multiply(this.q.makeRotationY(st)); this.w.multiply(this.q.makeRotationZ((r ? -1 : 1) * (c.spin || 0))); this.w.scale(this.sv.set(I.rw, I.rw, I.rw * (I.rw > 0.4 ? 1.1 : 1))); this.m.multiplyMatrices(c.mat, this.w); W.setMatrixAt(wc[lv]++, this.m); }
    }
    this.blob.count = bn; this.blob.visible = bn > 0; this.blob.instanceMatrix.needsUpdate = true; const put = (T, c) => { T.count = Math.min(c, T.instanceMatrix.count); T.instanceMatrix.needsUpdate = true; if (T.count) { T.geometry.attributes.aPaint.needsUpdate = T.geometry.attributes.aState.needsUpdate = true; } T.visible = T.count > 0; }; for (const k in this.types) this.types[k].forEach((T, l) => put(T, n[k][l])); this.wheels.forEach((w, k) => w.forEach((T, l) => put(T, wn[k][l])));
  }
}
export const paintFor = (type, r) => lin(r.pick(PAINTS[type]));
