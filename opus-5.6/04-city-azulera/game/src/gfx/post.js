// Scene -> HDR target (MSAA) -> small bloom chain -> ambient occlusion + grade + filmic curve.
import * as THREE from 'three';
import { SUN } from './env.js';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
export class Post {
  constructor(renderer, q) {
    this.r = renderer; this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = q;
    const t = { type: THREE.HalfFloatType, depthBuffer: false }; this.lv = [0, 1, 2, 3, 4].map(() => new THREE.WebGLRenderTarget(4, 4, t)); this.up = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, t)); this.ao = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); this.ao2 = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.main = null; const tx = () => ({ value: null }), v2 = () => ({ value: new THREE.Vector2() });
    this.mDown = mk('uniform sampler2D t; uniform vec2 p; uniform float th; void main(){ vec3 c=(texture2D(t,vUv+p*vec2(-1.,-1.)).rgb+texture2D(t,vUv+p*vec2(1.,-1.)).rgb+texture2D(t,vUv+p*vec2(-1.,1.)).rgb+texture2D(t,vUv+p).rgb)*.25; c=min(c,vec3(12.)); if(th>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th,th*2.6,l); } gl_FragColor=vec4(c,1.); }', { t: tx(), p: v2(), th: { value: 0 } });
    this.mUp = mk('uniform sampler2D t,b; uniform vec2 p; void main(){ vec3 c=texture2D(t,vUv).rgb*4.; c+=(texture2D(t,vUv+vec2(p.x,0.)).rgb+texture2D(t,vUv-vec2(p.x,0.)).rgb+texture2D(t,vUv+vec2(0.,p.y)).rgb+texture2D(t,vUv-vec2(0.,p.y)).rgb)*2.; c+=texture2D(t,vUv+p).rgb+texture2D(t,vUv-p).rgb+texture2D(t,vUv+vec2(p.x,-p.y)).rgb+texture2D(t,vUv+vec2(-p.x,p.y)).rgb; gl_FragColor=vec4(c/16.+texture2D(b,vUv).rgb,1.); }', { t: tx(), b: tx(), p: v2() });
    this.mAO = mk(`uniform sampler2D d; uniform vec2 px; uniform vec4 pr; uniform float nr, fr; // half-size, 8 taps
      float Z(vec2 u){ float z=texture2D(d,u).r*2.-1.; return 2.*nr*fr/(fr+nr-z*(fr-nr)); }
      vec3 P(vec2 u){ float z=Z(u); return vec3((u*2.-1.)*pr.xy*z,-z); }
      void main(){ vec3 p=P(vUv); if(-p.z>120.){ gl_FragColor=vec4(1.); return; } vec3 a=P(vUv+vec2(px.x,0.))-p, a2=p-P(vUv-vec2(px.x,0.)), b=P(vUv+vec2(0.,px.y))-p, b2=p-P(vUv-vec2(0.,px.y)); if(abs(a2.z)<abs(a.z)) a=a2; if(abs(b2.z)<abs(b.z)) b=b2; vec3 n=normalize(cross(a,b));
        float ph=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2831; float R=.85, sr=clamp(R/(-p.z)/pr.y*.5,.004,.14); float o=0.;
        for(int i=0;i<9;i++){ float f=(float(i)+.5)/9.; float an=ph+float(i)*2.39996; vec2 u=vUv+vec2(cos(an)*pr.y/pr.x,sin(an))*sr*sqrt(f); vec3 v=P(u)-p; float l2=dot(v,v); o+=max(0.,dot(v,n)-.018-.0035*-p.z)/(l2+.06)*smoothstep(R*R*2.2,0.,l2); }
        float k=clamp(1.-o*.20,.0,1.); gl_FragColor=vec4(vec3(mix(k,1.,smoothstep(70.,120.,-p.z))),1.); }`, { d: tx(), px: v2(), pr: { value: new THREE.Vector4() }, nr: { value: 1 }, fr: { value: 1 } });
    this.mBl = mk(`uniform sampler2D t,d; uniform vec2 px; uniform float nr,fr; float Z(vec2 u){ float z=texture2D(d,u).r*2.-1.; return 2.*nr*fr/(fr+nr-z*(fr-nr)); }
      void main(){ float z=Z(vUv), s=0., w=0.; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec2 u=vUv+(vec2(x,y)+.5)*px; float k=1./(.02+abs(Z(u)-z)/z*18.); s+=texture2D(t,u).r*k; w+=k; } gl_FragColor=vec4(vec3(s/w),1.); }`, { t: tx(), d: tx(), px: v2(), nr: { value: 1 }, fr: { value: 1 } });
    this.mOut = mk(`uniform sampler2D t,b,o; uniform float uB,uAO,uFade,uAsp; uniform vec3 sun; uniform vec2 res;
      vec3 filmic(vec3 x){ // Hable-style shoulder with a gentle toe
        x*=1.02; mat3 m=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), n=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=m*x; vec3 a=x*(x+.0245786)-.000090537, d=x*(.983729*x+.4329510)+.238081; return clamp(n*(a/d),0.,1.); }
      void main(){ vec3 c=texture2D(t,vUv).rgb; if(uAO>.5){ float a=texture2D(o,vUv).r; float l=dot(c,vec3(.3,.6,.1)); c*=mix(a,1.,smoothstep(.55,2.2,l)*.7); }
        c+=texture2D(b,vUv).rgb*uB; if(sun.z>0.){ vec2 q=(vUv-sun.xy)*vec2(uAsp,1.); c+=vec3(1.,.56,.24)*.085*exp(-dot(q,q)*2.4)*sun.z; }
        c*=1.12; c=filmic(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.10); c=mix(c,c*vec3(1.03,1.,.95)+vec3(.0,.002,.010)*(1.-l),.8);
        vec2 v=vUv-.5; c*=1.-dot(v,v)*.42; c=pow(c,vec3(1./2.2)); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); c+=(n-.5)/255.; gl_FragColor=vec4(c*uFade,1.); }`, { t: tx(), b: tx(), o: tx(), uB: { value: 0.16 }, uAO: { value: 1 }, uFade: { value: 1 }, uAsp: { value: 1 }, sun: { value: new THREE.Vector3() }, res: v2() });
  }
  size(w, h) {
    if (this.main && this.w === w && this.h === h && this.ms === this.q.msaa) return; this.w = w; this.h = h; this.ms = this.q.msaa; this.main?.depthTexture?.dispose(); this.main?.dispose();
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.q.msaa }); this.main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    let a = w, b = h; for (let i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.lv[i].setSize(a, b); if (i < 4) this.up[i].setSize(a, b); } this.ao.setSize(w >> 1, h >> 1); this.ao2.setSize(w >> 1, h >> 1);
  }
  pass(m, rt) { this.quad.material = m; this.r.setRenderTarget(rt); this.r.render(this.sc, this.cam); }
  render(scene, cam) {
    const r = this.r; r.setRenderTarget(this.main); r.render(scene, cam); this.info = { calls: r.info.render.calls, tris: r.info.render.triangles }; const sh = r.shadowMap.enabled; r.shadowMap.enabled = false;
    if (this.q.ao) { const t = Math.tan((cam.fov * Math.PI) / 360); for (const m of [this.mAO, this.mBl]) { m.uniforms.d.value = this.main.depthTexture; m.uniforms.nr.value = cam.near; m.uniforms.fr.value = cam.far; m.uniforms.px.value.set(2 / this.w, 2 / this.h); } this.mAO.uniforms.pr.value.set(t * cam.aspect, t, 0, 0); this.pass(this.mAO, this.ao); this.mBl.uniforms.t.value = this.ao.texture; this.pass(this.mBl, this.ao2); }
    let src = this.main; const D = this.mDown.uniforms, U = this.mUp.uniforms; for (let i = 0; i < 5; i++) { D.t.value = src.texture; D.p.value.set(0.5 / (src.width), 0.5 / (src.height)).multiplyScalar(i ? 1 : 1); D.th.value = i ? 0 : 1.15; this.pass(this.mDown, this.lv[i]); src = this.lv[i]; }
    for (let i = 3; i >= 0; i--) { U.t.value = src.texture; U.b.value = this.lv[i].texture; U.p.value.set(1 / src.width, 1 / src.height); this.pass(this.mUp, this.up[i]); src = this.up[i]; }
    const O = this.mOut.uniforms; O.t.value = this.main.texture; O.b.value = src.texture; O.o.value = this.ao2.texture; O.uAO.value = this.q.ao ? 1 : 0; O.uAsp.value = cam.aspect; const s = SUN.clone().multiplyScalar(1000).add(cam.position).project(cam); const f = SUN.dot(cam.getWorldDirection(new THREE.Vector3())); O.sun.value.set(s.x * .5 + .5, s.y * .5 + .5, f > 0 ? f : 0);
    this.pass(this.mOut, null); r.shadowMap.enabled = sh;
  }
}
