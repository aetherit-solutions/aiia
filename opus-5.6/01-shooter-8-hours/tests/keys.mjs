// rebinding through the real page: menu -> controls -> press
export default async ({ p, ev, o }) => {
  await p.waitForTimeout(800); await ev('G.hud.controls(()=>G.hud.menu())');
  await p.click('[data-k2=quench]'); await p.waitForTimeout(80); await p.keyboard.press('KeyF'); await p.waitForTimeout(200);
  const t = await ev(`[...document.querySelectorAll('.kb')].map(b=>b.dataset.k2+':'+b.querySelector('kbd').textContent).join(' ')`); console.log(t);
  await p.screenshot({ path: 'shots/m_keys.jpg', quality: 85, type: 'jpeg' });
  await p.click('[data-k2=pot]'); await p.waitForTimeout(80); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.click('[data-k2=aim]'); await p.waitForTimeout(80); await p.mouse.click(300, 300, { button: 'middle' }); await p.waitForTimeout(900);
  console.log(await ev(`[...document.querySelectorAll('.kb')].map(b=>b.dataset.k2+':'+b.querySelector('kbd').textContent).join(' ')`), await ev(`localStorage['n9.opt']`));
  await ev(`G.hud.tip('Use [Q] QUENCH then [F] HAMMER, [W A S D] move',9)`); console.log(await ev(`G.hud.e.tip.textContent`)); await ev(`G.input.pad=true;G.hud.tip('Use [Q] QUENCH then [F] HAMMER, [W A S D] move',9)`); console.log(await ev(`G.hud.e.tip.textContent`)); await ev('G.input.pad=false');
  await p.reload(); await p.waitForFunction('window.READY'); await ev('G.hud.controls(()=>G.hud.menu())'); console.log('after reload', await ev(`document.querySelector('[data-k2=quench] kbd').textContent`));
  await p.click('[data-a=rs]'); console.log('reset', await ev(`document.querySelector('[data-k2=quench] kbd').textContent`));
  await ev('G.opt.hi=true;G.hud.settings(()=>0)'); await p.waitForTimeout(300); await p.screenshot({ path: 'shots/m_set2.jpg', quality: 85, type: 'jpeg' });
};
