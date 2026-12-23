import fs from 'fs';
// bot plays, one frame a second while something is happening
export default async ({ shot, ev, step, o }) => {
  await ev(fs.readFileSync('tests/bot.js', 'utf8')); await ev(`G.god=true; G.diff=1; window.B=mkBot({}); window.FX=1; void 0`);
  if (o.hi) await ev('G.opt.hi=true'); let n = 0; for (let t = 0; t < (+o.t || 120) && n < (+o.n || 18); t += 1) { await ev('B(60)'); const near = await ev('G.foes.list.filter(f=>f.alive&&f.p.distanceTo(G.pl.p)<22).length'); if (near < 1) continue; await step(3); await shot(o.shots + n++); }
  console.log('frames', n);
};
