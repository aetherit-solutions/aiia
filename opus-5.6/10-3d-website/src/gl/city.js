import * as THREE from 'three';
import { U, COMMON, Parts, material, BOX, rng, trs } from './shared.js';
import { deckY } from './site.js';

export const pxScale = { value: 800 };

export function buildCity() {
  const g = new THREE.Group(), r = rng(1234);
  const b = new Parts();
  const tints = ['#8d8f8c', '#a39a8c', '#74808a', '#b3afa6', '#5f6b73', '#96877a', '#c0bfb8', '#7b7f83'];
  const beacons = [];
  const put = (x, z, sx, sz, h, y0 = 0) => {
    b.box(x, y0 + h / 2, z, sx, h, sz, { color: tints[(r() * tints.length) | 0], aSeed: [r() * 100, (r() * 4) | 0, 0.25 + r() * 0.5, y0] });
  };
  const building = (x, z, sx, sz, h) => {
    if (h > 55 && r() < 0.7) {
      const p = 10 + r() * 10, k = 0.62 + r() * 0.2; put(x, z, sx, sz, p); put(x, z, sx * k, sz * k, h);
      if (r() < 0.5) put(x, z, sx * k * 0.6, sz * k * 0.6, h + 8 + r() * 12);
    } else { put(x, z, sx, sz, h); if (r() < 0.45) put(x + (r() - 0.5) * sx * 0.3, z, sx * 0.55, sz * 0.8, h + 4 + r() * 8); }
    put(x + (r() - 0.5) * sx * 0.3, z + (r() - 0.5) * sz * 0.3, 4 + r() * 5, 4 + r() * 5, h + 3 + r() * 2);
    if (h > 80) beacons.push([x, h + 8, z]);
  };
  for (let j = -9; j <= 9; j++) for (let i = -11; i <= 11; i++) {
    const cx = i * 110, cz = j * 110;
    if (j === 1 || j === 2) continue;
    if (i === 0 && j === 0) continue;
    if (j >= 3 && (Math.abs(i) <= 2 && j <= 6)) continue;                     // riverside park, arena, next plot
    if (j > 6) continue;
    const dt = Math.hypot((cx + 120) / 330, (cz + 560) / 260), dt2 = Math.hypot((cx - 520) / 200, (cz + 330) / 200);
    let hb = 20 + 95 * Math.exp(-dt * dt) + 60 * Math.exp(-dt2 * dt2);
    if (j === 0) hb = Math.abs(i) === 1 ? 14 : 24;
    if (j === -1) hb = Math.min(hb, 30);
    if (j >= 3) hb = 17;
    const nx = r() < 0.35 ? 3 : 2, nz = r() < 0.4 ? 3 : 2, W = 82;
    for (let a = 0; a < nx; a++) for (let c = 0; c < nz; c++) {
      if (r() < 0.06) continue;
      const sx = W / nx - 3 - r() * 6, sz = W / nz - 3 - r() * 6;
      building(cx - W / 2 + (a + 0.5) * W / nx, cz - W / 2 + (c + 0.5) * W / nz, sx, sz, Math.max(9, hb * (0.55 + r() * 0.8)));
    }
  }
  const mat = material({ color: '#fff', roughness: 0.85 }, {
    vertPars: 'attribute vec4 aSeed; varying vec4 vSeed; varying vec3 vL,vNo;',
    vertMain: `vSeed=aSeed; vNo=normal; { vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vL=position*sc; vL.y+=sc.y*.5; }`,
    fragPars: 'varying vec4 vSeed; varying vec3 vL,vNo; float cW=0.,cLit=0.; vec3 cWarm=vec3(1.);',
    fragColor: `{
      if(abs(vNo.y)<.5){
        float u=abs(vNo.x)>.5?vL.z:vL.x, y=vL.y; float st=vSeed.y;
        vec2 cell=st<.5?vec2(2.4,3.5):st<1.5?vec2(1.5,3.7):st<2.5?vec2(6.5,3.6):vec2(3.1,3.3);
        vec2 frac=st<.5?vec2(.52,.55):st<1.5?vec2(.72,.86):st<2.5?vec2(.95,.48):vec2(.42,.62);
        vec2 q=vec2(u,y)/cell, id=floor(q), f=abs(fract(q)-.5), w=max(fwidth(q),1e-4);
        vec2 mk=1.-smoothstep(frac*.5-w*.5,frac*.5+w*.5,f);
        float far=smoothstep(.28,.75,max(w.x,w.y)); cW=mix(mk.x*mk.y,frac.x*frac.y,far)*step(1.2,y);
        float flr=nbH(vec2(id.y,vSeed.x)); float h=nbH(id+vSeed.x*7.3);
        float on=step(1.-vSeed.z*(.35+.9*step(.55,flr)),h);
        on=mix(on,vSeed.z*(.25+.55*step(.5,flr)),smoothstep(.45,1.1,max(w.x,w.y)));
        cLit=on; cWarm=mix(vec3(1.,.62,.30),vec3(.85,.93,1.),step(.72,nbH(vec2(vSeed.x,id.y*.37))));
        cWarm*=.55+.7*nbH(id*1.7+3.);
        diffuseColor.rgb*=.86+.2*nbFbm(vec2(u*.12,y*.06)+vSeed.x);
        diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,9.,vW.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.045,.055),cW);
      } else diffuseColor.rgb*=.62+.25*nbN(vW.xz*.4);
    }`,
    fragRough: 'roughnessFactor=mix(roughnessFactor,.25,cW);',
    fragEmissive: `{ vec3 V=normalize(vW-cameraPosition); vec3 R=reflect(V,vNo); float F=.10+.75*pow(clamp(1.-abs(dot(V,vNo)),0.,1.),4.);
      totalEmissiveRadiance+=cW*nbSky(vec3(R.x,abs(R.y),R.z))*F*.8*(1.-.5*uNight);
      totalEmissiveRadiance+=cW*cLit*cWarm*uNight*1.15; }`,
  });
  const mesh = b.build(BOX, mat); g.add(mesh);

  // ---- street lamps + traffic as soft points --------------------------------
  const pos = [], col = [], size = [], road = [];
  const lamp = (x, y, z, c, s) => { pos.push(x, y, z); col.push(...c); size.push(s); road.push(0, 0, 0, 0); };
  const W = [1, 0.62, 0.30];
  const onPlot = (x, z) => (Math.abs(x) < 47 && Math.abs(z) < 47);
  for (let j = -6; j <= 3; j++) {
    const z = 55 + (j - 1) * 110 + 0; if (z > 60 && z < 262) continue;
    for (let x = -715; x <= 715; x += 27.5) for (const s of [-10, 10]) if (!onPlot(x, z + s)) lamp(x, 8, z + s, W, 2.6);
  }
  for (let i = -6; i <= 6; i++) { const x = 55 + i * 110; for (let z = -600; z <= 45; z += 27.5) for (const s of [-10, 10]) lamp(x + s, 8, z, W, 2.6); }
  for (let x = -700; x <= 700; x += 20) { lamp(x, 4.5, 98, [1, 0.72, 0.42], 1.7); lamp(x, 4.5, 262, [1, 0.72, 0.42], 1.7); }
  beacons.forEach((p) => lamp(...p, [1, 0.08, 0.04], 2.6));
  const cars = [];
  const roadsZ = [-55, 55, -165, -275], roadsX = [-275, -165, -55, 55, 165, 275];
  const addCar = (axis, line, lane, s0, sp) => {
    cars.push([axis, line + lane, s0, sp]);
    for (const e of [0, 1]) { pos.push(0, 0, 0); col.push(...(e ? [1, 0.10, 0.05] : [1, 0.93, 0.8])); size.push(e ? 1.3 : 1.9); road.push(axis === 0 ? 1 : line === 165 ? 3 : 2, line + lane, s0, sp * (e ? 1 : 1) + (e ? 1000 : 0)); }
  };
  for (const z of roadsZ) for (let i = 0; i < 46; i++) { const d = r() < 0.5 ? 1 : -1; addCar(0, z, d * (r() < 0.5 ? 2.2 : 5.2), r() * 1400, d * (11 + (i % 2) * 2)); }
  for (const x of roadsX) for (let i = 0; i < (x === 165 ? 60 : 26); i++) { const d = r() < 0.5 ? 1 : -1; addCar(1, x, -d * (r() < 0.5 ? 2.2 : 4.8), r() * 1400, d * (11 + (i % 2) * 2)); }

  const CAR = /* glsl */`
    float dk(float z){ return 8.*smoothstep(66.,138.,z)*(1.-smoothstep(222.,294.,z)); }
    // road: kind (1 along x, 2 along z, 3 along z over the bridge), lane, start, speed
    vec3 carAt(vec4 r, out float dir){ float sp=r.w; dir=sign(sp);
      if(r.x<1.5) return vec3(mod(r.z+sp*uTime,1400.)-700.,.0,r.y);
      if(r.x<2.5) return vec3(r.y,0.,mod(r.z+sp*uTime,900.)-845.);
      float z=mod(r.z+sp*uTime,1400.)-845.; return vec3(r.y,dk(z),z); }`;
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  pg.setAttribute('aC', new THREE.Float32BufferAttribute(col, 3));
  pg.setAttribute('aSz', new THREE.Float32BufferAttribute(size, 1));
  pg.setAttribute('aR', new THREE.Float32BufferAttribute(road, 4));
  const pm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...U, uPx: pxScale },
    vertexShader: /* glsl */`attribute vec3 aC; attribute float aSz; attribute vec4 aR; uniform float uPx,uTime,uNight; varying vec3 vC; varying vec3 vW; ${CAR}
      void main(){ vec3 p=position; float a=1.;
        if(aR.x>.5){ vec4 r=aR; float tail=step(500.,r.w); if(tail>.5) r.w-=1000.; float d; p=carAt(r,d); vec3 fw=r.x<1.5?vec3(d,0,0):vec3(0,0,d);
          p+=fw*(tail>.5?-2.1:2.1); p.y+=.75; float s=dot(normalize(cameraPosition-p),fw); a=smoothstep(-.05,.35,tail>.5?-s:s); }
        vW=p; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float s=aSz*uPx/-mv.z; float m=max(s,2.2); vC=aC*a*(s/m)*uNight*smoothstep(12.,45.,-mv.z); gl_PointSize=min(m,90.); if(uNight<.02) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: /* glsl */`varying vec3 vC; varying vec3 vW; ${COMMON}
      void main(){ float d=length(gl_PointCoord-.5)*2.; float g=pow(max(1.-d,0.),2.4)*.8+smoothstep(.42,.18,d)*1.8; if(g<.002) discard;
        float f=exp(-uFogD*.6*length(vW-cameraPosition)); gl_FragColor=vec4(vC*g*f,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; pts.renderOrder = 5;
  const vp = new THREE.Vector4();
  pts.onBeforeRender = (renderer, _s, cam) => { renderer.getCurrentViewport(vp); pxScale.value = vp.w * cam.projectionMatrix.elements[5] * 0.5; pm.uniformsNeedUpdate = true; };
  g.add(pts);

  // car bodies
  const cb = new Parts(), cc = ['#d8dbda', '#2a2f33', '#8a9196', '#39424a', '#c4c7c5', '#54606a'];
  cars.forEach((c, i) => cb.add(trs(0, 0, 0, 1, 1, 1), { color: cc[i % 6], aR: [c[0] === 0 ? 1 : (Math.abs(c[1] - 165) < 8 ? 3 : 2), c[1], c[2], c[3]] }));
  const cg = new THREE.BoxGeometry(4.3, 0.85, 1.85).translate(0, 0.75, 0).toNonIndexed();
  const top = new THREE.BoxGeometry(2.3, 0.6, 1.6).translate(-0.2, 1.45, 0).toNonIndexed();
  const merged = new THREE.BufferGeometry();
  for (const k of ['position', 'normal']) { const A = cg.attributes[k].array, B = top.attributes[k].array, C = new Float32Array(A.length + B.length); C.set(A); C.set(B, A.length); merged.setAttribute(k, new THREE.BufferAttribute(C, 3)); }
  const cm = material({ color: '#fff', roughness: 0.4 }, {
    vertPars: `attribute vec4 aR; uniform float uTime; varying float vTop; ${CAR}`,
    vertMain: `{ float d; vec3 p=carAt(aR,d); vTop=position.y; transformed.xz*=d; if(aR.x>1.5) transformed=vec3(transformed.z,transformed.y,transformed.x); transformed+=p; }`,
    fragPars: 'varying float vTop;', fragColor: 'if(vTop>1.2&&vTop<1.7) diffuseColor.rgb=vec3(.03,.04,.05);',
  });
  g.add(cb.build(merged, cm, { shadow: false }));

  // ---- trees -----------------------------------------------------------------
  const ico = new THREE.IcosahedronGeometry(1, 2); const ip = ico.attributes.position, rr = rng(3), cache = {};
  for (let i = 0; i < ip.count; i++) { const k = [ip.getX(i), ip.getY(i), ip.getZ(i)].map((v) => v.toFixed(3)).join(); const s = (cache[k] ??= 0.78 + rr() * 0.42); ip.setXYZ(i, ip.getX(i) * s, ip.getY(i) * s * 0.9, ip.getZ(i) * s); }
  ico.computeVertexNormals();
  const L = [new Parts(), new Parts()], TR = [new Parts(), new Parts()];
  const tree = (x, z, s, plot = 0) => {
    const leaves = L[plot], trunks = TR[plot], o = {};
    trunks.add(trs(x, 1.6 * s, z, 0.28 * s, 3.4 * s, 0.28 * s), o);
    for (let k = 0; k < 4; k++) { const a = r() * 6.28, q = 1.1 * s * (k ? 1 : 0); const sc = (1.5 + r() * 0.8) * s; leaves.add(trs(x + Math.cos(a) * q, (4.1 + r() * 1.6) * s, z + Math.sin(a) * q, sc, sc * 1.05, sc, 0, r() * 6), { ...o, color: ['#46603a', '#547045', '#3d5836', '#5f7748'][(r() * 4) | 0] }); }
  };
  for (let x = -640; x <= 640; x += 13) { if (Math.abs(x - 165) > 14 && Math.abs(x + 200) > 62) tree(x + r() * 3, 88 + r() * 3, 0.95 + r() * 0.4); if (Math.abs(x - 165) > 14 && (x < -150 || x > 185)) tree(x + r() * 3, 272 + r() * 3, 0.9 + r() * 0.4); }
  for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) { tree(s * 33 + r(), i * 11, 1 + r() * 0.3, 1); if (Math.abs(i) > 0) tree(i * 10, 36 + r(), 1 + r() * 0.3, 1); }
  for (let i = 0; i < 150; i++) { const x = -270 + r() * 440, z = 295 + r() * 380; if (Math.hypot((x + 55) / 104, (z - 385) / 90) < 1 || (x > -60 && z < 380) || Math.abs(x + 30) < 22 && z > 460 || Math.abs(((x + 55 + 1100) % 110) - 0) < 11 || Math.abs(((z + 55) % 110) - 0) < 11 || Math.abs(((x + 55 + 1100) % 110) - 110) < 11 || Math.abs(((z + 55) % 110) - 110) < 11) continue; tree(x, z, 1 + r() * 0.5); }
  // the square's own trees arrive at handover
  const plotTrees = new THREE.Group();
  // trees shrink out of the way when the camera passes through them
  const near = { vertMain: '#ifdef USE_INSTANCING\n transformed*=smoothstep(16.,38.,distance(instanceMatrix[3].xyz,cameraPosition));\n#endif' };
  const lm = material({ color: '#fff', roughness: 0.95 }, { ...near, fragColor: 'diffuseColor.rgb*=.7+.55*nbN(vW.xy*1.7+vW.z);' }), tm = material({ color: '#5a4a3c', roughness: 1 }, near);
  [g, plotTrees].forEach((to, k) => to.add(L[k].build(ico, lm), TR[k].build(BOX, tm)));
  g.add(plotTrees);

  // embankments
  const wall = new Parts();
  wall.box(0, -3.4, 100.4, 4200, 7.6, 1.2); wall.box(0, -3.4, 259.6, 4200, 7.6, 1.2);
  g.add(wall.build(BOX, material({ color: '#8f908b', roughness: 0.95 }, { fragColor: 'diffuseColor.rgb*=.7+.35*nbFbm(vW.xy*vec2(.12,.6)); diffuseColor.rgb*=mix(.45,1.,smoothstep(-5.,-1.5,vW.y));' })));
  return { group: g, mesh, pts, plotTrees };
}
