const L=require('./lib');const {dino}=require('./dino');const {shell,section,STONE}=require('./shell');const {globe,moon,space}=require('./space');const fs=require('fs');
const cv=L.createCanvas(2160,1920),c=cv.getContext('2d');c.fillStyle='#F4685B';c.fillRect(0,0,1080,1920);
dino(c,430,900,1,{walk:.1,t:1});dino(c,430,1800,1,{walk:.6,neck:1,t:1});
c.translate(1080,0);space(c,1);const p=globe(c,280,300,230,{lon:47,lat:10});moon(c,780,300,220);shell(c,280,1500,640,{extra:[1,1,1],t:1});shell(c,620,1500,640,{pal:STONE,dead:1,open:0});section(c,920,1500,640);globe(c,280,740,150,{lon:0,lat:90});globe(c,700,700,150,{lon:30,lat:15,age:0});
fs.writeFileSync('out/t1.png',cv.toBuffer('image/png'));
