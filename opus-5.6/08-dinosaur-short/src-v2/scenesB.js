// Scene C: year ring -> clock -> spin -> Moon -> tides -> thumb -> drift. Scene D: bedroom, 200 million years later.
const L=require('./lib');const {W,H,TAU,clamp,lerp,seg,E,io,out,pop,hash,mix,rgba,C,lin,rad,glow,circ,rr,spline,tube,text,measure}=L;
const {globe,moon,stars,space}=require('./space');const {layerCol,labBg,N,X0,X1,Y0,SPAN,counter,strip}=require('./scenesA');const {dino,TOY}=require('./dino');const {shell,STONE}=require('./shell');
// Earth spin: longitude facing us, integrated from a speed curve (deg/s)
const KEY=[[26,70],[30.6,80],[32.9,120],[33.7,430],[34.9,430],[36.8,170],[38.4,150],[41.2,150],[43.4,62],[46,52],[49,60],[50.6,40],[52,14],[60.5,14]];
const LON=(()=>{const a=[];let L=-47-0;let s=0;for(let i=0;i<=61*60;i++){const t=i/60;let v=KEY[0][1];for(let k=0;k<KEY.length-1;k++)if(t>=KEY[k][0]&&t<=KEY[k+1][0])v=lerp(KEY[k][1],KEY[k+1][1],E.io(seg(t,KEY[k][0],KEY[k+1][0])));if(t>KEY[KEY.length-1][0])v=14;s-=v/60;a.push(s)}return t=>{const x=clamp(t*60,0,a.length-2),i=Math.floor(x);return lerp(a[i],a[i+1],x-i)}})();
const RC=[540,790],RR=350;
function sun(c,x,y,r,t){glow(c,x,y,r*3.6,'#FFB52E',.6);for(let i=0;i<16;i++){const a=i/16*TAU+t*.25,l=r*(1.34+.1*Math.sin(t*3+i*2));c.strokeStyle='#FFB52E';c.lineWidth=r*.1;c.lineCap='round';c.beginPath();c.moveTo(x+Math.cos(a)*r*1.17,y+Math.sin(a)*r*1.17);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()}circ(c,x,y,r);c.fillStyle=rad(c,x-r*.3,y-r*.3,0,r*1.3,[[0,'#FFF3C9'],[.6,'#FFC445'],[1,'#FF8A3C']]);c.fill()}
const arrow=(c,x0,y0,x1,y1,col,w=8)=>{const a=Math.atan2(y1-y0,x1-x0),h=w*2.8;c.strokeStyle=c.fillStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x0,y0);c.lineTo(x1-Math.cos(a)*h,y1-Math.sin(a)*h);c.stroke();c.beginPath();c.moveTo(x1,y1);c.lineTo(x1-Math.cos(a-.5)*h*1.3,y1-Math.sin(a-.5)*h*1.3);c.lineTo(x1-Math.cos(a+.5)*h*1.3,y1-Math.sin(a+.5)*h*1.3);c.fill()};
function ring(c,t){ // 372 layers wrap into one orbit
 const z=E.io(seg(t,29.35,30.65)),P=[RC[0],RC[1]-RR],Z=Math.exp(z*Math.log(250/27)),T=[lerp(P[0],540,z),lerp(P[1],720,z)];
 c.save();c.translate(...T);c.scale(Z,Z);c.translate(-P[0],-P[1]);c.globalAlpha=1-seg(z,.35,.8);
 const s=out(t,26.3,27.1);if(s>0)sun(c,RC[0],RC[1],112*E.back(seg(t,26.3,27.1)),t);
 const lap=E.io(seg(t,26.95,29.45));
 if(c.globalAlpha>0)for(let i=0;i<N;i++){const k=E.io(seg(t,25.55+i/N*.55,26.55+i/N*.55)),a=-Math.PI/2+i/N*TAU,ang=lerp(0,a<=0?a:a,k),cx=lerp((X0+X1)/2,RC[0]+Math.cos(a)*RR,k),cy=lerp(Y0+(i+.5)*SPAN/N,RC[1]+Math.sin(a)*RR,k),l=lerp((X1-X0)/2,i%31==0?34:22,k),dx=Math.cos(ang)*l,dy=Math.sin(ang)*l,done=k>=1&&i/N<lap;
  c.strokeStyle=done?(i%2?'#FFB52E':'#FFE3A0'):layerCol(i);c.lineWidth=lerp(2,i%2?3.2:2.6,k);c.lineCap='butt';c.beginPath();c.moveTo(cx-dx,cy-dy);c.lineTo(cx+dx,cy+dy);c.stroke()}
 c.restore();
 const e=pop(t,26.75,.5);if(e>0){const a=-Math.PI/2+lap*TAU,x0=RC[0]+Math.cos(a)*RR,y0=RC[1]+Math.sin(a)*RR,x=T[0]+(x0-P[0])*Z,y=T[1]+(y0-P[1])*Z,r=27*Z*e;const u=[RC[0]-x0,RC[1]-y0],ul=Math.hypot(...u);globe(c,x,y,r*(1+.5*(1-z)),{lon:LON(t),lat:12,age:70,lx:lerp(u[0]/ul*.7,-.45,z),ly:lerp(u[1]/ul*.7,-.5,z)})}
 const h=out(t,27.3,27.7)*(1-seg(t,29.3,29.6));if(h>0)text(c,'1 lap = 1 year',540,330,92,{a:h})}
