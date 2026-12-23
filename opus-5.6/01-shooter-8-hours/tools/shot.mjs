// node tools/shot.mjs out.jpg "x,y,z,yaw,pitch" ... [--l=l1 --w=1280 --h=720 --q=high]
import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const a = process.argv.slice(2), o = Object.fromEntries(a.filter(x => x.startsWith('--')).map(x => { const i = x.indexOf('='); return [x.slice(2, i), x.slice(i + 1)]; })), v = a.filter(x => !x.startsWith('--')); const out = v.shift();
const root = path.resolve('dev'); const srv = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp' }[path.extname(f)] ?? 'application/octet-stream' }); s.end(d); }); }).listen(0);
const port = srv.address().port; const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const p = await b.newPage({ viewport: { width: +(o.w ?? 1280), height: +(o.h ?? 720) } }); p.on('console', m => { if (m.type() !== 'log' && !/GPU stall|404/.test(m.text()) || o.v) console.log('[c]', m.text().slice(0, 1500)); }); p.on('pageerror', e => console.log('[err]', e.stack?.slice(0, 900)));
await p.goto(`http://localhost:${port}/index.html?l=${o.l ?? 'l1'}&q=${o.q ?? 'high'}&s=${o.s ?? 1}&nav=1&st=${o.st ?? 0}`); await p.waitForFunction('window.READY', null, { timeout: 180000 });
if (o.js) console.log(await p.evaluate(o.js));
let i = 0; for (const c of v) { const r = await p.evaluate(c => (window.view(...c.split(',').map(Number))), c); console.log(r); await p.screenshot({ path: out.replace('.', `_${i}.`), quality: 82, type: 'jpeg' }); i++; }
await b.close(); srv.close();
