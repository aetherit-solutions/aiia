// Showers: they roll in for a few minutes, wet the streets, and leave them shining.
import { THREE, G, U, clamp, damp, lerp } from './core.js';
import * as L from './layout.js';
import { puff } from './fx.js';
export const W = { want: 0, next: 420, flashT: 9, onThunder: null };
const N = 2600, BOX = [44, 26, 44]; let mesh, mat;
export function initWeather(scene) {
  const p = new Float32Array(N * 6), e = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { const s = [Math.random(), Math.random(), Math.random()]; for (let k = 0; k < 2; k++) { p.set(s, i * 6 + k * 3); e[i * 2 + k] = k; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.BufferAttribute(e, 1));
  mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3() }, uK: { value: 0 }, uHor: U.uHor, uNight: U.uNight, uLampK: U.uLampK },
    vertexShader: `attribute float aE; uniform float uT; uniform vec3 uCam,uVel; varying float vA; const vec3 B=vec3(${BOX.map(v => v.toFixed(1)).join(',')});
      void main(){ vec3 v=vec3(1.6,-19.-5.*position.x,.7); vec3 q=mod(position*B+v*uT-uCam,B)-B*.5; vec3 w=uCam+q-(v-uVel)*aE*.028; vA=(1.-aE*.8)*smoothstep(22.,8.,length(q.xz)); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: 'varying float vA; uniform float uK,uNight; uniform vec3 uHor; void main(){ gl_FragColor=vec4(uHor*.9+vec3(.10,.11,.14)+.10*uNight*vec3(1.,.8,.55),vA*uK*.75); }',
  });
  mesh = new THREE.LineSegments(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 9; mesh.visible = false; scene.add(mesh);
}
export const setRain = (on, now) => { W.want = on ? 1 : 0; W.next = on ? 110 + Math.random() * 70 : 330 + Math.random() * 260; if (now) { G.rain = W.want; G.wet = W.want; } };
/** advances the weather; vx,vz is how fast the viewer moves */
export function stepWeather(dt, vx, vz) {
  W.next -= dt; if (W.next <= 0) setRain(!W.want);
  G.rain = clamp(G.rain + (W.want ? dt / 14 : -dt / 12)); G.wet = clamp(G.wet + (G.rain > .15 ? dt / 16 : -dt / 70)); U.uWet.value = G.wet; G.flash = damp(G.flash, 0, 7, dt);
  mesh.visible = G.rain > .02; if (!mesh.visible) return; const C = G.camera.position; mat.uniforms.uT.value = G.t % 600; mat.uniforms.uCam.value.copy(C); mat.uniforms.uVel.value.set(vx, 0, vz); mat.uniforms.uK.value = G.rain;
  if (G.rain > .3) for (let i = 0; i < 3; i++) { if (Math.random() > dt * 45) continue; const d = 3 + Math.random() * 14, a = (Math.random() - .5) * 1.5, s = G.camDir.x, k = G.camDir.z, x = C.x + (s * Math.cos(a) + k * Math.sin(a)) * d, z = C.z + (k * Math.cos(a) - s * Math.sin(a)) * d, y = L.groundH(x, z); if (y > L.SEA) puff(x, y + .04, z, { vy: .5, sp: .5, s: .05, gr: .5, life: .22, a: .35, c: [.9, .95, 1] }); }
  if (G.rain > .8 && (W.flashT -= dt) <= 0) { W.flashT = 14 + Math.random() * 26; G.flash = 1; W.onThunder?.(1.2 + Math.random() * 2); }
}
/** greys the sky and dims the sun while it rains */
export function overcast(S) {
  const r = G.rain; if (r > .001) { const g = (c, k, tint) => { const l = (c[0] * .3 + c[1] * .5 + c[2] * .2) * k; return c.map((v, i) => lerp(v, l * tint[i], r * .88)); }; S.zen = g(S.zen, 1.25, [.92, .98, 1.14]); S.hor = g(S.hor, .82, [.94, .98, 1.08]); S.fog = g(S.fog, .82, [.94, .98, 1.08]); S.fogS = g(S.fogS, .62, [.96, .99, 1.06]); S.sunP *= 1 - .8 * r; S.sunC = g(S.sunC, .9, [.95, 1, 1.05]); S.exp *= 1 + .1 * r; }
  S.exp *= 1 + G.flash * 1.6; U.uFogD.value = .00075 * (1 + 1.1 * r);
}
