// A small naive Bayes text classifier. It learns topics from the hand-labelled channels and
// videos in labels.mjs, then guesses the topic of everything else from the title, the
// channel and the words commenters used around the link.
import { TOPICS, channelTopic, videoTopic } from './labels.mjs';

const STOP = new Set(('the a an and or of to in is it its this that for on with as at by be are was were from your you i my we they he she his her their our not no do does did have has had can could would should will just about what how why when which who if so but than then there here all any some one two more most very really also like get got into out up down over only other much many been being them these those because me us him ' +
  'video videos youtube watch talk link http https www com org html re ve ll don doesn isn didn wasn aren won think know see good great best way even still make made people thing things time first pdf part full official hd ep vs').split(' '));
export const words = s => (s.toLowerCase().replace(/[’']/g, '').match(/[\p{L}][\p{L}\p{N}+#.-]*[\p{L}\p{N}+#]|[\p{L}]/gu) || []).filter(w => w.length > 1 && !STOP.has(w));

export function features(v) {
  const f = new Map();
  const add = (w, n) => f.set(w, (f.get(w) || 0) + n);
  for (const w of words(v.title || "")) add(w, 4);
  for (const w of words(v.channel || "")) add('ch:' + w, 2);
  const seen = new Map();
  for (const c of v.context) for (const w of new Set(words(c))) seen.set(w, (seen.get(w) || 0) + 1);
  for (const [w, n] of seen) add(w, Math.log2(1 + n));
  return f;
}

export function train(docs) {
  const topics = Object.keys(TOPICS), k = topics.length;
  const count = new Map(), totals = new Float64Array(k);
  let grand = 0;
  for (const d of docs) {
    const t = topics.indexOf(d.topic);
    let norm = 0; for (const n of d.f.values()) norm += n * n;
    norm = Math.sqrt(norm);
    for (const [w, n] of d.f) {
      let row = count.get(w);
      if (!row) count.set(w, row = new Float64Array(k));
      const x = n / norm; row[t] += x; totals[t] += x; grand += x;
    }
  }
  const V = count.size, A = 0.05;
  // Complement weighting copes with topics of very different sizes.
  return f => {
    const s = new Float64Array(k);
    for (const [w, n] of f) {
      const row = count.get(w); if (!row) continue;
      let all = 0; for (const x of row) all += x;
      for (let t = 0; t < k; t++) s[t] -= n * Math.log((all - row[t] + A) / (grand - totals[t] + A * V));
    }
    let b = 0, second = -1;
    for (let t = 1; t < k; t++) if (s[t] > s[b]) b = t;
    for (let t = 0; t < k; t++) if (t !== b && (second < 0 || s[t] > s[second])) second = t;
    return { topic: topics[b], margin: (s[b] - s[second]) / (Math.abs(s[b]) || 1), second: topics[second] };
  };
}

export function assignTopics(videos) {
  const labelled = [];
  for (const v of videos) {
    v.f = features(v);
    v.topic = videoTopic.get(v.id) || channelTopic.get(v.channel) || null;
    if (v.topic) labelled.push(v);
  }
  const guess = train(labelled);
  let guessed = 0;
  for (const v of videos) { if (!v.topic) { v.topic = guess(v.f).topic; v.guessed = true; guessed++; } }
  return { labelled, guessed };
}
