// Renders frames of the running simulation: node test/clip.mjs outdir '<js>' seconds fps [w h]
import { chromium } from 'playwright-core'; import { mkdirSync, writeFileSync } from 'node:fs';
const [, , out, js = '', sec = '6', fps = '12', w = '960', h = '640'] = process.argv; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on('pageerror', (e) => console.log(e.stack));
await p.goto('file://' + new URL('../index.html', import.meta.url).pathname); await p.waitForFunction(() => window.app?.ready, null, { timeout: 90000 });
await p.evaluate(async (js) => { app.hold(true); await new Function('return (async()=>{' + js + '})()')(); await app.light(); app.quality(2); }, js);
for (let i = 0; i < sec * fps; i++) { const u = await p.evaluate(async (d) => { await app.run(d, d); app.draw(); return document.getElementById('view').toDataURL('image/jpeg', .85); }, 1 / fps); writeFileSync(`${out}/${String(i).padStart(4, '0')}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
await b.close();
