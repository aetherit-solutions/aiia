// Turns comment text into something readable: one short quote for lists, a longer excerpt for the video page.
import { praise } from './praise.mjs';
import { parseVideoURL } from './extract.mjs';
import { words } from './classify.mjs';

const MARK = /\u0001(\d+)\u0002/g;
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'link'; } };
const UGLY = /\b(?:fuck\w*|shit\w*|cunt|retard\w*|fag\w*|nigg\w*|kike|tranny|rape\w*|whore|bitch\w*|nazi\w*|asshole)\b/i;

/** \u0001 stands for "this video"; other links become their host name in brackets. */
export function excerpt(m, ids, max = 480) {
  let s = m.text.replace(MARK, (_, n) => {
    const u = m.links[+n]?.url || '';
    const v = /youtu/i.test(u) ? parseVideoURL(u) : null;
    return v && ids.has(v.id) ? '\u0001' : v ? '[another video]' : `[${host(u)}]`;
  });
  s = s.replace(/[ \t]+/g, ' ').replace(/\n+/g, '\n').trim();
  if (s.length <= max) return s;
  const at = Math.max(0, s.indexOf('\u0001'));
  let from = Math.max(0, Math.min(at - max * 0.7, s.length - max));
  if (from > 0) { const cut = s.slice(from).search(/[.!?]\s/); from += cut >= 0 && cut < 160 ? cut + 2 : s.slice(from).indexOf(' ') + 1; }
  let out = s.slice(from, from + max);
  if (from + max < s.length) out = out.replace(/\s+\S*$/, '') + '…';
  return (from > 0 ? '…' : '') + out;
}

const tidy = s => s
  .replace(/\s*[[(](?:\d{1,2}|another video|[\w.-]+\.[a-z]{2,})[\])]:?/g, '')
  .replace(/\s*[-–—:]?\s*\u0001/g, ' ')
  .replace(/\(\s*\)|<\s*>|\[\s*\]|"\s*"/g, '')
  .replace(/^[\s\-–—*•:,.;)]+/, '').replace(/[\s\-–—:,;(]+$/, '')
  .replace(/\s+([.,;!?)]|:(?![\w)(]))/g, '$1').replace(/([.!?]) ?\.$/, '$1').replace(/\s+/g, ' ').trim();

/** Picks the sentence or two that best tell a stranger why to watch. */
export function bestQuote(v) {
  const title = new Set(words(v.title).concat(words(v.channel)));
  let best = null;
  for (const m of v.mentions) {
    const raw = m.text.replace(MARK, (_, n) => {
      const u = parseVideoURL(m.links[+n]?.url || '');
      return u && v.ids.has(u.id) ? '\u0001' : '[another video]';
    });
    const parts = raw.split(/\n|(?<=[.!?]["”)]?)\s+(?=["“(\u0001A-Z])/).filter(p => p.trim());
    const near = parts.findIndex(p => p.includes('\u0001'));
    for (let i = 0; i < parts.length; i++) {
      for (let len = 1; len <= 3 && i + len <= parts.length; len++) {
        const q = parts.slice(i, i + len).map(tidy).filter(p => p.length > 2).map(p => /[.!?…"”)]$/.test(p) ? p : p + '.').join(' ');
        if (q.length < 28 || q.length > 230) continue;
        const g = praise(q);
        let s = g === 2 ? 5 : g === 1 ? 2.2 : 0;
        s += q.length < 55 ? -0.6 : q.length <= 190 ? 0.8 : 0;
        const about = words(q).filter(w => title.has(w)).length;
        s += Math.min(about, 3) * 0.5;
        // Words next to the link are about the video; words further off may not be.
        if (near >= 0) {
          const gap = near < i ? i - near : near >= i + len ? near - (i + len - 1) : 0;
          s += gap === 0 ? 1.4 : gap === 1 ? 0.4 : about ? 0 : -3.5;
        }
        if (parts.slice(i, i + len).some(p => p.includes('[another video]'))) s -= about ? 0.6 : 2;
        if (/^[a-z]/.test(q)) s -= 1.2;
        if (/^(?:and|but|so|also|or|then|because|which|yes|no|yeah|nope|agreed|exactly|lol|haha|edit|source|see)\b/i.test(q)) s -= 1;
        if (/\?/.test(q)) s -= 0.9;
        if (/https?:|\bOP\b|downvot|upvot|\bparent\b|\bGP\b|this thread|this comment|you're wrong/i.test(q)) s -= 1.6;
        if (UGLY.test(q)) s -= 6;
        if (/\b(?:because|explains?|shows?|about|why|how|taught|learned|covers?|insight)\b/i.test(q)) s += 0.5;
        if (/[A-Z]{6,}/.test(q)) s -= 0.7;
        if (!best || s > best.s) best = { s, q, m };
      }
    }
  }
  return best && best.s > 0.4 ? best : null;
}
