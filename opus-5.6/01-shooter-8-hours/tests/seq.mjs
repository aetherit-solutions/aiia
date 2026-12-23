import fs from 'fs';
// consecutive frames of a fight: --pre ticks before, --n frames, --k ticks apart
export default async ({ p, ev, o }) => { await ev(fs.readFileSync('tests/bot.js', 'utf8')); await ev(`window.FX=1;G.god=true;window.B=mkBot({});B(${o.pre ?? 600});void 0`); const n = +(o.n ?? 12); for (let i = 0; i < n; i++) { await ev(`B(${(+(o.k ?? 6)) - 1})`); await ev(`B(1);G.draw(${(+(o.k ?? 6)) / 60})`); await p.screenshot({ path: `shots/s_${i}.jpg`, quality: 85, type: 'jpeg' }); } };
