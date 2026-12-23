import * as THREE from 'three';
import { U, Parts, material, strut, trs, BOX, rng, smooth } from './shared.js';
import { deckY } from './site.js';

const glow = (color, k, extra = {}) => material({ color: '#111', roughness: 0.6, ...extra.p }, {
  uniforms: { uGc: { value: new THREE.Color(color) } }, fragPars: 'uniform vec3 uGc;' + (extra.pars || ''),
  fragEmissive: `totalEmissiveRadiance+=uGc*${k.toFixed(2)}*mix(.06,1.,uNight)${extra.mul || ''};`,
});

export function buildBridge() {
  const g = new THREE.Group(), X = 165, W = 17;
  const deck = new Parts(), N = 60, led = new Parts(), rail = new Parts();
  for (let i = 0; i < N; i++) {
    const z0 = 64 + (232 / N) * i, z1 = z0 + 232 / N + 0.15, y0 = deckY(z0) - 0.02, y1 = deckY(z1) - 0.02;
    deck.add(strut([X, y0 - 0.6, z0], [X, y1 - 0.6, z1], W, 1.1, new THREE.Vector3(0, 1, 0)));
    for (const s of [-1, 1]) { led.add(strut([X + s * (W / 2 + 0.1), y0 - 0.9, z0], [X + s * (W / 2 + 0.1), y1 - 0.9, z1], 0.18, 0.3, new THREE.Vector3(0, 1, 0))); rail.add(strut([X + s * (W / 2 - 0.3), y0 + 1.1, z0], [X + s * (W / 2 - 0.3), y1 + 1.1, z1], 0.12)); }
  }
  g.add(deck.build(BOX, material({ color: '#4a5055', roughness: 0.85 }, { fragColor: 'if(abs(vW.x-165.)<.12&&fract(vW.z/9.)>.5) diffuseColor.rgb=vec3(.6);' })), led.build(BOX, glow('#ffd9a8', 3.2), { shadow: false }), rail.build(BOX, material({ color: '#c9cdcc' })));
  // one raked pylon, two legs meeting at the head
  const py = new Parts(), head = [X, 82, 188];
  for (const s of [-1, 1]) { py.add(strut([X + s * 13, -7, 172], [X + s * 1.1, 82, 188], 3.0, 3.8)); }
  py.box(X, 1.6, 173.5, 24, 2.2, 3.2);
  py.add(trs(X, -4.6, 172, 34, 2.4, 13));
  g.add(py.build(BOX, material({ color: '#dfe2df', roughness: 0.7 }, { fragEmissive: 'totalEmissiveRadiance+=vec3(1.,.74,.46)*uNight*(.03+1.25*exp(-max(vW.y-7.,0.)/17.)*smoothstep(4.,9.,vW.y)+.75*smoothstep(50.,82.,vW.y)+.10)*(.35+.65*abs(dot(normalize(vNormal*mat3(viewMatrix)),normalize(vec3(-.75,-.1,.62)))));' })));
  const cab = new Parts();
  for (let i = 0; i < 13; i++) for (const s of [-1, 1]) {
    const yh = 80 - i * 2.1, zh = 188 - (82 - yh) * 0.18;
    const zf = 178 + 14 + i * 7.2, zb = 178 - 18 - i * 6.6;
    for (const z of [zf, zb]) cab.add(strut([X + s * 1.4, yh, zh], [X + s * (W / 2 + 0.1), deckY(z), z], 0.17));
  }
  g.add(cab.build(BOX, material({ color: '#eef0ee', roughness: 0.45 }, { fragEmissive: 'totalEmissiveRadiance+=vec3(1.,.86,.68)*uNight*(.13+.75*exp(-max(vW.y-8.,0.)/13.));' })));
  return g;
}

