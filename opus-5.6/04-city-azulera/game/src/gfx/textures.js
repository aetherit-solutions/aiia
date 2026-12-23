// Every surface texture is drawn by the GPU at start-up from the functions below: no image files.
import * as THREE from 'three';

export const L = { PLASTER: 0, WORN: 1, TILE_A: 2, TILE_B: 3, TILE_C: 4, STONE: 5, ROOF: 6, WOOD: 7, SMOOTH: 8, ASPHALT: 9, MOSAIC: 10, SLABS: 11, SAND: 12, ROCK: 13, SCRUB: 14, FABRIC: 15, TERRA: 16, COBBLE: 17, PAINT: 18, SLATS: 19 };
export const LAYERS = 20;
// metres covered by one repeat of each layer
export const SIZE = [4, 4, 1.6, 1.6, 1.6, 2.4, 2, 2, 1, 6, 4, 2.4, 5, 7, 5, 1.2, 1.6, 2, 3, 0.9];

const NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
vec2 h22(vec2 p){ return vec2(h21(p), h21(p+71.7)); }
float vn(vec2 p, float per){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  float a=h21(mod(i,per)), b=h21(mod(i+vec2(1,0),per)), c=h21(mod(i+vec2(0,1),per)), d=h21(mod(i+vec2(1,1),per));
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
float fbm(vec2 p, float per){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*vn(p,per); p*=2.; per*=2.; a*=.5; } return s; }
vec3 voro(vec2 p, float per){ vec2 i=floor(p), f=fract(p); float d1=9.,d2=9.; float id=0.; 
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 c=mod(i+g,per); vec2 r=g+h22(c)*.86+.07-f; float d=dot(r,r); if(d<d1){d2=d1;d1=d;id=h21(c+3.3);} else if(d<d2) d2=d; }
  return vec3(sqrt(d1),sqrt(d2),id); }
