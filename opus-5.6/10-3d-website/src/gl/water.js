import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { U, COMMON } from './shared.js';

const VERT = /* glsl */`
uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vW;
void main(){ vR=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = (mirror) => /* glsl */`
uniform sampler2D tDiffuse; uniform vec3 color; varying vec4 vR; varying vec3 vW;
${COMMON}
float wv(vec2 p){ float t=uTime; return nbN(p*.11+vec2(t*.10,t*.05))*1.1+nbN(p*.31+vec2(-t*.16,t*.12))*.5+nbN(p*.9+vec2(t*.3,-t*.22))*.2; }
void main(){
  vec3 V=vW-cameraPosition; float dist=length(V); V/=dist;
  float e=.5+dist*.003; vec2 p=vW.xz; float h=wv(p);
  vec2 g=vec2(wv(p+vec2(e,0.))-h,wv(p+vec2(0.,e))-h)/e;
  float amp=.55/(1.+dist*.004);
  vec3 n=normalize(vec3(-g.x*amp,1.,-g.y*amp));
  float F=.04+.96*pow(clamp(1.-dot(-V,n),0.,1.),4.5);
  vec3 R=reflect(V,n); R.y=abs(R.y);
  vec3 sky=nbSky(R), refl=sky;
  ${mirror ? `
  vec2 uv=vR.xy/vR.w; vec3 s=vec3(0.); float wsum=0.;
  // ripples smear a mirror image mostly up and down
  for(int i=-3;i<=3;i++){ float k=float(i)/3.; float w=1.-abs(k)*.6;
    vec2 o=vec2(g.x*.035,g.y*.10+k*.022+g.x*k*.05)*clamp(60./dist+.25,.25,1.2);
    s+=min(texture2D(tDiffuse,clamp(uv+o,.001,.999)).rgb,vec3(6.))*w; wsum+=w; }
  refl=s/wsum;` : ''}
  vec3 deep=mix(mix(vec3(.020,.050,.055),vec3(.006,.012,.022),uNight),uZen*.16,.5)+uHor*.03;
  vec3 col=mix(deep,refl,clamp(F*1.15+.05,0.,1.));
  col+=uGlow*pow(max(dot(R,uSun),0.),220.)*7.*(1.-uNight)*smoothstep(-.02,.05,uSun.y);
  gl_FragColor=vec4(nbFog(col,vW),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function buildWater() {
  const geo = new THREE.PlaneGeometry(4200, 159);
  const uniforms = () => ({ color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, ...Object.fromEntries(Object.keys(U).map((k) => [k, { value: 0 }])) });
  const mirror = new Reflector(geo, { textureWidth: 1024, textureHeight: 576, multisample: 0, clipBias: 0.002, shader: { name: 'river', uniforms: uniforms(), vertexShader: VERT, fragmentShader: FRAG(true) } });
  for (const k in U) mirror.material.uniforms[k] = U[k];
  const plain = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...U, color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: new THREE.Matrix4() } }, vertexShader: VERT, fragmentShader: FRAG(false) }));
  for (const m of [mirror, plain]) { m.rotation.x = -Math.PI / 2; m.position.set(0, -4.5, 180); m.frustumCulled = true; }
  const group = new THREE.Group(); group.add(mirror, plain);
  return { group, use(reflect) { mirror.visible = reflect; plain.visible = !reflect; }, resize(w, h) { mirror.getRenderTarget().setSize(Math.max(256, w | 0), Math.max(256, h | 0)); } };
}
