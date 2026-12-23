// Lighter copies of a mesh for the distance: same vertices, fewer triangles.
import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
export const lodReady = MeshoptSimplifier.ready;
export function lighter(g, ratio, err = 0.02) {
  const p = g.attributes.position, idx = new Uint32Array(g.index.array), P = p.array instanceof Float32Array ? p.array : new Float32Array(p.array); const [out] = MeshoptSimplifier.simplify(idx, P, 3, Math.floor((idx.length * ratio) / 3) * 3, err, ['Permissive']);
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(new THREE.BufferAttribute(p.count < 65536 ? new Uint16Array(out) : out, 1)); o.boundingSphere = g.boundingSphere; return o;
}
