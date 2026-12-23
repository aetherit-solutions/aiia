// Turns the cached comments and titles into the static files the site reads (site/data).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readLines } from './lib.mjs';
import { loadVideos, isCandidate } from './aggregate.mjs';
import { assignTopics, words } from './classify.mjs';
import { TOPICS } from './labels.mjs';
import { MERGES } from './merges.mjs';
import { praiseSpan } from './praise.mjs';
import { excerpt, bestQuote } from './quotes.mjs';

const DAY = 86400;
const EPOCH = Date.UTC(2006, 0, 1) / 1000; // day 0 in every file
const day = t => Math.floor((t - EPOCH) / DAY);
const now = Math.floor(Date.now() / 1000);
const QUOTES_PER_FILE = 200, VIDEO_FILES = 256, PEOPLE_FILES = 128;

const OUT = path.join(ROOT, 'site/data');
const TMP = OUT + '.new';
fs.rmSync(TMP, { recursive: true, force: true });
for (const d of ['q', 'v', 'p']) fs.mkdirSync(path.join(TMP, d), { recursive: true });
let bytes = 0;
const write = (f, o) => { const s = JSON.stringify(o); bytes += s.length; fs.writeFileSync(path.join(TMP, f), s); };

/* 1. Load, and pool the votes of duplicate uploads */
const titles = new Map();
for (const t of readLines(path.join(ROOT, 'cache/titles.ndjson'))) titles.set(t.id, t);
const hnFile = path.join(ROOT, 'cache/hn-titles.json');
const hnTitles = fs.existsSync(hnFile) ? JSON.parse(fs.readFileSync(hnFile, 'utf8')) : {};
const raw = loadVideos();
let commentCount = 0, lastComment = 0;
for (const c of readLines(path.join(ROOT, 'cache/comments.ndjson'))) { commentCount++; if (c.t > lastComment) lastComment = c.t; }

const status = id => titles.get(id)?.s ?? 0;
const plays = id => status(id) === 200 || status(id) === 401;
const titleOf = id => titles.get(id)?.title || hnTitles[id] || '';