export function buildHall() {   // timber gridshell on a pier
  const g = new THREE.Group(); g.position.set(-200, 0, 122);
  const pier = new Parts(); pier.box(0, -2.6, 0, 124, 6.2, 58); pier.box(0, 0.2, 31.5, 116, 0.9, 5); pier.box(0, -0.5, 36, 112, 0.8, 5);
  g.add(pier.build(BOX, material({ color: '#b9b7ae', roughness: 0.9 }, { fragColor: '{ vec2 t=abs(fract(vW.xz/3.)-.5); float p=max(fwidth(vW.x),fwidth(vW.z)); if(vW.y>.4) diffuseColor.rgb*=1.-.2*(1.-smoothstep(0.,.02+p*.4,.5-max(t.x,t.y)))*(1.-smoothstep(.3,1.2,p)); }', fragEmissive: 'if(vW.y>.4) totalEmissiveRadiance+=vec3(1.,.6,.28)*uNight*.32*exp(-pow(max(length(vec2((vW.x+200.)/56.,(vW.z-122.)/24.))-.8,0.)*3.,2.));' })));
  // Shell: height and width swell twice along the length, like two breaths
  const L = 104, hh = (s) => 5 + 23 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.04)), 0.75) * (0.80 + 0.32 * Math.cos((s - 0.33) * 7.4)), ww = (s) => 7 + 15.5 * Math.pow(Math.sin(Math.PI * (0.04 + s * 0.92)), 0.6);
  const P = (s, a) => { const c = Math.cos(a), n = Math.sin(a); return [(s - 0.5) * L + n * 5 * (s - 0.5), 0.6 + hh(s) * Math.pow(Math.max(n, 0), 0.82), ww(s) * Math.sign(c) * Math.pow(Math.abs(c), 0.8)]; };
  const ribs = new Parts(), NS = 38, NA = 26;
  for (let i = 0; i <= NS; i++) for (let j = 0; j < NA; j++) {
    const s = i / NS, a0 = (j / NA) * Math.PI, a1 = ((j + 1) / NA) * Math.PI;
    ribs.add(strut(P(s, a0), P(s, a1), 0.34, 0.75, new THREE.Vector3(1, 0, 0)));
    if (i < NS) { const s1 = (i + 1) / NS; if ((i + j) % 2 === 0) ribs.add(strut(P(s, a0), P(s1, a1), 0.2, 0.3)); else ribs.add(strut(P(s1, a0), P(s, a1), 0.2, 0.3)); }
  }
  g.add(ribs.build(BOX, material({ color: '#b98a58', roughness: 0.7 }, { fragColor: 'diffuseColor.rgb*=.85+.3*nbN(vW.xy*vec2(2.,9.));', fragEmissive: 'totalEmissiveRadiance+=vec3(1.,.46,.16)*uNight*(.035+.42*exp(-max(vW.y-.5,0.)/4.5));' })));
  // glazing between the ribs
  const nu = 76, nv = 40, pos = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = P(i / nu, (j / nv) * Math.PI); pos.push(p[0], p[1] - 0.12, p[2] * 0.99); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setIndex(idx); sg.computeVertexNormals();
  const skin = new THREE.Mesh(sg, material({ color: '#7d8a8f', roughness: 0.42, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }, {
    fragEmissive: '{ vec3 V=normalize(vW-cameraPosition); float F=pow(clamp(1.-abs(dot(V,normalize(vNormal*mat3(viewMatrix)))),0.,1.),3.); totalEmissiveRadiance+=nbSky(vec3(V.x,.3,V.z))*F*.7+vec3(1.,.52,.20)*uNight*(2.3*exp(-max(vW.y,0.)/9.)+.75); }' }));
  skin.renderOrder = 3; g.add(skin);
  // the auditorium inside
  const egg = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), material({ color: '#9a5f35', roughness: 0.6 }, { fragColor: 'diffuseColor.rgb*=.65+.5*step(.5,fract(vW.y*1.1));', fragEmissive: 'totalEmissiveRadiance+=vec3(1.,.42,.13)*uNight*1.7*(.35+.65*step(.5,fract(vW.y*1.1)))*(.5+.5*exp(-max(vW.y,0.)/12.));' }));
  egg.scale.set(23, 17, 11.5); egg.position.set(-17, 3, 0); g.add(egg);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(L * 0.94, 0.3, 30), glow('#ff9a45', 2.2)); fl.position.y = 0.7; g.add(fl);
  return g;
}

