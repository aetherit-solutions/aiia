import fs from 'fs';
export default async ({ ev, shot, o }) => { await ev(fs.readFileSync('tests/bot.js', 'utf8')); await ev(`window.B=mkBot({}); G.god=true; ${o.pre ?? ''}; void 0`); await ev("window.FX=1"); await ev(`B(${o.skip ?? 60})`); const n = +(o.n ?? 8); for (let i = 0; i < n; i++) { console.log((await ev(`B(${o.k ?? 45})`)).slice(0, 260)); await shot((o.name ?? 'c') + i); } };
