// Shared GLSL
export const COMMON=/*glsl*/`
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow; precision highp samplerCube;
#define PI 3.14159265
#define NL 6
#define NB 10
uniform vec3 uCam; uniform float uTime;
uniform vec3 uSunDir, uSunCol;
uniform vec3 uFogCol, uFogSun; uniform vec4 uFog; // density, height falloff, base height, max
uniform sampler2DShadow uShS, uShD; uniform mat4 uShSM, uShDM; uniform vec2 uShPx;
uniform vec4 uLP[NL]; uniform vec3 uLC[NL];
uniform samplerCube uEnv; uniform float uEnvK;
uniform sampler2D uNoise;
float sat(float x){return clamp(x,0.,1.);} vec3 sat(vec3 x){return clamp(x,0.,1.);}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float shPcf(sampler2DShadow s,vec3 p,float px){
  if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))return 1.;
  float r=0.;
#if SHQ>1
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)r+=texture(s,vec3(p.xy+vec2(x,y)*px*1.15,p.z)); return r/9.;
#else
  r+=texture(s,vec3(p.xy+vec2(-.6,-.6)*px,p.z));r+=texture(s,vec3(p.xy+vec2(.6,-.6)*px,p.z));r+=texture(s,vec3(p.xy+vec2(-.6,.6)*px,p.z));r+=texture(s,vec3(p.xy+vec2(.6,.6)*px,p.z)); return r*.25;
#endif
}
float sunShadow(vec3 w,vec3 n){
  vec3 q=w+n*.05+uSunDir*.03; float a=shPcf(uShS,(uShSM*vec4(q,1.)).xyz,uShPx.x);
  if(a>0.)a*=shPcf(uShD,(uShDM*vec4(q+uSunDir*.05,1.)).xyz,uShPx.y); return a;
}
vec3 envBRDF(vec3 f0,float r,float nv){vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04);vec4 q=r*c0+c1;float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 AB=vec2(-1.04,1.04)*a+q.zw;return f0*AB.x+AB.y;}
float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=r*r,a2=a*a,nh=sat(dot(n,h)),d=nh*nh*(a2-1.)+1.;float lh=sat(dot(l,h));return a2/(PI*d*d*max(.1,lh*lh)*(r*4.+2.));}
vec3 ptLights(vec3 w,vec3 n,vec3 v,vec3 alb,vec3 f0,float r){
  vec3 o=vec3(0.);for(int i=0;i<NL;i++){if(uLP[i].w<=0.)continue;vec3 d=uLP[i].xyz-w;float q=dot(d,d),R=uLP[i].w;if(q>R*R)continue;float k=sat(1.-q/(R*R));k*=k;vec3 l=d*inversesqrt(q+1e-4);float nl=sat(dot(n,l)*.9+.1);o+=uLC[i]*k/(q+.35)*nl*(alb+f0*min(ggx(n,v,l,max(r,.18))*PI,12.));}return o;}
vec3 fog(vec3 c,vec3 w){vec3 d=w-uCam;float L=length(d);vec3 r=d/max(L,1e-3);
  float h0=max(uCam.y-uFog.z,0.),h1=max(w.y-uFog.z,0.);float dh=h1-h0;float k=uFog.y;float a=abs(dh*k)<1e-3?exp(-h0*k):(exp(-h0*k)-exp(-h1*k))/(dh*k);
  float f=min(1.-exp(-uFog.x*L*a),uFog.w);float s=pow(sat(dot(r,uSunDir)),6.);return mix(c,uFogCol+uFogSun*s,f);}
float hash12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
`;
export const WORLD_VS=/*glsl*/`
in vec3 position; in vec3 normal; in vec2 uv; in vec4 col; in vec4 par;
#ifdef VL
in vec3 lm;
#else
in vec2 lm;
#endif
uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform float uTime; uniform mat3 uNM;
out vec3 vW,vN; out vec2 vUV; out vec3 vL; out vec3 vT; flat out int vLay; out vec4 vP;
void main(){
  vec4 w=modelMatrix*vec4(position,1.); vN=uNM*normal;
#ifdef DS
  float k=par.z; w.xyz+=vec3(sin(uTime*1.7+w.x*.9+w.z*.7),sin(uTime*2.3+w.x*1.3)*.4,cos(uTime*1.4+w.z*1.1+w.x*.5))*.045*k+vec3(sin(uTime*5.+w.x*7.+w.y*5.),0.,cos(uTime*4.4+w.z*7.))*.010*k;
#endif
  vW=w.xyz; vUV=uv/512.; vT=pow(col.rgb,vec3(2.2)); vLay=int(col.a*255.+.5); vP=par;
#ifdef VL
  vL=lm;
#else
  vL=vec3(lm,0.);
#endif
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
export const WORLD_FS=/*glsl*/`
in vec3 vW,vN; in vec2 vUV; in vec3 vL; in vec3 vT; flat in int vLay; in vec4 vP;
uniform sampler2DArray tA,tN; uniform sampler2D tLM; uniform float uRng; uniform vec3 uAmb; uniform vec4 uBl[NB]; uniform float uWetY; uniform float uRough[24];
uniform float uGlow;
layout(location=0) out vec4 o;
void main(){
  vec3 V=normalize(uCam-vW); vec3 Ng=normalize(vN);
#ifdef DS
  if(!gl_FrontFacing)Ng=-Ng;
#endif
  vec3 uvw=vec3(vUV,float(vLay)); vec4 A=texture(tA,uvw); vec4 M=texture(tN,uvw);
  vec3 dp1=dFdx(vW),dp2=dFdy(vW);vec2 du1=dFdx(vUV),du2=dFdy(vUV); vec3 p2=cross(dp2,Ng),p1=cross(Ng,dp1);vec3 T=p2*du1.x+p1*du2.x,B=p2*du1.y+p1*du2.y;float im=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));
  vec2 nx=M.xy*2.-1.; nx=abs(nx.x)+abs(nx.y)<.012?vec2(0.):nx; vec3 N=normalize(Ng+(T*nx.x-B*nx.y)*im*1.15);
  float rough=clamp(M.z,.05,1.); bool metal=vLay==12;
  vec3 alb=A.rgb*vT; 
  // macro variation
  vec2 mp=abs(Ng.y)>.6?vW.xz:vec2(vW.x+vW.z,vW.y); float m1=texture(uNoise,mp*.037).r,m2=texture(uNoise,mp*vec2(.21,.045)+.3).g;
