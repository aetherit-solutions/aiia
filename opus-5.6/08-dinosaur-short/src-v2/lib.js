const {createCanvas,GlobalFonts,loadImage}=require('@napi-rs/canvas');const path=require('path');
for(const w of[600,800])GlobalFonts.registerFromPath(path.join(__dirname,`../assets/bric${w}.ttf`),`B${w}`);
const W=1080,H=1920,TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, lerp=(a,b,k)=>a+(b-a)*k;
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const E={io:k=>k*k*k*(k*(k*6-15)+10),out:k=>1-Math.pow(1-k,3),in:k=>k*k*k,back:k=>k<=0?0:k>=1?1:1+2.2*Math.pow(k-1,3)+1.2*Math.pow(k-1,2),
 spring:k=>k<=0?0:k>=1?1:1-Math.exp(-6.5*k)*Math.cos(k*11)};
const io=(t,a,b)=>E.io(seg(t,a,b)), out=(t,a,b)=>E.out(seg(t,a,b)), pop=(t,a,d=.45)=>E.back(seg(t,a,a+d));
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,k)=>{const x=hex(a),y=hex(b);return'#'+x.map((v,i)=>Math.round(lerp(v,y[i],clamp(k))).toString(16).padStart(2,'0')).join('')};
const rgba=(h,a)=>{const x=hex(h);return`rgba(${x[0]},${x[1]},${x[2]},${a})`};
const C={ink:'#1B1036',night:'#120A2B',cream:'#FFF1DC',coral:'#FF5A4F',gold:'#FFB52E',teal:'#12A6A0',deep:'#06323F',peach:'#FFC07A',plum:'#5B1F5C',sky:'#7ED8E6'};
const lin=(c,x0,y0,x1,y1,st)=>{const g=c.createLinearGradient(x0,y0,x1,y1);st.forEach(([k,v])=>g.addColorStop(k,v));return g};
const rad=(c,x,y,r0,r1,st)=>{const g=c.createRadialGradient(x,y,r0,x,y,r1);st.forEach(([k,v])=>g.addColorStop(k,v));return g};
function glow(c,x,y,r,col,a=1,op='screen'){if(r<=0||a<=0)return;c.save();c.globalCompositeOperation=op;c.fillStyle=rad(c,x,y,0,r,[[0,rgba(col,a)],[.35,rgba(col,a*.42)],[.7,rgba(col,a*.1)],[1,rgba(col,0)]]);c.fillRect(x-r,y-r,2*r,2*r);c.restore()}
const circ=(c,x,y,r)=>{c.beginPath();c.arc(x,y,Math.max(0,r),0,TAU)};
const rr=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r)};
// variable-width tube through control points [x,y,r]
function spline(P,n=10){const o=[];for(let i=0;i<P.length-1;i++){const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];
 for(let j=0;j<n;j++){const t=j/n,a=t*t,b=a*t;o.push(p1.map((_,d)=>.5*(2*p1[d]+(p2[d]-p0[d])*t+(2*p0[d]-5*p1[d]+4*p2[d]-p3[d])*a+(3*p1[d]-p0[d]-3*p2[d]+p3[d])*b)))}}o.push(P[P.length-1].slice());return o}
function tube(c,S){const L=[],R=[];S.forEach((p,i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;L.push([p[0]+dy*p[2],p[1]-dx*p[2]]);R.push([p[0]-dy*p[2],p[1]+dx*p[2]])});
 c.beginPath();L.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));R.reverse().forEach(p=>c.lineTo(...p));c.closePath();return{L,R}}
function text(c,s,x,y,size,{col=C.cream,align='center',w=800,stroke=0,strokeCol=C.ink,track=0,a=1,sx=1,rot=0,base='alphabetic'}={}){c.save();c.globalAlpha*=a;c.translate(x,y);c.rotate(rot);c.scale(sx,sx);c.font=`${size}px B${w}`;c.letterSpacing=track+'px';c.textAlign=align;c.textBaseline=base;c.lineJoin='round';if(stroke){c.strokeStyle=strokeCol;c.lineWidth=stroke;c.strokeText(s,0,0)}c.fillStyle=col;c.fillText(s,0,0);c.restore()}
const measure=(c,s,size,w=800)=>{c.save();c.font=`${size}px B${w}`;const m=c.measureText(s).width;c.restore();return m};
module.exports={createCanvas,W,H,TAU,clamp,lerp,seg,E,io,out,pop,hash,mix,rgba,C,lin,rad,glow,circ,rr,spline,tube,text,measure};
