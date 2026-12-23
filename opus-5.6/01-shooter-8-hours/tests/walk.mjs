import fs from 'fs';
export default async ({ shot, ev, step, o }) => { await ev(fs.readFileSync('tests/bot.js', 'utf8')); await ev(`G.god=true; window.B=mkBot({}); window.FX=1; void 0`); const e = +(o.e ?? 3); for (let n = 0; n < (+o.n || 12); n++) { await shot(o.shots + n); for (let k = 0; k < e; k++) { await ev('B(60)'); await ev('G.draw(.016)'); } } };
