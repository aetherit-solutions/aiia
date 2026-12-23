import * as THREE from 'three';
import { L, LAYERS, SIZE } from './textures.js';

export const shared = { alb: { value: null }, nor: { value: null }, time: { value: 0 }, atlas: { value: null }, rooms: { value: null } };
const sizes = SIZE.map((s) => (1 / s).toFixed(5)).join(',');
export const PERTURB = /* glsl */`
vec3 bump( vec3 n, vec3 vp, vec2 uv, vec2 t, float k ) {
  vec3 q0=dFdx(vp), q1=dFdy(vp); vec2 s0=dFdx(uv), s1=dFdy(uv); vec3 q1p=cross(q1,n), q0p=cross(n,q0);
  vec3 T=q1p*s0.x+q0p*s1.x, B=q1p*s0.y+q0p*s1.y; float d=max(dot(T,T),dot(B,B)); float sc=d==0.?0.:inversesqrt(d);
  return normalize(T*(t.x*sc*k)+B*(t.y*sc*k)+n*sqrt(max(0.05,1.-dot(t,t)*k*k))); }`;

// One material draws all the architecture, streets and props: surface layer, tint, baked
// occlusion and glow come from vertex attributes, so a whole block is one draw call.
export function uberMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: o.side || THREE.FrontSide });
  m.shadowSide = THREE.DoubleSide;
  m.onBeforeCompile = (s) => {
    s.uniforms.uAlb = shared.alb; s.uniforms.uNor = shared.nor;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 aUv; attribute vec4 aCol; attribute vec4 aData; varying vec2 vU; varying vec4 vC; flat varying vec4 vD; varying vec3 vWP;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vU=aUv; vC=aCol; vC.rgb*=vC.rgb; vD=aData; 
      #ifdef USE_INSTANCING
        vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #else
        vWP=(modelMatrix*vec4(transformed,1.)).xyz;
      #endif
      if(aData.w>.5) gl_Position.z-=.00025*gl_Position.w*aData.w;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uAlb, uNor; varying vec2 vU; varying vec4 vC; flat varying vec4 vD; varying vec3 vWP;
      const float ISZ[${LAYERS}]=float[](${sizes}); vec4 gN; float gL;` + PERTURB)
      .replace('#include <map_fragment>', `
      int li=int(vD.x+.5); gL=vD.x; vec2 tuv=vU*ISZ[li]; vec4 tx=texture(uAlb,vec3(tuv,float(li))); gN=texture(uNor,vec3(tuv,float(li)));
      if(li==${L.SCRUB}||li==${L.SAND}){ vec2 u2=mat2(.8,.6,-.6,.8)*vU*ISZ[li]*.237+.31; float wb=smoothstep(25.,110.,length(vViewPosition)); tx=mix(tx,texture(uAlb,vec3(u2,float(li))),.25+.55*wb); gN=mix(gN,vec4(.5,.5,1.,.5),wb*.6); }
      if(li==${L.PAINT}&&tx.a>.93) discard;
      float cavity=vC.a, wet=0.;
      if(li==${L.SCRUB}){ float rk=smoothstep(.25,.65,(1.-vC.a)+(tx.r-.45)*.7); vec4 rt=texture(uAlb,vec3(vU*ISZ[${L.ROCK}],${L.ROCK}.)); tx=mix(tx,rt,rk); gN=mix(gN,texture(uNor,vec3(vU*ISZ[${L.ROCK}],${L.ROCK}.)),rk); cavity=1.; }
      if(li==${L.SAND}){ wet=1.-vC.a; cavity=1.; }
      vec3 tc=tx.rgb; if(li==${L.FABRIC}) { tc*=tc; if(vD.z>.5){ float sx=vU.x/.44, sw=fwidth(sx)+.002; float st=smoothstep(.25-sw,.25+sw,abs(fract(sx)-.5)); st=mix(st,.5,smoothstep(.3,.9,sw)); tc=mix(tc,tc*vec3(.90,.85,.74)/max(vC.rgb,vec3(.02)),st); } }
      else tc*=tc;
      // slow drift in tone so repeats never read at a distance
      float mac=texture(uAlb,vec3(vWP.xz*.021+vWP.y*.013,1.)).r*texture(uAlb,vec3(vWP.zx*.0057+vWP.y*.031,0.)).r; mac=mix(1.,mac*1.2,li==${L.SMOOTH}||li==${L.FABRIC}?.0:.9);
      diffuseColor.rgb=vC.rgb*tc*mac*mix(vec3(1.),vec3(.40,.37,.36),wet);
      if(li<=1){ // rain streaks and grime on walls
        float st=texture(uAlb,vec3(vec2(vU.x*.55,vU.y*.035),1.)).r; diffuseColor.rgb*=mix(vec3(1.),vec3(.93,.90,.86),smoothstep(.90,.80,st)*.6); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(mix(tx.a,.12,wet*wet),.08,1.);')
      .replace('#include <normal_fragment_maps>', 'normal=bump(normal,-vViewPosition,vU,(gN.xy*2.-1.)*(1.-.75*wet),1.);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vC.rgb*vD.y*.045;')
      .replace('#include <aomap_fragment>', 'float aoK=gN.z*cavity; reflectedLight.indirectDiffuse*=aoK; reflectedLight.indirectSpecular*=aoK*aoK; reflectedLight.directDiffuse*=mix(1.,gN.z,.35);');
  };
  m.customProgramCacheKey = () => 'uber' + (o.side || 0);
  return m;
}

