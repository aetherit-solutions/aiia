import * as THREE from 'three';
import { U, Parts, material, trs, strut, BOX, rng, smooth, clamp } from './shared.js';

const PIT = 23.5, DEPTH = 9;
export const deckY = (z) => 8 * smooth(66, 138, z) * (1 - smooth(222, 294, z));

export function buildGround() {
  // One plane for the whole city floor. Streets, blocks, dirt and lamp pools are drawn in the shader.
  const m = material({ color: '#ffffff', roughness: 0.93 }, {
    fragColor: `{
      vec2 w=vW.xz; vec2 aw=abs(w);
      if(max(aw.x,aw.y)<${PIT.toFixed(1)}) discard;
      if(w.y>100.&&w.y<260.) discard;
      vec2 c=abs(mod(w+55.,110.)-55.);             // distance from block centre
      float px=max(fwidth(w.x),fwidth(w.y));
      float road=1.-(1.-smoothstep(45.,45.+px+.1,c.x))*(1.-smoothstep(45.,45.+px+.1,c.y));
      bool plaza=length((w-vec2(-55.,385.))/vec2(98.,84.))<1.;
      if(plaza) road=0.;
      float n=nbFbm(w*.35), n2=nbN(w*2.6);
      vec3 pave=vec3(.40,.405,.40)*(.86+.2*n); vec2 tl=abs(fract(w/2.4)-.5); pave*=1.-.14*(1.-smoothstep(px*.3,px*.3+.03,.5-max(tl.x,tl.y)))*(1.-smoothstep(.1,.5,px));
      vec3 asph=vec3(.085,.09,.098)*(.85+.3*n);
      // lane marks and crossings
      vec2 e=c-55.; float inX=step(45.,c.x)*step(c.y,41.), inY=step(45.,c.y)*step(c.x,41.);
      float dash=step(.5,fract(w.y/9.))*inX*(1.-smoothstep(.09,.09+px,abs(e.x)))+step(.5,fract(w.x/9.))*inY*(1.-smoothstep(.09,.09+px,abs(e.y)));
      float zeb=step(45.,c.x)*step(41.,c.y)*step(c.y,44.5)*step(.5,fract(w.x/1.3))+step(45.,c.y)*step(41.,c.x)*step(c.x,44.5)*step(.5,fract(w.y/1.3));
      asph=mix(asph,vec3(.55),clamp(dash+zeb*step(px,.8),0.,1.)*(1.-smoothstep(.4,2.,px)));
      // the south bank is a park: lawns with cross paths
      float park=step(262.,w.y)*step(abs(w.x),275.)*step(w.y,705.)*(1.-road);
      float path=min(abs(abs(c.x)-abs(c.y)),max(c.x,c.y)-20.); path=min(abs(path),44.-max(c.x,c.y));
      vec3 lawn=vec3(.13,.19,.085)*(.75+.5*n)*(.88+.2*n2); pave=mix(pave,lawn,park*smoothstep(1.6,1.6+px+.2,path));
      vec3 g=mix(pave,asph,road);
      // building plots under work: churned earth and wheel tracks
      float s0=step(max(aw.x,aw.y),45.), s1=step(max(abs(w.x-110.),abs(w.y-330.)),45.);
      vec3 dirt=mix(vec3(.30,.235,.175),vec3(.42,.35,.27),n)*(.8+.35*n2);
      float tr=smoothstep(.55,.9,sin(w.x*2.1+sin(w.y*.13)*5.)*.5+.5)*smoothstep(.45,.7,nbN(w*.07+4.)); dirt*=1.-.28*tr;
      dirt=mix(dirt,vec3(.20,.17,.14),smoothstep(.55,.75,nbN(w*.09))*.55);
      float work=max(s0*(1.-uDone),s1); g=mix(g,dirt,work);
      if(plaza) g=vec3(.40,.405,.40)*(.86+.2*n);
      diffuseColor.rgb=g;
      // pools of street light
      vec2 lp=vec2(abs(e.x),abs(e.y)); vec2 q=abs(mod(w+13.75,27.5)-13.75);
      float pool=max(road,step(39.,max(c.x,c.y)))*(exp(-(pow(abs(lp.x-10.),2.)+q.y*q.y*.55)/95.)*step(c.y,50.)+exp(-(pow(abs(lp.y-10.),2.)+q.x*q.x*.55)/95.)*step(c.x,50.));
      nbPool=pool*uNight*(1.-work)*(plaza?0.:1.);
    }`,
    fragPars: 'float nbPool=0.;',
    fragEmissive: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.34)*nbPool*2.6;',
  });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200).rotateX(-Math.PI / 2), m);
  g.receiveShadow = true; g.frustumCulled = false;
  return g;
}

