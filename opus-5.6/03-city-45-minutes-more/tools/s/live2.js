// real-time play with real key presses, software rendering, low quality
const W=ms=>new Promise(r=>setTimeout(r,ms)); const T=async g=>{const t0=await ev(()=>AMB.G.t);await p.waitForFunction(([a,b])=>AMB.G.t>a+b,[t0,g],{timeout:200000,polling:200});};
const st=async n=>log(n,JSON.stringify(await ev(()=>({s:AMB.state(),x:AMB.pl.x|0,z:AMB.pl.z|0,car:AMB.pl.car?.type,v:AMB.pl.car?Math.hypot(AMB.pl.vx,AMB.pl.vz)|0:0,b:+AMB.boost.v.toFixed(2),fps:+(AMB.G.fps||0).toFixed(1),n:AMB.ms.Q.n,cur:AMB.ms.Q.cur?.title,m:AMB.pl.money,prompt:document.querySelector('#prompt').textContent}))));
await W(2500); await snap('l1'); await p.click('#bnew'); await W(5000); await snap('l2');
for(let i=0;i<40;i++){await p.keyboard.press('Enter',{delay:300});await W(200);if(await ev(()=>!AMB.pl.frozen&&!AMB.G.cut))break;} await st('begun');
await ev(()=>{AMB.step(400);const c=AMB.cars.find(c=>c.gift);AMB.warp(c.x,c.z+2.2,3.1);}); await T(.5); await st('near pip'); await p.keyboard.press('KeyE',{delay:500}); await T(2); await st('in');
await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft'); await T(2.2); await snap('l3'); await st('boost'); await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW');
await p.keyboard.press('KeyM',{delay:500}); await p.waitForFunction(()=>AMB.state()==='pause'); await W(400); await snap('l4'); await p.click('#bres'); await T(.5); await st('resumed');
await ev(()=>{const Q=AMB.ms.Q;Q.g=null;Q.cur=null;Q.n=2;AMB.pl.money=1500;AMB.hud.H.marks=[];AMB.ms.refresh();const c=AMB.pl.car;c.x=-463;c.z=-62;c.h=1.57;c.vx=c.vz=0;AMB.cam.snap=1;}); await T(.6); await st('garage'); await p.keyboard.press('KeyF',{delay:600}); await W(900); await st('shop'); await snap('l5');
await p.locator('#shopl button').nth(1).click(); await p.locator('#shopl button').nth(2).click(); await W(300); await snap('l6'); await p.click('#shopx'); await T(1); await st('out');
await ev(()=>{AMB.exit(true);AMB.warp(-14,150,0);}); await T(1); await p.keyboard.press('KeyT',{delay:500}); await T(1); await snap('l7'); await st('called'); log(await ev(()=>JSON.stringify(AMB.F)));
await p.reload(); await p.waitForFunction('window.READY',null,{timeout:180000}); await W(500); await p.click('#bcont'); await W(2500); await st('continued'); log(await ev(()=>JSON.stringify(AMB.F))); await snap('l8');