function clock(c,t){ // 24 h dial around the spinning Earth
 const o=out(t,30.55,30.95)*(1-seg(t,33.0,33.45));if(o<=0)return;const x=540,y=720,R=352,sc=lerp(1.25,1,out(t,30.5,31.0));c.save();c.globalAlpha=o;c.translate(x,y);c.scale(sc,sc);
 c.lineWidth=30;c.strokeStyle='rgba(255,241,220,.14)';c.beginPath();c.arc(0,0,R,0,TAU);c.stroke();
 const f=E.io(seg(t,30.9,32.0))*23.5/24,A=-Math.PI/2;c.strokeStyle=C.gold;c.beginPath();c.arc(0,0,R,A,A+f*TAU);c.stroke();
 for(let i=0;i<24;i++){const a=A+i/24*TAU,q=i%6==0;c.strokeStyle=C.cream;c.lineWidth=q?8:4;c.beginPath();c.moveTo(Math.cos(a)*(R+24),Math.sin(a)*(R+24));c.lineTo(Math.cos(a)*(R+(q?48:38)),Math.sin(a)*(R+(q?48:38)));c.stroke()}
 text(c,'24',0,-R-62,58);text(c,'6',R+78,18,50);text(c,'12',0,R+100,50);text(c,'18',-R-86,18,50);
 const g=pop(t,31.95,.4);if(g>0){c.strokeStyle=C.coral;c.lineWidth=30+20*g+5*Math.sin(t*8);c.beginPath();c.arc(0,0,R,A+23.5/24*TAU,A+TAU);c.stroke();const a=A+23.75/24*TAU,lx=-245,ly=-R-84;c.lineWidth=5;c.strokeStyle=C.coral;c.beginPath();c.moveTo(Math.cos(a)*(R+34),Math.sin(a)*(R+34));c.lineTo(lx+110,ly+18);c.stroke();text(c,'30 min missing',lx-10,ly,50*g,{col:'#FF8A7A',stroke:16,strokeCol:'#1C113F'})}
 c.restore();text(c,'23½ hours',540,1290,130,{stroke:18,strokeCol:'#1C1344',a:o*out(t,31.2,31.6),col:C.gold})}
