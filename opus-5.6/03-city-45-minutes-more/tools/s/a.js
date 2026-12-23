await ev(()=>{ const r=T.RNG(5); let i=0; for(const t of T.TYPES){ T.cars.push({id:i,type:t,x:-60+i*3.1,y:0,z:270,h:i%2?.5:2.6,color:T.col(T.MODELS[t].paint||T.PAINT[(i*3)%13]),hp:100,lights:1,steer:.3}); i++; } });
log(await ev(()=>T.shot([-47,2.2,280],[-48,.7,270],15.5,55))); await snap('cars1');
log(await ev(()=>T.shot([-54.5,1.7,275.5],[-57.3,.7,270],15.5,50))); await snap('cars2');
await ev(()=>{ const C={skin:'#c68a5e',hairC:'#1b1512',top:'#efe6d2',bot:'#2f5a5a',shoe:'#7a4a2c',jack:'#d99a2b',acc:'#6d4f86',fem:1,age:.3}; const k=Object.keys(T.LOOKS); const r=T.RNG(3); T.P=k.map((n,i)=>{ let p; if(n==='ilka') p=new T.Person(T.scene,n,C,.95); else {p=T.randomPerson(T.scene,r); } p.x=-52+i*.85; p.y=.16; p.z=284; p.h=Math.PI; p.setLod(1); return p; }); for(const p of T.P){ const i=T.P.indexOf(p); for(let q=0;q<40;q++) p.animate(1/30, i%3==0?0:i%3==1?1.4:5); } });
log(await ev(()=>T.shot([-47,1.5,279],[-47,1.05,284],15.5,50))); await snap('ppl1');
log(await ev(()=>T.shot([-51.8,1.65,282.6],[-51.8,1.55,284],15.5,30))); await snap('face1');
log(await ev(()=>T.shot([-50.4,1.65,282.4],[-50.4,1.5,284],15.5,45))); await snap('face2');
