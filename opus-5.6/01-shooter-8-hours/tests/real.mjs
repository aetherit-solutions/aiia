// plays the release file over file:// with real key/mouse events
import { chromium } from 'playwright-core'; import path from 'path';
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('console', m => { if (m.type() !== 'log' && !/GPU stall/.test(m.text())) console.log('[c]', m.text().slice(0, 300)); }); p.on('pageerror', e => console.log('[err]', e.stack.slice(0, 600)));
const t0 = Date.now(); await p.goto('file://' + path.resolve('dist/index.html') + '?q=low'); await p.waitForSelector('.ov.menu', { timeout: 200000 }); console.log('menu after', Date.now() - t0); const S = n => p.screenshot({ path: `shots/rl_${n}.jpg`, type: 'jpeg', quality: 80 });
await p.waitForTimeout(1500); await S('menu'); await p.click('text=New game'); await p.waitForTimeout(500); await p.click('text=Journeyman'); const t1 = Date.now();
await p.waitForSelector('.ck2', { timeout: 45000 }).catch(() => 0); console.log('level after', Date.now() - t1); if (await p.$('.ck2')) await p.click('.ck2'); await p.waitForTimeout(3000); await S('play0');
const st = () => p.evaluate(() => { const g = window.G ?? null; return g ? [g.mode, g.pl.p.toArray().map(x => +x.toFixed(1)), g.fpsA.toFixed(1), g.input.locked, g.hud.page, g.guns.c.mag] : 'no G'; }); console.log(await st());
await p.keyboard.down('KeyW'); await p.waitForTimeout(2500); await p.keyboard.up('KeyW'); console.log('after W', await st()); await p.mouse.down(); await p.waitForTimeout(200); await p.mouse.up(); await p.mouse.move(400, 180); await p.waitForTimeout(400); console.log('after shot', await st()); await S('play1');
await p.keyboard.press('Escape'); await p.waitForTimeout(800); console.log('esc', await st()); await S('pause'); const h = await p.evaluate(() => document.querySelector('.ov')?.className); console.log(h);
await p.click('text=Quit to menu').catch(e => console.log('noquit')); await p.waitForTimeout(6000); console.log(await st()); await S('back'); await b.close();