function spinStreaks(c,x,y,r,k,t){if(k<=0)return;c.save();c.lineCap='round';for(let i=0;i<9;i++){const yy=(i-4)/4.6,R=Math.sqrt(1-yy*yy)*r*1.16+16,ph=(t*1.9+hash(i)*3)%1,a0=Math.PI*(1.0-ph)-.2,ln=.7*k;c.strokeStyle=rgba(i%2?'#7EE3F2':'#FFF1DC',.75*k*Math.sin(Math.PI*ph));c.lineWidth=7;c.beginPath();c.ellipse(x,y+yy*r,R,R*.16,0,a0,a0+ln);c.stroke()}c.restore()}
function hand(c,x,tip,grow){ // thumb pointing up; nail tip sits at y=tip-grow
 c.save();c.translate(x,tip);const w=150;
 c.fillStyle=lin(c,-w,0,w,0,[[0,'#8E4A35'],[.28,'#C97B57'],[.6,'#DE9268'],[1,'#8A4433']]);
 c.beginPath();c.moveTo(-w*.9,150);c.bezierCurveTo(-w*.95,20,-w*.55,34,0,34);c.bezierCurveTo(w*.55,34,w*.95,20,w*.9,150);c.bezierCurveTo(w*1.12,330,w*.96,420,w*1.02,560);c.bezierCurveTo(w*1.1,800,w*1.25,1000,w*1.4,1500);c.lineTo(-w*1.4,1500);c.bezierCurveTo(-w*1.25,1000,-w*1.1,800,-w*1.02,560);c.bezierCurveTo(-w*.96,420,-w*1.12,330,-w*.9,150);c.fill();
 c.strokeStyle='rgba(100,45,40,.45)';c.lineWidth=7;c.lineCap='round';for(const[yy,b]of[[500,24],[536,32],[574,26]]){c.beginPath();c.moveTo(-w*.6,yy);c.quadraticCurveTo(0,yy+b,w*.6,yy);c.stroke()}
 // nail
 const nw=112;c.beginPath();c.moveTo(-nw,110);c.lineTo(-nw*(1-.05*Math.min(1,grow/300)),60-grow);c.bezierCurveTo(-nw*.9,14-grow,-nw*.55,-grow,0,-grow);c.bezierCurveTo(nw*.55,-grow,nw*.9,14-grow,nw*(1-.05*Math.min(1,grow/300)),60-grow);c.lineTo(nw,110);c.bezierCurveTo(nw*1.02,260,nw*.7,330,0,330);c.bezierCurveTo(-nw*.7,330,-nw*1.02,260,-nw,110);c.closePath();c.fillStyle=lin(c,-nw,0,nw,0,[[0,'#E9A088'],[.35,'#FFCDB6'],[.6,'#FFD9C6'],[1,'#DB8E78']]);c.fill();c.save();c.clip();
 c.fillStyle='#FFF7E8';c.beginPath();c.moveTo(-nw*1.1,-grow-40);c.lineTo(nw*1.1,-grow-40);c.lineTo(nw*1.1,62);c.quadraticCurveTo(0,14,-nw*1.1,62);c.fill();c.strokeStyle='rgba(190,140,110,.38)';c.lineWidth=3;for(let i=1;i<=12;i++){const yy=30-i*500/12;if(yy>-grow+18){c.beginPath();c.moveTo(-nw,yy+34);c.quadraticCurveTo(0,yy-12,nw,yy+34);c.stroke()}}c.fillStyle=lin(c,-nw,0,nw,0,[[0,'rgba(150,90,70,.28)'],[.3,'rgba(150,90,70,0)'],[.75,'rgba(150,90,70,0)'],[1,'rgba(120,60,60,.34)']]);c.fillRect(-nw,-grow,2*nw,grow+80);c.fillStyle='rgba(255,247,232,.55)';c.beginPath();c.ellipse(0,332,70,62,0,0,TAU);c.fill();c.fillStyle='rgba(255,255,255,.4)';c.beginPath();c.ellipse(-58,150,11,96,.04,0,TAU);c.fill();c.restore();
 c.lineWidth=6;c.strokeStyle='rgba(120,55,48,.55)';c.beginPath();c.moveTo(-nw,110);c.bezierCurveTo(-nw*1.02,260,-nw*.7,330,0,330);c.bezierCurveTo(nw*.7,330,nw*1.02,260,nw,110);c.stroke();c.restore()}
