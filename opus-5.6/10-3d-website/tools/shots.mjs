// node tools/shots.mjs outDir tier WxH t1,t2,...
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [,, out, tier, size, ts, extra = ''] = process.argv; const [w, h] = size.split('x').map(Number);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: w, height: h } });
p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|ReadPixels/.test(m.text())) console.log(m.type(), m.text().slice(0, 1500)); }); p.on('pageerror', (e) => console.log('PAGEERR', e.message, e.stack?.slice(0, 600)));
const t0 = Date.now(); await p.goto(`${process.env.URL || 'http://127.0.0.1:4173/'}?hold&tier=${tier}${extra}`);
await p.waitForFunction('window.__ready', null, { timeout: 300000 }); console.log('ready', Date.now() - t0);
await p.addStyleTag({ content: '*{transition:none!important}' + (process.env.BARE ? 'main,#bar,#height{display:none!important}' : '') });
for (const t of ts.split(',').map(Number)) {
  const s = Date.now(); await p.evaluate((t) => { const u = document.querySelector('.ch').offsetHeight * 1.2; scrollTo({ top: t * u, behavior: 'instant' }); window.__shot(t); }, t);
  await p.screenshot({ path: `${out}/${String(t).replace('.', '_')}.${process.env.JPG ? 'jpg' : 'png'}`, ...(process.env.JPG ? { type: 'jpeg', quality: 80 } : {}), timeout: 200000 }); console.log(t, Date.now() - s, 'ms', JSON.stringify(await p.evaluate(() => __stage.gl.info.render)));
}
await b.close();
