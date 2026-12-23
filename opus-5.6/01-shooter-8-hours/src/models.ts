import * as THREE from 'three'; import type { Render } from './render';
export interface ModelDef { geo: THREE.BufferGeometry; joints: THREE.Vector3[]; par: number[]; order: number[]; meta: any; nb: number; box: THREE.Box3 }
export const MODELS: Record<string, ModelDef> = {};
export function loadModels(buf: ArrayBuffer) {
  const jl = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, jl))), B = 4 + jl;
  for (const k in h) { const d = h[k], g = new THREE.BufferGeometry(), n = d.n; const p16 = new Int16Array(buf, B + d.p, n * 4); const p = new Float32Array(n * 3), b = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { p[i * 3] = p16[i * 4] * d.s; p[i * 3 + 1] = p16[i * 4 + 1] * d.s; p[i * 3 + 2] = p16[i * 4 + 2] * d.s; b[i * 4] = p16[i * 4 + 3]; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('bone', new THREE.BufferAttribute(b, 4)); const uv = new Int16Array(buf, B + d.uv, n * 2), u = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) u[i] = uv[i] / 1024; g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, B + d.nr, n * 4).slice(), 4, true)); g.setAttribute('col', new THREE.BufferAttribute(new Uint8Array(buf, B + d.c, n * 4).slice(), 4, true)); g.setAttribute('par', new THREE.BufferAttribute(new Uint8Array(buf, B + d.a, n * 4).slice(), 4, true)); g.setIndex(new THREE.BufferAttribute(d.i32 ? new Uint32Array(buf, B + d.i, d.ni).slice() : new Uint16Array(buf, B + d.i, d.ni).slice(), 1)); g.computeBoundingBox(); 
    const nb = d.joints.length; const order: number[] = []; const seen = new Set<number>([-1]); while (order.length < nb) { let f = false; for (let i = 0; i < nb; i++) if (!seen.has(i) && seen.has(d.par[i])) { order.push(i); seen.add(i); f = true; } if (!f) break; }
    MODELS[k] = { geo: g, joints: d.joints.map((j: number[]) => new THREE.Vector3(j[0], j[1], j[2])), par: d.par, order, meta: d.meta, nb, box: g.boundingBox!.clone() }; }
}
const q = new THREE.Quaternion(), e = new THREE.Euler(), m4 = new THREE.Matrix4(), v = new THREE.Vector3(), one = new THREE.Vector3();
const FL = [.85, .7, 1.25, .35, .9, .9];
export class Body {
  def: ModelDef; mesh: THREE.Mesh; mat: any; bones: THREE.Matrix4[]; rot: Float32Array; off: Float32Array; scl: Float32Array; root = new THREE.Object3D(); ac = new Float32Array(18); acI = false;
  constructor(public R: Render, public name: string, porc = true, shadow = true, o: any = {}) {
    const d = this.def = MODELS[name]; this.bones = Array.from({ length: d.nb }, () => new THREE.Matrix4()); this.rot = new Float32Array(d.nb * 3); this.off = new Float32Array(d.nb * 3); this.scl = new Float32Array(d.nb).fill(1);
    this.mat = R.objMat(d.nb, this.bones, porc, o); this.mesh = new THREE.Mesh(d.geo, this.mat); this.mesh.frustumCulled = false; if (shadow) this.mesh.userData.depth = R.objDepth(d.nb, this.bones); this.root.add(this.mesh); this.pose();
  }
  pose() { const d = this.def; for (const i of d.order) { const j = d.joints[i]; e.set(this.rot[i * 3], this.rot[i * 3 + 1], this.rot[i * 3 + 2], 'YXZ'); q.setFromEuler(e); v.set(j.x + this.off[i * 3], j.y + this.off[i * 3 + 1], j.z + this.off[i * 3 + 2]); const s = Math.max(this.scl[i], 1e-4); one.set(s, s, s); m4.compose(v, q, one); if (d.par[i] >= 0) this.bones[i].multiplyMatrices(this.bones[d.par[i]], m4); else this.bones[i].copy(m4); } }
  /** least light it is ever shown in, so guns and foes never sink into black */
  minL = 0;
  light(p: THREE.Vector3, k = 1) { const L = this.R.level; if (!L) return; const t = new Float32Array(18); L.ambient(p, t); if (!this.acI) { this.ac.set(t); this.acI = true; } else for (let i = 0; i < 18; i++) this.ac[i] += (t[i] - this.ac[i]) * k; const u = this.mat.uniforms.uAC.value; for (let i = 0; i < 6; i++) { const r = this.ac[i * 3], g = this.ac[i * 3 + 1], b = this.ac[i * 3 + 2], m = Math.max(0, this.minL * FL[i] - (r * .3 + g * .59 + b * .11)); u[i].set(r + m, g + m, b + m * 1.05); } }
  joint(i: number, o = new THREE.Vector3(), l?: THREE.Vector3) { if (l) o.copy(l); else o.set(0, 0, 0); return o.applyMatrix4(this.bones[i]).applyMatrix4(this.root.matrixWorld); }
  dispose() { this.root.removeFromParent(); this.mat.dispose(); this.mesh.userData.depth?.dispose(); }
}