const MAIN=t=>{ // Earth: x,y,r,lat ; continuous path
 const a=io(t,32.95,33.7),b=io(t,38.35,39.5),d=E.in(seg(t,45.75,46.6)),e=E.out(seg(t,48.75,49.45));let y=lerp(720,770,a),r=lerp(250,325,a),lat=12;y=lerp(y,955,b);r=lerp(r,225,b);lat=lerp(12,90,b);y+=1300*d;if(t>47.5){y=lerp(2300,730,e);r=320;lat=14}return{x:540,y,r,lat}};
function sky(c,t){const k=io(t,30.2,31.2);if(k<1)labBg(c,t);if(k>0){c.save();c.globalAlpha=k;space(c,t,{dx:-t*3,dy:0});c.restore()}}
function sceneC(c,t){
 sky(c,t);
 if(t<30.65){if(t<26.3)counter(c,t,1-seg(t,25.6,26.1));ring(c,t);if(t<25.8)strip(c,t,1-seg(t,25.55,25.8));return}
 const G=MAIN(t),lon=LON(t),B=E.spring(seg(t,38.95,40.6))*(1-seg(t,45.7,46.3)),brake=io(t,41.15,41.7)*(1-seg(t,43.35,43.8));
 // tidal bulge (exaggerated), carried ahead of the Moon by the spin
 const lead=-.28*io(t,40.2,41.2),ba=-Math.PI/2+lead;
 if(t>38.9&&t<46.6){const wob=1+.02*Math.sin(t*5);c.save();c.translate(G.x,G.y);c.rotate(ba);const A=G.r*(1+.52*B*wob),b=G.r*(1+.10*B);c.fillStyle=lin(c,-A,0,A,0,[[0,'rgba(126,227,242,.95)'],[.3,'rgba(43,182,196,.55)'],[.7,'rgba(43,182,196,.55)'],[1,'rgba(126,227,242,.95)']]);c.beginPath();c.ellipse(0,0,A,b,0,0,TAU);c.fill();c.lineWidth=5;c.strokeStyle='rgba(233,255,248,.9)';c.stroke();
  if(brake>0)for(const s of[1,-1]){glow(c,s*G.r*1.1,0,190,'#FF5A2E',brake)}
  c.restore()}
 globe(c,G.x,G.y,G.r,{lon,lat:G.lat,age:t>47.5?70*(1-E.io(seg(t,49.1,50.25))):70,halo:t>38.9&&t<46.6?0:1});
 if(t<33.5)clock(c,t);
 spinStreaks(c,G.x,G.y,G.r,out(t,33.3,33.7)*(1-.0*t)*(1-io(t,34.9,36.6)),t);
 if(brake>0){c.save();c.translate(G.x,G.y);for(const s of[1,-1]){const a0=ba+(s<0?Math.PI:0);c.strokeStyle=rgba('#FF7A3C',brake);c.lineWidth=20;c.lineCap='round';c.beginPath();c.arc(0,0,G.r*.985,a0-.34,a0+.34);c.stroke();c.strokeStyle=rgba('#FFE39A',brake);c.lineWidth=7;c.stroke();
  for(let i=0;i<22;i++){const k=(t*2.6+hash(i+(s>0?0:50)))%1,a=a0-.3+.6*hash(i+9),r=G.r*(1+.02*i%3),tx=Math.sin(a),ty=-Math.cos(a),sp=70+190*hash(i+3),x=Math.cos(a)*r+tx*k*sp+Math.cos(a)*k*60,y=Math.sin(a)*r+ty*k*sp+Math.sin(a)*k*60;c.strokeStyle=rgba('#FFD98A',brake*(1-k));c.lineWidth=5*(1-k)+1;c.beginPath();c.moveTo(x,y);c.lineTo(x+tx*24,y+ty*24);c.stroke()}}c.restore()}
 // spin arrow around the pole
 const sa=out(t,40.3,40.8)*(1-seg(t,43.5,43.9));if(sa>0){const len=lerp(1.5,.62,io(t,41.2,43.2));c.save();c.globalAlpha=sa;c.strokeStyle=c.fillStyle=C.cream;c.lineWidth=13;c.lineCap='round';c.translate(G.x,G.y);const a0=Math.PI*.5+len/2,R=G.r*.62;c.beginPath();c.arc(0,0,R,a0-len,a0);c.stroke();const e=a0-len;c.translate(Math.cos(e)*R,Math.sin(e)*R);c.rotate(e-Math.PI/2);c.beginPath();c.moveTo(38,0);c.lineTo(-6,-26);c.lineTo(-6,26);c.fill();c.restore()}
 // Moon
 if(t>36.95){let x,y,r;const a=E.out(seg(t,36.95,37.75)),b=io(t,38.35,39.4),away=io(t,43.9,46.1),th=io(t,46.0,46.9),gr=E.io(seg(t,46.75,48.5)),ex=E.io(seg(t,48.8,49.45));
  x=lerp(1700,560,a)-22*seg(t,37.75,38.9);y=lerp(1500,740,a);r=lerp(640,410,a);x=lerp(x,540,b);y=lerp(y,455,b);r=lerp(r,98,b);y-=95*away;
  y=lerp(y,745,th)-gr*500;r=lerp(r,150,th);x=lerp(x,880,ex);y=lerp(y,330,ex);r=lerp(r,62,ex);
  // pull lines between Moon and sea
  const pl=out(t,39.3,39.7)*(1-seg(t,43.4,43.8));if(pl>0){c.save();c.globalAlpha=pl;for(let i=0;i<5;i++){const u=(i-2)/2,x0=G.x+u*92+Math.cos(ba)*G.r*1.15,y0=G.y-G.r*(1.5-.32*u*u)+18*0,x1=x+u*62,y1=y+r*1.12;for(let j=0;j<6;j++){const k=(j/6+t*.55)%1;c.fillStyle=rgba('#FFE9C4',Math.sin(k*Math.PI));circ(c,lerp(x0,x1,k),lerp(y0,y1,k),5.5);c.fill()}}c.restore()}
  if(away>0&&th<1){const o=clamp(1-th*4);for(let i=0;i<3;i++){const yy=455-95*away*i/3;c.save();c.globalAlpha=.30*o*away;c.setLineDash([10,12]);c.lineWidth=4;c.strokeStyle=C.cream;circ(c,540,yy,98);c.stroke();c.restore()}arrow(c,690,520,690,520-190*away-20,rgba('#FFB52E',clamp(1-th*4)*seg(away,0,.2)),12)}
  // thumb
  if(th>0&&t<49.5){const tipY=lerp(1950,900,E.out(seg(t,46.0,46.8)))+1500*E.in(seg(t,48.7,49.2));hand(c,540,tipY,gr*500);
   const ro=out(t,46.8,47.2)*(1-seg(t,48.55,48.8));if(ro>0){c.save();c.globalAlpha=ro;const X=700,b0=900;c.fillStyle=C.cream;c.fillRect(X-22,b0-3,44,6);c.restore();if(gr>.06)arrow(c,X,b0,X,b0-500*gr,rgba('#FFB52E',ro*seg(gr,.06,.15)),12)}}
  moon(c,x,y,r,{rot:.15*Math.sin(t*.3)+(1-a)*1.2});
  const l1=out(t,44.9,45.3)*(1-seg(t,48.45,48.75));if(l1>0){const m=io(t,46.0,46.7);text(c,'3.8 cm',lerp(728,738,m),lerp(440,700,m),82,{align:'left',col:C.gold,a:l1});text(c,'every year',lerp(728,738,m),lerp(494,754,m),44,{align:'left',w:600,a:l1})}}
 const ns=out(t,39.8,40.2)*(1-seg(t,45.5,45.8));text(c,'not to scale',540,1322,30,{w:600,a:ns*.7});
 // drift
 const q=out(t,49.05,49.4)*(1-seg(t,50.62,50.8));if(q>0){const k=E.io(seg(t,49.1,50.25)),m=Math.round(70*(1-k));text(c,m?m+' million':'Today',420,290,98,{a:q});text(c,m?'years ago':'',420,346,46,{w:600,a:q});const mi=Math.round(23.5*60+30*k);text(c,`1 day = ${Math.floor(mi/60)} h ${String(mi%60).padStart(2,'0')} min`,540,1230,88,{col:C.gold,a:q})}
}
// ---------- bedroom ----------
const FL=[[51.35,'57','58'],[52.35,'58','59'],[56.6,'59','00'],[58.75,'00','01']];
function card(c,x,y,w,h,s,t0,t,s0){ // split-flap digit pair
 const k=seg(t,t0,t0+.34),face=(str,top)=>{c.save();c.beginPath();top?c.rect(-w/2-2,-h/2-2,w+4,h/2+1):c.rect(-w/2-2,1,w+4,h/2+4);c.clip();rr(c,-w/2,-h/2,w,h,22);c.fillStyle=lin(c,0,-h/2,0,h/2,top?[[0,'#3A2A5E'],[1,'#2E2150']]:[[0,'#241943'],[1,'#33255A']]);c.globalAlpha=1;c.fill();if(top){c.fillStyle='rgba(58,42,94,1)'}text(c,str,0,h*.262,h*.80,{col:'#FFF1DC',track:-4,a:seg(t,51.28,51.5)});c.restore()};
 c.save();c.translate(x,y);face(s,true);face(k<1?s0:s,false);if(k<1){if(k<.5){c.save();c.scale(1,Math.max(.01,Math.cos(k*Math.PI)));face(s0,true);c.restore()}else{c.save();c.scale(1,Math.max(.01,-Math.cos(k*Math.PI)));face(s,false);c.restore()}}
 c.fillStyle='#120A2B';c.fillRect(-w/2,-2.5,w,5);c.fillRect(-w/2-4,-12,10,24);c.fillRect(w/2-6,-12,10,24);c.restore()}
