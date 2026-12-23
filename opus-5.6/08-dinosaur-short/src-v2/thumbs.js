// Short cover options 3 to 5, 1080x1920
const L=require('./lib');const {createCanvas,loadImage}=require('@napi-rs/canvas');const {W,H,C,text,rr,lin,rad,glow,rgba,hash,circ,TAU}=L;
const {moon,stars}=require('./space');const {shell,geo}=require('./shell');const {dino}=require('./dino');const fs=require('fs');
const big=(c,s,y,size,col=C.cream)=>text(c,s,540,y,size,{stroke:size*.17,strokeCol:'#170A30',col,track:-4});
const save=(cv,n)=>fs.writeFileSync(__dirname+`/../out/${n}.jpg`,cv.toBuffer('image/jpeg',94));
const night=c=>{c.fillStyle=lin(c,0,0,0,H,[[0,'#120A2B'],[.6,'#3A1C66'],[1,'#8A3A6A']]);c.fillRect(0,0,W,H);stars(c,2,{a:1})};
{ // the Moon as the thief
 const cv=createCanvas(W,H),c=cv.getContext('2d');night(c);
 glow(c,640,900,760,'#FFE2B0',.55);moon(c,640,930,335,{rot:.1});
 // burglar mask
 c.save();c.translate(640,870);c.scale(.96,.96);c.rotate(-.06);c.fillStyle='#1B1036';c.beginPath();c.moveTo(-352,-50);c.quadraticCurveTo(0,-128,352,-50);c.lineTo(346,62);c.quadraticCurveTo(190,140,0,62);c.quadraticCurveTo(-190,140,-346,62);c.closePath();c.fill();
 for(const x of[-135,135]){c.fillStyle='#FFF7E8';c.beginPath();c.ellipse(x,8,82,56,0,0,TAU);c.fill();c.fillStyle='#1B1036';circ(c,x-34,22,30);c.fill();c.fillStyle='#fff';circ(c,x-44,12,9);c.fill()}c.restore();
 c.strokeStyle='#4A2A4E';c.lineWidth=16;c.lineCap='round';c.beginPath();c.arc(620,1012,90,.25,2.3);c.stroke();
 c.fillStyle='#2B1240';c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=20)c.lineTo(x,1640-30*Math.sin(x*.006+.5));c.lineTo(W,H);c.fill();
 dino(c,250,1690,.66,{walk:.1,t:1,neck:0});
 ['M','T','W','T','F','S','S'].forEach((d,i)=>{const x=990-i*62,y=1300+i*46+(i%2?14:-10);c.save();c.translate(x,y);c.rotate((hash(i+2)-.5)*.7);rr(c,-42,-48,84,100,14);c.fillStyle=C.cream;c.fill();c.save();c.clip();c.fillStyle=C.coral;c.fillRect(-42,-48,84,26);c.restore();text(c,d,0,36,58,{col:C.ink});c.restore()});
 big(c,'WHO STOLE',330,176);big(c,'A WEEK?',535,220,C.gold);save(cv,'cover-3-moon-thief')}
{ // the clam in a spotlight
 const cv=createCanvas(W,H),c=cv.getContext('2d');c.fillStyle=lin(c,0,0,0,H,[[0,'#071B33'],[.55,'#0B4A66'],[1,'#051627']]);c.fillRect(0,0,W,H);
 c.save();c.globalCompositeOperation='screen';c.fillStyle=lin(c,0,0,0,1650,[[0,'rgba(160,255,240,.42)'],[1,'rgba(160,255,240,.05)']]);c.beginPath();c.moveTo(400,0);c.lineTo(680,0);c.lineTo(980,1700);c.lineTo(100,1700);c.fill();c.restore();
 c.fillStyle='#0A3345';c.beginPath();c.ellipse(540,1780,760,190,0,0,TAU);c.fill();c.fillStyle='rgba(160,255,240,.22)';c.beginPath();c.ellipse(540,1690,400,62,0,0,TAU);c.fill();
 glow(c,540,1150,700,'#7DF0C8',.5);const sh=870;shell(c,520,1690,sh,{t:1,open:.9});
 c.save();c.globalCompositeOperation='screen';c.lineCap='round';for(let i=0;i<16;i++){const g=geo(.16+i*.052,sh);c.strokeStyle=rgba(i%2?'#7DF0C8':'#FFD25E',.75);c.lineWidth=7;c.beginPath();c.ellipse(520+g.x,1690+g.y,g.w,g.w*.2,0,.1,Math.PI-.1);c.stroke()}c.restore();
 for(let i=0;i<18;i++){c.strokeStyle='rgba(233,255,248,.45)';c.lineWidth=4;circ(c,120+hash(i)*840,700+hash(i+30)*900,6+16*hash(i+9));c.stroke()}
 big(c,'WHAT DID IT',310,164);big(c,'COUNT?',525,250,C.gold);save(cv,'cover-4-clam')}
(async()=>{ // hour 25
 const im=await loadImage('/tmp/d/bed.png');const p=createCanvas(W,H),q=p.getContext('2d');q.drawImage(im,0,0);q.save();rr(q,186,186,708,566,18);q.clip();q.fillStyle='#1A1346';q.fillRect(186,186,708,570);q.fillStyle='#2B1C5C';q.beginPath();q.moveTo(186,760);for(let x=186;x<=900;x+=10)q.lineTo(x,690-30*Math.sin(x*.009));q.lineTo(900,760);q.fill();q.restore();
 const cv=createCanvas(W,H),c=cv.getContext('2d');c.fillStyle='#2C1A55';c.fillRect(0,0,W,H);c.save();c.translate(540,1270);c.scale(1.42,1.42);c.translate(-540,-1068);c.drawImage(p,0,0);c.restore();
 c.fillStyle=lin(c,0,0,0,900,[[0,'rgba(20,10,48,.92)'],[.65,'rgba(20,10,48,.7)'],[1,'rgba(20,10,48,0)']]);c.fillRect(0,0,W,900);
 // the clock shows the impossible hour
 big(c,'A 25-HOUR',340,188);big(c,'DAY?',575,270,C.gold);save(cv,'cover-5-hour-25')})();
