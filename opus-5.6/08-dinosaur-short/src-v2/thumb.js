// Short cover, 1080x1920: a question, no answer. Key content stays inside the middle 3:4 area.
const {createCanvas,W,H,C,text,rr,lin,glow,rgba}=require('./lib');const {land}=require('./scenesA');
const cv=createCanvas(W,H),c=cv.getContext('2d');
c.fillStyle='#6B1F63';c.fillRect(0,0,W,H);c.save();c.translate(0,165);land(c,4.7);c.restore();
c.fillStyle=lin(c,0,1700,0,1920,[[0,'#1C8E9C'],[1,'#0A5068']]);c.fillRect(0,1700,W,220);
c.fillStyle=lin(c,0,0,0,900,[[0,'rgba(43,12,60,.75)'],[1,'rgba(43,12,60,0)']]);c.fillRect(0,0,W,900);
text(c,'AN EXTRA',540,390,190,{stroke:34,strokeCol:'#2B0C3C',track:-4});
text(c,'WEEK?',540,605,245,{stroke:38,strokeCol:'#2B0C3C',col:C.gold,track:-4});
const D=['M','T','W','T','F','S','S'];D.forEach((d,i)=>{const x=150+i*130,y=1680+(i%2?10:-10);c.save();c.translate(x,y);c.rotate((i-3)*.03);rr(c,-56,-62,112,136,18);c.fillStyle='rgba(27,16,54,.45)';c.fill();rr(c,-56,-74,112,136,18);c.fillStyle=C.cream;c.fill();c.save();c.clip();c.fillStyle=C.coral;c.fillRect(-56,-74,112,36);c.restore();text(c,d,0,44,82,{col:C.ink});c.restore()});
require('fs').writeFileSync(__dirname+'/../out/cover.jpg',cv.toBuffer('image/jpeg',94));
