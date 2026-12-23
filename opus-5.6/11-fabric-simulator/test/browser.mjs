// Drives the built page in a real browser with mouse and keyboard. Run: npm run test:browser
import { chromium } from 'playwright-core';
import { mkdtempSync, writeFileSync, statSync, rmSync } from 'node:fs'; import { join } from 'node:path';
const dir = mkdtempSync(new URL('./tmp-', import.meta.url).pathname), page0 = 'file://' + new URL('../index.html', import.meta.url).pathname;
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 1000, height: 640 }, acceptDownloads: true }), p = await ctx.newPage();
const errors = [], net = []; let bad = 0;
p.on('console', (m) => m.type() === 'error' && errors.push(m.text())); p.on('pageerror', (e) => errors.push(e.stack)); p.on('request', (r) => /^https?:/.test(r.url()) && net.push(r.url()));
const ok = (n, c, x = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${n} ${x}`); };
const open = async () => { await p.goto(page0); await p.waitForFunction(() => window.app?.ready, null, { timeout: 90000 }); };
const ev = (f, a) => p.evaluate(f, a), wait = (ms) => p.waitForTimeout(ms);
const T = () => ev(() => app.last.wind.t), num = (label) => p.getByLabel(label, { exact: true });

await open();
await wait(9000); const a = await T(); await wait(3000); const c = await T();
ok('runs by itself', c > a, `${((c - a) / 3 * 100).toFixed(0)}% of real speed on this machine without a graphics card, ${JSON.stringify(await ev(() => app.level()))}`);
const push0 = await ev(() => app.last.wind.push.length); await p.getByRole('button', { name: 'Send a gust' }).click(); await wait(1500);
ok('gust button', await ev(() => app.last.wind.push.length) === push0 + 1);
await num('Strength, m/s').fill('3'); await num('Strength, m/s').press('Enter'); await wait(1500);
ok('typed wind strength reaches the air', await ev(() => app.last.wind.target.speed) === 3);
const pad = await p.locator('#pad').boundingBox(); await p.mouse.move(pad.x + 100, pad.y + 60); await p.mouse.down(); await p.mouse.move(pad.x + 250, pad.y + 110, { steps: 4 }); await p.mouse.up(); await wait(500);
ok('dragging the plan sets direction', await ev(() => app.S.wind.dir > 60 && app.S.wind.dir < 130), await ev(() => app.S.wind.dir + ' deg ' + app.S.wind.speed + ' m/s'));
const d0 = await ev(() => app.S.wind.dir); await p.locator('#pad').focus(); await p.keyboard.press('ArrowRight'); ok('plan works from the keyboard', await ev(() => app.S.wind.dir) === d0 + 5);
await num('Strength, m/s').fill('0'); await num('Strength, m/s').press('Enter'); await p.getByRole('button', { name: 'Hang straight' }).click(); await wait(2500);
// pull the cloth with the mouse
const st = await p.locator('#view').boundingBox(), sc = await ev(() => { const g = app.sheet.geo.attributes.position, n = app.sheet.mx * Math.floor(app.sheet.my * .75) + (app.sheet.mx >> 1), v = app.camera.position.clone().set(g.getX(n), g.getY(n), g.getZ(n)).project(app.camera); return [v.x, v.y]; });
const mx = st.x + (sc[0] + 1) / 2 * st.width, my = st.y + (1 - sc[1]) / 2 * st.height, cam0 = await ev(() => app.camera.position.toArray().join());
const dep = () => ev(() => { const g = app.sheet.geo.attributes.position, n = app.sheet.mx * Math.floor(app.sheet.my * .75) + (app.sheet.mx >> 1); return [g.getX(n), g.getY(n), g.getZ(n)]; });
const q0 = await dep(); await p.mouse.move(mx, my); await p.mouse.down(); await p.mouse.move(mx + 70, my - 70, { steps: 5 }); await wait(3000); const q1 = await dep(); await p.mouse.up();
ok('pulling the cloth moves it', Math.hypot(...q0.map((v, i) => v - q1[i])) > .25, `${Math.hypot(...q0.map((v, i) => v - q1[i])).toFixed(2)} m`); ok('camera stays put while pulling', cam0 === await ev(() => app.camera.position.toArray().join()));
await p.mouse.move(st.x + st.width - 40, st.y + 120); await p.mouse.down(); await p.mouse.move(st.x + st.width - 160, st.y + 140, { steps: 5 }); await p.mouse.up(); await wait(600);
ok('dragging the room turns the view', cam0 !== await ev(() => app.camera.position.toArray().join()));
await p.getByRole('button', { name: 'Fan', exact: true }).click(); await wait(800); ok('fan appears', await ev(() => app.room.fan.visible && app.last.wind.target.source === 'fan'));
for (const n of ['Clips', 'Canopy', 'Rail']) { await p.getByRole('button', { name: n, exact: true }).click(); await wait(1200); ok(`hangs as ${n.toLowerCase()}`, await ev(() => app.last.stats.box.every(Number.isFinite))); }
for (const v of ['organza', 'velvet', 'felt', 'silk']) { await p.getByLabel('Material').selectOption(v); await wait(700); } ok('materials switch', await ev(() => Math.abs(app.last.stats.kg / (app.S.width * app.S.height) - .09) < .002), await ev(() => app.last.stats.kg.toFixed(2) + ' kg'));
// picture
writeFileSync(join(dir, 'art.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"><rect width="600" height="300" fill="#0a7"/><circle cx="150" cy="150" r="90" fill="#fc0"/></svg>');
await p.locator('input[type=file]').setInputFiles(join(dir, 'art.svg')); await wait(1200); ok('own picture goes on the sheet', await ev(() => app.S.art === 'photo'));
await p.getByRole('button', { name: 'Match sheet width to picture' }).click(); await wait(500); ok('sheet takes the picture\'s proportions', await ev(() => Math.abs(app.S.width / app.S.height - 2) < .01));
writeFileSync(join(dir, 'x.txt'), 'no'); await p.locator('input[type=file]').setInputFiles(join(dir, 'x.txt')); await wait(200); ok('wrong file type explains itself', /not a picture/.test(await p.locator('#note').textContent()));
let dl = p.waitForEvent('download'); await p.getByRole('button', { name: 'Save picture' }).click(); let f = await dl; await f.saveAs(join(dir, f.suggestedFilename())); ok('saves a picture', statSync(join(dir, f.suggestedFilename())).size > 50000, f.suggestedFilename());
await p.getByRole('button', { name: 'Record video' }).click(); await wait(4000); dl = p.waitForEvent('download'); await p.getByRole('button', { name: 'Stop recording' }).click(); f = await dl; await f.saveAs(join(dir, f.suggestedFilename())); ok('records a video', statSync(join(dir, f.suggestedFilename())).size > 20000, `${f.suggestedFilename()} ${(statSync(join(dir, f.suggestedFilename())).size / 1024) | 0} kB`);
await p.getByRole('button', { name: 'Pause' }).click(); await wait(800); const s0 = await T(); await wait(1200); ok('pause stops time', s0 === await T()); await p.getByRole('button', { name: 'Play' }).click();
// extremes
for (const o of [{ room: { w: 3, d: 3, h: 2.2 }, width: 10, height: 8 }, { room: { w: 20, d: 20, h: 9 }, width: 10, height: 8, topY: 8.9, extra: 150 }, { room: { w: 9, d: 7, h: 4.6 }, width: .5, height: .5, topY: 2, extra: 0 }, { width: .5, height: 8, topY: 4 }, { width: 10, height: .5, mode: 'canopy', hooks: 20 }]) {
  await ev(async (o) => { app.hold(true); app.put({ ...o, wind: { source: 'draft', speed: 6, gust: 1 } }); await app.run(6); app.draw(); app.hold(false); }, o); ok('extreme ' + JSON.stringify(o), await ev(() => app.last.stats.box.every(Number.isFinite) && app.last.stats.box[1] <= app.S.room.w / 2 + .05), await ev(() => app.last.stats.box.map((v) => v.toFixed(1)).join(' ')));
}
await ev(() => app.put({ mode: 'rail', width: 2.5, height: 2.5, room: { w: 9, d: 7, h: 4.6 }, topY: 3.5 })); await open(); ok('settings survive a reload', await ev(() => app.S.width === 2.5 && app.S.topY === 3.5));
await p.getByRole('button', { name: 'Reset all settings' }).click(); await wait(800); ok('reset', await ev(() => app.S.width === 3.2 && app.S.wind.speed === .7));
await p.setViewportSize({ width: 390, height: 844 }); await wait(500); ok('phone layout fits', await ev(() => document.documentElement.scrollWidth <= innerWidth && document.getElementById('view').clientHeight > 300));
ok('no page errors', !errors.length, errors.slice(0, 3).join('\n')); ok('makes no network requests', !net.length, net[0] || '');
console.log(await ev(() => JSON.stringify(app.level()))); await b.close(); rmSync(dir, { recursive: true }); console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
