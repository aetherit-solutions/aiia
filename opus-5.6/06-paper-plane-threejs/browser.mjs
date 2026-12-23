import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const dir = path.dirname(new URL(import.meta.url).pathname);
export async function open(q = '') {
  const srv = http.createServer((q, r) => { const f = q.url.split('?')[0]; if (f === '/b.js') { r.setHeader('content-type', 'text/javascript'); r.end(fs.readFileSync(dir + '/tmp/b.js')); } else { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><body><script src="/b.js"></script>'); } }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(0);
  p.on('console', m => { if (!/GPU stall|GL Driver Message/.test(m.text())) console.log('[page]', m.text().slice(0, 1500)); }); p.on('pageerror', e => console.log('[error]', e.stack));
  await p.goto(`http://127.0.0.1:${srv.address().port}/?${q}`); await p.waitForFunction(() => window.READY, null, { timeout: 120000 }); return { p, close: async () => { await b.close(); srv.close(); } };
}
