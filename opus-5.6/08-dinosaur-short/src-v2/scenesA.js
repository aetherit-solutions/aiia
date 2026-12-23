// Scene A: Cretaceous shore -> pan down -> living clam. Scene B: lab.
const L=require('./lib');const {W,H,TAU,clamp,lerp,seg,E,io,out,pop,hash,mix,rgba,C,lin,rad,glow,circ,rr,spline,tube,text}=L;
const {dino}=require('./dino');const {shell,section,STONE,geo}=require('./shell');const {globe,oman}=require('./space');
const wrap=(x,a,b)=>a+((((x-a)%(b-a))+(b-a))%(b-a));
function araucaria(c,x,y,h,col){c.fillStyle=col;c.strokeStyle=col;c.lineWidth=h*.035;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-h);c.stroke();for(let i=0;i<5;i++){const k=i/5,yy=y-h*(1-.11*i),w=h*(.10+.055*i);c.beginPath();c.moveTo(x-w,yy);c.quadraticCurveTo(x,yy-h*.13,x+w,yy);c.quadraticCurveTo(x,yy+h*.05,x-w,yy);c.fill()}}
function fern(c,x,y,s,n,col,t,ph=0){for(let i=0;i<n;i++){const a=-Math.PI/2+(i-(n-1)/2)*(2.5/n)+Math.sin(t*1.2+i+ph)*.03,l=s*(.8+.3*hash(i+ph*7));const ex=x+Math.cos(a)*l,ey=y+Math.sin(a)*l+l*.32*Math.abs(Math.cos(a)),mx=x+Math.cos(a)*l*.55,my=y+Math.sin(a)*l*.95;
 c.strokeStyle=col;c.fillStyle=col;c.lineWidth=s*.022;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(mx,my,ex,ey);c.stroke();
 for(let j=2;j<13;j++){const k=j/13,u=1-k,px=u*u*x+2*u*k*mx+k*k*ex,py=u*u*y+2*u*k*my+k*k*ey,dx=2*u*(mx-x)+2*k*(ex-mx),dy=2*u*(my-y)+2*k*(ey-my),an=Math.atan2(dy,dx),q=s*.2*Math.sin(Math.PI*Math.min(1,k*.9+.12));for(const sd of[-1,1]){c.save();c.translate(px,py);c.rotate(an+sd*1.05);c.beginPath();c.ellipse(q*.5,0,q*.5,s*.025,0,0,TAU);c.fill();c.restore()}}}}
