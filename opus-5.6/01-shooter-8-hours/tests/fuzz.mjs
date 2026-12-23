// random keys, menus, deaths, restarts; looks for exceptions, NaN and falls out of the world
export default async ({ ev, o, p }) => {
  const seed = +(o.seed ?? 1); let bad = 0;
  const r = await ev(`(async()=>{ let s=${seed}*7919; const R=()=>(s=(s*16807)%2147483647)/2147483647; const A=['jump','dash','slide','fire','aim','reload','use','quench','hammer','pot','w1','w2','w3','w4','w5','last']; const out=[]; window.FX=1;
    const b=G.input.bot={down:new Set(),hit:new Set(),mx:0,my:0}; G.diff=1; let deaths=0, resp=0, minY=99, t=0; for(let i=1;i<5;i++) G.guns.give?.(['grog','bellows','longpin','crucible'][i-1],50);
    for(let i=0;i<${o.n ?? 1500};i++){ if(R()<.3){b.mx=R()*2-1;b.my=R()*2-.6;} for(const a of A){ if(R()<.12){ if(R()<.6){b.down.add(a);b.hit.add(a);} else b.down.delete(a);} } G.pl.yaw+=(R()-.5)*.8; G.pl.pitch=Math.max(-1.4,Math.min(1.4,(G.pl.pitch||0)+(R()-.5)*.4));
      try{ step(12); if(i%40===0) G.draw(.016); }catch(e){ out.push('EXC '+e.stack.slice(0,400)); if(out.length>4) break; }
      const P=G.pl.p; if(!(isFinite(P.x)&&isFinite(P.y)&&isFinite(P.z)&&isFinite(G.pl.hp))) { out.push('NaN'); break; } minY=Math.min(minY,P.y);
      if(G.mode==='dead'){ deaths++; G.menuGo?0:0; G.respawn(); G.mode='play'; }
      if(R()<.004){ G.enter(Math.floor(R()*3)); resp++; } if(G.mode==='end') break; if(R()<.002) G.pl.hurt(500,null,'fuzz'); }
    return JSON.stringify({mode:G.mode,st:G.stage,deaths,resp,minY:+minY.toFixed(2),p:G.pl.p.toArray().map(x=>+x.toFixed(1)),kills:G.stats.kills,projs:G.projs.length,foes:G.foes.list.length,picks:G.picks.length,scene:G.R.scene.children.length,out}); })()`); console.log(o.l, seed, r);
};