#ifndef DS
  float wall=1.-abs(Ng.y); alb*=mix(.86,1.08,m1); if(vLay!=17&&vLay!=5&&vLay!=15)alb*=1.-.22*wall*smoothstep(.52,.8,m2);
#endif
#ifdef VL
  vec3 irr=pow(vL,vec3(3.2))*uRng+uAmb*(.8+.2*N.y);
#else
  vec3 irr=pow(texture(tLM,vL.xy).rgb,vec3(3.2))*uRng+uAmb*(.8+.2*N.y);
#endif
  // contact shadows from characters
  float occ=1.; for(int i=0;i<NB;i++){if(uBl[i].w<=0.)continue;vec3 d=uBl[i].xyz-vW;float q=dot(d,d);float R=uBl[i].w;float k=sat(dot(N,d*inversesqrt(q+.01))*.6+.4);occ*=1.-.8*k*sat(R*R/(q+R*R*.5)-.22);} irr*=occ;
  float wet=0.; if(uWetY>-50.){wet=(1.-smoothstep(uWetY+.05,uWetY+.55,vW.y+m1*.35-.15));alb*=mix(1.,.45,wet);rough=mix(rough,.22,wet);}
  float nl=sat(dot(N,uSunDir)); float sh=dot(Ng,uSunDir)>-.05?sunShadow(vW,Ng):0.;
#ifdef DS
  nl=nl*.7+.3; float tr=sat(-dot(V,uSunDir))*.6; nl+=tr*.5; sh=sunShadow(vW,uSunDir*.6);