float ss(float a,float b,float x){ return smoothstep(a,b,x); }
float line(float d,float w){ return 1.-ss(w,w+.012,abs(d)); }
float fill(float d){ return 1.-ss(-.006,.006,d); }
`;
const MATS = /* glsl */`
// p in 0..1, returns rgb (display-referred), rough, height
void surf(int L, vec2 p, out vec3 c, out float r, out float h){
  c=vec3(.9); r=.9; h=.5;
  if(L==0||L==1){ // plaster, worn plaster
    float a=fbm(p*6.,6.), b=fbm(p*28.+3.,28.), t=fbm(p*vec2(5.,3.)+9.,5.);
    float trowel=fbm(vec2(p.x*9.+fbm(p*4.,4.)*2.,p.y*18.),9.);
    h=.5+.28*(b-.5)+.3*(trowel-.5);
    c=vec3(.955+.10*(a-.5)+.035*(b-.5)); c*=mix(vec3(1.),vec3(.99,.965,.93),ss(.45,.75,t)); r=.93;
    if(L==1){ float w=ss(.52,.66,fbm(p*5.+20.,5.)); float edge=ss(.50,.53,fbm(p*5.+20.,5.))-ss(.53,.60,fbm(p*5.+20.,5.));
      c*=mix(1.,.90,w); c=mix(c,c*vec3(.95,.90,.84),w*.7); h-=.10*w; 
      vec3 v=voro(p*4.+fbm(p*10.,10.)*.8,4.); float cr=1.-ss(.0,.016,v.y-v.x); cr*=ss(.5,.62,vn(p*3.+4.,3.)); c*=1.-.38*cr; h-=.35*cr; c*=1.-.05*edge; }
  } else if(L>=2&&L<=4){ // glazed tiles, 8 x 8
    float n=8.; vec2 q=p*n, id=floor(q), f=fract(q)-.5; float rnd=h21(id+float(L)*17.);
    vec3 cream=vec3(.93,.91,.85)*(1.-.07*rnd), cob=mix(vec3(.09,.20,.52),vec3(.12,.29,.62),rnd), pale=vec3(.45,.60,.80), och=vec3(.80,.55,.20);
    vec2 a=abs(f); c=cream; float wob=(fbm(p*40.,40.)-.5)*.02;
    if(L==2){ // eight-petal star, quarter rounds in the corners
      float ang=atan(f.y,f.x), R=length(f); float petal=R-.33*(.55+.45*abs(cos(ang*4.)))-wob; 
      c=mix(c,cob,fill(petal)); c=mix(c,cream,fill(R-.115)); c=mix(c,och,fill(R-.07));
      float cor=length(a-.5); c=mix(c,cob,fill(cor-.205-wob)); c=mix(c,cream,fill(cor-.15)); c=mix(c,pale,fill(cor-.105)); c=mix(c,cob,line(cor-.25,.008));
    } else if(L==3){ // woven diamonds
      float d=a.x+a.y; c=mix(c,cob,line(d-.5,.055)); c=mix(c,pale,fill(d-.29-wob)); c=mix(c,cob,line(d-.29,.02)); c=mix(c,cream,fill(max(a.x,a.y)-.105)); c=mix(c,cob,fill(length(f)-.06));
      float k=max(abs(f.x-f.y),abs(f.x+f.y)); c=mix(c,cob,fill(length(a-.5)-.10)); c=mix(c,och,fill(length(a-.5)-.05)); 
    } else { // swallow-tail waves
      float s=mod(id.x+id.y,2.); vec2 g=s<.5?f:vec2(-f.x,f.y); float w=g.y-.22*sin(g.x*6.2831); 
      c=mix(c,cob,fill(abs(w)-.13-wob)); c=mix(c,pale,line(abs(w)-.21,.022)); float dd=length(g-vec2(.25,-.3)); c=mix(c,cob,fill(dd-.075)); dd=length(g-vec2(-.25,.3)); c=mix(c,cob,fill(dd-.075)); }
    float e=max(a.x,a.y), gr=ss(.478,.492,e); c*=.965+.06*rnd; c=mix(c,vec3(.70,.67,.61),gr); r=mix(.16+.1*rnd,.9,gr); h=.62+.05*rnd-.5*gr+.05*vn(p*24.,24.);
    if(rnd>.975){ float chip=ss(.55,.6,vn(p*48.,48.)); c=mix(c,vec3(.70,.58,.48),chip*.7); }
  } else if(L==5){ // limestone blocks
    vec2 q=p*vec2(2.,4.); q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(mod(q,vec2(2.,4.))), f=fract(q); vec2 d=min(f,1.-f)/vec2(2.,4.); float e=min(d.x,d.y)+.004*(fbm(p*30.,30.)-.5);
    float j=1.-ss(.004,.011,e), rnd=h21(id+5.), g=fbm(p*18.,18.), g2=fbm(p*64.,64.);
    c=vec3(.87,.82,.73)*(.88+.16*rnd)*(.86+.28*g); c*=1.-.18*ss(.62,.8,g2); c=mix(c,vec3(.55,.50,.43),j); h=.5+.25*(g-.5)+.2*(g2-.5)+.12*rnd-.45*j; r=.88;
  } else if(L==6){ // barrel roof tiles: u across, v up the slope
    vec2 q=p*vec2(9.,6.); float row=floor(q.y); float x=fract(q.x); float cap=abs(x-.5)*2.; float prof=x<.5? sqrt(max(0.,1.-pow(abs(x*4.-1.),2.))) : -.8*sqrt(max(0.,1.-pow(abs(x*4.-3.),2.)));
    float y=fract(q.y); vec2 id=vec2(floor(q.x*2.),row); float rnd=h21(mod(id,vec2(18.,6.))+2.);
    h=.5+.30*prof+.16*(1.-y); vec3 a=mix(vec3(.74,.40,.25),vec3(.87,.56,.37),rnd); a=mix(a,vec3(.55,.33,.24),ss(.8,1.,rnd)); 
    float g=fbm(p*22.,22.); c=a*(.80+.4*g); c=mix(c,vec3(.62,.58,.46),.4*ss(.62,.78,fbm(p*9.+4.,9.))); c*=.62+.38*ss(-.9,.35,prof); c*=1.-.42*ss(.88,1.,y); r=.85;
  } else if(L==7){ // planks along u
    float n=8.; float row=floor(p.y*n), y=fract(p.y*n); float rnd=h21(vec2(row,3.)); float g=fbm(vec2(p.x*4.+rnd*8.,p.y*90.),90.), g2=fbm(vec2(p.x*2.+rnd*5.,p.y*24.),24.);
    float j=1.-ss(.0,.07,min(y,1.-y)); float butt=1.-ss(.0,.004,abs(fract(p.x+rnd)-.5)); j=max(j,butt); c=vec3(.93)*(.72+.22*rnd+.34*(g-.5)+.3*(g2-.5)); c=mix(c,vec3(.28),j*.8); h=.6+.2*(g-.5)-.5*j; r=.72;
  } else if(L==8){ float g=fbm(p*12.,12.); c=vec3(.97+.05*(g-.5)); r=.42+.16*(g-.5); h=.5+.02*g;
  } else if(L==9){ // asphalt
    float big=fbm(p*4.,4.), g=h21(floor(p*512.)), g2=vn(p*230.,230.), g3=vn(p*120.+7.,120.); 
    float stone=ss(.62,.9,g2*.6+g*.4); c=vec3(.42,.405,.395)*(.86+.3*big); c+=vec3(.13,.12,.11)*stone*(.4+.6*g3); c*=.93+.14*g;
    vec2 w=vec2(fbm(p*7.,7.),fbm(p*7.+11.,7.))-.5; vec3 v=voro(p*3.+w*1.1,3.); float cr=(1.-ss(.0,.013,v.y-v.x))*ss(.60,.72,vn(p*4.+2.,4.));
    vec3 v2=voro(p*14.+w*1.5,14.); float al=(1.-ss(.0,.05,v2.y-v2.x))*ss(.80,.86,vn(p*3.+9.,3.)); cr=max(cr,al*.7);
    float seal=(1.-ss(.012,.026,v.y-v.x))*ss(.72,.8,vn(p*4.+2.,4.)); c*=1.-.45*cr; c=mix(c,vec3(.17,.165,.165),seal*.55*(1.-cr)); h=.5+.13*(g2-.5)+.06*(g-.5)-.45*cr; r=.86-.12*seal-.08*big;
  } else if(L==10){ // promenade: small stones laid in fans of cobalt and cream
    vec2 q=p*vec2(4.,4.); float best=9.; float band=0.; float k=0.; 
    for(int j=2;j>=-1;j--){ float ry=floor(q.y*2.)+float(j); float off=mod(ry,2.)*.5; vec2 cc=vec2(floor(q.x-off)+.5+off, ry*.5); float d=length((q-cc)*vec2(1.,1.)); if(d<.5 && float(j)<=k+9. && best>8.){ best=d; } }
    float rr=best*10.; band=step(.5,fract(rr*.4+.05)); float ring=abs(fract(rr)-.5);
    vec2 s=p*56.; vec3 v=voro(s,56.); float gap=1.-ss(.04,.16,v.y-v.x); float bl=ss(.29,.31,best)-ss(.43,.45,best);
    vec3 cream=vec3(.86,.80,.70)*(.84+.24*v.z), blue=vec3(.24,.33,.50)*(.8+.4*v.z); c=mix(cream,blue,bl*.88); c=mix(c,vec3(.5,.46,.40),gap*.75); h=.6-.4*gap+.12*v.z; r=mix(.62,.95,gap);
  } else if(L==11){ // pavement slabs
    vec2 q=p*vec2(4.,4.); q.x+=.5*mod(floor(q.y),2.); vec2 id=mod(floor(q),4.), f=fract(q); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float j=1.-ss(.012,.03,e); float rnd=h21(id+9.), g=fbm(p*20.,20.), sp=vn(p*200.,200.);
    c=mix(vec3(.80,.72,.62),vec3(.72,.62,.54),rnd)*(.86+.24*g)*(.95+.1*sp); c*=1.-.2*ss(.6,.75,fbm(p*5.+3.,5.)); c=mix(c,vec3(.42,.37,.32),j); h=.55+.05*rnd+.1*(g-.5)+.08*(sp-.5)-.4*j; r=.82;
  } else if(L==12){ // sand
    float a=fbm(p*5.,5.), g=h21(floor(p*512.)), rp=sin((p.y*14.+fbm(p*4.,4.)*2.2)*6.2831)*.5+.5; float dents=voro(p*13.+fbm(p*9.,9.),13.).x; 
    c=vec3(.90,.785,.60)*(.90+.18*a)*(.94+.11*g); c*=.95+.07*rp; c=mix(c,c*.86,ss(.45,.12,dents)); h=.5+.22*rp*ss(.35,.6,a)+.35*ss(.08,.5,dents)+.05*g; r=.96;
  } else if(L==13){ // rock
    vec2 w=vec2(fbm(p*5.,5.),fbm(p*5.+7.,5.)); vec3 v=voro(p*5.+w*1.8,5.); float g=fbm(p*vec2(6.,22.)+w,6.), g2=fbm(p*40.,40.); c=mix(vec3(.62,.50,.40),vec3(.78,.68,.55),g)*(.8+.4*g2); c*=.7+.3*ss(.0,.12,v.y-v.x); h=.3+.5*g+.2*g2-.25*(1.-ss(0.,.12,v.y-v.x)); r=.94;
  } else if(L==14){ // dry grass and scrub
    float a=fbm(p*6.,6.), b=fbm(p*vec2(90.,40.),40.), d=fbm(p*16.+4.,16.); vec3 gr=mix(vec3(.46,.47,.24),vec3(.68,.60,.34),a); gr=mix(gr,vec3(.33,.38,.19),ss(.5,.68,d)); c=gr*(.62+.72*b); c=mix(c,vec3(.72,.58,.42)*(.8+.4*b),ss(.60,.72,fbm(p*4.+8.,4.))); h=.3+.7*b; r=.97;
  } else if(L==15){ // striped canvas: red channel keeps tint, stripes to cream (mask handled in the material)
    float w=.93+.07*sin(p.x*900.)*sin(p.y*900.); c=vec3(w)*mix(1.,.97,fbm(p*8.,8.)); h=.5+.05*w; r=.95; 
  } else if(L==16){ // terracotta floor
    vec2 q=p*5.; vec2 id=floor(q), f=fract(q); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float j=1.-ss(.015,.04,e), rnd=h21(id+1.), g=fbm(p*24.,24.); c=mix(vec3(.76,.46,.32),vec3(.86,.60,.44),rnd)*(.84+.3*g); c=mix(c,vec3(.72,.66,.58),j); h=.6-.4*j+.1*g; r=.82;
  } else if(L==17){ // cobbles
    vec2 q=p*vec2(14.,14.); q.x+=.5*mod(floor(q.y),2.); q+=(vec2(fbm(p*12.,12.),fbm(p*12.+5.,12.))-.5)*.5; vec2 id=mod(floor(q),14.), f=fract(q)-.5; float d=max(abs(f.x),abs(f.y))*.6+length(f)*.4; float rnd=h21(id+4.), g=fbm(p*40.,40.);
    float dome=1.-ss(.18,.5,d); float j=ss(.40,.49,d); c=mix(vec3(.55,.49,.44),vec3(.70,.63,.55),rnd)*(.8+.4*g); c=mix(c,vec3(.36,.32,.28),j); h=.2+.6*dome; r=mix(.70,.95,j);
  } else if(L==18){ // road paint: worn (alpha-tested through roughness > 0.99)
    float w=fbm(p*vec2(18.,18.),18.), g=vn(p*170.,170.); c=vec3(.90,.88,.82)*(.86+.2*w); r=.7; h=.5+.2*g; if(w*.72+g*.28<.375) r=1.;
  } else if(L==19){ // shutter slats
    float n=16.; float y=fract(p.y*n); h=1.-y; c=vec3(.95)*(.55+.45*ss(.0,.35,y))*(.96+.06*vn(p*vec2(4.,60.),60.)); r=.62;
  }
}`;

export function makeSurfaces(renderer, size = 512) {
  const opt = { depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, colorSpace: THREE.NoColorSpace };
  const alb = new THREE.WebGLArrayRenderTarget(size, size, LAYERS, opt);
  const nor = new THREE.WebGLArrayRenderTarget(size, size, LAYERS, opt);
  const tmp = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  alb.texture.anisotropy = aniso; nor.texture.anisotropy = Math.min(4, aniso);
  const vs = 'out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const mk = (fs, u) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'in vec3 position; in vec2 uv;\n' + vs, fragmentShader: 'precision highp float; precision highp int; in vec2 vUv; out vec4 o;\n' + fs, uniforms: u, depthTest: false, depthWrite: false });
  const gen = mk(NOISE + MATS + 'uniform int uL; uniform int uM; void main(){ vec3 c; float r,h; surf(uL, vUv, c, r, h); o = uM==0 ? vec4(clamp(c,0.,1.), r) : vec4(h,h,h,1.); }', { uL: { value: 0 }, uM: { value: 0 } });
  const nrm = mk(`uniform sampler2D tH; uniform float uS; void main(){ vec2 e=1./vec2(textureSize(tH,0)); float a=texture(tH,vUv).r;
    float dx=texture(tH,vUv+vec2(e.x,0.)).r-texture(tH,vUv-vec2(e.x,0.)).r, dy=texture(tH,vUv+vec2(0.,e.y)).r-texture(tH,vUv-vec2(0.,e.y)).r;
    float av=0.; for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++) av+=texture(tH,vUv+vec2(x,y)*e*3.).r; av/=25.; float ao=clamp(1.-(av-a)*1.6,.35,1.);
    vec3 n=normalize(vec3(-dx*uS,-dy*uS,1.)); o=vec4(n.xy*.5+.5,ao,a); }`, { tH: { value: tmp.texture }, uS: { value: 1 } });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gen); quad.frustumCulled = false;
  const sc = new THREE.Scene(); sc.add(quad); const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // bump strength in texels, tuned per layer
  const str = [1.6, 1.8, 1.6, 1.6, 1.6, 2.6, 5, 2.2, .3, 1.5, 2.2, 2.0, 1.8, 4.5, 2.2, .5, 2.0, 3.2, .8, 2.6];
  const oldRT = renderer.getRenderTarget(), oldShadow = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
  for (let i = 0; i < LAYERS; i++) {
    const last = i === LAYERS - 1;
    alb.texture.generateMipmaps = nor.texture.generateMipmaps = i === 0 || last;
    gen.uniforms.uL.value = i;
    quad.material = gen; gen.uniforms.uM.value = 0; renderer.setRenderTarget(alb, i); renderer.render(sc, cam);
    gen.uniforms.uM.value = 1; renderer.setRenderTarget(tmp); renderer.render(sc, cam);
    quad.material = nrm; nrm.uniforms.uS.value = str[i] * (size / 512); renderer.setRenderTarget(nor, i); renderer.render(sc, cam);
  }
  renderer.setRenderTarget(oldRT); renderer.shadowMap.enabled = oldShadow;
  tmp.dispose(); gen.dispose(); nrm.dispose();
  return { alb: alb.texture, nor: nor.texture };
}
