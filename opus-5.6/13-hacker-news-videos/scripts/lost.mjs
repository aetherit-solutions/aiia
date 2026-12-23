// YouTube gives no title for deleted, private or embed-blocked videos. When somebody once submitted
// the same video to Hacker News as a story, that story's title tells us what it was.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, getJSON, readLines } from './lib.mjs';
import { loadVideos } from './aggregate.mjs';

const OUT = path.join(ROOT, 'cache/hn-titles.json');
const known = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const videos = loadVideos();
const todo = [];
for (const t of readLines(path.join(ROOT, 'cache/titles.ndjson'))) {
  if (t.s === 200 && t.title) continue;
  const v = videos.get(t.id);
  if (v && v.people.size >= 4 && !(t.id in known)) todo.push(t.id);
}
let i = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (i < todo.length) {
    const id = todo[i++];
    const u = new URL('https://hn.algolia.com/api/v1/search');
    u.search = new URLSearchParams({ query: id, tags: 'story', restrictSearchableAttributes: 'url', typoTolerance: 'false', hitsPerPage: '20', attributesToHighlight: 'none' });
    const hits = (await getJSON(u)).hits.filter(h => (h.url || '').includes(id));
    hits.sort((a, b) => (b.points || 0) - (a.points || 0));
    known[id] = hits[0]?.title?.replace(/\s*\[video\]\s*/i, '').trim() || '';
  }
}));
fs.writeFileSync(OUT, JSON.stringify(known, null, 1));
console.log(`${todo.length} untitled videos looked up on HN, ${todo.filter(id => known[id]).length} titles found`);
