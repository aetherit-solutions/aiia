// Turns raw comment HTML into (video, person, comment) mentions.
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export const decode = s => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => {
  if (e[0] === '#') {
    const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
  }
  return ENT[e.toLowerCase()] ?? m;
});

const ID = '([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])';
const HOST = '(?:(?:www|m|music|gaming)\\.)?youtube(?:-nocookie)?\\.com';
const PATTERNS = [
  new RegExp(`${HOST}/(?:watch|details)?[^\\s"'<>]*?[?&#;/!]v=${ID}`, 'i'),
  new RegExp(`${HOST}/(?:embed|v|e|shorts|live)/${ID}`, 'i'),
  new RegExp(`youtu\\.be/${ID}`, 'i'),
];

/** Reads the video id and start time (in seconds) out of any YouTube URL form. */
export function parseVideoURL(raw) {
  let u = raw;
  try { u = decodeURIComponent(raw); } catch { /* a stray % sign: use the URL as written */ }
  let id = null;
  for (const p of PATTERNS) { const m = u.match(p); if (m) { id = m[1]; break; } }
  if (!id) return null;
  if (/[?&]list=/.test(u) && /videoseries/.test(u)) return null;
  const m = u.match(/[?&#;](?:t|start|time_continue)=(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?(?![\w])/i);
  const start = m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
  return { id, start: start < 12 * 3600 ? start : 0 };
}

/**
 * Splits a comment into paragraphs of plain text. Links become \u0001n\u0002 markers so
 * that text can be cut without breaking them.
 */
export function parseComment(html) {
  const links = [];
  let s = html.replace(/<a\s[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href, label) => {
    links.push({ url: decode(href), label: decode(label.replace(/<[^>]+>/g, '')) });
    return `\u0001${links.length - 1}\u0002`;
  });
  s = s.replace(/<pre>\s*<code>/gi, '<p>').replace(/<\/?(?:i|code|pre|b|em)>/gi, '');
  const paras = s.split(/<p>|<\/p>|\n\s*\n/i).map(p => decode(p.replace(/<[^>]+>/g, '')).replace(/[ \t\n\r]+/g, ' ').trim()).filter(Boolean);
  // Old comments sometimes hold bare URLs that HN never turned into links.
  const out = paras.map(p => p.replace(/https?:\/\/[^\s\u0001\u0002]*youtu[^\s\u0001\u0002<>)"]+/gi, url => {
    links.push({ url, label: url });
    return `\u0001${links.length - 1}\u0002`;
  }));
  return { paras: out, links };
}
