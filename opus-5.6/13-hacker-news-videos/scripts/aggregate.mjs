// Groups comments by video, keeping one mention per person.
import path from 'node:path';
import { ROOT, readLines } from './lib.mjs';
import { parseComment, parseVideoURL } from './extract.mjs';
import { praise } from './praise.mjs';

const DAY = 86400;
const MARK = /\u0001(\d+)\u0002/g;
const cut = (s, n) => s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '') + '…';
const strip = s => s.replace(MARK, ' ').trim();

/**
 * The paragraphs that talk about link number `link`, which sits in paragraph `i`.
 * HN writers often put links in footnotes ("[1] https://..."), so a footnote leads back to the
 * paragraph that cites it. Otherwise a short paragraph is joined by its neighbours.
 */
export function context(paras, i, link, n) {
  const p = paras[i];
  const before = p.slice(0, p.indexOf(`\u0001${link}\u0002`));
  const foot = before.match(/[[(](\d{1,2})[\])][\s:.\-–—]*$/) || before.match(/^(\d{1,2})[\s:.\-–—]*$/);
  if (foot) {
    const cite = new RegExp(`[[(]${foot[1]}[\\])]`);
    const src = paras.findIndex((q, j) => cite.test(q) && !q.startsWith('>') && (j < i || q.search(cite) < p.indexOf(foot[0])));
    if (src >= 0) {
      // Keep only the sentence or two around the citation.
      const q = paras[src], at = q.search(cite);
      const from = Math.max(0, q.lastIndexOf('. ', at - 60) + 1);
      return { text: cut(q.slice(from), at - from + 200).replace(cite, `\u0001${link}\u0002`).trim(), foot: true };
    }
  }
  // In a long list of links, only the words right beside this link are about it.
  const own = strip(p);
  if (n > 4) {
    const at = p.indexOf(`\u0001${link}\u0002`);
    const from = p.lastIndexOf('\u0002', at) + 1;
    const to = p.indexOf('\u0001', at + 1);
    return { text: p.slice(from, to < 0 ? undefined : to).trim() };
  }
  if (own.length > 140) return { text: p };
  const ok = q => q && !q.startsWith('>') && !/^[[(]?\d{1,2}[\])]/.test(q);
  const prev = ok(paras[i - 1]) ? paras[i - 1] : '';
  const next = own.length < 60 && ok(paras[i + 1]) && !MARK.test(paras[i + 1]) ? paras[i + 1] : '';
  MARK.lastIndex = 0;
  return { text: [prev.length > 320 ? prev.slice(prev.lastIndexOf('. ', prev.length - 200) + 1) : prev, p, cut(next, 220)].filter(Boolean).join('\n') };
}

/** Map of video id -> { id, people: Map(author -> best mention) }. */
export function loadVideos() {
  const videos = new Map();
  for (const c of readLines(path.join(ROOT, 'cache/comments.ndjson'))) {
    const { paras, links } = parseComment(c.x);
    const found = new Map();
    const vids = links.map(l => /youtu/i.test(l.url) ? parseVideoURL(l.url) : null);
    const n = new Set(vids.filter(Boolean).map(v => v.id)).size;
    paras.forEach((p, i) => {
      if (p.startsWith('>')) return; // quoting somebody else's link
      for (const m of p.matchAll(MARK)) {
        const v = vids[+m[1]];
        if (!v) continue;
        const f = found.get(v.id);
        if (f) { f.start ||= v.start; continue; }
        found.set(v.id, { start: v.start, para: i, link: +m[1] });
      }
    });
    for (const [id, f] of found) {
      let v = videos.get(id);
      if (!v) videos.set(id, v = { id, people: new Map(), starts: new Map() });
      const text = context(paras, f.para, f.link, n).text;
      const g = praise(strip(text));
      const seen = v.people.get(c.by);
      // One voice per person: keep the first date and their warmest words.
      if (!seen) v.people.set(c.by, { by: c.by, t: c.t, last: c.t, g, c, f, text, links });
      else {
        seen.t = Math.min(seen.t, c.t); seen.last = Math.max(seen.last, c.t);
        if (g > seen.g) Object.assign(seen, { g, c, f, text, links });
      }
      if (f.start) v.starts.set(c.by, f.start);
    }
  }
  return videos;
}

export function isCandidate(v, now) {
  if (v.people.size >= 3) return true;
  const p = [...v.people.values()];
  if (p.filter(m => m.last > now - 365 * DAY).length >= 2) return true;
  return p.some(m => m.g === 2 && m.t > now - 45 * DAY);
}
