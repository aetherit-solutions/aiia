// Asks YouTube's public oEmbed endpoint for the title and channel of every candidate video.
// Answers are cached in cache/titles.ndjson; no API key or quota is used.
//   200 = public   401 = public, embedding switched off   403 = private   400/404 = gone
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, sleep, readLines } from './lib.mjs';
import { loadVideos, isCandidate } from './aggregate.mjs';

const OUT = path.join(ROOT, 'cache/titles.ndjson');
const DAY = 86400, now = Math.floor(Date.now() / 1000);
const known = new Map();
if (fs.existsSync(OUT)) for (const t of readLines(OUT)) known.set(t.id, t);

const RECHECK_DAYS = 90; // videos vanish, so look again now and then
const todo = [...loadVideos().values()]
  .filter(v => isCandidate(v, now))
  .sort((a, b) => b.people.size - a.people.size)
  .filter(v => { const k = known.get(v.id); return !k || now - k.at > RECHECK_DAYS * DAY; })
  .map(v => v.id);
console.log(`${known.size} titles cached, ${todo.length} to look up`);

const out = fs.createWriteStream(OUT, { flags: 'a' });
let i = 0, done = 0, failed = 0, pauseUntil = 0;
async function lookup(id) {
  const url = `https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`;
  for (let k = 1; k <= 5; k++) {
    const wait = pauseUntil - Date.now();
    if (wait > 0) await sleep(wait);
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (r.ok) {
        const j = await r.json();
        return { id, s: 200, title: j.title, ch: j.author_name, cu: (j.author_url || '').replace('https://www.youtube.com/', ''), at: now };
      }
      await r.arrayBuffer();
      if ([400, 401, 403, 404].includes(r.status)) return { id, s: r.status, at: now };
      if (r.status === 429) pauseUntil = Date.now() + 30000 * k;
    } catch { /* network hiccup: try again */ }
    await sleep(800 * 2 ** k);
  }
  return null;
}
await Promise.all(Array.from({ length: 12 }, async () => {
  while (i < todo.length) {
    const r = await lookup(todo[i++]);
    if (r) out.write(JSON.stringify(r) + '\n'); else failed++;
    if (++done % 1000 === 0) console.log(`${done}/${todo.length}`);
  }
}));
await new Promise(r => out.end(r));
console.log(`Looked up ${done - failed} titles, ${failed} failed (they will be retried next time)`);