const VINE=spline([[1010,1262],[930,1236],[884,1180],[872,1060],[846,936],[760,902],[640,908],[520,896],[400,906],[300,900],[226,930],[206,1010],[214,1100],[196,1190],[120,1236],[40,1262]],14);
function vine(c,t){const k=io(t,53.0,55.9);if(k<=0)return;const n=Math.floor(k*(VINE.length-1));c.strokeStyle='#3E8E63';c.lineWidth=9;c.lineCap='round';c.lineJoin='round';c.beginPath();for(let i=0;i<=n;i++)i?c.lineTo(...VINE[i]):c.moveTo(...VINE[i]);c.stroke();
 for(let i=3;i<=n;i+=5){const g=E.back(clamp((n-i)/16)),p=VINE[i],q=VINE[Math.min(VINE.length-1,i+1)],a=Math.atan2(q[1]-p[1],q[0]-p[0])+((i%2)?1:-1)*(.9+.4*hash(i))+Math.sin(t*1.5+i)*.05,s=(34+16*hash(i+2))*g;if(s<=0)continue;c.save();c.translate(p[0],p[1]);c.rotate(a);c.fillStyle=i%3?'#58B87A':'#7FD08A';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(s*.5,-s*.5,s*1.1,0);c.quadraticCurveTo(s*.5,s*.5,0,0);c.fill();c.strokeStyle='rgba(27,80,60,.5)';c.lineWidth=2.5;c.beginPath();c.moveTo(4,0);c.lineTo(s*.9,0);c.stroke();c.restore();
  if(i%4==3&&g>.9){c.save();c.translate(p[0]+8,p[1]-16);for(let f=0;f<5;f++){c.rotate(TAU/5);c.fillStyle='#FF9E8C';c.beginPath();c.ellipse(0,-10,7,10,0,0,TAU);c.fill()}c.fillStyle=C.gold;circ(c,0,0,6);c.fill();c.restore()}}}
