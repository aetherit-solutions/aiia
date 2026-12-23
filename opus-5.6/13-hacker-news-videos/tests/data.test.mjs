import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseVideoURL, parseComment, decode } from '../scripts/extract.mjs';
import { praise, praiseSpan } from '../scripts/praise.mjs';
import { context } from '../scripts/aggregate.mjs';
import { videoTopic, channelTopic, TOPICS } from '../scripts/labels.mjs';
import { MERGES } from '../scripts/merges.mjs';

const ID = 'dQw4w9WgXcQ';
test('reads every form of YouTube link', () => {
  for (const u of [`https://www.youtube.com/watch?v=${ID}`, `http://youtube.com/watch?feature=share&v=${ID}`, `https://m.youtube.com/watch?v=${ID}&list=PL1`, `https://youtu.be/${ID}?si=abc`, `https://www.youtube.com/embed/${ID}`, `https://www.youtube-nocookie.com/embed/${ID}`, `https://www.youtube.com/shorts/${ID}`, `https://www.youtube.com/live/${ID}`, `http://www.youtube.com/v/${ID}`, `https://www.youtube.com/watch#!v=${ID}`])
    assert.equal(parseVideoURL(u)?.id, ID, u);
  for (const u of ['https://www.youtube.com/@veritasium', 'https://www.youtube.com/playlist?list=PLabcdefghijk', 'https://youtu.be/short', `https://youtu.be/${ID}extra`, 'https://example.com/']) assert.equal(parseVideoURL(u), null, u);
});
test('reads start times', () => {
  const s = q => parseVideoURL(`https://youtu.be/${ID}?${q}`).start;
  assert.equal(s('t=90'), 90); assert.equal(s('t=1m30s'), 90); assert.equal(s('t=1h2m3s'), 3723); assert.equal(s('start=5'), 5); assert.equal(s('si=t9'), 0);
  assert.equal(parseVideoURL(`https://www.youtube.com/watch?v=${ID}#t=2m`).start, 120);
});
test('splits comments into paragraphs and links', () => {
  const c = parseComment(`I&#x27;d watch <a href="https:&#x2F;&#x2F;youtu.be&#x2F;${ID}" rel="nofollow">https:&#x2F;&#x2F;youtu.be&#x2F;…</a><p>&gt; quoted &lt;b&gt;`);
  assert.deepEqual(c.paras, ["I'd watch \u00010\u0002", '> quoted <b>']);
  assert.equal(c.links[0].url, `https://youtu.be/${ID}`);
  assert.equal(decode('&#60;&amp;&quot;'), '<&"');
});
test('footnotes lead back to the sentence that cites them', () => {
  const { paras } = parseComment(`There is an excellent talk on this [1]. Other things.<p>[1] <a href="https://youtu.be/${ID}">x</a>`);
  assert.match(context(paras, 1, 0, 1).text, /excellent talk on this/);
});
test('tells praise from a plain link', () => {
  for (const s of ['I highly recommend this one', 'Well worth watching', 'This is one of the best talks I know', "If you haven't seen it, do", "I can't recommend it enough", 'An excellent and funny talk']) assert.equal(praise(s), 2, s);
  for (const s of ['Interesting video about it', 'You might enjoy this']) assert.equal(praise(s), 1, s);
  for (const s of ['Source:', 'He says it at 3:20', "I wouldn't recommend this", 'Not worth the time', 'A terrible video']) assert.equal(praise(s), 0, s);
  const t = 'It is worth watching twice', [a, b] = praiseSpan(t);
  assert.equal(t.slice(a, b), 'worth watching');
});
test('hand-made lists are well formed', () => {
  for (const [id, t] of videoTopic) { assert.match(id, /^[\w-]{11}$/); assert.ok(TOPICS[t]); }
  for (const t of channelTopic.values()) assert.ok(TOPICS[t]);
  const all = MERGES.flat();
  assert.equal(new Set(all).size, all.length, 'a video is in two merge groups');
  for (const id of all) assert.match(id, /^[\w-]{11}$/);
});
test('built files agree with each other', () => {
  const read = f => JSON.parse(fs.readFileSync(new URL(`../site/data/${f}.json`, import.meta.url)));
  const I = read('index'), quotes = [];
  for (let i = 0; i * I.quotesPerFile < I.videos.length; i++) quotes.push(...read(`q/${i}`));
  assert.equal(quotes.length, I.videos.length);
  assert.equal(read('words').length, I.videos.length);
  let last = Infinity; const ids = new Set();
  for (const v of I.videos) { const n = v[4].split(',').length; assert.ok(n <= last); last = n; assert.ok(v[1]); assert.ok(!ids.has(v[0])); ids.add(v[0]); assert.ok(v[5] + v[6] <= n); }
  for (let f = 0; f < I.videoFiles; f++) for (const [i, d] of Object.entries(read(`v/${f}`))) {
    const v = I.videos[i];
    assert.equal(d.said.length, v[4].split(',').length, v[1]);
    assert.equal(new Set(d.said.map(s => s[0])).size, d.said.length, 'a person is counted twice');
    assert.equal((v[4].match(/\+/g) || []).length, v[5] + v[6]);
    for (const [j] of d.rel) assert.ok(I.videos[j]);
  }
});
