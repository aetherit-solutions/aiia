import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, COMMON, Parts, material, trs, strut, iSection, BOX, rng, smooth } from './shared.js';

export const FLOORS = 30, FH = 4, H = FLOORS * FH, HALF = 20, BACK = -20;
export const front = (y) => 20 - 26 * (y / H);          // the south face leans back as it rises
const XS = [-20, -12, -4, 4, 12, 20];
const ZS = [-20, -12, -4, 4, 12];
const r = rng(41);
const uTop = { value: 0 };
const jit = (a) => (r() - 0.5) * a;

// Daylight fades towards the middle of each floor plate; stands in for ambient occlusion.
const AO = { fragPars: 'uniform float uTop;', uniforms: { uTop }, fragAO: `{ float zf=20.-26.*vW.y/120.; float d=max(min(min(20.3-abs(vW.x),zf+.3-vW.z),vW.z+20.3),0.);
  float under=smoothstep(uTop+2.,uTop-6.,vW.y); float up=clamp(normalize(vNormal*mat3(viewMatrix)).y,-1.,1.);
  float a=mix(1.,mix(.16,.86,exp(-d/5.))*mix(1.,.62,step(up,-.5)),under); reflectedLight.indirectDiffuse*=a; reflectedLight.indirectSpecular*=a; }` };

