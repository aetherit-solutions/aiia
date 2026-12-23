import * as THREE from 'three';
import { SKY_GLSL, SUN_COLOR } from './env.js';
import { SEA_Y } from '../world/layout.js';
import { shared } from './materials.js';

const F = /* glsl */`
uniform float uT; uniform sampler2DArray uNor; uniform float uPool; varying vec3 vW;
float shoreX(float z){ return 72.+5.*sin(z*.021+.6)+3.*sin(z*.051); }
float ch(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float cn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+vec2(1,1)),f.x),f.y); }
vec2 wv(vec2 p,float t){ // analytic slopes of a few crossing swells, cheap and tile-free
  vec2 g=vec2(0.); float a=1.; vec2 d=vec2(-.94,.34); float k=.22; for(int i=0;i<7;i++){ float ph=dot(d,p)*k+t*sqrt(9.8*k)*.55+cn(p*k*.35+float(i)*7.)*3.; g+=d*cos(ph)*a*.12; a*=.80; k*=1.72; d=mat2(.72,.69,-.69,.72)*d; } return g; }
void main(){
  vec3 V=cameraPosition-vW; float dist=length(V); V/=dist; float far=1.-exp(-dist*.004); vec2 g=wv(vW.xz,uT)*mix(1.,.45,far)*(uPool>.5?.35:1.); 
  g+=(vec2(cn(vW.xz*3.1+uT*1.3),cn(vW.zx*3.3-uT*1.1))-.5)*.30*exp(-dist*.03); vec3 N=normalize(vec3(-g.x,1.,-g.y));
  float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.); fr=mix(fr,min(fr,.62),.8); vec3 R=reflect(-V,N); R.y=abs(R.y)+.02; vec3 refl=skyBase(normalize(R));
  float depth=uPool>.5?.5:clamp((vW.x-shoreX(vW.z))/42.,0.,1.); if(uPool<.5&&vW.z>201.) depth=1.; if(uPool<.5&&vW.z<-240.) depth=max(depth,.55);
  vec3 body=mix(vec3(.20,.42,.40),mix(vec3(.05,.21,.26),vec3(.018,.075,.125),smoothstep(.25,1.,depth)),smoothstep(0.,.35,depth))*vec3(1.05,.95,.85);
  vec3 c=mix(body,refl,fr); 
  vec3 H=normalize(SUN_DIR+V); float sp=pow(max(dot(N,H),0.),mix(420.,140.,far)); c+=vec3(1.,.62,.30)*sp*mix(9.,4.5,far); 
  float a=1.; 
  if(uPool<.5&&vW.z<201.&&vW.z>-240.){ float s=vW.x-shoreX(vW.z); float sw=sin(uT*.55+vW.z*.018)*1.6; float n=cn(vW.xz*vec2(.9,.35)+uT*.12)*2.2+cn(vW.xz*3.)*.7; float foam=smoothstep(1.5,.0,abs(s-sw-n+1.2)); foam*=.35+.65*cn(vW.xz*5.+uT*.3);
    for(int i=1;i<3;i++){ float o=float(i)*8.5-mod(uT*.9,8.5); float br=smoothstep(.9,.0,abs(s-o-n*1.1))*smoothstep(16.,2.,o)*cn(vW.xz*vec2(3.5,1.1)+uT*.2); foam+=br*.7; }
    c=mix(c,vec3(1.05,.86,.70),clamp(foam,0.,1.)*.85); a=smoothstep(-1.4,2.2,s-sw-n+1.); a=max(a,clamp(foam,0.,1.)); a*=mix(.72,1.,smoothstep(1.,9.,s)); }
  gl_FragColor=vec4(c,a);
  float fogA=1.-exp(-dist*.00125*exp(-max(cameraPosition.y*.5,0.)*.012)); gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeColor(-V),max(min(fogA,.96),smoothstep(1100.,2300.,dist)));
}`;
export function makeWater(scene, fountains) {
  const mk = (pool) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: shared.time, uNor: shared.nor, uPool: { value: pool } }, vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'precision highp sampler2DArray;\n' + SKY_GLSL + F });
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); const sea = new THREE.Mesh(g, mk(0)); sea.scale.set(2600, 1, 5200); sea.position.set(1300 + 20, SEA_Y, 0); sea.renderOrder = 2; sea.name = 'sea'; scene.add(sea);
  const pm = mk(1); for (const f of fountains) { const m = new THREE.Mesh(new THREE.CircleGeometry(f.r, 28).rotateX(-Math.PI / 2), pm); m.position.set(f.x, f.y, f.z); m.renderOrder = 2; scene.add(m);
    // jets: soft streaks falling from the upper bowl
    const n = 220, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = i / n * 6.283; p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = i % 3; s[i] = 1; } const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(p, 3)); const pt = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: shared.time }, vertexShader: `uniform float uT; varying float vA; void main(){ float t=fract(position.y+uT*.9); float r,y; if(position.z<1.){ r=.05+t*.42; y=2.35+1.15*t*2.*(1.-t)*2.-t*.55; } else { r=1.2+t*.55; y=1.35-1.25*t*t; } vec3 q=vec3(cos(position.x)*r,y,sin(position.x)*r); vA=.75*(1.-t*.5); vec4 m=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(46./-m.z,1.,7.); }`, fragmentShader: 'varying float vA; void main(){ vec2 d=gl_PointCoord-.5; gl_FragColor=vec4(1.1,.92,.78,vA*smoothstep(.5,.1,length(d))*.6); }' })); pt.position.set(f.x, f.y - .42, f.z); pt.frustumCulled = false; pt.renderOrder = 3; scene.add(pt); }
  return sea;
}
