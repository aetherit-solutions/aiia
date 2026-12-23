export const NOISE = /* glsl */`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm2(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn2(p);p=p*2.03+17.1;a*=.5;}return s;}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn3(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 swirl(vec3 p,float t){ // cheap divergence-light flow
  return vec3(sin(p.y*1.7+t)+cos(p.z*1.3-t*.7),sin(p.z*1.5+t*.8)+cos(p.x*1.9+t*.4),sin(p.x*1.6-t*.6)+cos(p.y*1.2+t));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
`;
// The only colour rule in the deck: colour = temperature.
export const HEAT = /* glsl */`
vec3 heat(float h){
  vec3 c=mix(vec3(.16,.018,.004),vec3(.95,.13,.015),smoothstep(0.,.28,h));
  c=mix(c,vec3(1.,.38,.05),smoothstep(.26,.5,h));
  c=mix(c,vec3(1.,.68,.29),smoothstep(.48,.78,h));
  c=mix(c,vec3(.92,.96,1.05),smoothstep(.76,1.05,h));
  c=mix(c,vec3(.45,.68,1.35),smoothstep(1.05,1.5,h));
  return c;}
`;
// shared by the bulb particles and the glass shards
export const SHATTER = /* glsl */`
vec3 shatter(vec3 b,float tau){
  float a=atan(b.z,b.x);
  vec2 cell=floor(vec2(a*2.6+floor(b.y*1.7)*.37,b.y*1.7));
  float r1=h21(cell+3.7),r2=h21(cell+91.3),r3=h21(cell+47.1);
  float ca=(cell.x+.5-floor(b.y*1.7)*.37)/2.6; float cy=(cell.y+.5)/1.7;
  float br=smoothstep(-2.6,-1.6,b.y);
  vec3 c=vec3(cos(ca)*1.9,cy,sin(ca)*1.9);
  vec3 q=b-c;
  float w=tau*(1.+4.*r1)*br; q.xy=rot(w*(r2-.5)*2.)*q.xy; q.yz=rot(w*(r3-.5)*2.4)*q.yz;
  vec3 d=normalize(vec3(cos(ca),(r2-.35)*1.3+cy*.12,sin(ca)))*(2.2+6.5*r1*r1+2.*r3);
  return mix(b,c+q+d*tau*br+vec3(0,-1.9*tau*tau,0)*br,step(.0001,tau));
}
`;
export const SIM_V = /* glsl */`
in vec3 position; out vec2 vUv; void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
export const SIM_F = /* glsl */`
precision highp float; precision highp sampler2D;
layout(location=0) out vec4 oP; layout(location=1) out vec4 oV;
in vec2 vUv;
uniform sampler2D tP,tV,tT,tS;
uniform float uDt,uTime,uT,uK,uTurb,uStag,uKick,uA,uB,uSnap,uWind; uniform int uMode; uniform vec3 uPtr,uKickPos;
${NOISE}${SHATTER}
const float PI=3.14159265;
float tele,dh;
vec3 anim(vec4 b,vec4 s){
  vec3 p=b.xyz; float t=uTime; tele=0.;dh=0.;
  if(uMode==1){p.xz=rot(t*.08*uA)*p.xz;}
  else if(uMode==2){ // ember core
    float r=length(p);vec3 n=p/max(r,.001);
    if(r<6.){float k=fbm3(n*2.6+vec3(0,t*.12,t*.07));p=n*r*(.86+.34*k+.02*sin(t*1.1));p.xz=rot(t*.07)*p.xz;
      if(s.w>.965){float u=fract(s.x+t*.1*(.5+s.y));p*=1.+u*u*2.2;tele=step(u,.02);}}
    else p.xz=rot(t*.012)*p.xz;}
  else if(uMode==3){ // geometric-series spiral: radius falls linearly with time, laps speed up
    if(length(p)>5.){p.xz=rot(t*.01)*p.xz;return p;}
    float u=fract(b.x+t*.03);tele=step(u,.012);float tau=u*.985;
    float lap=log(1.-tau)/log(.75);float r=10.5*(1.-tau);float a=lap*2.*PI;
    dh=pow(tau,2.2)*1.05;float w=(.1+.9*(1.-tau));p=vec3(cos(a)*(r+b.y*w),-9.*pow(tau,1.6)+b.z*w,sin(a)*(r+b.y*w));}
  else if(uMode==4){if(length(p)<8.){p=shatter(p,uB);if(s.w>.8)p+=vec3(sin(s.x*40.),cos(s.y*33.),sin(s.z*50.))*uB*s.w*(.6+3.*s.x);}p.xz=rot(t*.05)*p.xz;}
  else if(uMode==5){ // tunnel / aisle flow toward camera
    float L=90.;float z=mod(b.z+t*uA+70.,L);tele=step(z,uA*uDt*2.+.02);p.z=z-70.;}
  else if(uMode==6){ // orbits: x radius y inclination z phase
    if(b.w<0.){p=vec3(b.x,b.y,b.z);return p;}
    float a=b.z+t*uA*1.6/pow(b.x,1.5)*4.;p=vec3(cos(a)*b.x,0.,sin(a)*b.x);
    p.yz=rot(b.y)*p.yz;p.xz=rot(floor(s.x*24.)*PI/12.+s.y*.05)*p.xz;}
  else if(uMode==7){p.xz=rot(t*.32+p.y*.0)*p.xz;}
  else if(uMode==8){ // obedient swarm
    float a=t*(.7+s.x*1.8)+s.y*6.28;p.xz=rot(a)*p.xz;p.xy=rot(a*.31)*p.xy;p=p*(.8+.35*sin(t*.9+s.z*6.))+uPtr;}
  else if(uMode==9){ // brakes: some of the stream is knocked out at each gate
    float x=fract(b.x+t*.045*(.75+.5*s.x));tele=step(x,.006);x=x*34.-17.;
    float drop=0.;vec2 yz=b.yz;
    for(int i=0;i<5;i++){float g=-9.+4.5*float(i);float d=x-g;
      float sq=exp(-d*d*1.6)*.55;yz*=1.-sq;
      if(d>0.){yz*=.93; if(drop==0.&&h21(vec2(s.y*77.,float(i)*3.1))<.17)drop=d;}}
    p=vec3(x,yz.x+.35*sin(x*.6+t*.4)*.6,yz.y);
    if(drop>0.){dh=-drop*.27;float q=min(drop,4.5);p.x-=drop-q*(1.-q*.09);p.y-=q*q*.42*(.5+s.w);p.z+=q*(s.x-.5)*1.6;}}
  else if(uMode==10){ // earth, a share of it leaves
    float R=length(p);
    if(R<5.2){float a=uT*.05+uA;p.xz=rot(a)*p.xz;
      if(s.x<uB*.34){float r=5.9+2.6*floor(s.y*4.)/4.+s.z*.12;float a2=s.w*6.283+t*.5/r;vec3 o=vec3(cos(a2)*r,0.,sin(a2)*r);o.xy=rot(.42)*o.xy;o.yz=rot(-.15)*o.yz;p=o;}}}
  else if(uMode==11){float r=length(p.xz);p.xz=rot(t*3./pow(r+1.,1.3))*p.xz;}
  else if(uMode==12){ // nested machines: every inner cube spins faster
    float m=max(abs(p.x),max(abs(p.y),abs(p.z)));float l=round(log(m/4.4)/log(.77));
    float a=l*.17+t*.05*pow(1.24,l);p.xz=rot(a)*p.xz;p.xy=rot(a*.6)*p.xy;}
  else if(uMode==13){if(s.w>.55){float u=fract(s.x+t*.05*(.4+s.y));tele=step(u,.01);p.y=u*uA;}}
  else if(uMode==14){float d=length(p.xz);p.y+=uB*sin(d*1.25-t*.9)*exp(-d*.045)+.12*sin(p.x*.6+t*.3);}
  else if(uMode==15){if(s.w>.6){float u=fract(s.x+t*.09*(.4+s.y));tele=step(u,.012);p.y+=u*9.;p.xz+=vec2(sin(u*7.+s.y*9.),cos(u*6.+s.z*9.))*u;}}
  else if(uMode==16){ // the eye looks at you
    vec3 d=normalize(vec3(uPtr.xy,11.));float r=length(p.xy);
    float pu=1.05+.16*sin(t*.7)+.1*sin(t*2.3);if(r<4.4)p.xy*=mix(pu,1.,smoothstep(1.3,4.2,r));
    p.x+=sin(t*3.+r*3.+s.x*6.)*.015;
    if(r<4.6){p.xz=rot(-d.x*.75)*p.xz;p.yz=rot(-d.y*.75)*p.yz;p.xy+=d.xy*1.3;}
    float bl=smoothstep(.965,1.,sin(t*.62)*.5+.5);if(r<5.3||abs(p.y)<3.4)p.y*=1.-bl*.96;}
  return p;}
