import fs from 'fs';
export default async ({ p, ev, step, shot, o }) => {
  await ev(fs.readFileSync('tests/bot.js', 'utf8')); await ev(`G.diff=1; G.input.bot={down:new Set(),hit:new Set()}; G.menuGo('end',${o.a??0}); void 0`); await p.waitForFunction("G.mode==='play'", null, { timeout: 120000 }); await ev(`window.HOLD=1; window.FX=1; window.B=mkBot({}); void 0`); if (o.wave) await ev('G.god=true; setTimeout(()=>0); G.wave='+(o.wave-1)+';void 0'); let k = 0;
  for (let t = 0; t < +(o.t ?? 300); t += 5) { if (o.a && t % 40 === 20) await ev('G.levers[0].on=true;void 0'); const r = JSON.parse(await ev('B(300)')); if (!(t % 20) || r.log.some(l => /DIED/.test(l))) { console.log(await ev('G.wave+" score "+G.score+" foes "+G.foes.alive+" hp "+G.pl.hp.toFixed(0)+" guns "+JSON.stringify(G.guns.save())+(G.arena==="l6"?" chand "+G.dyn("chand").mesh.position.y.toFixed(1)+" "+G.levers[0].on:"")'), JSON.stringify(r).slice(0, 200)); if (o.shots) await shot(o.shots + k++); } }
};