const groupOf = new Map();
for (const g of MERGES) for (const id of g) groupOf.set(id, g);
// Same words in the title on two channels: a re-upload. (Same channel: more likely two episodes.)
const NOISE = new Set('the a an of and to in on by for with is full hd hq official video high quality original version complete 720p 1080p 4k lecture talk presentation from at'.split(' '));
const byTitle = new Map();
for (const v of raw.values()) {
  const t = titles.get(v.id);
  if (t?.s !== 200 || !t.title || groupOf.has(v.id)) continue;
  const w = [...new Set((t.title.toLowerCase().replace(/['’]/g, '').match(/[\p{L}\p{N}]+/gu) || []).filter(x => !NOISE.has(x)))];
  if (w.length < 3) continue;
  const k = w.sort().join(' ');
  if (!byTitle.has(k)) byTitle.set(k, []);
  byTitle.get(k).push(v.id);
}
for (const ids of byTitle.values()) if (new Set(ids.map(i => titles.get(i).ch)).size > 1) for (const id of ids) groupOf.set(id, ids);

const videos = [], lost = [], done = new Set();
for (const v of raw.values()) {
  if (done.has(v.id)) continue;
  const ids = (groupOf.get(v.id) || [v.id]).filter(i => raw.has(i));
  ids.forEach(i => done.add(i));
  if (!ids.some(i => isCandidate(raw.get(i), now))) continue;
  const people = new Map(), starts = new Map();
  for (const id of ids) {
    for (const [by, m] of raw.get(id).people) {
      const p = people.get(by);
      if (!p) people.set(by, { ...m });
      else { const t = Math.min(p.t, m.t); if (m.g > p.g) Object.assign(p, m); p.t = t; }
    }
    for (const [by, s] of raw.get(id).starts) starts.set(by, s);
  }
  const alive = ids.filter(plays).sort((a, b) => raw.get(b).people.size - raw.get(a).people.size);
  const id = alive.find(i => titleOf(i)) || ids[0];
  const e = { id, ids: new Set(ids), title: titleOf(id), channel: titles.get(id)?.ch || '', handle: titles.get(id)?.cu || '', mentions: [...people.values()].sort((a, b) => a.t - b.t), starts, embed: status(id) === 200 };
  if (alive.length && e.title) videos.push(e);
  else if (!alive.length && people.size >= 5) lost.push(e);
}

/* 2. Topics */
for (const v of videos) v.context = v.mentions.slice(0, 60).flatMap(m => [m.c.st, m.text.replace(/\u0001\d+\u0002/g, ' ')]);
const { labelled, guessed } = assignTopics(videos);
videos.sort((a, b) => b.mentions.length - a.mentions.length || b.mentions.at(-1).t - a.mentions.at(-1).t);
videos.forEach((v, i) => { v.i = i; });

/* 3. Catalogue: one compact row per video */
const topics = Object.keys(TOPICS);
const channels = [], channelIndex = new Map();
const channelNo = v => {
  if (!channelIndex.has(v.channel)) { channelIndex.set(v.channel, channels.length); channels.push(v.channel); }
  return channelIndex.get(v.channel);
};
// One entry per person, oldest first: base-36 steps from the day before, with "+" for people who praised it.
const packDays = d => { let p = 0; return d.map(([x, g]) => { const s = (x - p).toString(36) + (g ? '+' : ''); p = x; return s; }).join(','); };
const days = v => packDays(v.mentions.map(m => [day(m.t), m.g]));
write('index.json', {
  built: now, through: lastComment, comments: commentCount, linked: raw.size,
  topics: topics.map(t => [t, TOPICS[t]]), channels, quotesPerFile: QUOTES_PER_FILE, videoFiles: VIDEO_FILES, peopleFiles: PEOPLE_FILES,
  videos: videos.map(v => [v.id, v.title, channelNo(v), topics.indexOf(v.topic), days(v),
    v.mentions.filter(m => m.g === 2).length, v.mentions.filter(m => m.g === 1).length, v.embed ? 0 : 1]),
});

/* 4. Quotes for the lists */
let withQuote = 0;
const quotes = videos.map(v => {
  const b = bestQuote(v);
  if (b) { withQuote++; return [b.q, b.m.by, b.m.c.id, day(b.m.c.t), praiseSpan(b.q) || 0]; }
  const threads = v.mentions.map(m => m.c.st).filter(Boolean);
  return threads.length ? [threads.at(-1)] : 0;
});
for (let i = 0; i < quotes.length; i += QUOTES_PER_FILE) write(`q/${i / QUOTES_PER_FILE}.json`, quotes.slice(i, i + QUOTES_PER_FILE));

/* 5. Often shared by the same people */
const byPerson = new Map();
for (const v of videos) for (const m of v.mentions) {
  if (!byPerson.has(m.by)) byPerson.set(m.by, []);
  byPerson.get(m.by).push([v.i, m.c.id]);
}
function related(v) {
  const score = new Map();
  for (const m of v.mentions) {
    const list = byPerson.get(m.by);
    if (list.length > 200) continue;
    for (const [j, cid] of list) {
      if (j === v.i) continue;
      const s = score.get(j) || { s: 0, n: 0 };
      s.n++; s.s += (cid === m.c.id ? 3 : 1) / Math.log2(2 + list.length);
      score.set(j, s);
    }
  }
  return [...score].map(([j, s]) => [j, s.n, s.s / Math.sqrt(8 + videos[j].mentions.length) * (videos[j].topic === v.topic ? 1.6 : 1)])
    .filter(r => r[1] >= 2 || v.mentions.length < 12).sort((a, b) => b[2] - a[2]).slice(0, 6).map(r => r.slice(0, 2));
}

/* 6. Everything about one video, in 256 files */
const files = Array.from({ length: VIDEO_FILES }, () => ({}));
for (const v of videos) {
  const secs = [...v.starts.values()].filter(s => s >= 5).sort((a, b) => a - b), marks = [];
  for (const s of secs) { // people rarely pick the same second: group starts within 10 s
    const last = marks.at(-1);
    if (last && s - last[0] <= 10) last[1]++; else marks.push([s, 1]);
  }
  files[v.i % VIDEO_FILES][v.i] = {
    alt: [...v.ids].filter(i => i !== v.id).map(i => [i, plays(i) ? 1 : 0]),
    handle: v.handle,
    marks: marks.sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 6).sort((a, b) => a[0] - b[0]),
    rel: related(v),
    said: v.mentions.map(m => { const x = excerpt(m, v.ids); return [m.by, day(m.t), m.c.id, m.g, x, m.g && praiseSpan(x) || 0, m.c.st, m.f.start || 0]; }),
  };
}
files.forEach((f, i) => write(`v/${i}.json`, f));

/* 7. People */
export const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const people = Array.from({ length: PEOPLE_FILES }, () => ({}));
for (const [by, list] of byPerson) people[hash(by) % PEOPLE_FILES][by] = [...new Set(list.map(l => l[0]))];
people.forEach((p, i) => write(`p/${i}.json`, p));

/* 8. Channels */
const chan = new Map();
for (const v of videos) {
  if (!v.channel) continue;
  let c = chan.get(v.channel);
  if (!c) chan.set(v.channel, c = { people: new Set(), n: 0, days: [], top: [], topics: {} });
  c.n++;
  for (const m of v.mentions) { if (!c.people.has(m.by)) c.days.push([day(m.t), m.g]); c.people.add(m.by); }
  if (c.top.length < 3) c.top.push(v.i);
  c.topics[v.topic] = (c.topics[v.topic] || 0) + v.mentions.length;
}
write('channels.json', [...chan].filter(([, c]) => c.n >= 2 && c.people.size >= 12).sort((a, b) => b[1].people.size - a[1].people.size).slice(0, 400)
  .map(([name, c]) => [channelIndex.get(name), c.people.size, c.n, c.top, topics.indexOf(Object.entries(c.topics).sort((a, b) => b[1] - a[1])[0][0]), packDays(c.days.sort((a, b) => a[0] - b[0]))]));

/* 9. Extra search words: what commenters say about a video that its title does not */
const df = new Map(), bags = videos.map(v => {
  const own = new Set(words(v.title).concat(words(v.channel))), bag = new Map();
  for (const c of v.context) for (const w of new Set(words(c))) if (!own.has(w) && w.length > 2 && !/[.#+]/.test(w)) bag.set(w, (bag.get(w) || 0) + 1);
  for (const w of bag.keys()) df.set(w, (df.get(w) || 0) + 1);
  return bag;
});
write('words.json', bags.map(bag => [...bag].map(([w, n]) => [w, n * Math.log(videos.length / df.get(w))]).filter(([w]) => df.get(w) > 2).sort((a, b) => b[1] - a[1]).slice(0, 12).map(x => x[0]).join(' ')));

/* 10. Videos that are gone */
lost.sort((a, b) => b.mentions.length - a.mentions.length);
write('lost.json', lost.map(v => { const b = bestQuote(v); return [v.id, v.title, days(v), b ? [b.q, b.m.by, b.m.c.id, day(b.m.c.t), praiseSpan(b.q) || 0] : 0, v.mentions.at(-1).c.id]; }));

fs.rmSync(OUT, { recursive: true, force: true });
fs.renameSync(TMP, OUT);
console.log(`${videos.length} videos from ${commentCount} comments, ${byPerson.size} people, ${chan.size} channels, ${lost.length} lost videos`);
console.log(`Topics: ${labelled.length} by hand-labelled channel or video, ${guessed} guessed. ${withQuote} videos have a quote.`);
console.log(`${(bytes / 1e6).toFixed(1)} MB written to site/data`);
