await ev(()=>{AMB.begin(true);AMB.step(30);const Q=AMB.ms.Q;Q.g=null;Q.cur=null;AMB.G.cut=null;AMB.pl.frozen=0;AMB.hud.hideSub();AMB.ms.refresh();AMB.G.hour=22;AMB.warp(80,-150,Math.PI);const c=AMB.makeCar('vesper',78,-150,Math.PI);AMB.enter(c);AMB.step(120);AMB.draw();}); await snap('q_a');
await ev(()=>{const c=AMB.pl.car;AMB.at([c.x+9,c.y+8,c.z+3],[c.x,c.y,c.z-10],60);}); await snap('q_top');
await ev(()=>{AMB.G.hour=17.5;AMB.step(60);AMB.setQuality('medium');AMB.step(5);AMB.draw();}); await snap('q_med');
await ev(()=>{AMB.setQuality('low');AMB.step(5);AMB.draw();}); await snap('q_low');
log(await ev(()=>{const g=AMB.G.renderer.getContext();return 'glerr '+g.getError()+' lost '+g.isContextLost()+' '+AMB.G.renderer.info.programs.length}));
await ev(()=>{AMB.step(60);AMB.draw();}); await snap('q_low2');
await ev(()=>{AMB.setQuality('high');AMB.step(5);AMB.draw();}); await snap('q_hi');