function sceneD(c,t){const pb=E.io(seg(t,50.7,51.5)),PZ=Math.exp((1-pb)*Math.log(3.5));c.save();c.translate(540,lerp(960,470,pb));c.scale(PZ,PZ);c.translate(-540,-470);const ding=t-56.6,fl=ding>0?Math.exp(-ding*1.5):0;
 c.fillStyle=lin(c,0,0,0,H,[[0,'#3B2468'],[.6,'#2C1A55'],[1,'#1B1036']]);c.fillRect(0,0,W,H);c.fillStyle='rgba(255,241,220,.03)';for(let i=0;i<14;i+=2)c.fillRect(i*80,0,80,1240);
 // window
 const wx=170,wy=170,ww=740,wh=600,warp=io(t,53.0,55.9);c.save();rr(c,wx,wy,ww,wh,30);c.clip();c.save();c.translate(wx+ww/2-540,wy+wh/2-960);space(c,t,{rot:.06*(t-50)+warp*7.5,a:1});c.restore();
 if(pb>=1)moon(c,735,325,58,{rot:.15*Math.sin(t*.3)});
 // drifting hills outside
 for(let i=0;i<3;i++){c.fillStyle=['#2B1C5C','#23174D','#1A113E'][i];c.beginPath();c.moveTo(wx,800);for(let x=wx;x<=wx+ww;x+=12)c.lineTo(x,680+i*34-34*Math.sin(x*.008+i*2+warp*(6+i*3))-14*Math.sin(x*.021+i+warp*9));c.lineTo(wx+ww,800);c.fill()}
 c.restore();c.lineWidth=26;c.strokeStyle='#F2C9A0';rr(c,wx,wy,ww,wh,30);c.stroke();c.lineWidth=5;c.strokeStyle='rgba(91,31,92,.5)';rr(c,wx+14,wy+14,ww-28,wh-28,20);c.stroke();c.fillStyle='#F2C9A0';rr(c,wx-50,wy+wh-12,ww+100,50,12);c.fill();
 // window text
 const yr=out(t,53.0,53.3)*(1-seg(t,56.1,56.45));if(yr>0){const n=Math.round(2e8*Math.pow(warp,1.4)/1e5)*1e5;text(c,'+ '+(t>55.85?2e8:n).toLocaleString('en-US'),540,540,92,{a:yr,stroke:16,strokeCol:'#171040'});text(c,'years',540,610,60,{w:600,a:yr,stroke:12,strokeCol:'#171040'})}
 const h=pop(t,56.75,.5);if(h>0){c.save();c.translate(540,570);c.scale(h,h);text(c,'hour 25',0,30,164,{col:C.gold,stroke:20,strokeCol:'#171040',track:-3});c.restore()}
 // curtains
 for(const s of[-1,1]){c.save();c.translate(540,0);c.scale(s,1);for(let i=0;i<4;i++){const x=372+i*48,sw=Math.sin(t*.9+i)*5;c.fillStyle=['#C5455A','#E65A5F','#C5455A','#A93A58'][i];c.beginPath();c.moveTo(x-6,118);c.bezierCurveTo(x+sw,400,x-16+sw,650,x-4+sw*2,905);c.lineTo(x+56+sw*2,905);c.lineTo(x+56,118);c.fill()}c.restore()}
 c.fillStyle='#F2C9A0';rr(c,60,96,960,24,12);c.fill();
 // table
 c.fillStyle=lin(c,0,1240,0,1920,[[0,'#9A5A48'],[.07,'#7C4242'],[1,'#3A1E40']]);c.fillRect(0,1240,W,700);c.fillStyle='#C98262';c.fillRect(0,1232,W,20);c.fillStyle='rgba(27,16,54,.28)';rr(c,70,1330,940,300,20);c.fill();
 c.fillStyle='rgba(27,16,54,.35)';c.beginPath();c.ellipse(540,1246,360,14,0,0,TAU);c.fill();
 // desk globe stand + shell
 const gk=E.io(seg(t,50.7,51.5));{c.strokeStyle='#F2C9A0';c.lineWidth=9;c.beginPath();c.arc(112,1085,96,-.6,2.6);c.stroke();c.lineWidth=12;c.beginPath();c.moveTo(130,1180);c.lineTo(130,1226);c.stroke();c.fillStyle='#F2C9A0';rr(c,76,1220,108,16,8);c.fill()}
 shell(c,950,1238,250,{pal:STONE,dead:1,open:0});
 // clock
 glow(c,540,1070,560,'#FFB52E',.14+.5*fl);const hop=ding>0&&ding<.35?-14*Math.sin(ding/.35*Math.PI):0;c.save();c.translate(0,hop);
 c.fillStyle='#8E2F4B';for(const x of[300,780]){rr(c,x-34,1205,68,34,10);c.fill()}rr(c,226,918,628,300,56);c.fillStyle=lin(c,0,918,0,1218,[[0,'#FF7D68'],[.5,'#F2574F'],[1,'#C23B50']]);c.fill();c.lineWidth=5;c.strokeStyle='rgba(255,224,200,.6)';rr(c,234,926,612,284,50);c.stroke();rr(c,262,950,556,236,34);c.fillStyle='#120A2B';c.fill();
 let m=['57','57',0];for(const f of FL)if(t>=f[0])m=[f[2],f[1],f[0]];const hr=t>=56.6;card(c,402,1068,244,206,hr?'24':'23',56.6,t,'23');card(c,678,1068,244,206,m[0],m[2]||-9,t,m[1]);
 c.fillStyle=(t%1)<.55?C.gold:'rgba(255,181,46,.35)';circ(c,540,1036,9);c.fill();circ(c,540,1100,9);c.fill();
 const jy=ding>0&&ding<.6?-70*Math.sin(ding/.6*Math.PI):0;const wake=t>56.6;
 dino(c,470,918+jy,.21,{pal:TOY,t:t*.7,walk:.1,neck:wake?lerp(.85,0,E.out(clamp(ding/.3))):io(t,51.5,53.2)*.85,blink:wake?(((t*.8)%1.7)<.12?1:0):seg(t,52.2,52.7)});
 if(t>52.9&&t<56.5)for(let i=0;i<3;i++){const k=((t-52.9)*.55+i/3)%1;text(c,'z',620+k*70+Math.sin(k*6)*10,870-k*110,24+30*k,{a:Math.sin(k*Math.PI)*.9})}
 c.restore();vine(c,t);
 if(ding>0&&ding<1.2){c.save();c.globalCompositeOperation='screen';for(let j=0;j<2;j++){const k=clamp((ding-j*.16)/.9);if(k>0&&k<1){c.strokeStyle=rgba('#FFD98A',.7*(1-k));c.lineWidth=16*(1-k)+2;rr(c,226-k*260,918-k*260,628+k*520,300+k*520,56+k*230);c.stroke()}}c.restore()}
 // Earth shrinks into the desk globe
 c.restore();if(pb<1)moon(c,lerp(880,735,pb),lerp(330,325,pb),lerp(62,58,pb),{rot:.15*Math.sin(t*.3)});
 globe(c,lerp(540,112,gk),lerp(730,1085,gk)-120*Math.sin(gk*Math.PI),lerp(320,80,gk),{lon:LON(t),lat:14,age:0,halo:1-gk>0.02?1:0});
}
module.exports={sceneC,sceneD,MAIN};