void main(){
  vec4 P=texture(tP,vUv),V=texture(tV,vUv),T=texture(tT,vUv),S=texture(tS,vUv);
  vec3 p=P.xyz,v=V.xyz;
  vec3 g=anim(T,S);
  float go=smoothstep(S.y*uStag,S.y*uStag+.55,uT);
  float settle=smoothstep(.6,2.6,uT-S.y*uStag);
  float k=mix(uK*(.35+S.x),46.,settle)*go;
  if(uMode==8)k=2.5+S.x*S.x*26.;
  float c=mix(1.15,1.,settle)*2.*sqrt(k+.15);
  vec3 f=swirl(p*.35,uTime*.5+S.z)*uTurb*(1.-settle);
  if(uKick>0.){vec3 d=p-uKickPos;v+=(normalize(d+(S.xyz-.5)*2.5))*uKick*(.25+S.w*S.w*1.6);}
  v=(v+uDt*(k*(g-p)+f))/(1.+uDt*c+uDt*uDt*k);
  p+=v*uDt;
  if((tele>.5&&uT>1.4)||uSnap>.5){p=g;v=vec3(0);}
  float h=mix(V.w,T.w+dh,uSnap>.5?1.:1.-exp(-uDt*(1.2+S.z*2.4)));
  oP=vec4(p,1.);oV=vec4(v,h);
}`;
export const PT_V = /* glsl */`
precision highp float; precision highp sampler2D;
in vec2 ref; uniform sampler2D tP,tV,tS; uniform mat4 modelViewMatrix,projectionMatrix;
uniform float uSize,uPx,uFocus,uAp,uBright,uHot,uTime; out vec3 vC; out float vA;
${HEAT}
void main(){
  vec4 P=texture(tP,ref),V=texture(tV,ref),S=texture(tS,ref);
  vec4 mv=modelViewMatrix*vec4(P.xyz,1.);gl_Position=projectionMatrix*mv;
  float z=max(-mv.z,.05);float h=V.w;
  float base=uSize*(.45+S.z*.75+max(h,0.)*.7)*uPx/z;
  float blur=uAp*abs(z-uFocus)/z*uPx*.02;
  float sz=max(base,.9)+min(blur,26.*uPx/900.);
  gl_PointSize=min(sz,90.);
  float en=(base*base)/(sz*sz);
  float sp=length(V.xyz);
  float hh=max(h,0.)+uHot+min(sp*.012,.28);
  vC=heat(hh)*(.35+1.7*hh*hh)*uBright*(.82+.18*sin(uTime*(1.+S.x*3.)+S.y*40.));
  vA=clamp(en,.012,1.)*step(-.5,h)*smoothstep(.1,1.2,z)*exp(-max(z-uFocus*2.2,0.)*.02);
  if(h<-.5)gl_Position=vec4(9.,9.,9.,1.);
}`;
export const PT_F = /* glsl */`
precision highp float; in vec3 vC; in float vA; out vec4 o;
void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;float a=1.-smoothstep(.25,1.,d);o=vec4(vC*vA*a,1.);}`;

export const DOWN_F = /* glsl */`
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float first;
void main(){vec3 c=texture(t,vUv).rgb*4.;c+=texture(t,vUv+px*vec2(-1,-1)).rgb+texture(t,vUv+px*vec2(1,-1)).rgb+texture(t,vUv+px*vec2(-1,1)).rgb+texture(t,vUv+px*vec2(1,1)).rgb;c/=8.;
 if(first>.5){c=min(c,vec3(14.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(.25,1.3,l);} o=vec4(c,1.);}`;
export const UP_F = /* glsl */`
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t,b; uniform vec2 px; uniform float w;
void main(){vec3 c=vec3(0);c+=texture(t,vUv+px*vec2(-2,0)).rgb+texture(t,vUv+px*vec2(2,0)).rgb+texture(t,vUv+px*vec2(0,2)).rgb+texture(t,vUv+px*vec2(0,-2)).rgb;
 c+=2.*(texture(t,vUv+px*vec2(-1,1)).rgb+texture(t,vUv+px*vec2(1,1)).rgb+texture(t,vUv+px*vec2(1,-1)).rgb+texture(t,vUv+px*vec2(-1,-1)).rgb);
 o=vec4(texture(b,vUv).rgb+c/12.*w,1.);}`;
export const FINAL_F = /* glsl */`
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D tS,tB,tH; uniform float uTime,uAsp,uBloom,uShR,uShA,uStreak,uPinch,uPaper,uFlash,uExp,uHole,uChroma,uWarm,uDim,uScrim,uPort; uniform vec3 uGlow,uPaperC; uniform vec2 uC;
${NOISE}${HEAT}
void main(){
  vec2 uv=vUv;vec2 q=(uv-uC)*vec2(uAsp,1.);float d=length(q);
  if(uPinch>.001){float k=uPinch;float a=k*k*5.*exp(-d*2.2);vec2 r=rot(a)*q;float s=1.+k*k*2.8/(d*3.+.25);uv=uC+r*s/vec2(uAsp,1.);}
  if(uShA>.001){float e=(d-uShR);float w=exp(-e*e*70.)*uShA;uv-=normalize(q+1e-5)/vec2(uAsp,1.)*w*.09;}
  vec2 dir=(uv-uC);
  float ca=(.0012+uChroma*.02+uShA*.006)*smoothstep(.05,.9,length(dir));
  vec3 c=vec3(texture(tS,uv+dir*ca*2.).r,texture(tS,uv).g,texture(tS,uv-dir*ca*2.).b);
  vec3 b=texture(tB,uv).rgb;
  if(uStreak>.01){vec3 s=vec3(0);float j=h21(gl_FragCoord.xy);for(int i=0;i<10;i++){float f=1.-uStreak*.34*(float(i)+j)/10.;s+=texture(tS,uC+dir*f).rgb+texture(tB,uC+dir*f).rgb*.3;}c=mix(c,s/10.*1.4,min(uStreak*1.3,.85));}
  float oob=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);c*=oob;b*=mix(1.,oob,.6);
  if(uHole>.002)c+=texture(tH,vUv).rgb*uHole;
  c+=b*uBloom;
  // soot-black room warmed by the fire
  float gl=exp(-dot((vUv-uGlow.xy)*vec2(uAsp,1.),(vUv-uGlow.xy)*vec2(uAsp,1.))*1.6)*uGlow.z;
  vec3 gw=mix(heat(uWarm+.12),vec3(.7,.36,.2),.4);c+=vec3(.011,.0085,.0075)+gw*gl*(.035+.09*uWarm);
  c*=uExp;
  float lum=dot(c,vec3(.3,.55,.15));
  float sc;vec3 m=1.-exp(-c*1.25);m=mix(m,vec3(1.-exp(-lum*1.25)),smoothstep(1.2,6.,lum)*.5);
  m=pow(m,vec3(.86));
  m*=1.-.42*smoothstep(.45,1.15,length((vUv-.5)*vec2(uAsp*.75,1.)));
  sc=uPort>.5?smoothstep(.62,.30,vUv.y):smoothstep(.60,.16,vUv.x);m*=(1.-sc*uScrim)*uDim;
  // the page burns in and burns away
  if(uPaper>.0005){
    float n=fbm2(vUv*vec2(uAsp,1.)*4.3+3.)*.5+fbm2(vUv*vec2(uAsp,1.)*17.)*.12+length((vUv-vec2(.62,.45))*vec2(uAsp,1.))*.42;
    float th=uPaper*1.32-.12;float e=th-n;
    float ink=1.-exp(-lum*2.1*(1.-.9*uScrim*smoothstep(.62,.42,vUv.x)*step(uPort,.5)));
    float fib=fbm2(gl_FragCoord.xy*vec2(.035,.22))*.05+h21(floor(gl_FragCoord.xy*.7))*.025;
    vec3 pp=uPaperC*(1.-fib*.8)*(1.-.16*smoothstep(.4,1.1,length((vUv-.5)*vec2(uAsp*.7,1.))));
    pp=mix(pp,vec3(.10,.07,.055),clamp(ink*1.08,0.,1.));
    float done=smoothstep(.93,1.,uPaper);
    pp=mix(pp*mix(vec3(.25,.12,.06),vec3(1),smoothstep(.0,.075,e)),pp,done);
    m=mix(m,pp,max(smoothstep(-.004,.004,e),done));
    m+=vec3(1.5,.5,.1)*exp(-abs(e+.006)*95.)*(1.-done)*smoothstep(0.,.04,uPaper);
  }
  m=mix(m,vec3(1.,.985,.95),uFlash);
  m+=(h21(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.022;
  o=vec4(m,1.);
}`;
export const HOLE_F = /* glsl */`
precision highp float; in vec2 vUv; out vec4 o; uniform float uTime,uAsp,uDist,uTilt; uniform vec2 uShift;
${NOISE}${HEAT}
void main(){
  vec2 q=(vUv*2.-1.-uShift*2.)*vec2(uAsp,1.);
  vec3 ro=vec3(0.,sin(uTilt)*uDist,-cos(uTilt)*uDist);
  vec3 f=normalize(-ro),r=normalize(cross(vec3(.16,1.,0.),f)),u=cross(f,r);
  vec3 rd=normalize(f*2.3+q.x*r+q.y*u);
  vec3 p=ro,v=rd;vec3 hv=cross(p,v);float h2=dot(hv,hv);
  vec3 col=vec3(0);float tr=1.;bool cap=false;float jit=h21(gl_FragCoord.xy)*.5;
  p+=v*jit*.2;
  for(int i=0;i<130;i++){
    float r2=dot(p,p),rr=sqrt(r2);
    if(rr<1.){cap=true;break;}
    if(rr>uDist*1.6&&dot(p,v)>0.)break;
    float dt=clamp(rr*.085,.035,.9);
    vec3 a=-1.5*h2*p/(r2*r2*rr);v+=a*dt;vec3 np=p+v*dt;
    if(p.y*np.y<0.){ // crosses the disk
      float k=p.y/(p.y-np.y);vec3 c=mix(p,np,k);float R=length(c.xz);
      if(R>2.1&&R<11.){
        float an=atan(c.z,c.x);float w=uTime*2.1/pow(R,1.5);
        float n=fbm2(vec2(R*2.1,(an+w)*2.)+vec2(0.,20.))*.55+vn2(vec2(R*11.,(an+w)*1.5))*.55;
        float n2=fbm2(vec2(R*2.1,(an+w-6.28318)*2.)+vec2(0.,20.))*.55+vn2(vec2(R*11.,(an+w-6.28318)*1.5))*.55;
        n=mix(n,n2,smoothstep(2.4,3.14,an));
        float dens=smoothstep(2.1,2.7,R)*smoothstep(11.,4.5,R)*(.25+1.25*n*n*1.6);
        vec3 vel=normalize(vec3(-c.z,0.,c.x));float dop=1.+.62*dot(vel,-normalize(v))/pow(R*.45,.5);
        float hh=clamp(1.12-(R-2.1)*.105,.12,1.2)*pow(dop,.7);
        col+=tr*heat(hh*.92)*dens*pow(dop,2.4)*.95*(.35+1.5*hh);
        tr*=1.-clamp(dens*.75,0.,.92);
      }}
    p=np;
    if(tr<.03)break;
  }
  if(!cap&&tr>.03){vec3 d=normalize(v);vec3 g=floor(d*150.);float s=h31(g);vec3 c=(g+.5)/150.;float st=step(.9965,s)*smoothstep(.0032,.0,length(d-normalize(c)));col+=tr*st*vec3(1.,.9,.8)*2.2;}
  o=vec4(col,1.);
}`;
