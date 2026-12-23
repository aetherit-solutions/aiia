// Downloads every Hacker News comment that contains a YouTube link.
//
//   node scripts/harvest.mjs          only what is new since the last run (plus a 3-day overlap for edits)
//   node scripts/harvest.mjs --full   the whole history, from 2006
//
// Algolia returns at most 1,000 hits per query, so we walk backwards through time:
// each page asks for comments older than the oldest one seen so far.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, getJSON, readLines } from './lib.mjs';

const OUT = path.join(ROOT, 'cache/comments.ndjson');
const FULL = process.argv.includes('--full') || !fs.existsSync(OUT);
const DAY = 86400;
const now = Math.floor(Date.now() / 1000);
const START = Date.UTC(2006, 9, 1) / 1000;

const byId = new Map();
if (!FULL) for (const c of readLines(OUT)) byId.set(c.id, c);
let newest = START;
for (const c of byId.values()) if (c.t > newest) newest = c.t;
const since = FULL ? START : newest - 3 * DAY;

async function page(query, from, to) {
  const u = new URL('https://hn.algolia.com/api/v1/search_by_date');
  u.search = new URLSearchParams({
    query, tags: 'comment', hitsPerPage: '1000', typoTolerance: 'false',
    restrictSearchableAttributes: 'comment_text',
    attributesToRetrieve: 'author,comment_text,created_at_i,objectID,story_id,story_title,story_url,parent_id',
    attributesToHighlight: 'none',
    numericFilters: `created_at_i>=${from},created_at_i<=${to}`,
  });
  return getJSON(u);
}

async function walk(query, from, to) {
  let cursor = to, pages = 0;
  for (;;) {
    const { hits } = await page(query, from, cursor);
    pages++;
    let oldest = cursor;
    for (const h of hits) {
      if (h.created_at_i < oldest) oldest = h.created_at_i;
      if (!h.comment_text || !h.author) continue;
      if (!/youtu(?:be(?:-nocookie)?\.com|\.be)(?:\/|&#x2F;)/i.test(h.comment_text)) continue;
      byId.set(h.objectID, {
        id: h.objectID, by: h.author, t: h.created_at_i, sid: h.story_id,
        st: h.story_title || '', su: h.story_url || '', pid: h.parent_id, x: h.comment_text,
      });
    }
    if (hits.length < 1000) break;
    cursor = oldest === cursor ? cursor - 1 : oldest;
  }
  return pages;
}

// Split the period into slices and work through them four at a time.
const jobs = [];
const slice = 120 * DAY;
// "youtube" alone finds the 1% of links that "youtube.com" misses.
for (const q of ['youtube.com', 'youtu.be', 'youtube'])
  for (let a = since; a < now; a += slice) jobs.push([q, a, Math.min(a + slice - 1, now)]);
const total = jobs.length;
let done = 0, pages = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (jobs.length) {
    const n = await walk(...jobs.pop());
    pages += n;
    if (++done % 20 === 0 || done === total) console.log(`${done}/${total} slices, ${pages} pages, ${byId.size} comments`);
  }
}));

const all = [...byId.values()].sort((a, b) => a.t - b.t);
const tmp = OUT + '.part';
const fd = fs.openSync(tmp, 'w');
for (const c of all) fs.writeSync(fd, JSON.stringify(c) + '\n');
fs.closeSync(fd);
fs.renameSync(tmp, OUT);
console.log(`Saved ${all.length} comments to ${path.relative(ROOT, OUT)}`);
