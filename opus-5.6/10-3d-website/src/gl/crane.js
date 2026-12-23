import * as THREE from 'three';
import { Parts, material, strut, BOX, trs } from './shared.js';

const SEG = 5;
function truss(p, len, w, h, x0, step, th) {   // triangular jib along +X
  const n = Math.round(len / step);
  for (const z of [-w / 2, w / 2]) p.add(strut([x0, 0, z], [x0 + len, 0, z], th * 1.5));
  p.add(strut([x0, h, 0], [x0 + len, h * 0.8, 0], th * 1.7));
  for (let i = 0; i < n; i++) {
    const a = x0 + i * step, m = a + step / 2, b = a + step, hh = h * (1 - 0.2 * (i / n));
    for (const z of [-w / 2, w / 2]) { p.add(strut([a, 0, z], [m, hh, 0], th)); p.add(strut([m, hh, 0], [b, 0, z], th)); }
    p.add(strut([a, 0, -w / 2], [b, 0, w / 2], th * 0.8)); p.add(strut([a, 0, -w / 2], [a, 0, w / 2], th * 0.8));
  }
}

export function buildCrane() {
  const g = new THREE.Group();
  const white = material({ color: '#e7e9e6', roughness: 0.5, metalness: 0.1 });
  const dark = material({ color: '#2b3236', roughness: 0.6 });
  // one mast section, instanced
  const s = new Parts(), w = 1.15, th = 0.16;
  const C = [[-w, -w], [w, -w], [w, w], [-w, w]];
  C.forEach(([x, z], i) => {
    const [x2, z2] = C[(i + 1) % 4];
    s.add(strut([x, 0, z], [x, SEG, z], 0.24));
    s.add(strut([x, 0, z], [x2, SEG / 2, z2], th * 0.8)); s.add(strut([x2, SEG / 2, z2], [x, SEG, z], th * 0.8));
    s.add(strut([x, 0, z], [x2, 0, z2], th * 0.8));
  });
  const mast = new THREE.Group(); g.add(mast);
  const tiers = [];
  const segMesh = s.build(BOX, white);
  for (let i = 0; i < 36; i++) { const m = i ? new THREE.InstancedMesh(segMesh.geometry, white, s.count) : segMesh; if (i) m.instanceMatrix = segMesh.instanceMatrix; m.position.y = i * SEG; m.castShadow = true; m.frustumCulled = false; mast.add(m); tiers.push(m); }
  // slewing top
  const top = new THREE.Group(); g.add(top);
  const p = new Parts();
  truss(p, 62, 1.5, 1.9, 1.5, 2.6, 0.12);
  for (const z of [-0.8, 0.8]) p.add(strut([-1.5, 0.2, z], [-17, 0.2, z], 0.3));
  for (let x = -3; x > -17; x -= 2.4) p.box(x, 0.2, 0, 0.14, 0.14, 1.6);
  for (const z of [-0.7, 0.7]) { p.add(strut([-1.2, 0, z], [0, 8.5, 0], 0.22)); p.add(strut([1.2, 0, z], [0, 8.5, 0], 0.22)); }
  p.add(strut([0, 8.4, 0], [40, 1.7, 0], 0.11)); p.add(strut([0, 8.4, 0], [19, 1.8, 0], 0.11)); p.add(strut([0, 8.4, 0], [-15.5, 0.4, 0], 0.13));
  p.box(0, -1.2, 0, 3.2, 2.4, 3.2);
  top.add(p.build(BOX, white));
  const d = new Parts();
  for (let i = 0; i < 4; i++) d.box(-12.6 - i * 1.15, -1.3, 0, 1.0, 3.4, 1.9);
  d.box(2.6, -1.3, 1.9, 2.0, 2.2, 1.5); d.box(-6.5, 1.1, 0, 2.6, 1.4, 1.4);
  top.add(d.build(BOX, dark));
  const trolley = new THREE.Mesh(BOX, dark); trolley.scale.set(1.8, 0.5, 1.7); trolley.position.y = -0.35; top.add(trolley);
  const cable = new THREE.Mesh(BOX, dark); g.add(cable);
  const JIB = 0;
  return {
    group: g,
    /** base: mast foot, height: jib level, hook: world position of the hook block */
    pose(base, height, hook, reach = null) {
      mast.position.copy(base);
      tiers.forEach((t, i) => { t.visible = i * SEG < height - 2; });
      top.position.set(base.x, height, base.z);
      const dx = hook.x - base.x, dz = hook.z - base.z;
      top.rotation.y = Math.atan2(-dz, dx);
      trolley.position.x = Math.min(62, Math.hypot(dx, dz));
      const len = Math.max(0.1, height + JIB - 0.6 - hook.y);
      cable.position.set(hook.x, hook.y + len / 2, hook.z); cable.scale.set(0.13, len, 0.13);
    },
  };
}
