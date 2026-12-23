await ev(()=>{AMB.begin(true);AMB.step(60*7);AMB.ms.Q.g=null;AMB.ms.Q.cur=null;AMB.ms.Q.n=1;AMB.ms.refresh();AMB.G.cut=null;AMB.pl.frozen=0;document.querySelector('#big').style.opacity=0;AMB.hud.hideSub();
 window.go=(x,z,h,hr,car)=>{ AMB.G.hour=hr; AMB.warp(x,z,h); if(car){const c=AMB.makeCar(car,x,z,h);AMB.enter(c);AMB.step(45);} AMB.population(AMB.pl,true); AMB.stepPeds(1/60,AMB.pl,AMB.pl,true); AMB.step(60); for(let i=0;i<8;i++)AMB.hud.hudStep(.5); return AMB.draw(); }; });
const S=[['n_old',[-343.2,-50,Math.PI,13]],['n_down',[-23,-150,Math.PI,16.5,'vesper']],['n_night',[-14,60,Math.PI,21.5,'corvo']],['n_dusk',[80,-60,.2,18.9]],['n_res',[-130,-330,Math.PI/2,10,'drom']],['n_dock',[356,150,.6,11]],['n_hill',[36,-868,.1,18.2]],['n_park',[-150,30,1.2,12]]];
for(const [n,a] of S){ log(n,await ev(a=>go(...a),a)); await snap(n); }
await ev(()=>{AMB.hud.hudStep(1);AMB.pause();}); await snap('n_map');
