// node test/shot.mjs out.png '<js run in page before the shot>' [seconds] [width] [height]
import { chromium } from 'playwright-core';
const [, , out, js = '', sec = '3', w = '1440', h = '900'] = process.argv;
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && console.log(m.type(), m.text().slice(0, 1500))); p.on('pageerror', (e) => console.log('pageerror', e.stack));
await p.goto('file://' + new URL('../index.html', import.meta.url).pathname);
await p.waitForFunction(() => window.app?.ready, null, { timeout: 90000 });
await p.evaluate(async ([js, sec]) => { app.hold(true); await new Function('return (async()=>{' + js + '})()')(); await app.run(+sec); await app.light(); app.quality(2); app.draw(); }, [js, sec]);
await p.waitForTimeout(700); await p.evaluate(() => app.draw());
await p.screenshot({ path: out }); await b.close();
