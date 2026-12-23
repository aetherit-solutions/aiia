// pause, death, results, workbench, settings persistence, continue
const w = (p, t) => p.waitForTimeout(t);
export default async ({ p, ev, step, shot }) => { await step(60); await ev(`G.hud.clearOver();G.R.fx.fade=1`); await ev(`G.mode='pause';G.hud.pause()`); await w(p, 600); await shot('sc_pause');
  await ev(`G.hud.clearOver();G.mode='play';G.pl.inv=0;G.pl.hurt(999)`); await step(90); for (let i = 0; i < 8; i++) { await ev('G.draw(.1)'); } await w(p, 1500); await shot('sc_dead'); console.log('mode', await ev('G.mode+" "+G.hud.page'));
  await ev(`G.respawn();G.mode='play'`); await step(30); await ev(`Object.assign(G.stats,{kills:41,shots:200,hits:121,time:318,heads:14,shocks:9,leaf:2,chain:4});G.finish()`); await w(p, 1500); await shot('sc_win'); console.log('mode', await ev('G.mode+" "+G.hud.page'));
  await ev(`G.mi=4;G.hud.results(true)`); await w(p, 900); await shot('sc_end'); await ev(`G.mi=0`);
  // settings kept, continue at a checkpoint
  await ev(`G.opt.fov=95;G.saveOpt();G.menuGo('mis',2)`); await p.waitForFunction('G.mode==="play"||G.mode==="pause"'); await ev(`G.enter(2);G.guns.give('longpin',7);void 0`); await step(120); console.log('saved', await ev(`localStorage.getItem('n9.save')`));
  const u = p.url().replace(/l=[^&]*&nav=1/, 'x=1'); await p.goto(u); await p.waitForFunction('window.READY'); console.log('fov', await ev('G.opt.fov')); await w(p, 1200); await p.screenshot({ path: 'shots/sc_menu2.jpg' }); await ev(`G.menuGo('cont')`); await p.waitForFunction('G.mode==="play"||G.mode==="pause"', null, { timeout: 120000 }); console.log('cont', await ev(`JSON.stringify([G.mi,G.stage,G.pl.p.toArray().map(Math.round),G.guns.s.map(x=>x.have+':'+x.res)])`)); };
