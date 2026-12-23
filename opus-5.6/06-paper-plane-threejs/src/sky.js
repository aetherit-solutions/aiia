import * as THREE from 'three';
import { SUN, HAZE_GLSL } from './util.js';
export const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<7;i++){ s+=a*vn(p); p=m*p+3.1; a*=.5; } return s; }`;
const SKYF = `${HAZE_GLSL}${NOISE}
vec3 skyBase(vec3 d){
  float y=max(d.y,0.0); float s=max(dot(d,SUNDIR),0.0);
  float az=max(dot(normalize(d.xz),normalize(SUNDIR.xz)),0.0);
  vec3 zen=vec3(0.085,0.13,0.34), mid=vec3(0.42,0.30,0.47), hor=mix(vec3(0.62,0.40,0.46),vec3(1.25,0.46,0.16),az*az);
  vec3 c=mix(hor,mid,smoothstep(0.0,0.26,y)); c=mix(c,zen,smoothstep(0.12,0.75,y));
  c+=vec3(1.4,0.50,0.12)*pow(s,14.0)*0.34 + vec3(1.8,0.80,0.26)*pow(s,120.0)*0.7 + vec3(2.5,1.4,0.6)*pow(s,900.0)*1.2;
  return c;
}
vec3 skyFull(vec3 d){
  vec3 c=skyBase(d); float s=max(dot(d,SUNDIR),0.0);
  if(d.y>0.004){
    vec2 q=d.xz/(d.y+0.09);
    // high, thin, streaky clouds
    vec2 a=vec2(q.x*0.38+q.y*0.10, q.y*0.95);
    float f=fbm(a*0.9+vec2(4.2,1.7)); float w=fbm(a*2.3+f*1.5);
    float m=smoothstep(0.50,0.80,f*0.75+w*0.33);
    // lower puffy bank, lit from below by the sun
    vec2 b=q*vec2(0.55,0.85)+vec2(7.7,3.3); float g=fbm(b*1.3); float g2=fbm(b*1.3+normalize(SUNDIR.xz)*0.16);
    float k=smoothstep(0.52,0.70,g)*smoothstep(0.02,0.10,d.y);
    float rim=clamp((g-g2)*5.0+0.45,0.0,1.0);
    vec3 lit=mix(vec3(1.15,0.47,0.33),vec3(2.0,1.05,0.5),pow(s,5.0)); vec3 shade=mix(vec3(0.27,0.21,0.36),vec3(0.60,0.30,0.30),pow(s,4.0));
    c=mix(c, mix(c*0.9,lit,0.7), m*0.62*smoothstep(0.02,0.16,d.y));
    c=mix(c, mix(shade,lit,rim), k*0.80);
  }
  vec3 hz=hazeColor(d); float hh=exp(-max(d.y,0.0)*16.0); c=mix(c,hz,hh*0.75);
  if(d.y<0.0) c=mix(hz,vec3(0.12,0.10,0.12),smoothstep(0.0,-0.3,d.y));
  return c;
}`;
export function makeSky(renderer, scene) {
  const rt = new THREE.WebGLRenderTarget(4096, 2048, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
  rt.texture.wrapS = THREE.RepeatWrapping; rt.texture.mapping = THREE.EquirectangularReflectionMapping;
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 vU; void main(){vU=uv; gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 vU; ${SKYF} void main(){ float ph=(vU.x-0.5)*6.2831853, th=(vU.y-0.5)*3.14159265; vec3 d=vec3(cos(th)*cos(ph),sin(th),cos(th)*sin(ph)); gl_FragColor=vec4(skyFull(d),1.); }` }));
  renderer.setRenderTarget(rt); renderer.render(q, new THREE.Camera()); renderer.setRenderTarget(null);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(rt.texture).texture;
  // visible dome: alpha 0 marks "sky" for the light-shaft pass
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, blending: THREE.NoBlending, uniforms: { t: { value: rt.texture } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*100.,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform sampler2D t; const vec3 S=vec3(${SUN.x},${SUN.y},${SUN.z}); void main(){ vec3 n=normalize(d); vec2 u=vec2(atan(n.z,n.x)/6.2831853+0.5, asin(n.y)/3.14159265+0.5); vec3 c=textureLod(t,u,0.).rgb; float a=acos(clamp(dot(n,S),-1.,1.)); c+=vec3(34.,20.,8.5)*smoothstep(0.0290,0.0245,a); gl_FragColor=vec4(c,0.); }` }));
  dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  return rt.texture;
}
export function makeWater(skyTex, timeU) {
  const g = new THREE.PlaneGeometry(6000, 3000, 1, 1).rotateX(-Math.PI / 2).translate(0, -1.6, -1584);
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: skyTex }, time: timeU }, vertexShader: 'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec3 w; uniform sampler2D t; uniform float time; ${HAZE_GLSL}${NOISE}
    float H(vec2 p){ return vn(p*0.22+vec2(time*0.22,time*0.12))*1.0+vn(p*mat2(.8,.6,-.6,.8)*0.55-vec2(time*0.35,0.))*0.42+vn(p*1.5+vec2(0.,time*0.8))*0.15; }
    void main(){ vec3 V=w-cameraPosition; float D=length(V); V/=D;
      float e=0.12+D*0.004; float h=H(w.xz); vec2 g=vec2(H(w.xz+vec2(e,0.))-h,H(w.xz+vec2(0.,e))-h)/e;
      float amp=0.34*exp(-D*0.0016)+0.05; vec3 N=normalize(vec3(-g.x*amp,1.,-g.y*amp));
      vec3 R=reflect(V,N); R.y=abs(R.y)+0.01; R=normalize(R);
      vec2 u=vec2(atan(R.z,R.x)/6.2831853+0.5, asin(R.y)/3.14159265+0.5);
      vec3 sky=textureLod(t,u,3.5).rgb; float F=0.03+0.97*pow(1.-max(dot(-V,N),0.),5.); F=clamp(F,0.,.92);
      vec3 deep=vec3(0.020,0.050,0.075); vec3 c=mix(deep,sky,F);
      float s=max(dot(R,SUNDIR),0.); c+=vec3(1.0,0.55,0.22)*(pow(s,420.)*16.+pow(s,60.)*0.9)*(0.35+F);
      float f=1.-exp(-max(D-20.,0.)*0.00115); c=mix(c,hazeColor(V),f*0.9); gl_FragColor=vec4(c,1.); }` });
  return new THREE.Mesh(g, m);
}
