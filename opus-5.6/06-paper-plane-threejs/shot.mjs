// node shot.mjs sub t1 t2 ... -> tmp/s_<t>.png
import { open } from './browser.mjs'; import fs from 'fs'; const [sub, ...ts] = process.argv.slice(2).map(Number); let a = Date.now(); const { p, close } = await open(); console.log('load', Date.now() - a);
console.log(JSON.stringify(await p.evaluate(() => [api.city.stats, api.R.getContext().getParameter(3379)])));
for (const t of ts) { a = Date.now(); const d = await p.evaluate(([t, s]) => { renderAt(t, s); return grab(); }, [t, sub]); fs.writeFileSync(`tmp/s_${t.toFixed(2)}.png`, Buffer.from(d, 'base64')); console.log(t, Date.now() - a, 'ms'); } await close();