function ptero(c,x,y,s,t,col){const f=Math.sin(t)*.5;c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=col;c.beginPath();c.moveTo(0,4);c.quadraticCurveTo(-30,-18-f*50,-92,-4-f*62);c.quadraticCurveTo(-44,2-f*14,-12,16);c.lineTo(-22,30);c.lineTo(4,18);c.quadraticCurveTo(36,2-f*14,88,-8-f*62);c.quadraticCurveTo(34,-20-f*50,12,2);c.lineTo(46,-8);c.lineTo(20,-10);c.lineTo(-2,-22);c.closePath();c.fill();c.restore()}
function hills(c,y,amp,col,off,sd){c.fillStyle=col;c.beginPath();c.moveTo(0,1500);for(let x=0;x<=W;x+=18){const u=(x+off)/W;c.lineTo(x,y-amp*(.5*Math.sin(u*4.1+sd)+.3*Math.sin(u*9.3+sd*2)+.12*Math.sin(u*21+sd*3)))}c.lineTo(W,1500);c.closePath();c.fill()}
const hy=(x,y,amp,off,sd)=>{const u=(x+off)/W;return y-amp*(.5*Math.sin(u*4.1+sd)+.3*Math.sin(u*9.3+sd*2)+.12*Math.sin(u*21+sd*3))};
function land(c,t){
 c.fillStyle=lin(c,0,0,0,1250,[[0,'#6B1F63'],[.3,'#C73A5E'],[.62,'#F9775A'],[1,'#FFD08A']]);c.fillRect(0,0,W,1500);
 const sy=930+t*13;glow(c,300,sy,760,'#FFE2A0',.75);circ(c,300,sy,150);c.fillStyle='#FFF0C4';c.fill();
 for(let i=0;i<7;i++){const y=640+i*62+hash(i)*30,x=wrap(hash(i+5)*1500-t*(10+i*2),-400,1400),w=220+200*hash(i+9);c.fillStyle=rgba(i%2?'#FFE0B0':'#FF9E7A',.34);rr(c,x-w/2,y,w,16+10*hash(i+2),14);c.fill();rr(c,x-w*.2,y-14,w*.55,18,10);c.fill()}
 // volcano
 c.fillStyle='#B7455F';c.beginPath();c.moveTo(560,1180);c.quadraticCurveTo(760,1050,820,880);c.lineTo(900,884);c.quadraticCurveTo(960,1060,1140,1180);c.fill();c.fillStyle='#FFB07A';c.beginPath();c.moveTo(820,880);c.lineTo(900,884);c.lineTo(888,912);c.lineTo(872,900);c.lineTo(858,930);c.lineTo(842,902);c.lineTo(826,908);c.fill();
 for(let i=0;i<9;i++){const k=((t*.11+i/9)%1);c.fillStyle=rgba('#7E2C62',.32*(1-k)*Math.min(1,k*6));circ(c,860+k*150+Math.sin(i*3+t*.5)*14,868-k*300,24+k*86);c.fill()}
 hills(c,1130,120,'#A23A66',t*14,1);
 for(let i=0;i<9;i++){const x=wrap(i*140-t*26+40*hash(i),-120,1180);araucaria(c,x,hy(x,1175,90,t*26,3)+14,130+70*hash(i+4),'#7C2B62')}
 hills(c,1175,90,'#7C2B62',t*26,3);
 for(let i=0;i<3;i++)ptero(c,wrap(150+i*150+t*62,-200,1300),690+i*46+Math.sin(t*.9+i)*16,.42+.13*i,t*4.2+i*1.7,'#4B1A52');
 for(let i=0;i<6;i++){const x=wrap(i*260-t*70+90*hash(i+20),-260,1300);fern(c,x,1262,120+50*hash(i),7,'#5B1F5C',t,i)}
 c.fillStyle=lin(c,0,1235,0,1500,[[0,'#D9784F'],[.35,'#E99A5E'],[1,'#F6C688']]);c.beginPath();c.moveTo(0,1500);for(let x=0;x<=W;x+=20)c.lineTo(x,1250+5*Math.sin((x+t*137)*.013));c.lineTo(W,1500);c.fill();
 for(let i=0;i<34;i++){const x=wrap(hash(i)*1300-t*137,-60,1200),y=1275+hash(i+60)*190;c.fillStyle=rgba('#9A4A42',.35);c.beginPath();c.ellipse(x,y,9+18*hash(i+3),3+4*hash(i+8),0,0,TAU);c.fill()}
 const v=t/1.3,sh=(x,w)=>{c.fillStyle='rgba(91,31,92,.33)';c.beginPath();c.ellipse(x,1296,w,17,0,0,TAU);c.fill()};
 sh(350,400);
 dino(c,335,1296,1,{walk:v*.98,t,neck:io(t,5.35,6.5),blink:Math.max(0,1-Math.abs(((t+.9)%2.6)-.12)/.1),chew:t<3});
 sh(872,118);dino(c,862,1322,.3,{walk:t/.72,t:t*1.4+2,neck:.15+.15*Math.sin(t*1.8),blink:Math.max(0,1-Math.abs((t%2.1)-1.1)/.1),pal:{body:'#5DBB93',dark:'#2E8A7C',belly:'#EDF3BE',far:'#2F7F78',spot:'#FFD25E',rim:'#FFE9C4'}});
 // sea seen from the beach
 c.fillStyle=lin(c,0,1440,0,1590,[[0,'#FFB47C'],[.25,'#58B9B4'],[1,'#1C8E9C']]);c.beginPath();c.moveTo(0,1600);for(let x=0;x<=W;x+=20)c.lineTo(x,1462+9*Math.sin(x*.009+t*1.3)+5*Math.sin(x*.021-t));c.lineTo(W,1600);c.fill();
 c.lineWidth=9;c.strokeStyle='rgba(255,247,232,.85)';c.beginPath();for(let x=0;x<=W;x+=20){const y=1460+9*Math.sin(x*.009+t*1.3)+5*Math.sin(x*.021-t);x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();
 for(let i=0;i<16;i++){const x=wrap(hash(i)*1200+Math.sin(t+i)*20,-60,1140),y=1490+hash(i+8)*80;c.fillStyle='rgba(255,240,200,.5)';rr(c,x,y,40+60*hash(i+4),5,3);c.fill()}
}
function hookText(c,t){ // 365 rolls up to 372, then the extra week
 const n=Math.round(lerp(365,372,E.io(seg(t,.25,1.55)))),o=1-seg(t,5.6,6.1);if(o<=0)return;c.save();c.globalAlpha=o;c.translate(0,-140*E.in(seg(t,5.6,6.1)));
 const st=1+.05*Math.sin(Math.PI*clamp((t-1.5)/.35));
 c.save();c.translate(540,520);c.scale(st,st);text(c,String(n),8,10,430,{col:rgba('#4B1A52',.45),track:-14});text(c,String(n),0,0,430,{track:-14});c.restore();
 text(c,'days in a year',92,620,66,{align:'left',a:1-seg(t,3.7,3.95)});
 const D=['M','T','W','T','F','S','S'];for(let i=0;i<7;i++){const k=pop(t,3.9+i*.09,.4);if(k<=0)continue;const x=92+i*82+36,y=628;c.save();c.translate(x,y);c.scale(k,k);c.rotate((hash(i)-.5)*.1);rr(c,-36,-40,72,84,12);c.fillStyle='rgba(75,26,82,.4)';c.fill();rr(c,-36,-46,72,84,12);c.fillStyle=C.cream;c.fill();c.save();c.clip();c.fillStyle=C.coral;c.fillRect(-36,-46,72,22);c.restore();text(c,D[i],0,29,46,{col:C.ink});c.restore()}
 c.restore()}
function fish(c,x,y,s,t,col,flip){c.save();c.translate(x,y);c.scale(flip?-s:s,s);c.fillStyle=col;const w=Math.sin(t*9)*7;c.beginPath();c.moveTo(44,0);c.quadraticCurveTo(14,-20,-26,-3);c.lineTo(-50,-16+w);c.lineTo(-44,w*.6);c.lineTo(-50,16+w);c.lineTo(-26,3);c.quadraticCurveTo(14,20,44,0);c.fill();c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.ellipse(6,5,24,5,0,0,TAU);c.fill();c.fillStyle='#0B2B3A';circ(c,30,-3,3);c.fill();c.restore()}
function ammonite(c,x,y,s,t,k){c.save();c.translate(x,y+Math.sin(t*1.4)*10);c.scale(s,s);c.rotate(Math.sin(t*.8)*.08);
 c.fillStyle='#F08A6A';for(let i=0;i<7;i++){c.save();c.translate(70,28);c.rotate(.15+i*.14-.4+Math.sin(t*3+i)*.09);c.beginPath();c.moveTo(0,-5);c.quadraticCurveTo(44,-9+Math.sin(t*3+i)*8,86,Math.sin(t*2.5+i)*12);c.quadraticCurveTo(44,6,0,6);c.fill();c.restore()}
 c.fillStyle=lin(c,-80,-80,80,80,[[0,'#FFE6BD'],[.55,'#E08A5B'],[1,'#8B3E52']]);circ(c,0,0,82);c.fill();c.strokeStyle='rgba(110,40,66,.55)';c.lineWidth=5;c.beginPath();for(let a=0;a<TAU*2.6;a+=.1){const r=82*Math.exp(-a*.145),X=Math.cos(.35-a)*r,Y=Math.sin(.35-a)*r;a?c.lineTo(X,Y):c.moveTo(X,Y)}c.stroke();
 c.lineWidth=3;for(let i=0;i<22;i++){const a=i/22*TAU,b=a+.22;c.beginPath();c.moveTo(Math.cos(a)*80,Math.sin(a)*80);c.quadraticCurveTo(Math.cos(a)*66,Math.sin(a)*66,Math.cos(b)*50,Math.sin(b)*50);c.stroke()}
 c.fillStyle='#FFF7E8';circ(c,82,14,12);c.fill();c.fillStyle='#1B1036';circ(c,85,15,6);c.fill();c.restore()}
const DAY0=13.15,DP=.82;const dayPhase=t=>clamp((t-DAY0)/DP,0,4);
const layersAt=t=>[0,1,2,3].map(i=>E.io(clamp(dayPhase(t)-i-.02,0,.62)/.62));
function sea(c,t){ // local coords: screen when the camera has arrived
 const p=dayPhase(t),d=t<DAY0||p>=4?1:.5+.5*Math.cos(p*TAU);
 c.fillStyle=lin(c,0,-140,0,1500,[[0,mix('#0E4A74','#59D6CB',d)],[.4,mix('#08305A','#159AA2',d)],[1,mix('#061C3E','#0A5068',d)]]);c.fillRect(0,-140,W,2100);
 c.save();c.globalCompositeOperation='screen';for(let i=0;i<8;i++){const x=80+i*150+Math.sin(t*.35+i*1.7)*50,w=46+40*hash(i);c.fillStyle=lin(c,0,-140,0,1250,[[0,rgba('#CFFFF0',(.05+.3*d)*(.5+.5*Math.sin(t*.7+i*2.1)*.6+.2))],[1,'rgba(207,255,240,0)']]);c.beginPath();c.moveTo(x-w*.4,-140);c.lineTo(x+w*.4,-140);c.lineTo(x+w*2.1-170,1300);c.lineTo(x-w*1.6-170,1300);c.fill()}c.restore();
 // waterline seen from below
 c.fillStyle='rgba(230,255,246,.5)';c.beginPath();c.moveTo(0,-140);for(let x=0;x<=W;x+=20)c.lineTo(x,-120+9*Math.sin(x*.014+t*2)+6*Math.sin(x*.03-t*1.4));c.lineTo(W,-140);c.fill();
 const dk=k=>mix('#0A2A48',k,.35+.65*d);
 // far reef
 for(let i=0;i<11;i++){const x=i*112-30+30*hash(i),h=150+130*hash(i+31);c.save();c.globalAlpha=.42;c.translate(x,1270);c.fillStyle=dk('#1E8794');c.beginPath();c.moveTo(-14,0);c.lineTo(-h*.2,-h);c.quadraticCurveTo(0,-h*1.22,h*.2,-h);c.lineTo(16,0);c.fill();c.restore()}
 for(let i=0;i<15;i++){const a=i/15,x=1480-t*88+a*330+30*hash(i),y=560+90*Math.sin(a*9+t*.7)+90*hash(i+3);fish(c,x,y,.62+.25*hash(i+7),t+i*.3,i%3?dk('#FFC46B'):dk('#FF7F66'),true)}
 // seabed
 c.fillStyle=lin(c,0,1230,0,1920,[[0,dk('#E3C08A')],[.35,dk('#B98662')],[1,dk('#5B3A52')]]);c.beginPath();c.moveTo(0,1960);for(let x=0;x<=W;x+=20)c.lineTo(x,1290-26*Math.sin(x*.0062+.4)-9*Math.sin(x*.021));c.lineTo(W,1960);c.fill();
 for(let i=0;i<26;i++){c.strokeStyle=rgba('#FFF1DC',.10);c.lineWidth=4;const y=1335+i*22,x=hash(i)*900;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+90,y-14,x+200+80*hash(i+4),y);c.stroke()}
 const side=[[130,1325,330,-.12],[262,1362,230,.06],[838,1345,380,.10],[965,1385,270,.16]];for(const[x,y,h,r]of side){c.save();c.translate(x,y);c.rotate(r);c.fillStyle='rgba(6,28,62,.28)';c.beginPath();c.ellipse(0,0,h*.25,h*.05,0,0,TAU);c.fill();shell(c,0,0,h,{t:t+x,open:.35+.2*Math.sin(t+x)});c.restore()}
 ammonite(c,1130-t*24,800,.8,t);
 c.fillStyle='rgba(6,28,62,.35)';c.beginPath();c.ellipse(575,1352,150,26,0,0,TAU);c.fill();
 const S=shell(c,520,1350,640,{t,extra:layersAt(t),open:.55+.25*Math.sin(t*1.6)});
 c.fillStyle=dk('#C99868');c.beginPath();c.ellipse(580,1360,104,22,0,0,TAU);c.fill();
 for(let i=0;i<16;i++){const k=(t*.16+hash(i))%1;c.strokeStyle=rgba('#E9FFF8',.5*(1-k));c.lineWidth=3;circ(c,430+hash(i+4)*240+Math.sin(t*2+i)*14,700-k*820,5+10*hash(i+6));c.stroke()}
 if(d<1){c.fillStyle=rgba('#081440',.34*(1-d));c.fillRect(0,-140,W,2100)}
 return{S,d}}
