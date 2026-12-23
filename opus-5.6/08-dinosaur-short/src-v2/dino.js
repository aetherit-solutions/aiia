const {TAU,clamp,lerp,rgba,mix,lin,circ,spline,tube,C}=require('./lib');
// Titanosaur, facing right, feet at y=0. o:{walk phase, neck 0 up..1 down, blink, pal}
const PAL={body:'#2E9486',dark:'#1D6A6B',belly:'#CDE6AE',far:'#1B5C63',spot:'#F2B84B',rim:'#FFD69A'};
const TOY={body:'#F26B4E',dark:'#C94A3C',belly:'#FFD0A0',far:'#A83C38',spot:'#FFD25E',rim:'#FFE9C4'};
function leg(c,hx,hy,ph,col,front,s=1){ // phase 0..1: stance 0-.62 , swing .62-1
 const st=.62,stride=92;let fx,fy=0;ph=((ph%1)+1)%1;
 if(ph<st)fx=lerp(stride/2,-stride/2,ph/st);else{const k=(ph-st)/(1-st);fx=lerp(-stride/2,stride/2,k*k*(3-2*k));fy=-34*Math.sin(Math.PI*k)}
 const X=hx+fx,bend=(front?-1:1)*(10+(-fy)*.55),kx=(hx+X)/2+bend,ky=hy*.46+fy*.6;
 const S=spline([[hx,hy-72,30*s],[hx-2,hy-52,56*s],[hx,hy-10,60*s],[lerp(hx,kx,.6),lerp(hy,ky,.6),46*s],[kx,ky,34*s],[lerp(kx,X,.7),lerp(ky,fy-22,.7),29*s],[X,fy-14,33*s]],6);
 tube(c,S);c.fillStyle=col;c.fill();
 c.beginPath();c.ellipse(X+4,fy-13,40*s,19*s,0,Math.PI,0);c.lineTo(X+44*s,fy);c.lineTo(X-36*s,fy);c.closePath();c.fill();
 c.fillStyle='rgba(255,241,220,.75)';for(let i=0;i<3;i++){c.beginPath();c.ellipse(X+34*s-i*17*s,fy-5,6.5*s,6*s,0,Math.PI,0);c.fill()}
 return S}
function dino(c,x,y,s,o={}){const p=o.pal||PAL,w=o.walk||0,k=o.neck||0,br=Math.sin((o.t||0)*2.1)*3,bob=Math.sin(w*TAU*2)*4;
 c.save();c.translate(x,y);c.scale((o.flip?-1:1)*s,s);
 leg(c,150,-215,w+.5,p.far,true,.94);leg(c,-95,-215,w+.02,p.far,false,.94);
 const tw=Math.sin(w*TAU+1)*16,sw=Math.sin((o.t||0)*1.3)*8;
 const up=[[262,-352,66],[318,-440,45],[352,-535,36],[388,-625,31],[440,-682,28]],dn=[[268,-318,66],[352,-352,45],[436,-346,36],[512,-292,31],[560,-214,28]];
 const N=up.map((u,i)=>u.map((v,j)=>lerp(v,dn[i][j],k)));N.forEach((n,i)=>{n[1]+=bob*.7+sw*.2*i;n[0]+=sw*.35*i});
 const P=[[-640,-120+tw*1.6,3],[-520,-150+tw,11],[-385,-205+tw*.5,27],[-255,-255+bob,58],[-120,-284+bob,102+br],[30,-296+bob,126+br],[165,-308+bob,108+br*.5],...N];
 const S=spline(P,12);
 tube(c,S);c.fillStyle=lin(c,0,-440,0,-160,[[0,p.body],[1,mix(p.body,p.dark,.55)]]);c.fill();
 c.save();tube(c,S);c.clip();
 // belly and throat: same spine, pushed to the underside
 const B=S.map((q,i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[q[0]-(b[1]-a[1])/l*q[2]*.95,q[1]+(b[0]-a[0])/l*q[2]*.95,q[2]*.62]});
 tube(c,B);c.fillStyle=rgba(p.belly,.92);c.fill();
 // back stripes
 for(let i=10;i<S.length-6;i+=4.5){const q=S[Math.floor(i)],a=S[Math.floor(i)-1],b=S[Math.floor(i)+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l,r=q[2];c.fillStyle=rgba(p.dark,.8);c.beginPath();c.ellipse(q[0]+nx*r*.98,q[1]+ny*r*.98,Math.max(4,r*.15),r*.62,Math.atan2(ny,nx)+Math.PI/2,0,TAU);c.fill()}
 for(let i=0;i<26;i++){const q=S[14+i*3]||S[S.length-3],h=Math.sin(i*91.7)*.5;c.fillStyle=rgba(p.spot,.55);circ(c,q[0]+h*18,q[1]+h*q[2]*.7-q[2]*.1,Math.max(2,q[2]*.055));c.fill()}
 // rim light on the back
 c.lineWidth=9;c.strokeStyle=rgba(p.rim,.55);c.beginPath();S.forEach((q,i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,X=q[0]+(b[1]-a[1])/l*q[2],Y=q[1]-(b[0]-a[0])/l*q[2];i?c.lineTo(X,Y):c.moveTo(X,Y)});c.stroke();c.restore();
 const lc=lin(c,0,-440,0,-20,[[0,p.body],[.667,mix(p.body,p.dark,.55)],[1,mix(p.body,p.dark,.7)]]);leg(c,185,-215,w,lc,true);leg(c,-140,-225,w+.52,lc,false);
 // head
 const h=S[S.length-1];c.fillStyle=p.body;circ(c,h[0],h[1],29);c.fill();c.save();c.translate(h[0],h[1]);c.rotate(lerp(.12,.75,k)+Math.sin((o.t||0)*1.7)*.03);
 const jaw=o.chew?Math.max(0,Math.sin((o.t||0)*9))*5:0;
 c.fillStyle=mix(p.belly,p.body,.25);c.beginPath();c.moveTo(-14,10);c.bezierCurveTo(10,34+jaw,60,34+jaw,92,20+jaw);c.bezierCurveTo(100,12+jaw,92,4,70,4);c.lineTo(-14,-4);c.fill();
 c.fillStyle=p.body;c.beginPath();c.moveTo(-30,12);c.bezierCurveTo(-44,-26,-8,-52,28,-44);c.bezierCurveTo(48,-40,58,-24,82,-22);c.bezierCurveTo(110,-20,114,4,98,12);c.bezierCurveTo(66,20,20,14,-6,22);c.closePath();c.fill();
 c.strokeStyle=rgba('#0D3B40',.7);c.lineWidth=3.5;c.lineCap='round';c.beginPath();c.moveTo(98,12);c.bezierCurveTo(66,20,34,14,20,6);c.stroke();
 c.fillStyle=rgba('#0D3B40',.75);c.beginPath();c.ellipse(90,-8,5,3.5,.4,0,TAU);c.fill();
 const bl=o.blink||0;c.fillStyle='#FFF7E8';c.beginPath();c.ellipse(26,-20,13,13*(1-bl*.92),0,0,TAU);c.fill();
 if(bl<.6){c.fillStyle='#1B1036';circ(c,30+2*k,-19+3*k,7.5);c.fill();c.fillStyle='#fff';circ(c,33,-22,2.6);c.fill()}
 c.strokeStyle=p.dark;c.lineWidth=5;c.beginPath();c.arc(26,-20,16,Math.PI*1.1,Math.PI*1.85);c.stroke();
 c.restore();c.restore()}
module.exports={dino,TOY,PAL};
