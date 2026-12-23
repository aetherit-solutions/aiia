export default async ({ ev, step, shot }) => {
  await step(200); await shot('p0');
  await ev(`for (const s of G.guns.s) s.have = true, s.res = s.def.res; void 0`);
  for (let i = 1; i < 6; i++) { await ev(`G.hud.tip("",0);G.input.bot.hit.add('w${i}')`); await step(70); await shot('w' + i); if (i > 1) { await ev(`G.input.bot.down.add('aim')`); await step(40); await shot('a' + i); await ev(`G.input.bot.down.clear()`); } }
};