function sceneA(c,t){
 const cam=1720*E.io(seg(t,5.55,7.35));
 if(cam<1719){c.save();c.translate(0,-cam);land(c,t);c.restore()}
 let r;{const z=1+.62*io(t,12.7,13.7)*(1-io(t,16.3,17.0)),fx=500,fy=690;c.save();c.translate(0,1720-cam);c.beginPath();c.rect(0,-150,W,2100);c.clip();c.translate(fx,fy);c.scale(z,z);c.translate(-fx,-fy);c.translate(0,(z-1)*70);r=sea(c,t);
  const e=layersAt(t);r.S.tops.forEach((q,i)=>{const k=pop(t,DAY0+DP*i+.3,.35)*(1-seg(t,16.35,16.6));if(k>0){c.strokeStyle=C.cream;c.lineWidth=3;c.globalAlpha=Math.min(1,k);c.beginPath();c.moveTo(q[0]+4,q[1]);c.lineTo(q[0]+44,q[1]);c.stroke();text(c,'day '+(i+1),q[0]+52,q[1]+9,28,{align:'left',col:i==e.filter(v=>v>0).length-1?C.gold:C.cream});c.globalAlpha=1}});c.restore()}
 hookText(c,t);
 // name tag
 const a=out(t,8.1,8.6)*(1-seg(t,10.9,11.2));if(a>0){c.save();c.globalAlpha=a;text(c,'Torreites sanchezi',540,330-20*(1-a),76);text(c,'a reef-building clam',540,392-20*(1-a),46,{w:600,col:'#BFF3E4'});c.restore()}
 // where: the Cretaceous globe
 const g=pop(t,11.1,.55)*(1-E.in(seg(t,12.75,13.05)));if(g>0.01){const G=[540,372,182*g];const pr=globe(c,...G,{lon:oman[0]-52+52*out(t,11.1,12.0),lat:6,age:70});const q=pr([oman[0],oman[1]]),k=pop(t,11.85,.4);if(k>0&&g>.9){c.fillStyle=C.coral;circ(c,q[0],q[1],(15+26*((t*1.1)%1))*k);c.globalAlpha=.35;c.fill();c.globalAlpha=1;circ(c,q[0],q[1],14*k);c.fill();c.lineWidth=4;c.strokeStyle=C.cream;c.stroke();text(c,'Oman',q[0]+26,q[1]-22,54*k,{align:'left',stroke:12})}}
 // sun and moon dial
 const m=out(t,13.0,13.4)*(1-seg(t,16.4,16.8));if(m>0){const p=dayPhase(t);c.save();c.globalAlpha=m;c.strokeStyle='rgba(255,241,220,.35)';c.lineWidth=4;c.setLineDash([4,16]);c.lineCap='round';c.beginPath();c.arc(540,420,290,Math.PI,0);c.stroke();c.setLineDash([]);for(const[of,sun]of[[0,1],[.5,0]]){const an=-Math.PI/2+(p+of)*TAU,x=540+290*Math.cos(an),y=420+290*Math.sin(an);c.globalAlpha=m*clamp((420-y)/90);if(sun){glow(c,x,y,150,'#FFD27A',.8*c.globalAlpha);c.fillStyle='#FFD25E';circ(c,x,y,44);c.fill()}else{c.fillStyle='#FFF1DC';circ(c,x,y,36);c.fill();c.fillStyle='rgba(27,16,54,.75)';circ(c,x+15,y-9,31);c.fill()}}c.restore()}
}
// ---------- lab ----------
function labBg(c,t){c.fillStyle=lin(c,0,0,0,H,[[0,'#24123F'],[.6,'#1B1036'],[1,'#120A2B']]);c.fillRect(0,0,W,H);glow(c,540,760,900,'#6A2F7E',.5);c.strokeStyle='rgba(255,241,220,.045)';c.lineWidth=2;for(let i=0;i<=18;i++){c.beginPath();c.moveTo(i*60,0);c.lineTo(i*60,H);c.stroke()}for(let i=0;i<=32;i++){c.beginPath();c.moveTo(0,i*60);c.lineTo(W,i*60);c.stroke()}}
const N=372,X0=130,X1=560,Y0=400,SPAN=900;
const season=i=>Math.cos(i/N*TAU);
const layerCol=(i,lit)=>{const s=(season(i)+1)/2,b=mix('#5FA9C9','#FF9A4D',s),q=mix('#CFEFF5','#FFE9BF',s);return i%2?b:q};
// v2: the zoom-out lasts 7.5 s longer, so the count follows the voice: winter on "cooled", 372 on "372".
const D=7.5,Z0=20.7,Z1=22.95,REAL=t=>t<Z0?t:t<Z1?Z0+(t-Z0)*(Z1-Z0+D)/(Z1-Z0):t+D,TAUT=r=>r<Z0?r:r<Z1+D?Z0+(r-Z0)*(Z1-Z0)/(Z1-Z0+D):r-D;
const WIN=25.9,LAND=30.45;
const herm=(r,a,b,ya,yb,ma,mb)=>{const h=b-a,k=(r-a)/h,q=k*k,p=q*k;return(2*p-3*q+1)*ya+(p-2*q+k)*h*ma+(3*q-2*p)*yb+(p-q)*h*mb};
const SCe=e=>Math.exp(lerp(Math.log(64),Math.log(SPAN/N),e)),POSe=e=>lerp(430,SPAN,e);
let zt=-1,ze=0;const ZE=t=>{if(t<=Z0)return 0;if(t>=Z1)return 1;if(t===zt)return ze;const r=REAL(t),n=r<WIN?herm(r,Z0,WIN,430/64,N/2,6,52):herm(r,WIN,LAND,N/2,N,52,10);let a=0,b=1;for(let i=0;i<40;i++){const m=(a+b)/2;POSe(m)/SCe(m)<n?a=m:b=m}zt=t;return ze=(a+b)/2};
const SC=t=>SCe(ZE(t));
const POS=t=>t<20.7?lerp(0,430,seg(t,19.75,20.7)):POSe(ZE(t));
const tickMorph=(c,t,i,draw)=>0;
function strip(c,t,fade,T1=1){const s=SC(t),pos=POS(t),n=Math.min(N,pos/s),done=t>22.95;c.save();c.globalAlpha=fade;
 c.save();rr(c,X0-14,Y0-14,X1-X0+28,SPAN+28,18);c.fillStyle='#38224F';c.fill();c.clip();
 const last=Math.min(N,Math.ceil(SPAN/s)+1);for(let i=0;i<last;i++){const y=Y0+i*s,lit=i<n;c.fillStyle=layerCol(i);c.globalAlpha=fade*(lit?1:.3);const wob=s>8?Math.min(8,s*.12):0;c.beginPath();c.moveTo(X0-20,y);if(wob)for(let j=0,x=X0-20;j<=20;j++,x=X0-20+j*23.5)c.lineTo(x,y+wob*Math.sin(x*.02+i*1.3));else c.lineTo(X1+20,y);const y2=y+s*(s>8?1.12:.72);if(wob)for(let j=20,x=X1+20;j>=0;j--,x=X0-20+j*23.5)c.lineTo(x,y2+wob*Math.sin(x*.02+(i+1)*1.3));else{c.lineTo(X1+20,y2);c.lineTo(X0-20,y2)}c.fill()}
 c.globalAlpha=fade;c.restore();
 // chemistry trace
 const old=c.globalAlpha;c.globalAlpha=old*(1-seg(t,25.1,25.5));
 const cx=745,ly=Y0+pos;c.lineJoin='round';const amp=30*clamp(s/22,.3,1);const wg=seg(s,6,15);if(wg>0){c.save();c.globalAlpha*=wg;c.beginPath();for(let y=0;y<=pos;y+=1){const i=y/s,x=cx+season(i)*80+amp*Math.sin(i*TAU);y?c.lineTo(x,Y0+y):c.moveTo(x,Y0)}c.strokeStyle='#7DF0C8';c.lineWidth=6;c.stroke();c.restore()}if(wg<1){c.save();c.globalAlpha*=1-wg;c.beginPath();for(let y=0;y<=pos;y+=6)c.lineTo(cx+season(y/s)*80-amp,Y0+y);for(let y=pos;y>=0;y-=6)c.lineTo(cx+season(y/s)*80+amp,Y0+y);c.closePath();c.fillStyle='rgba(125,240,200,.38)';c.fill();c.beginPath();for(let y=0;y<=pos;y+=6)c.lineTo(cx+season(y/s)*80,Y0+y);c.strokeStyle='#7DF0C8';c.lineWidth=6;c.stroke();c.restore()}
 text(c,'shell chemistry',cx+10,Y0-44,36,{w:600,col:'#7DF0C8',a:out(t,19.9,20.3)});
 // laser
 if(t>19.6&&t<23.2){const a=seg(t,19.6,19.8)*(1-seg(t,22.95,23.2));c.save();c.globalAlpha=a*fade;glow(c,(X0+X1)/2,ly,330,'#FF3D6E',.5);c.fillStyle='#FF3D6E';c.fillRect(X0-60,ly-5,X1-X0+100,10);c.fillStyle='#FFE3EA';c.fillRect(X0-60,ly-1.5,X1-X0+100,3);const px=X1+20-((t*1.9)%1)*0;glow(c,X1+40,ly,90,'#FF3D6E',.9);
  for(let i=0;i<10;i++){const k=(REAL(t)*2.3+hash(i))%1;c.fillStyle=rgba('#FFD25E',1-k);circ(c,lerp(X0,X1,hash(i+Math.floor(REAL(t)*2.3+hash(i))*13)),ly-k*70,5*(1-k));c.fill()}c.restore()}
 // season marks: each one appears when the scan (or the voice) gets there, and rides along as the view zooms out
 const r=REAL(t),sf=1-seg(t,25.1,25.5);if(r>22.4&&sf>0){[['summer','warm sea',0,22.5],['winter','cool sea',.5,WIN],['summer','warm sea',1,LAND]].forEach(([w,sub,k,t0],i)=>{const a=pop(r,t0,.4);if(a<=0)return;const y=Y0+k*N*s+(k==0?16:k==1?6:12),b=i==0?1+.16*Math.sin(Math.PI*seg(r,27.3,27.9)):1,al=c.globalAlpha;c.globalAlpha=fade*sf*Math.min(1,a);text(c,w,856,y,43*a*b,{align:'left',col:k==.5?'#9FDCF0':C.gold});text(c,sub,856,y+40,32*a,{align:'left',w:600,col:C.cream,a:.8});c.globalAlpha=al});
  const q=out(r,21.6,22.0)*(1-seg(t,22.95,23.2));if(q>0){const si=season(pos/s),col=mix('#5FC3F0','#FFB52E',(si+1)/2),x=cx+si*80;c.globalAlpha=fade*q;glow(c,x,ly,70,col,.8);c.fillStyle=col;circ(c,x,ly,15);c.fill();c.lineWidth=4;c.strokeStyle=C.cream;c.stroke()}}
 c.restore();return{n,done}}
