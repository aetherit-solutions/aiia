import fs from 'fs';
// no new shader program may appear once play has begun
export default async ({ ev, shot }) => { await ev(fs.readFileSync('tests/bot.js', 'utf8')); await ev(`window.FX=1;G.god=true;window.B=mkBot({});window.pn=()=>G.R.r.info.programs.map(p=>p.name+p.cacheKey.length+':'+p.id).length;void 0`); await shot('warm0'); const a = await ev('pn()'); const ids = await ev('G.R.r.info.programs.map(p=>p.id)');
  for (let i = 0; i < 24; i++) { await ev('B(200)'); await ev('G.draw(.016)'); } console.log('programs at start', a, 'after', await ev('pn()')); };
