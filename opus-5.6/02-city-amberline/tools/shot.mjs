import { chromium } from 'playwright'; import fs from 'node:fs';
const js = fs.readFileSync(process.argv[2], 'utf8'); const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const [w, h] = (process.env.SIZE || '1280x720').split('x').map(Number); const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('console', m => console.log('>', m.text().slice(0, 1500))); p.on('pageerror', e => console.log('ERR', e.message, e.stack?.slice(0, 600)));
await p.goto('file://' + new URL('..', import.meta.url).pathname + 'index.html' + (process.env.Q || '')); await p.waitForFunction('window.READY', null, { timeout: 180000 });
const snap = async n => { await p.screenshot({ path: 'shots/' + n + '.png', timeout: 120000 }); }; const ev = (f, ...a) => p.evaluate(f, ...a);
fs.mkdirSync('shots', { recursive: true }); try { await (new (Object.getPrototypeOf(async function () { }).constructor)('p', 'ev', 'snap', 'log', js))(p, ev, snap, console.log); } catch (e) { console.log('FAIL', e.message); } await b.close();
