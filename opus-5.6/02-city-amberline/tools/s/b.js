await ev(()=>{AMB.titleCam(0);AMB.frame3D(1/60);AMB.renderOnce();}); await snap('title');
await ev(()=>AMB.begin(true)); log(await ev(()=>{AMB.step(60*8);return AMB.draw()})); await snap('g1');
log(await ev(()=>{AMB.step(60*4);return AMB.draw()+' '+JSON.stringify([AMB.pl.x,AMB.pl.z,AMB.ms.Q.cur?.title, AMB.cars.length])})); await snap('g2');
await ev(()=>{const c=AMB.cars.find(c=>c.gift);AMB.pl.x=c.x;AMB.pl.z=c.z+2;AMB.I.hit.KeyE=true;AMB.step(60);AMB.I.k.KeyW=1;AMB.step(100);}); log(await ev(()=>AMB.draw()+' v'+Math.hypot(AMB.pl.vx,AMB.pl.vz))); await snap('g3');