export function buildTower() {
  const g = new THREE.Group();
  const frameMat = material({ color: '#59636a', roughness: 0.5, metalness: 0.55 }, { clock: U.uFrame, ...AO });
  const I = iSection();
  const steel = new Parts();
  const at = (y) => (y / H) * 0.94;

  // Columns, spliced every three floors
  for (let y0 = 0; y0 < H; y0 += FH * 3) {
    const y1 = y0 + FH * 3;
    for (const x of XS) {
      for (const z of ZS) if (z < front(y1) - 2)
        steel.add(strut([x, y0, z], [x, y1, z], 0.62, 0.62), { t: at(y0) + r() * 0.02, dur: 0.05, off: [jit(6), 26, 8 + jit(6)] });
      steel.add(strut([x, y0, front(y0) - 0.5], [x, y1, front(y1) - 0.5], 0.62, 0.62), { t: at(y0) + 0.012 + r() * 0.02, dur: 0.05, off: [jit(6), 24, 16] });
    }
  }
  // Floor beams
  const side = new THREE.Vector3(0, 1, 0);
  for (let f = 1; f <= FLOORS; f++) {
    const y = f * FH - 0.75, zf = front(f * FH) - 0.5;
    const rows = [...ZS.filter((z) => z < zf - 2), zf];
    for (const z of rows) for (let i = 0; i < 5; i++)
      steel.add(strut([XS[i], y, z], [XS[i + 1], y, z], 0.34, 0.62, side), { t: at((f - 1) * FH) + 0.03 + r() * 0.03, dur: 0.045, off: [jit(10), 14 + r() * 10, jit(4) + 6] });
    for (const x of XS) for (let i = 0; i < rows.length - 1; i++)
      steel.add(strut([x, y, rows[i]], [x, y, rows[i + 1]], 0.34, 0.62, side), { t: at((f - 1) * FH) + 0.035 + r() * 0.035, dur: 0.045, off: [x > 0 ? 12 : -12, 12 + r() * 8, jit(6)] });
  }
  const steelMesh = steel.build(I, frameMat);
  g.add(steelMesh);

  // Slabs
  const slabMat = material({ color: '#b9bcb8', roughness: 0.9 }, { clock: U.uFrame, ...AO });
  const slabs = new Parts();
  for (let f = 1; f <= FLOORS; f++) {
    const d = front(f * FH) - BACK;
    slabs.box(0, f * FH - 0.22, BACK + d / 2, 40.3, 0.34, d + 0.3, { t: at(f * FH) + 0.035, dur: 0.05, off: [0, 0, 26] });
  }
  g.add(slabs.build(BOX, slabMat));

  // White exoskeleton: diamonds over five floors
  const exoMat = material({ color: '#dfe3e1', roughness: 0.45, metalness: 0.1 }, { clock: U.uFrame,
    fragEmissive: 'totalEmissiveRadiance+=vec3(1.,.74,.46)*uNight*(.10+.55*exp(-vW.y/16.)+.30*smoothstep(104.,128.,vW.y));' });
  const exo = new Parts(), S = 0.62, o = 0.95;
  const F = (x, y) => [x, y, front(y) + o];
  const add = (a, b, y) => exo.add(strut(a, b, S), { t: at(y) + 0.09 + r() * 0.02, dur: 0.06, off: [(a[0] + b[0]) * 0.25, 10, 14] });
  for (let y0 = 0; y0 < H; y0 += 20) {
    const y1 = y0 + 20;
    for (const [a, b] of [[-20, 0], [0, 20]]) { add(F(a, y0), F(b, y1), y0); add(F(b, y0), F(a, y1), y0); }
    add(F(-20.9, y1), F(20.9, y1), y0);
    for (const s of [-1, 1]) {
      const x = s * (HALF + o);
      add([x, y0, BACK - o], [x, y1, front(y1) + o], y0); add([x, y0, front(y0) + o], [x, y1, BACK - o], y0);
      add([x, y1, BACK - o], [x, y1, front(y1) + o], y0);
      add([x, y0, front(y0) + o], [x, y1, front(y1) + o], y0); add([x, y0, BACK - o], [x, y1, BACK - o], y0);
    }
  }
  // Crown: the portal that waits for the red beam
  const cz = front(H);
  for (const x of [-16, 16]) {
    add([x, H, cz], [x, 127.95, cz], H * 0.97); add([x, H, -19], [x, 127.95, -19], H * 0.97);
    add([x, 127.6, cz], [x, 127.6, -19], H * 0.98); add([x, H, cz - 6], [x, 127.6, cz], H * 0.98);
  }
  add([-16, 127.6, -19], [16, 127.6, -19], H * 0.98);
  g.add(exo.build(BOX, exoMat));

  // Concrete core climbing ahead of the steel
  const coreMat = material({ color: '#a9aaa6', roughness: 0.95 }, { ...AO,
    fragColor: `{ float l=abs(fract(vW.y/4.)-.5); float w=max(fwidth(vW.y/4.),.004);
      diffuseColor.rgb*=1.-.22*(1.-smoothstep(.0,w+.012,.5-l)); float hx=abs(vW.x)>7.95?vW.z:vW.x;
      diffuseColor.rgb*=.9+.16*nbN(vec2(hx*.35,vW.y*.12))+.05*nbN(vec2(hx*2.,vW.y*.5));
      float tie=length((fract(vec2(hx/2.,vW.y/2.))-.5)*2.); diffuseColor.rgb*=1.-.35*(1.-smoothstep(.05,.05+fwidth(tie),tie)); }`,
  });
  const core = new THREE.Mesh(BOX.clone().translate(0, 0.5, 0), coreMat);
  core.position.set(0, -9, -14); core.castShadow = core.receiveShadow = true;
  g.add(core);
  const form = new THREE.Group();
  const formMat = material({ color: '#2f4654', roughness: 0.7 });
  const deckMat = material({ color: '#c9b48e', roughness: 0.9 });
  const fp = new Parts();
  for (const s of [-1, 1]) {
    fp.box(s * 8.5, 0, -14, 0.35, 5, 11.6); fp.box(0, 0, -14 + s * 5.5, 17.4, 5, 0.35);
    for (let i = -8; i <= 8; i += 2) fp.box(i, 0, -14 + s * 5.85, 0.16, 5.2, 0.35);
    for (let i = -5; i <= 5; i += 2) fp.box(s * 8.85, 0, -14 + i, 0.35, 5.2, 0.16);
    for (let i = -10; i <= 10; i += 2) fp.box(i, 3.2, -14 + s * 7, 0.06, 1.3, 0.06);
    fp.box(0, 3.8, -14 + s * 7, 20, 0.06, 0.06); fp.box(0, 3.3, -14 + s * 7, 20, 0.06, 0.06);
  }
  form.add(fp.build(BOX, formMat));
  const dp = new Parts(); for (const s of [-1, 1]) { dp.box(0, 2.6, -14 + s * 6.3, 20, 0.15, 1.7); dp.box(s * 9.2, 2.6, -14, 1.7, 0.15, 11); }
  form.add(dp.build(BOX, deckMat));
  g.add(form);

  // ---- Envelope --------------------------------------------------------
  const PW = 40 / 15;
  const glass = new Parts();
  const addPanel = (m, nrm, bayU, seed, w, h, floor, order) => glass.add(m, {
    t: order, dur: 0.075, off: [nrm[0] * 16, 5 + nrm[1] * 16, nrm[2] * 16],
    aP: [bayU, seed, floor], aS: [w, h],
  });
  const basis = (o3, ux, uy, n) => new THREE.Matrix4().makeBasis(ux, uy, n).setPosition(...o3);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const slope = Math.hypot(FH, 26 / FLOORS), sy = V(0, FH, -26 / FLOORS).normalize(), sn = V(0, 26 / FLOORS, FH).normalize();
  const perim = 128;
  for (let f = 0; f < FLOORS; f++) {
    const y = f * FH, ym = y + FH / 2;
    const ord = (p) => 0.02 + (f / FLOORS) * 0.62 + (p / perim) * 0.26 + r() * 0.015;   // wraps the tower as a spiral
    for (let i = 0; i < 15; i++) {
      const x = -20 + PW * (i + 0.5), u = i % 3;
      addPanel(basis([x, ym, front(ym) + 0.2], V(1, 0, 0), sy, sn), [0, sn.y, sn.z], u, f * 37 + ((i / 3) | 0), PW, slope, f, ord(i * PW));
      addPanel(basis([-x, ym, BACK - 0.2], V(-1, 0, 0), V(0, 1, 0), V(0, 0, -1)), [0, 0, -1], u, f * 37 + 500 + ((i / 3) | 0), PW, FH, f, ord(66 + i * PW));
    }
    const n = Math.ceil((front(y) - BACK) / PW);
    for (let i = 0; i < n; i++) {
      const z = BACK + PW * (i + 0.5);
      addPanel(basis([HALF + 0.2, ym, z], V(0, 0, -1), V(0, 1, 0), V(1, 0, 0)), [1, 0, 0], 2 - (i % 3), f * 37 + 900 + ((i / 3) | 0), PW, FH, f, ord(40 + (n - i) * PW * 0.6));
      addPanel(basis([-HALF - 0.2, ym, z], V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)), [-1, 0, 0], i % 3, f * 37 + 1300 + ((i / 3) | 0), PW, FH, f, ord(104 + i * PW * 0.6));
    }
  }
  const mainPanels = glass.count;
  // Roof lantern
  for (let i = 0; i < 12; i++) {
    const x = -13.75 + 2.5 * i;
    addPanel(basis([x, H + 3, -8], V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)), [0, 0, 1], i % 3, 5000 + ((i / 3) | 0), 2.5, 6, 30, 0.93 + i * 0.002);
    addPanel(basis([x, H + 3, -18.6], V(-1, 0, 0), V(0, 1, 0), V(0, 0, -1)), [0, 0, -1], i % 3, 5010 + ((i / 3) | 0), 2.5, 6, 30, 0.93 + i * 0.002);
  }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1])
    addPanel(basis([s * 15, H + 3, -9.33 - 2.65 * i], V(0, 0, -s), V(0, 1, 0), V(s, 0, 0)), [s, 0, 0], i % 3, 5020 + s, 2.65, 6, 30, 0.95);

  const glassMat = new THREE.ShaderMaterial({
    uniforms: { ...U, uClock: U.uFacade, uAmb: { value: new THREE.Color('#fff') }, uSunC: { value: new THREE.Color('#fff') } },
    vertexShader: /* glsl */`
      attribute vec2 aT,aS; attribute vec3 aOff,aP; uniform float uClock;
      varying vec3 vW,vN,vR,vUp,vP; varying vec2 vUv2,vS; varying float vSeat;
      void main(){
        float k=clamp((uClock-aT.x)/aT.y,0.,1.), e=1.-pow(1.-k,3.), s=smoothstep(0.,.1,k);
        vec3 R=instanceMatrix[0].xyz, T=instanceMatrix[1].xyz, N=instanceMatrix[2].xyz;
        float a=(1.-e)*1.9; vec3 T2=T*cos(a)+N*sin(a), N2=N*cos(a)-T*sin(a);
        vec2 q=position.xy*aS*s;
        vec4 w=vec4(instanceMatrix[3].xyz+aOff*(1.-e)+R*q.x+T2*q.y,1.);
        vUv2=position.xy+.5; vS=aS; vP=aP; vW=(modelMatrix*w).xyz; vN=N2; vR=R; vUp=T2; vSeat=k;
        gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vW,vN,vR,vUp,vP; varying vec2 vUv2,vS; varying float vSeat;
      uniform vec3 uAmb,uSunC;
      ${COMMON}
      void main(){
        // side panels are trimmed to the raked south face
        if(vSeat>.99 && vP.z<29.5 && abs(vN.x)>.5 && vW.z>20.25-26.*vW.y/120.) discard;
        vec3 V=normalize(vW-cameraPosition), N=normalize(vN);
        float back=step(0.,dot(V,N)); if(back>.5) N=-N;
        float seed=vP.y, fl=vP.z;
        vec2 fw=fwidth(vUv2*vS);
        vec2 pm=vUv2*vS;                       // metres on the panel
        // ---- room behind the glass (interior mapping) ----
        float RW=vS.x*3., RH=vS.y-.55, RD=7.5;
        vec3 p=vec3(vP.x*vS.x+pm.x, clamp(pm.y-.55,.002,RH-.002), 0.); p.x=clamp(p.x,.002,RW-.002);
        vec3 d=vec3(dot(V,vR),dot(V,vUp),max(-dot(V,N),.05));
        vec3 td=vec3(((d.x>0.?RW:0.)-p.x)/(abs(d.x)<1e-4?1e-4:d.x), ((d.y>0.?RH:0.)-p.y)/(abs(d.y)<1e-4?1e-4:d.y), RD/d.z);
        float t=min(td.x,min(td.y,td.z)); vec3 h=p+d*t;
        float r1=nbH1(seed+.37), r2=nbH1(seed*1.7+3.1), r3=nbH1(seed*2.3+9.7);
        vec3 wall=mix(vec3(.62,.58,.52),vec3(.5,.56,.6),r2); vec3 rc; float lamp=0.;
        if(t==td.y){ if(d.y>0.){ vec2 g=abs(fract(vec2(h.x/2.66,h.z/2.5))-.5); lamp=step(g.x,.34)*step(g.y,.07); rc=vec3(.7); }
                     else rc=mix(vec3(.30,.26,.22),vec3(.24,.27,.3),r1); }
        else if(t==td.x) rc=wall*.85;
        else { rc=wall; float q=floor(h.x/1.3); rc*=.75+.4*nbH1(q+seed); rc=mix(rc,vec3(.10,.10,.11),step(h.y,.75+.5*nbH1(q*3.+seed))*step(.35,nbH1(q*7.+seed))); }
        // desks and people-height clutter as a card plane 2.6 m in
        { float tc=2.6/d.z; if(tc<t){ vec3 c=p+d*tc; float q=floor(c.x/.9+seed); float ht=.75+.55*step(.62,nbH1(q+seed*3.)); if(c.y>0.&&c.y<ht&&nbH1(q*1.3+seed)>.35){ float dk=1.-smoothstep(.07,.17,fw.x); rc=mix(rc,vec3(.09,.09,.10)+.1*nbH1(q),dk); lamp*=1.-dk; } } }
        rc*=mix(1.,.45,h.z/RD);
        float onAt=fl/30.*.72+r3*.2;            // floors light up from the lobby to the crown
        float on=smoothstep(onAt,onAt+.03,uLights)*step(.13,r1+step(29.5,fl)+step(fl,.5));
        vec3 warm=mix(vec3(1.,.62,.30),vec3(1.,.82,.58),r2);
        if(fl>29.5) warm=vec3(1.,.62,.30);
        vec3 lit=(rc*1.5+lamp*3.4)*warm*on*(fl>29.5?1.9:.35+1.05*r3*r3+.25*r1);
        vec3 room=rc*uAmb*.10+lit*mix(.35,1.,uNight);
        // ---- reflection ----
        vec3 n=normalize(N+vR*(nbH1(seed+vP.x)-.5)*.018+vUp*(nbH1(seed*3.+vP.x)-.5)*.022);
        vec3 R=reflect(V,n);
        vec3 sky=nbSky(normalize(vec3(R.x,abs(R.y)+.01,R.z)));
        float az=atan(R.x,R.z)*9.; float skyl=.02+.10*nbH1(floor(az))+.07*nbH1(floor(az*2.7)+40.);
        float cl=nbFbm(R.xz/(max(R.y,0.)+.25)*1.4); sky=mix(sky,sky*1.25+uGlow*.06,smoothstep(.45,.75,cl)*(1.-uNight));
        sky=mix(sky,uHor*.42,1.-smoothstep(skyl-.01,skyl+.015,R.y+.02));
        float F=.12+.88*pow(clamp(1.-dot(-V,N),0.,1.),4.);
        float glint=pow(max(dot(R,uSun),0.),900.)*26.+pow(max(dot(R,uSun),0.),60.)*.5; glint*=smoothstep(-.02,.05,uSun.y);
        vec3 col=mix(room,sky,clamp(F*1.35+.42*(1.-uNight),0.,1.))+uSunC*glint*(1.-uNight)*.35;
        // ---- frame ----
        vec2 ed=min(pm,vS-pm); float aw=max(fw.x,.001), ah=max(fw.y,.001);
        float mull=1.-smoothstep(.045,.045+aw,ed.x);
        float sp=1.-smoothstep(.55,.55+ah,pm.y); float ln=1.-smoothstep(.0,ah+.03,abs(pm.y-.55)-.02);
        float dif=max(dot(N,uSun),0.);
        vec3 al=vec3(.20,.225,.24)*(uAmb*.45+uSunC*dif*.35)+lit*.02;
        vec3 spc=mix(vec3(.13,.15,.165)*(uAmb*.5+uSunC*dif*.3),sky,.22);
        col=mix(col,spc,sp); col=mix(col,al,max(mull,ln));
        
        gl_FragColor=vec4(nbFog(min(col,vec3(12.)),vW),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide,
  });
  const glassMesh = glass.build(new THREE.PlaneGeometry(1, 1), glassMat, { shadow: false, receive: false });
  g.add(glassMesh);

  // Vertical fins, so the glass has real depth and catches raking light
  const finMat = material({ color: '#cfd5d6', roughness: 0.38, metalness: 0.35 }, { clock: U.uFacade });
  const fins = new Parts();
  for (let f = 0; f < FLOORS; f++) {
    const y0 = f * FH, y1 = y0 + FH, t = (p) => 0.05 + (f / FLOORS) * 0.62 + (p / perim) * 0.26;
    for (let i = 0; i <= 15; i++) {
      const x = -20 + PW * i;
      fins.add(strut([x, y0, front(y0) + 0.42], [x, y1, front(y1) + 0.42], 0.09, 0.42), { t: t(i * PW), dur: 0.06, off: [0, 8, 12] });
      fins.add(strut([x, y0, BACK - 0.42], [x, y1, BACK - 0.42], 0.09, 0.42), { t: t(66 + 40 - i * PW), dur: 0.06, off: [0, 8, -12] });
    }
    for (let i = 0; i < Math.floor((front(y1) - BACK) / PW) + 1; i++) for (const s of [-1, 1]) {
      const z = BACK + PW * i;
      fins.add(strut([s * (HALF + 0.42), y0, z], [s * (HALF + 0.42), y1, z], 0.42, 0.09), { t: t((s > 0 ? 50 : 110) + i), dur: 0.06, off: [s * 12, 8, 0] });
    }
  }
  g.add(fins.build(BOX, finMat));

  // shadow stand-in for the closed envelope
  const roof = new THREE.Mesh(new THREE.BoxGeometry(29.6, 0.3, 10.4), material({ color: '#4c565c', roughness: 0.8 }));
  roof.position.set(0, H + 6.1, -13.3); g.add(roof);

  return {
    group: g, panels: mainPanels, glassMat, steelCount: steel.count,
    update(clock) {
      const top = Math.min(H + 4, Math.max(0.02, clock * H * 1.0 + 20 * smooth(0, 0.12, clock)));
      uTop.value = Math.min(H, clock * H * 1.06 - 8); core.visible = clock > 0.002; core.scale.set(16, 9 + top, 10);
      const gone = smooth(1.02, 1.09, clock);
      form.visible = core.visible && gone < 0.98; form.position.y = top + 0.5; form.scale.setScalar(1); form.position.y -= gone * 9;
      roof.visible = U.uFacade.value > 0.96;
      return top;
    },
  };
}