export function buildSite() {
  const g = new THREE.Group(), r = rng(7);
  const clock = U.uGround;
  // ---- pit ----
  const earth = material({ color: '#6b5441', roughness: 1 }, { fragColor: 'diffuseColor.rgb*=.6+.75*nbFbm(vW.xz*.5+vW.y*.3); diffuseColor.rgb*=.85+.3*nbN(vW.xz*3.);' });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(PIT * 2, PIT * 2).rotateX(-Math.PI / 2), earth); floor.position.y = -DEPTH; floor.receiveShadow = true; g.add(floor);
  const sheet = material({ color: '#6e5a50', roughness: 0.8, metalness: 0.2, side: THREE.DoubleSide }, {
    fragColor: `{ float h=abs(vW.x)>23.2?vW.z:vW.x; float s=sin(h*5.2); diffuseColor.rgb*=.62+.42*smoothstep(-.5,.5,s); diffuseColor.rgb*=.75+.5*nbFbm(vec2(h*.8,vW.y*.25)); diffuseColor.rgb*=mix(.55,1.,smoothstep(-9.,-2.,vW.y)); }` });
  for (let i = 0; i < 4; i++) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(PIT * 2, DEPTH + 0.9), sheet); const a = (i * Math.PI) / 2;
    w.position.set(-Math.sin(a) * PIT, -DEPTH / 2 + 0.45, -Math.cos(a) * PIT); w.rotation.y = a; w.receiveShadow = w.castShadow = true; g.add(w);
  }
  const wal = new Parts();
  for (const s of [-1, 1]) { wal.box(0, -1.6, s * 23.1, 47, 0.6, 0.6); wal.box(s * 23.1, -1.6, 0, 0.6, 0.6, 47); for (const k of [-1, 1]) wal.add(strut([s * 23, -1.6, k * 13], [s * 13, -1.6, k * 23], 0.55)); }
  g.add(wal.build(BOX, material({ color: '#8b8f8e', roughness: 0.6, metalness: 0.3 })));

  // ---- piles, rebar, raft, basement ----
  const conc = material({ color: '#b4b3ad', roughness: 0.92 }, { clock });
  const piles = new Parts();
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const o = (i + j) / 14;
    piles.add(trs(-19.25 + i * 5.5, -DEPTH - 3.4, -19.25 + j * 5.5, 1.1, 9, 1.1), { t: 0.02 + o * 0.26 + r() * 0.03, dur: 0.11, off: [0, 17, 0] });
  }
  g.add(piles.build(new THREE.CylinderGeometry(0.5, 0.5, 1, 14), conc));
  const bars = new Parts();
  for (let i = 0; i < 58; i++) {
    const x = -22.2 + i * 0.78, t = 0.34 + (i / 58) * 0.12 + r() * 0.02;
    for (const y of [-7.7, -7.0]) {
      bars.box(x, y, 0, 0.075, 0.075, 45, { t, dur: 0.05, off: [0, 6, 14] });
      bars.box(0, y + 0.08, x, 45, 0.075, 0.075, { t: t + 0.05, dur: 0.05, off: [14, 6, 0] });
    }
  }
  for (const x of [-20, -12, -4, 4, 12, 20]) for (const z of [-20, -12, -4, 4, 12, 19]) for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2; bars.box(x + Math.cos(a) * 0.4, -5.6, z + Math.sin(a) * 0.4, 0.07, 3.6, 0.07, { t: 0.46 + r() * 0.05, dur: 0.05, off: [0, 7, 0] });
  }
  g.add(bars.build(BOX, material({ color: '#8a5a41', roughness: 0.7, metalness: 0.4 }, { clock })));
  const raft = new THREE.Mesh(BOX.clone().translate(0, 0.5, 0), material({ color: '#a7a7a2', roughness: 0.55 }, { fragColor: 'diffuseColor.rgb*=.86+.25*nbFbm(vW.xz*.22);' }));
  raft.position.y = -8.1; raft.receiveShadow = true; g.add(raft);
  const up = new Parts();
  for (const x of [-20, -12, -4, 4, 12, 20]) for (const z of [-20, -12, -4, 4, 12, 19]) up.box(x, -3.4, z, 0.8, 6.6, 0.8, { t: 0.64 + r() * 0.1, dur: 0.08, off: [0, 16, 0] });
  const B = 47 / 4;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = -23.5 + B * (i + 0.5), z = -23.5 + B * (j + 0.5), o = (i + j) / 6;
    up.box(x, -3.9, z, B, 0.35, B, { t: 0.76 + o * 0.07, dur: 0.07, off: [0, 14, 0] });
    up.box(x, -0.17, z, B, 0.4, B, { t: 0.87 + o * 0.06, dur: 0.07, off: [0, 16, 0] });
  }
  g.add(up.build(BOX, conc));

  // ---- site dressing, cleared before handover ----
  const dress = new THREE.Group(); g.add(dress);
  const cab = new Parts();
  const cabC = ['#dfe4e4', '#c8d2d5', '#dfe4e4', '#37505f'];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) cab.box(38.5, 1.4 + j * 2.75, -36 + i * 7.4, 2.6, 2.6, 6.6, { color: cabC[(i + j) % 4] });
  dress.add(cab.build(BOX, material({ color: '#fff', roughness: 0.6 }, { fragColor: '{ float s=sin(vW.z*9.)*.5+.5; diffuseColor.rgb*=.9+.1*s; float wz=abs(fract((vW.z+36.)/7.4+.5)-.5); float wy=abs(mod(vW.y,2.75)-1.6); if(wz<.12&&wy<.5) diffuseColor.rgb=vec3(.07,.09,.11); }' })));
  const st = new Parts(), I = new Parts();
  for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) I.box(-36 + i * 0.75, 0.55 + k * 0.62, 34, 0.5, 0.5, 12);
  for (let i = 0; i < 5; i++) st.box(-26 + i * 0.1, 0.3 + i * 0.32, 36, 5, 0.22, 8);
  for (const x of [-10, 4, 18]) { st.box(x, 0.65, 36, 0.5, 1.3, 2.4); }
  for (let i = 0; i < 9; i++) st.box(35 + (i % 3) * 1.5, 0.6 + ((i / 3) | 0) * 1.1, 30, 1.3, 1.0, 1.3);
  dress.add(I.build(BOX, material({ color: '#59636a', roughness: 0.55, metalness: 0.5 })), st.build(BOX, material({ color: '#b79c74', roughness: 0.9 })));
  // hoarding
  const hoard = new Parts(), E = 44.3;
  for (let i = 0; i < 18; i++) {
    const p = -E + (i + 0.5) * (E * 2 / 18), l = E * 2 / 18;
    hoard.box(p, 1.25, -E, l, 2.5, 0.12); hoard.box(-E, 1.25, p, 0.12, 2.5, l); hoard.box(E, 1.25, p, 0.12, 2.5, l);
    if (i < 7 || i > 9) hoard.box(p, 1.25, E, l, 2.5, 0.12);
  }
  const hm = material({ color: '#eef0ed', roughness: 0.7 }, { fragColor: '{ if(vW.y<.45) diffuseColor.rgb=vec3(.10,.16,.20); float h=abs(vW.x)>44.2?vW.z:vW.x; diffuseColor.rgb*=1.-.25*(1.-smoothstep(.0,.05,abs(fract(h/4.92)-.5)*4.92)); }' });
  dress.add(hoard.build(BOX, hm));

  // a small excavator working the pit, then the plot
  const ex = new THREE.Group(), body = material({ color: '#d9dcd6', roughness: 0.5 }), dk = material({ color: '#25292b', roughness: 0.8 });
  const e1 = new Parts(), e2 = new Parts();
  for (const s of [-1, 1]) e2.box(0, 0.5, s * 1.2, 4.2, 1.0, 0.65);
  e2.box(0, 0.8, 0, 2, 0.5, 2.2);
  e1.box(-0.5, 1.95, 0, 3.6, 1.5, 2.6); e1.box(0.9, 2.6, 0.75, 1.5, 1.9, 1.1); e2.box(1.0, 2.9, 0.75, 1.42, 0.95, 1.14);
  e1.add(strut([1.2, 2.1, -0.35], [4.6, 5.0, -0.35], 0.5, 0.42)); e1.add(strut([4.5, 5.1, -0.35], [6.6, 2.0, -0.35], 0.4, 0.36)); e2.add(strut([2.0, 2.6, -0.35], [3.6, 4.5, -0.35], 0.2));
  e2.add(trs(6.4, 1.35, -0.35, 1.1, 1.0, 1.2, 0, 0, 0.5));
  ex.add(e1.build(BOX, body), e2.build(BOX, dk)); g.add(ex);

  // ---- finished square: trees and paving ----
  return {
    group: g, piles: piles.count,
    update(clk, done) {
      const pour = smooth(0.5, 0.64, clk); raft.visible = pour > 0; raft.scale.set(46.6, 0.15 + pour * 1.35, 46.6);
      const k = 1 - smooth(0.05, 0.75, done);
      dress.visible = k > 0.01; dress.scale.set(1, Math.max(k, 0.001), 1);
      const out = smooth(0.42, 0.56, clk);           // driven up and out before the pour
      ex.position.set(-14 + clamp(clk / 0.4) * 9 + out * 34, -DEPTH + out * DEPTH, 12 - clamp(clk / 0.4) * 6 + out * 24);
      ex.rotation.y = 0.6 + Math.sin(clk * 38) * 0.5 * (1 - out) - out * 1.0;
      const s = Math.max(1 - smooth(0.40, 0.44, clk), smooth(0.54, 0.58, clk)) * (1 - smooth(0.3, 0.5, done));
      ex.scale.setScalar(Math.max(s, 0.001)); ex.visible = s > 0.01;
    },
  };
}