function counter(c,t,o=1){const n=Math.min(N,Math.floor(POS(t)/SC(t)+1e-6));const k=t>22.95?1+.13*Math.sin(Math.PI*seg(t,22.95,23.35)):1;c.save();c.globalAlpha=o;c.translate(345,330);c.scale(k,k);text(c,String(t>22.9?N:n),0,0,t>20.6?200:200,{col:t>22.95?C.gold:C.cream,track:-6});c.restore()}
function sceneB(c,t){labBg(c,t);
 const z=io(t,18.95,19.75);
 if(z<1){const rise=0;c.save();const s=Math.exp(z*Math.log(9)),px=410,py=870;c.translate(lerp(0,(X0+X1)/2-px,z),lerp(0,820-py,z));c.translate(px,py);c.scale(s,s);c.translate(-px,-py);c.globalAlpha=1-seg(z,.72,1);
  glow(c,520,1000,520,'#FFB52E',.16);c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(575,1356,170,24,0,0,TAU);c.fill();
  if(t>18.4)section(c,520,1350,640);
  // front half comes off as the blade passes
  const cut=lerp(560,1400,seg(t,17.55,18.45)),off=E.io(seg(t,18.4,19.05));
  c.save();if(off<1){c.globalAlpha*=1-off;c.translate(off*560,off*70);c.rotate(off*.22);shell(c,520,1350,640,{pal:STONE,dead:1,open:0});c.restore();
   if(t>17.5&&t<18.75){c.save();c.beginPath();c.rect(380,596,320,Math.max(0,cut-596));c.clip();c.globalAlpha=1-seg(t,18.4,18.75);c.strokeStyle='#FFF7E8';c.lineWidth=6;c.beginPath();for(let i=0;i<=20;i++){const g=geo(i/20,640);i?c.lineTo(520+g.x,1350+g.y):c.moveTo(520+g.x,1390)}c.lineTo(500,590);c.stroke();c.restore();
    if(t<18.5){glow(c,520,cut,190,'#FFD98A',.95);for(let i=0;i<18;i++){const k=(t*3+hash(i))%1,a=-Math.PI*hash(i+40);c.strokeStyle=rgba('#FFE39A',1-k);c.lineWidth=5;c.beginPath();const r0=k*170,x=505+Math.cos(a)*r0,y=cut+Math.sin(a)*r0+k*k*120;c.moveTo(x,y);c.lineTo(x-Math.cos(a)*26,y-Math.sin(a)*26);c.stroke()}}}}
  else c.restore();
  c.restore()}
 if(z>.6){strip(c,t,seg(z,.65,.95));counter(c,t,out(t,20.3,20.7))}
}
module.exports={land,TAUT,D,sceneA,sceneB,labBg,layerCol,season,N,X0,X1,Y0,SPAN,counter,strip};
