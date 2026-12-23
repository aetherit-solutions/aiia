// Behaviour checks in a real browser: node tools/check.mjs
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const URL = process.env.URL || 'http://127.0.0.1:4173/'; const ok = (n, v, x = '') => console.log(v ? 'PASS' : 'FAIL', n, x);
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const b = await chromium.launch({ args }); const errs = [];
const page = async (o = {}, path = '') => { const c = await b.newContext({ viewport: { width: 960, height: 600 }, ...o }); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('requestfailed', (r) => !r.url().startsWith('mailto') && errs.push('request ' + r.url())); p.on('response', (r) => r.status() >= 400 && errs.push(r.status() + ' ' + r.url())); await p.goto(URL + path); return p; };
const live = (p) => p.waitForFunction(() => document.documentElement.classList.contains('live') || document.documentElement.classList.contains('nogl'), null, { timeout: 120000 });

let p = await page(); await live(p); await p.waitForTimeout(3000);
ok('scene starts', await p.evaluate(() => !!window.__stage), await p.evaluate(() => 'tier ' + __stage.tier + ', ' + __stage.gpu.slice(0, 60)));
await p.mouse.move(480, 300);
const seen = []; for (let i = 0; i < 40; i++) { await p.mouse.wheel(0, 120); await p.waitForTimeout(110); seen.push(await p.evaluate(() => __stage.t)); }
const d = seen.slice(1).map((v, i) => v - seen[i]).slice(8, 34); ok('wheel scroll moves forward without stalls or reversals', d.every((v) => v > 0.02), `step min ${Math.min(...d).toFixed(3)} max ${Math.max(...d).toFixed(3)} chapters`);
await p.click('nav a[href="#projects"]'); await p.waitForTimeout(2500); ok('nav jumps to projects', Math.abs(await p.evaluate(() => __stage.t) - 6) < 0.02);
await p.click('nav a[href="#contact"]'); await p.waitForTimeout(2500); ok('nav jumps to contact', Math.abs(await p.evaluate(() => __stage.t) - 9) < 0.02);
await p.click('button[type=submit]'); ok('empty form shows both errors and focuses first', await p.evaluate(() => document.activeElement.id === 'project' && !!document.querySelector('#project-e').textContent && !!document.querySelector('#email-e').textContent));
await p.fill('#project', 'Harbour Library'); await p.fill('#email', 'sam@'); await p.click('button[type=submit]'); ok('bad email is refused', await p.evaluate(() => document.activeElement.id === 'email' && !document.querySelector('#project-e').textContent));
await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/s/typed.png' });
await p.fill('#email', 'sam@studio.com'); await p.evaluate(() => { window.__href = null; }); await p.click('button[type=submit]'); ok('valid form confirms', (await p.textContent('#status')).includes('email app'));
ok('no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
await p.setViewportSize({ width: 700, height: 900 }); await p.waitForTimeout(1500); ok('survives resize', await p.evaluate(() => __stage.cam.aspect < 1));
await p.context().close();

p = await page({ reducedMotion: 'reduce' }); await live(p); await p.evaluate(() => scrollTo(0, document.querySelector('.ch').offsetHeight * 1.2 * 2.2)); await p.waitForTimeout(2500);
ok('reduced motion holds on whole chapters', (await p.evaluate(() => __stage.t)) === 2); await p.context().close();

p = await page({}, '?nogl'); await live(p); await p.waitForTimeout(500); ok('without WebGL the stills are shown', await p.evaluate(() => document.documentElement.classList.contains('nogl')));
await p.evaluate(() => document.querySelector('#handover').scrollIntoView()); await p.waitForTimeout(1200); await p.screenshot({ path: '/tmp/s/nogl.png' }); await p.context().close();

p = await page({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await live(p); await p.waitForTimeout(3500); await p.screenshot({ path: '/tmp/s/s0.png' });
await p.evaluate(() => scrollTo(0, 1e6)); await p.waitForTimeout(6000); await p.screenshot({ path: '/tmp/s/s9.png' });
await p.tap('#project'); await p.keyboard.type('Pier 9'); await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/s/s10.png' }); await p.evaluate(() => document.activeElement.blur());
ok('phone: no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); ok('phone: submit reachable', await p.isVisible('button[type=submit]'));
ok('phone: words fit their screen', await p.evaluate(() => [...document.querySelectorAll('.ch:not(.last) .copy')].every((c) => c.offsetHeight < innerHeight - 90)));
await p.context().close();

p = await page({ viewport: { width: 1440, height: 900 } }, '?hold&tier=high'); await p.waitForFunction('window.__ready', null, { timeout: 120000 });
for (const t of [0, 2, 4.3, 5, 8]) console.log('draws at', t, JSON.stringify(await p.evaluate((t) => { const i = __stage.gl.info; i.autoReset = false; i.reset(); __shot(t); return { calls: i.render.calls, triangles: i.render.triangles, programs: i.programs.length }; }, t)));
console.log(errs.length ? 'ERRORS\n' + [...new Set(errs)].join('\n') : 'no console, page or network errors'); await b.close();