#endif
  vec3 sun=uSunCol*nl*sh; float nv=sat(dot(N,V))+1e-3;
  vec3 f0=metal?alb:vec3(.04); vec3 dif=metal?alb*.12:alb;
  vec3 R=reflect(-V,N); float L=lum(irr); vec3 env=textureLod(uEnv,R,rough*6.5).rgb; float so=sat(L*uEnvK); 
  vec3 spec=env*envBRDF(f0,rough,nv)*so*(1.-.35*rough);
  vec3 c=dif*(irr+sun)+spec+uSunCol*sh*step(0.,dot(Ng,uSunDir))*sat(dot(N,uSunDir))*min(ggx(N,V,uSunDir,max(rough,.12)),20.)*(metal?alb:vec3(.05))*PI*.5;
  c+=ptLights(vW,N,V,dif,f0,rough);
  c+=vT*vP.x*10.*uGlow;
  o=vec4(fog(c,vW),1.);
}`;
// rigid-skinned dynamic objects (foes, weapons, pickups)
export const OBJ_VS=/*glsl*/`
in vec3 position; in vec3 normal; in vec2 uv; in vec4 col; in vec4 par; in float bone;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform mat4 uBones[NBONE]; uniform float uInflate;
out vec3 vW,vN,vO; out vec2 vUV; out vec3 vT; out vec4 vP; flat out int vB;
void main(){ int b=int(bone+.5); mat4 m=modelMatrix*uBones[b]; vec4 w=m*vec4(position+normal*uInflate,1.); vN=mat3(m)*normal; vW=w.xyz; vO=position; vUV=uv; vT=col.rgb*col.rgb; vP=par; vB=b;
  gl_Position=projectionMatrix*viewMatrix*w; }`;
export const OBJ_FS=/*glsl*/`
in vec3 vW,vN,vO; in vec2 vUV; in vec3 vT; in vec4 vP; flat in int vB;
uniform vec3 uAC[6]; uniform sampler2D tDelft; uniform float uSunVis; uniform float uHeat,uCold,uDmg,uFlash,uAsm,uGold,uTintK; uniform vec3 uGlowC; uniform float uOp,uRim,uHi; uniform vec3 uInk;
layout(location=0) out vec4 o;
void main(){
  vec3 N=normalize(vN),V=normalize(uCam-vW); if(!gl_FrontFacing)N=-N;
  vec3 alb=vT; float metal=vP.x,rough=max(vP.y,.06),em=vP.z,pat=vP.w;
  vec3 g3=vO*2.7+float(vB)*.37; float n1=texture(uNoise,g3.xy+g3.z*.31).r; float cr=texture(uNoise,vO.xy*1.6+vO.zz*vec2(.7,1.1)+float(vB)*.21).b;
#ifdef PORC
  vec4 D=texture(tDelft,vUV); 
  if(pat>.01){ float dk=smoothstep(.12,.92,pat<.5?D.r:pat<.85?D.g:D.b); alb=mix(alb,uInk*mix(1.7,.75,dk),dk*.96); alb=mix(alb,uInk*1.4+.005,uRim*(.18+.66*smoothstep(5.,17.,length(uCam-vW)))); }
  float crack=(1.-smoothstep(0.,.10+.16*uDmg,cr))*smoothstep(.02,.25,uDmg); 
  float hot=uHeat; vec3 fire=mix(vec3(1.,.16,.02),vec3(1.,.62,.18),hot);
  float asmL=1.;
  if(uAsm<1.){ float k=texture(uNoise,vO.xy*.9+vO.z).b*.6+hash12(floor(vO.xy*9.)+floor(vO.z*9.)*3.1+float(vB))*.4; if(k>uAsm*1.15)discard; asmL=smoothstep(.0,.18,uAsm*1.15-k); }
#endif
  float nv=sat(dot(N,V))+1e-3; vec3 n2=N*N; ivec3 s=ivec3(N.x<0.?1:0,N.y<0.?3:2,N.z<0.?5:4); vec3 irr=n2.x*uAC[s.x]+n2.y*uAC[s.y]+n2.z*uAC[s.z];
  float sh=uSunVis<0.?sunShadow(vW,N):uSunVis; vec3 sun=uSunCol*sat(dot(N,uSunDir))*sh;
  vec3 f0=mix(vec3(.045),alb,metal),dif=alb*(1.-metal*.92); vec3 R=reflect(-V,N); vec3 env=textureLod(uEnv,R,rough*6.5).rgb; float L=lum(irr);
  vec3 c=dif*(irr+sun)+env*envBRDF(f0,rough,nv)*sat(L*uEnvK*1.2)*(1.-.3*rough)+uSunCol*sh*sat(dot(N,uSunDir))*min(ggx(N,V,uSunDir,max(rough,.1)),30.)*mix(vec3(.05),alb,metal)*PI*.5;
  c+=ptLights(vW,N,V,dif,f0,rough)+vT*em*(8.+uRim*18.*smoothstep(8.,26.,length(uCam-vW)))*uGlowC;
#ifdef PORC
  c=mix(c,c*vec3(.35,.2,.15),crack*.9); c+=fire*crack*(1.2+5.*hot)*(1.-uGold); c=mix(c,vec3(1.,.66,.22)*(.4+L),crack*uGold);
  c+=fire*hot*hot*(pow(1.-nv,1.6)*2.6+.35+1.6*smoothstep(.55,.9,n1))*(.9+.1*sin(uTime*9.+vW.y*6.));
  c=mix(c,vec3(.55,.85,1.)*(.35+L*1.1)*(.7+.6*n1)+env*.25,uCold*.62*smoothstep(.25,.6,n1+uCold*.35));
  c+=vec3(1.,.72,.3)*(1.-asmL)*5.; 
#endif
  { float far=uRim*max(smoothstep(6.,22.,length(uCam-vW)),uHi); c=mix(c,vec3(2.6,.10,.02),uHi*uRim*(1.-uHeat)*(.3+.65*(1.-nv))); c=mix(c,vec3(1.35,.13,.01)*(.42+L*1.05),far*.9*smoothstep(.15,.85,1.-nv)); }
  c+=uFlash*vec3(1.,.93,.85)*(.25+pow(1.-nv,2.)*1.8);
  o=vec4(fog(c,vW),uOp);
}`;
export const DEPTH_FS=`precision highp float; out vec4 o; void main(){o=vec4(1.);}`;
export const SKY_FN=/*glsl*/`
uniform vec3 uSkyC[8]; uniform float uSkyZ[8]; uniform int uSkyN; uniform vec4 uCloud; uniform vec3 uCloudC,uCloudS;
vec3 skyRamp(float z){vec3 c=uSkyC[0];for(int i=1;i<uSkyN;i++){c=mix(c,uSkyC[i],smoothstep(uSkyZ[i-1],uSkyZ[i],z));}return c;}
vec3 skyCol(vec3 d,bool cl){ vec3 c=skyRamp(d.y); float s=sat(dot(d,uSunDir)); c+=uSunCol*(pow(s,350.)*.8+pow(s,40.)*.10+pow(s,6.)*.045);
  if(cl){ if(d.y>.005&&uCloud.x>0.){ vec2 p=d.xz/(d.y+.12)*.09+uTime*uCloud.zw; float a=texture(uNoise,p).a*.55+texture(uNoise,p*2.3+.2).a*.28+texture(uNoise,p*5.1-.3+uTime*uCloud.zw*.7).a*.17; vec2 q=p+uSunDir.xz*.012; float b=texture(uNoise,q).a*.55+texture(uNoise,q*2.3+.2).a*.28+texture(uNoise,q*5.1-.3).a*.17;
      float k=smoothstep(uCloud.x,uCloud.x+uCloud.y,a); float li=sat(.55+(a-b)*5.+.25*(1.-k)); c=mix(c,mix(uCloudS,uCloudC,li)*(1.+pow(s,8.)*1.2),k*smoothstep(.01,.16,d.y)*.92); }
    c+=uSunCol*smoothstep(.99965,.9998,dot(d,uSunDir))*18.; }
  return c; }`;
