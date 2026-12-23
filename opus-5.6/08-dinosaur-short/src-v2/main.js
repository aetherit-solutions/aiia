const L=require('./lib');const {W,H,TAU,clamp,lerp,seg,E,io,out,pop,C,text,measure,circ,createCanvas,hash}=L;
const {sceneA,sceneB,TAUT,D}=require('./scenesA');const {sceneC,sceneD}=require('./scenesB');
const OFF=.3,DUR=67.5;
const S=JSON.parse(require('fs').readFileSync(__dirname+'/../audio/words.json'));
// caption chunks: up to ~17 characters, never across punctuation
const CH=[];for(const s of S){let cur=[];const push=()=>{if(cur.length)CH.push(cur);cur=[]};s.words.forEach((w,i)=>{const len=cur.reduce((a,b)=>a+b.w.length+1,0)+w.w.length;if(cur.length&&len>20&&w.w!=='shell,')push();cur.push({w:w.w,s:w.s+OFF,e:w.e+OFF});if(/[,.:]$/.test(w.w))push()});push()}
// do not leave one short word alone if it fits with its neighbour
CH.forEach((ch,i)=>{const n=CH[i+1];ch.t0=ch[0].s-.04;ch.t1=n?Math.min(n[0].s-.04,ch[ch.length-1].e+.45):ch[ch.length-1].e+.7});
function captions(c,t){const ch=CH.find(q=>t>=q.t0&&t<q.t1);if(!ch)return;const SZ=80,g=22;const ws=ch.map(w=>measure(c,w.w,SZ)),tot=ws.reduce((a,b)=>a+b,0)+g*(ws.length-1);const k=lerp(.86,1,E.out(seg(t,ch.t0,ch.t0+.14)));let x=-tot/2;c.save();c.translate(540,1462);c.scale(k,k);
 const pos=ws.map(w=>{const q=x;x+=w+g;return q});ch.forEach((w,i)=>text(c,w.w,pos[i],0,SZ,{align:'left',stroke:20,strokeCol:'#1B1036',col:C.cream}));
 ch.forEach((w,i)=>{const nx=ch[i+1];const on=t>=w.s-.03&&(!nx||t<nx.s-.03);text(c,w.w,pos[i],0,SZ,{align:'left',col:on?C.gold:C.cream})});c.restore()}
const grain=(()=>{const q=createCanvas(270,270),x=q.getContext('2d'),d=x.createImageData(270,270);for(let i=0;i<d.data.length;i+=4){const v=hash(i*.37)*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=13}x.putImageData(d,0,0);return q})();
const tmp=createCanvas(W,H),tc=tmp.getContext('2d');
function draw(c,r){const t=TAUT(r);c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 if(t<17.45)sceneA(c,t);
 if(t>=16.85&&t<25.55){const k=E.io(seg(t,16.85,17.4));if(k<1){tc.setTransform(1,0,0,1,0,0);sceneB(tc,t);c.save();circ(c,505,960,k*1350);c.clip();c.drawImage(tmp,0,0);c.restore();c.lineWidth=16;c.strokeStyle=C.cream;circ(c,505,960,k*1350);c.stroke()}else sceneB(c,t)}
 if(t>=25.55&&t<50.7)sceneC(c,t);
 if(t>=50.7){const k=seg(t,50.7,50.95);if(k<1){sceneC(c,t);tc.setTransform(1,0,0,1,0,0);sceneD(tc,t);c.save();c.globalAlpha=k;c.drawImage(tmp,0,0);c.restore()}else sceneD(c,t)}
 captions(c,r);
 c.save();const f=Math.floor(r*12);c.fillStyle=c.createPattern(grain,'repeat');const ox=hash(f)*270,oy=hash(f+9)*270;c.translate(-ox,-oy);c.fillRect(0,0,W+270,H+270);c.restore()}
module.exports={draw,DUR,OFF,CH,W,H};
if(require.main===module){const fs=require('fs'),a=process.argv.slice(2).map(Number),n=a.length,cols=Math.min(n,5),s=.37,cv=createCanvas(Math.round(W*s)*cols,Math.round(H*s)*Math.ceil(n/cols)),o=cv.getContext('2d'),f=createCanvas(W,H),c=f.getContext('2d');
 a.forEach((t,i)=>{const t0=Date.now();draw(c,t);o.drawImage(f,(i%cols)*Math.round(W*s),Math.floor(i/cols)*Math.round(H*s),W*s,H*s);console.log(t,Date.now()-t0,'ms')});fs.writeFileSync(__dirname+'/../out/sheet.png',cv.toBuffer('image/png'))}