export function buildArena() {
  const g = new THREE.Group(); g.position.set(-55, 0, 385);
  const A = 74, B = 60, N = 72, fins = new Parts(), ring = new Parts();
  const E = (a, k, y) => [Math.cos(a) * A * k, y, Math.sin(a) * B * k];
  const hy = (a) => 27 + 6 * Math.cos(2 * a);           // saddle-shaped rim
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
    fins.add(strut(E(a, 0.92, 0), E(a, 1.08, hy(a)), 0.5, 1.3, new THREE.Vector3(Math.cos(a), 0, Math.sin(a))));
    fins.add(strut(E(a, 1.08, hy(a)), E(a, 0.62, hy(a) - 4), 0.34, 0.6));
    ring.add(strut(E(a, 1.09, hy(a)), E(a1, 1.09, hy(a1)), 1.1, 1.0)); ring.add(strut(E(a, 0.61, hy(a) - 4), E(a1, 0.61, hy(a1) - 4), 0.9, 0.9));
  }
  g.add(fins.build(BOX, material({ color: '#eceeec', roughness: 0.55 }, { fragEmissive: 'totalEmissiveRadiance+=vec3(.75,.88,1.)*uNight*.22;' })), ring.build(BOX, glow('#e6f1ff', 1.25, { p: { color: '#ddd' } })));
  const surf = (k0, k1, y0, y1, seg = 144) => {
    const p = [], id = [];
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; p.push(...E(a, k0, y0(a)), ...E(a, k1, y1(a))); }
    for (let i = 0; i < seg; i++) { const q = i * 2; id.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); s.setIndex(id); s.computeVertexNormals(); return s;
  };
  // translucent skin, lit from inside, and roof membrane
  const mem = material({ color: '#cfd8dc', roughness: 0.5, side: THREE.DoubleSide }, { fragColor: '{ float a=atan((vW.z-385.)/60.,(vW.x+55.)/74.)*11.459; diffuseColor.rgb*=.82+.18*smoothstep(0.,.06,abs(fract(a)-.5)); }',
    fragEmissive: '{ float a=atan((vW.z-385.)/60.,(vW.x+55.)/74.); totalEmissiveRadiance+=mix(vec3(.16,.42,.95),vec3(.95,.97,1.),smoothstep(2.,30.,vW.y))*uNight*(.34+.10*sin(a*6.+uTime*.35))*(.75+.25*smoothstep(.02,.1,abs(fract(a*11.459)-.5))); }' });
  const s1 = new THREE.Mesh(surf(0.93, 1.05, () => 4.5, (a) => hy(a) - 0.6), mem), s2 = new THREE.Mesh(surf(1.05, 0.63, (a) => hy(a) - 0.3, (a) => hy(a) - 4), mem);
  s1.castShadow = s2.castShadow = true; g.add(s1, s2);
  // seating bowl and pitch
  const bowl = new THREE.Mesh(surf(0.90, 0.50, (a) => hy(a) - 9, () => 1), material({ color: '#4d5a66', roughness: 0.9, side: THREE.DoubleSide }, {
    fragColor: '{ float rw=fract(vW.y*1.3); diffuseColor.rgb*=.6+.6*rw; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.77,.78),step(.86,nbH(floor(vec2(atan(vW.z-385.,vW.x+55.)*140.,vW.y*1.3))))*.6); }', fragEmissive: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.9,.96,1.)*uNight*1.0;' }));
  g.add(bowl);
  const pitch = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), material({ color: '#4f8a3c', roughness: 0.95 }, {
    fragColor: `{ vec2 p=vW.xz-vec2(-55.,385.); diffuseColor.rgb*=.86+.22*step(.5,fract(p.x/11.)); vec2 q=abs(p); float px=fwidth(p.x)+.02;
      float box=max(q.x-33.,q.y-20.); float l=1.-smoothstep(.14,.14+px,abs(box)); l=max(l,(1.-smoothstep(.14,.14+px,abs(length(p)-6.)))); l=max(l,(1.-smoothstep(.14,.14+px,q.x))*step(q.y,20.));
      l=max(l,(1.-smoothstep(.14,.14+px,abs(max(33.-10.-q.x,q.y-12.))))*step(q.x,33.)*step(q.y,12.3)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95),l); }`,
    fragEmissive: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*1.5;' }));
  pitch.scale.set(A * 0.52, 1, B * 0.52); pitch.position.y = 0.6; g.add(pitch);
  return g;
}
