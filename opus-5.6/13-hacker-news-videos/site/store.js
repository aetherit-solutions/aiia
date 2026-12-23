// Data files and the visitor's own lists (kept in this browser only).
const DAY = 864e5, EPOCH = Date.UTC(2006, 0, 1);
export const toDate = d => new Date(EPOCH + d * DAY);
export const toDay = date => Math.floor((date - EPOCH) / DAY);

const files = new Map();
export function file(name) {
  if (!files.has(name)) {
    files.set(name, fetch(`data/${name}.json`).then(r => {
      if (!r.ok) throw new Error(`data/${name}.json: ${r.status}`);
      return r.json();
    }).catch(e => { files.delete(name); throw e; }));
  }
  return files.get(name);
}

/** "k0,3+,1a" -> days since 2006 and, per person, whether they praised the video. */
export function unpack(s) {
  const parts = s.split(','), days = new Uint16Array(parts.length), good = new Uint8Array(parts.length);
  let p = 0;
  for (let i = 0; i < parts.length; i++) {
    const x = parts[i], g = x.endsWith('+');
    p += parseInt(g ? x.slice(0, -1) : x, 36);
    days[i] = p; good[i] = g ? 1 : 0;
  }
  return { days, good };
}

export async function loadCatalogue() {
  const raw = await file('index');
  const videos = raw.videos.map(([id, title, ch, topic, packed, strong, mild, noEmbed], i) => {
    const { days, good } = unpack(packed);
    return { i, id, title, channel: raw.channels[ch], topic: raw.topics[topic][0], days, good, n: days.length, strong, mild, noEmbed: !!noEmbed };
  });
  return { ...raw, videos, topicName: Object.fromEntries(raw.topics), byId: new Map(videos.map(v => [v.id, v])) };
}

export async function quotesFor(cat, list) {
  const k = cat.quotesPerFile, need = new Set(list.map(v => Math.floor(v.i / k)));
  const got = new Map();
  await Promise.all([...need].map(async f => got.set(f, await file(`q/${f}`).catch(() => []))));
  return v => got.get(Math.floor(v.i / k))?.[v.i % k] || 0;
}

export const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

function idSet(key) {
  let ids;
  const read = () => { try { ids = JSON.parse(localStorage.getItem(key)) || []; } catch { ids = []; } if (!Array.isArray(ids)) ids = []; };
  read();
  addEventListener('storage', e => { if (e.key === key) read(); });
  return {
    has: id => ids.includes(id),
    get list() { return ids; },
    toggle(id) {
      ids = ids.includes(id) ? ids.filter(x => x !== id) : [id, ...ids];
      try { localStorage.setItem(key, JSON.stringify(ids)); } catch { /* private window: lasts until the tab closes */ }
      return ids.includes(id);
    },
  };
}
export const saved = idSet('seconded.saved');
export const watched = idSet('seconded.watched');
