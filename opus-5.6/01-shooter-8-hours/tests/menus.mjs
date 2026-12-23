export default async ({ p, ev, step, o }) => {
  const s = async n => { await p.waitForTimeout(900); await p.screenshot({ path: `shots/m_${n}.jpg`, quality: 85, type: 'jpeg' }); };
  await p.waitForTimeout(1500); await s('main');
  await ev(`localStorage.setItem('x','1'); G.hud.diff('m',0)`); await s('diff'); await ev(`G.hud.missions()`); await s('missions'); await ev('G.hud.arenas()'); await s('arenas'); await ev('G.hud.settings(()=>G.hud.menu())'); await s('settings'); await ev('G.hud.controls(()=>G.hud.menu())'); await s('controls'); await ev('G.leaf=4;G.hud.bench()'); await s('bench');
};