// Windows: sky reflection on top of a room traced behind the pane (walls, ceiling, back wall with
// furniture and a middle layer of goods), so shops have real depth without real geometry.
export function glassMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.06, metalness: 0, color: 0x000000 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uRooms = shared.rooms;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aRoom; attribute vec4 aData; varying vec2 vR; flat varying vec2 vSz; flat varying vec4 vD; varying vec3 vWN, vWV;`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n vR=aRoom.xy; vSz=aRoom.zw; vD=aData; vWN=normalize(mat3(modelMatrix)*objectNormal); vWV=(modelMatrix*vec4(transformed,1.)).xyz-cameraPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uRooms; varying vec2 vR; flat varying vec2 vSz; flat varying vec4 vD; varying vec3 vWN, vWV;
      float gh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      vec4 cell(float ty,float row,vec2 q){ q=clamp(q,.004,.996); return texture2D(uRooms,vec2((ty+q.x)/8.,1.-(row+1.-q.y)/2.)); }
      vec3 room(){
        vec3 n=normalize(vWN), t=normalize(vec3(n.z,0.,-n.x)); vec3 v=normalize(vWV); vec3 d=vec3(dot(v,t),v.y,-dot(v,n)); d.z=max(d.z,.02);
        float ty=vD.x, seed=vD.y/255., lit=vD.z/255.; bool shop=ty<7.5; float D=shop?4.2:3.2; vec3 p=vec3(vR,0.), S=vec3(vSz,D);
        vec3 q=(step(vec3(0.),d)*S-p)/(d+vec3(equal(d,vec3(0.)))*1e-5); float k=min(q.x,min(q.y,q.z)); vec3 h=p+d*k; vec2 bw=vec2(h.x/S.x,h.y/S.y); float dep=h.z/D;
        vec3 wall=shop?vec3(.80,.66,.48):mix(vec3(.62,.52,.42),vec3(.46,.50,.52),step(.5,fract(seed*7.3))); vec3 c;
        if(k==q.z) c=shop?pow(cell(ty,0.,bw).rgb,vec3(2.2)):wall*(.75+.25*step(.12,abs(bw.x-.3-.3*seed))*step(.35,bw.y));
        else if(k==q.y) c=d.y>0.?vec3(.92,.86,.74)*(shop?1.+3.5*smoothstep(.10,.04,abs(fract(h.z*.7)-.5))*step(abs(bw.x-.5),.42):1.):vec3(.34,.22,.14)*(.85+.15*step(.5,fract(h.x*2.)));
        else c=shop?mix(pow(cell(ty,0.,vec2(dep*.62+.2,bw.y)).rgb,vec3(2.2)),wall*.7,.15):wall*(.8+.2*step(.5,bw.y));
        float glow=mix(1.0,.72,dep); vec2 lp=vec2(bw.x-.5,bw.y-.92); glow+=.6*exp(-dot(lp,lp)*6.);
        if(shop){ float zk=1.15; vec3 m=p+d*(zk/d.z); vec2 mu=m.xy/S.xy; if(zk/d.z<k&&all(greaterThan(mu,vec2(0.)))&&all(lessThan(mu,vec2(1.)))){ vec4 g=cell(ty,1.,mu); c=mix(c,pow(g.rgb,vec3(2.2)),smoothstep(.35,.65,g.a)); } }
        else { // curtains
          vec3 m=p+d*(.10/d.z); float cu=m.x/S.x; float w=.17+.20*fract(seed*13.7); float cm=max(smoothstep(w,w-.02,cu),smoothstep(1.-w,1.-w+.02,cu)); float fold=.72+.28*sin(m.x*46.+sin(m.y*3.)*.6);
          vec3 cc=mix(vec3(.88,.82,.72),mix(vec3(.75,.45,.32),vec3(.38,.52,.60),step(.5,fract(seed*3.1))),step(.72,fract(seed*5.7))); c=mix(c,cc*fold,cm); if(fract(seed*17.3)>.74){ float bl=step(.45+.4*fract(seed*29.),m.y/S.y); c=mix(c,vec3(.80,.72,.58)*(.86+.14*step(.5,fract(m.y*16.))),bl);} }
        vec3 lc=shop?vec3(1.,.74,.42)*1.75*lit:mix(vec3(.10,.115,.14),vec3(1.,.62,.30)*1.6,lit); return c*glow*lc; }`)
      .replace('#include <normal_fragment_maps>', `{ vec2 w=vec2(gh(floor(vD.yy+.5)+.17),gh(floor(vD.yy+.5)+.71))-.5; normal=normalize(normal+(vec3(w.x,w.y*.6,0.)*.05+vec3(sin(vR.x*2.6+vR.y*1.7),cos(vR.y*2.3+vD.y),0.)*.010)); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=room();')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor=vec3(.20); material.specularColorBlended=vec3(.20); material.specularF90=1.;');
  };
  return m;
}

export function signMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.5, map: null, side: THREE.FrontSide, alphaTest: 0.4 });
  return m;
}
