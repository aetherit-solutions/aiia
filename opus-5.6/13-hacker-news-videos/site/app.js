import { loadCatalogue, quotesFor, file, hash, saved, watched, toDate, toDay, unpack } from './store.js';
import { tally, axis, allYears } from './tally.js';

const $ = (s, el = document) => el.querySelector(s);
const main = $('#main'), box = $('.search input');
const PAGE = 30;
const HN = 'https://news.ycombinator.com/';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = n => n.toLocaleString('en-US');
const people = n => n === 1 ? '1 person' : `${num(n)} people`;
const plural = (n, w) => `${num(n)} ${w}${n === 1 ? '' : 's'}`;
const monthYear = d => toDate(d).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const clock = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const icon = {
  play: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3.500v13l11-6.500z"/></svg>',
  save: '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="fill" d="M5 2.500h10v15L10 13.500 5 17.500z"/></svg>',
  seen: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m3.500 10.500 4.500 4.500 9-10"/></svg>',
  back: '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M12 4l-6 6 6 6"/></svg>',
};
const HUE = { code: 268, comp: 225, ai: 312, sci: 195, make: 48, city: 150, work: 88, soc: 22, mind: 350, game: 292, art: 5, fun: 120 };

let cat; // the catalogue

/* ---------- Address bar ---------- */
const params = () => Object.fromEntries(new URLSearchParams(location.search));
const KEYS = ['topic', 'when', 'sort', 'q', 'channel', 'by', 'hide'];
function href(changes = {}, from = params()) {
  const p = new URLSearchParams();
  for (const k of [...KEYS, 'page', 'v', 'pick']) { const x = k in changes ? changes[k] : KEYS.includes(k) ? from[k] : null; if (x) p.set(k, x); }
  const s = p.toString();
  return s ? `?${s}` : './';
}
const vlink = v => esc(href({ v: v.id }));

/* ---------- Which videos, in which order ---------- */
function period(when) {
  if (!when) return null;
  const now = toDay(Date.now());
  if (when === 'month') return { test: d => d >= now - 30, words: 'in the past 30 days' };
  if (when === 'year') return { test: d => d >= now - 365, words: 'in the past year' };
  if (!/^\d{4}$/.test(when)) return null;
  const a = toDay(Date.UTC(+when, 0, 1)), b = toDay(Date.UTC(+when + 1, 0, 1));
  return { test: d => d >= a && d < b, words: `in ${when}` };
}
// Lower bound of the share who praised a video, so 3 out of 3 does not beat 40 out of 50.
const sure = (good, n) => { const z = 1.8, p = good / n; return (p + z * z / (2 * n) - z * Math.sqrt((p * (1 - p) + z * z / (4 * n)) / n)) / (1 + z * z / n); };
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, '').replace(/[^\p{L}\p{N}+#]+/gu, ' ').trim();

let searchText = null;
async function searchIndex() {
  if (!searchText) {
    const words = await file('words').catch(() => []);
    searchText = cat.videos.map((v, i) => [` ${plain(v.title)}`, ` ${plain(v.channel)}`, ` ${words[i] || ''} ${cat.topicName[v.topic].toLowerCase()}`]);
  }
  return searchText;
}

async function select(p) {
  const when = period(p.when);
  let list = cat.videos;
  if (p.by) {
    const f = await file(`p/${hash(p.by) % cat.peopleFiles}`);
    list = (Object.hasOwn(f, p.by) ? f[p.by] : []).map(i => cat.videos[i]);
  }
  if (p.channel) list = list.filter(v => v.channel === p.channel);
  if (p.topic) list = list.filter(v => v.topic === p.topic);
  // Punchlines get linked a lot without being recommended, so they stay on their own shelf.
  else if (!p.q && !p.channel && !p.by) list = list.filter(v => v.topic !== 'fun');
  if (p.hide) list = list.filter(v => !watched.has(v.id));

  let rows = [];
  for (const v of list) {
    let n = v.n, good = v.strong + v.mild * 0.6;
    if (when) { n = 0; good = 0; for (let i = 0; i < v.days.length; i++) if (when.test(v.days[i])) { n++; good += v.good[i]; } }
    if (n) rows.push({ v, n, good });
  }
  const tokens = p.q ? plain(p.q).split(' ').filter(Boolean) : [];
  if (tokens.length) {
    const text = await searchIndex();
    rows = rows.filter(r => {
      r.hit = 0;
      return tokens.every(t => {
        const [a, b, c] = text[r.v.i], w = ' ' + t;
        const s = a.includes(w + ' ') || a.endsWith(w) ? 5 : a.includes(w) ? 4 : b.includes(w) ? 4 : c.includes(w) ? 1 : 0;
        r.hit += s; return s > 0;
      });
    });
    rows.forEach(r => { r.hit = r.hit / tokens.length * Math.log2(3 + r.n); });
  } else if (p.q) rows = [];
  const span = v => { const y = new Set(); for (const d of v.days) y.add(toDate(d).getUTCFullYear()); return y.size; };
  const most = (a, b) => b.n - a.n || b.good - a.good || a.v.i - b.v.i;
  if (p.sort === 'praise') { rows = rows.filter(r => r.n >= 6); rows.forEach(r => { r.key = sure(Math.min(r.good, r.n), r.n); }); rows.sort((a, b) => b.key - a.key || most(a, b)); }
  else if (p.sort === 'lasting') { rows.forEach(r => { r.key = span(r.v); }); rows.sort((a, b) => b.key - a.key || most(a, b)); }
  else if (p.sort === 'new') rows.sort((a, b) => b.v.days[0] - a.v.days[0] || most(a, b));
  else if (tokens.length && p.sort !== 'most') rows.sort((a, b) => b.hit - a.hit || most(a, b));
  else rows.sort(most);
  return { rows, when };
}

/* ---------- Pieces ---------- */
function cover(v, { lazy = true, size = 'small' } = {}) {
  const name = v.channel || v.title;
  const longest = Math.max(...name.split(/\s+/).map(w => w.length), 1);
  const fs = Math.max(6.5, Math.min(17, 128 / Math.max(longest, 7), 52 / Math.sqrt(name.length)));
  const src = `https://i.ytimg.com/vi/${v.id}/${size === 'big' ? 'maxresdefault' : 'mqdefault'}.jpg`;
  const set = size === 'big' ? '' : ` srcset="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg 320w, https://i.ytimg.com/vi/${v.id}/hqdefault.jpg 480w" sizes="(max-width: 720px) 132px, 232px"`;
  return `<b style="--fs:${fs.toFixed(1)}cqw" aria-hidden="true">${esc(name)}</b><i aria-hidden="true">${esc(cat.topicName[v.topic])}</i><img src="${src}"${set} alt=""${lazy ? ' loading="lazy"' : ''} decoding="async" referrerpolicy="no-referrer" data-thumb="${v.id}"><span class="play">${icon.play}</span>`;
}
// YouTube answers with a tiny grey picture when a size does not exist; treat that as "no picture".
main.addEventListener('load', e => {
  const t = e.target;
  if (!t.dataset?.thumb) return;
  if (t.naturalWidth > 120) t.classList.add('ok'); else fallback(t);
}, true);
main.addEventListener('error', e => { if (e.target.dataset?.thumb) fallback(e.target); }, true);
function fallback(img) {
  if (img.src.includes('maxresdefault')) img.src = `https://i.ytimg.com/vi/${img.dataset.thumb}/hqdefault.jpg`;
  else img.remove();
}

const marked = (text, span) => span ? `${esc(text.slice(0, span[0]))}<mark>${esc(text.slice(...span))}</mark>${esc(text.slice(span[1]))}` : esc(text);
const personLink = by => `<a class="name" href="${esc(href({ by }, {}))}" data-nav title="Videos ${esc(by)} has linked">${esc(by)}</a>`;
const commentLink = (id, text) => `<a href="${HN}item?id=${id}" target="_blank" rel="noopener">${text}</a>`;
function quote(q) {
  if (!q) return '';
  if (q.length === 1) return `<p class="quote none">Linked without comment in “${esc(q[0])}”.</p>`;
  return `<blockquote class="quote"><p>${marked(q[0], q[4])}</p><footer>${personLink(q[1])}, ${commentLink(q[2], monthYear(q[3]))}</footer></blockquote>`;
}
const toggle = (kind, v, cls = 'act') => {
  const on = (kind === 'save' ? saved : watched).has(v.id);
  return `<button type="button" class="${cls}" data-toggle="${kind}" data-id="${v.id}" aria-pressed="${on}">${kind === 'save' ? icon.save : icon.seen}<span>${kind === 'save' ? (on ? 'Saved' : 'Save') : on ? 'Watched' : 'Mark watched'}</span></button>`;
};
const chanLink = v => v.channel ? `<a href="${esc(href({ channel: v.channel }, {}))}" data-nav>${esc(v.channel)}</a>` : '<span>Channel unknown</span>';

function row(r, rank, q, when) {
  const v = r.v;
  return `<li class="row${watched.has(v.id) ? ' seen' : ''}" data-row="${v.id}">
    <span class="rank">${rank}</span>
    <a class="cover" style="--hue:${HUE[v.topic]}" href="${vlink(v)}" data-nav tabindex="-1" aria-hidden="true">${cover(v, { lazy: rank > 4 })}</a>
    <div class="body">
      <div class="head"><h2><a href="${vlink(v)}" data-nav>${esc(v.title)}</a></h2>
      <p class="meta">${chanLink(v)}<a href="${esc(href({ topic: v.topic }, {}))}" data-nav>${esc(cat.topicName[v.topic])}</a></p></div>
      <div class="rest">${quote(q)}<div class="acts">${toggle('save', v)}${toggle('seen', v)}</div></div>
    </div>
    <div class="tallied"><p class="n"><strong>${num(r.n)}</strong>${r.n === 1 ? 'person' : 'people'}</p>${when && r.n !== v.n ? `<p class="all">${when.words}, ${num(v.n)} in all</p>` : ''}${tally(v, { inside: when?.test })}</div>
  </li>`;
}
const legend = '<p class="legend"><span><i></i>said it was good</span><span><i class="p"></i>linked it</span></p>';
const option = (value, label, now) => `<option value="${value}"${(now || '') === value ? ' selected' : ''}>${label}</option>`;

/* ---------- The list ---------- */
let shown = PAGE, current = { rows: [], when: null };

async function listView(p, token) {
  const keep = history.state?.shown || PAGE;
  shown = keep;
  const picked = await select(p);
  const rows = picked.rows, first = rows.slice(0, shown);
  const q = await quotesFor(cat, first.map(r => r.v));
  if (token !== turn) return;
  current = picked;

  const home = !p.q && !p.channel && !p.by;
  let head;
  if (p.by) head = `<section class="page"><h1>Videos ${esc(p.by)} has linked</h1><p class="lead">Found someone whose taste you like? This is everything on Seconded that they posted in a comment. <a href="${HN}threads?id=${encodeURIComponent(p.by)}" target="_blank" rel="noopener">Their comments on Hacker News</a></p></section>`;
  else if (p.channel) { const c = cat.videos.find(v => v.channel === p.channel); head = `<section class="page"><h1>${esc(p.channel)}</h1><p class="lead">${c ? `${plural(cat.videos.filter(v => v.channel === p.channel).length, 'video')} from this channel ${rows.length === 1 ? 'has' : 'have'} been linked often enough to be listed.` : 'No videos from this channel are listed.'}</p></section>`; }
  else if (p.q) head = `<section class="page"><h1>“${esc(p.q)}”</h1><p class="lead">${rows.length ? `${plural(rows.length, 'video')}. Matches titles, channels and the words commenters used.` : ''}</p></section>`;
  else head = `<section class="open"><div><h1>The videos Hacker News keeps recommending</h1><p>Ranked by how many different people linked each one in a comment, with what they said about it. Counted from ${num(cat.comments)} comments since 2007.</p></div><button type="button" class="btn" id="pick">Pick one for me</button></section>`;

  const topics = `<nav class="topics" aria-label="Topics"><a href="${esc(href({ topic: null }))}" data-nav${p.topic ? '' : ' aria-current="true"'}>${home ? 'All but the jokes' : 'All topics'}</a>${cat.topics.map(([k, name]) => `<a href="${esc(href({ topic: k }))}" data-nav${p.topic === k ? ' aria-current="true"' : ''}>${esc(name)}</a>`).join('')}</nav>`;
  const tools = `<div class="tools">
    <label>Sort by <select data-param="sort">${p.q ? option('', 'best match', p.sort) + option('most', 'most people', p.sort) : option('', 'most people', p.sort)}${option('praise', 'warmest praise', p.sort)}${option('lasting', 'most years running', p.sort)}${option('new', 'newest find', p.sort)}</select></label>
    <label>Linked <select data-param="when">${option('', 'at any time', p.when)}${option('month', 'in the past 30 days', p.when)}${option('year', 'in the past year', p.when)}${allYears.map(y => option(String(y), `in ${y}`, p.when)).join('')}</select></label>
    <label><input type="checkbox" data-param="hide"${p.hide ? ' checked' : ''}> Hide watched</label>${legend}</div>`;
  const note = p.topic === 'fun' && home ? '<p class="note">These are mostly linked as a punchline, not as something to sit down and watch, so they are kept out of the main list.</p>'
    : p.sort === 'new' ? '<p class="note">Ordered by the date somebody first linked it. Recent finds need only one clear recommendation to appear here.</p>'
    : p.sort === 'praise' ? '<p class="note">Ordered by the share of people who added words of praise. Needs at least 6 people.</p>' : '';
  const body = rows.length
    ? `<div class="axis"><span class="count">${plural(rows.length, 'video')}</span>${axis(y => esc(href({ when: String(y) })), p.when)}</div>${note}<ol id="rows">${first.map((r, i) => row(r, i + 1, q(r.v), picked.when)).join('')}</ol><div class="more" id="more"></div>`
    : `<div class="empty"><h2>Nothing here</h2><p>${p.q ? 'No listed video matches all of those words. Try fewer words, or a speaker or channel name.' : p.by ? 'This person has not linked any of the videos listed here.' : 'No video fits these filters.'}</p><a class="btn quiet" href="./" data-nav>Clear everything</a></div>`;
  main.innerHTML = head + topics + tools + body;
  moreButton();
  document.title = p.q ? `${p.q} – Seconded` : p.by ? `Videos linked by ${p.by} – Seconded` : p.channel ? `${p.channel} – Seconded` : p.topic ? `${cat.topicName[p.topic] || 'Videos'} – Seconded` : 'Seconded: the videos Hacker News keeps recommending';
  $('#live').textContent = `${plural(rows.length, 'video')} listed`;
}
function moreButton() {
  const left = current.rows.length - shown, el = $('#more');
  if (el) el.innerHTML = left > 0 ? `<button type="button" class="btn quiet" id="showmore">Show ${Math.min(PAGE, left)} more</button>` : '';
}
async function showMore() {
  const from = shown, next = current.rows.slice(from, from + PAGE);
  const q = await quotesFor(cat, next.map(r => r.v));
  if (from !== shown) return;
  shown += PAGE;
  $('#rows').insertAdjacentHTML('beforeend', next.map((r, i) => row(r, from + i + 1, q(r.v), current.when)).join(''));
  history.replaceState({ ...history.state, shown }, '');
  moreButton();
  $(`[data-row="${next[0].v.id}"] h2 a`).focus({ preventScroll: true });
}

/** A random video from the current filters. Better-loved ones come up more often. */
async function pick() {
  const { rows } = await select(params());
  const pool = rows.filter(r => !watched.has(r.v.id) && r.v.n >= Math.min(8, rows[0].n) && r.v.id !== params().v);
  const from = pool.length ? pool : rows;
  if (!from.length) return;
  const weight = r => Math.sqrt(r.n) * (0.4 + r.good / r.n);
  let x = Math.random() * from.reduce((a, r) => a + weight(r), 0);
  const r = from.find(r => (x -= weight(r)) <= 0) || from[0];
  go(href({ v: r.v.id, pick: 1 }), !!params().pick);
}

/* ---------- One video ---------- */
async function videoView(p, token) {
  const v = cat.byId.get(p.v);
  if (!v) return lostView(p, token);
  const d = (await file(`v/${v.i % cat.videoFiles}`))[v.i];
  if (token !== turn) return;
  const back = href({ v: null, pick: null });
  const facts = { ...v, good: v.good };
  const wordy = d.said.map((s, k) => ({ k, s })).filter(({ s }) => s[4].replace(/\u0001|\[[^\]]*\]|[^\p{L}]/gu, '').length > 12);
  const bare = d.said.filter((s, k) => !wordy.some(w => w.k === k));
  const praised = v.strong + v.mild;
  const range = (() => { const a = toDate(v.days[0]).getUTCFullYear(), b = toDate(v.days[v.n - 1]).getUTCFullYear(); return a === b ? `all in ${a}` : `from ${a} to ${b}`; })();

  main.innerHTML = `<div class="crumb"><a class="back" href="${esc(back)}" data-back>${icon.back}Back to the list</a>${p.pick ? '<button type="button" class="btn quiet" id="pick">Pick another</button>' : ''}</div>
  <article class="video">
    <div><div class="player" id="player"></div>
      <h1>${esc(v.title)}</h1><p class="meta">${chanLink(v)}<a href="${esc(href({ topic: v.topic }, {}))}" data-nav>${esc(cat.topicName[v.topic])}</a></p>
      <div class="buttons">${toggle('save', v, 'btn quiet')}${toggle('seen', v, 'btn quiet')}<a class="btn quiet" href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener">Open on YouTube</a></div>
    </div>
    <div class="side">
      <section><p class="big"><strong>${num(v.n)}</strong>${v.n === 1 ? 'person has' : 'different people have'} linked this in a comment, ${range}. ${praised ? `${num(praised)} of them said it was good.` : ''}</p>
        ${tally(facts, { per: 4, height: 130, unit: 7, picks: true })}${axis()}<p class="who" id="who">Each mark is one person. Select one to read what they said.</p></section>
      ${d.marks.length ? `<section><h2>Where people start it</h2><div class="moments">${d.marks.map(([s, n]) => `<button type="button" data-start="${s}"><b>${clock(s)}</b> ${people(n)}</button>`).join('')}</div></section>` : ''}
      ${d.rel.length ? `<section class="relbox"><h2>The same people also linked</h2><ul class="rel">${d.rel.map(([j, n]) => { const o = cat.videos[j]; return `<li><a class="cover" style="--hue:${HUE[o.topic]}" href="${esc(href({ v: o.id }))}" data-nav tabindex="-1" aria-hidden="true">${cover(o)}</a><div><h3><a href="${esc(href({ v: o.id }))}" data-nav>${esc(o.title)}</a></h3><p>${n > 1 ? `${n} people linked both` : `${people(o.n)} linked it`}</p></div></li>`; }).join('')}</ul></section>` : ''}
    </div>
    <section class="said" id="said"></section>
  </article>`;
  poster(v);
  document.title = `${v.title} – Seconded`;

  let order = 'warm', all = false;
  const FIRST = 15;
  function comments() {
    const list = [...wordy].sort(order === 'warm' ? (a, b) => b.s[3] - a.s[3] || Math.min(b.s[4].length, 260) - Math.min(a.s[4].length, 260) : order === 'new' ? (a, b) => b.s[1] - a.s[1] : (a, b) => a.s[1] - b.s[1]);
    const part = all ? list : list.slice(0, FIRST);
    $('#said').innerHTML = `<div class="saidhead"><h2>${wordy.length ? 'What they said' : 'Who linked it'}</h2>${wordy.length > 2 ? `<div class="tools"><label>Sort by <select id="order">${option('warm', 'warmest', order)}${option('new', 'newest', order)}${option('old', 'oldest', order)}</select></label></div>` : ''}</div>
      <ol>${part.map(({ k, s }) => `<li id="c${k}"><blockquote>${speech(s)}</blockquote><p class="by">${personLink(s[0])}, ${commentLink(s[2], monthYear(s[1]))}${s[6] ? `, in “${esc(s[6])}”` : ''}</p></li>`).join('')}</ol>
      ${list.length > part.length ? `<div class="more"><button type="button" class="btn quiet" id="allsaid">Show all ${list.length} comments</button></div>` : ''}
      ${bare.length ? `<p class="justlinked">${wordy.length ? 'Posted the link without saying much: ' : ''}${bare.map(s => `${personLink(s[0])} (${commentLink(s[2], monthYear(s[1]))})`).join(', ')}</p>` : ''}
      ${d.alt.length ? `<p class="justlinked">The count adds up ${d.alt.length + 1} uploads of the same recording. Others: ${d.alt.map(([id, ok]) => ok ? `<a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">${id}</a>` : `${id} (gone)`).join(', ')}</p>` : ''}`;
  }
  comments();
  const said = $('#said');
  said.addEventListener('change', e => { if (e.target.id === 'order') { order = e.target.value; comments(); $('#order').focus(); } });
  said.addEventListener('click', e => { if (e.target.closest('#allsaid')) { all = true; const k = $('#said ol').children.length; comments(); $('#said ol').children[k]?.querySelector('a')?.focus({ preventScroll: true }); } });
  const strip = $('.side .tally');
  const who = $('#who'), hint = who.textContent;
  strip.addEventListener('pointerover', e => { const k = e.target.dataset.k; who.textContent = k ? `${d.said[k][0]}, ${monthYear(d.said[k][1])}` : hint; });
  strip.addEventListener('pointerleave', () => { who.textContent = hint; });
  strip.addEventListener('click', e => {
    const k = e.target.dataset.k; if (!k) return;
    if (!$(`#c${k}`)) { all = true; comments(); }
    const li = $(`#c${k}`);
    main.querySelectorAll('li.at').forEach(x => x.classList.remove('at'));
    if (li) { li.classList.add('at'); li.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    else { const s = d.said[k]; who.innerHTML = `${personLink(s[0])} posted only the link, ${commentLink(s[2], monthYear(s[1]))}`; }
  });
}
const speech = s => {
  let html = marked(s[4], s[5]);
  html = html.replace(/\u0001/g, `<button type="button" class="this" data-start="${s[7] || 0}" aria-label="Play the video${s[7] ? ` from ${clock(s[7])}` : ''}">${icon.play}${s[7] ? clock(s[7]) : 'play'}</button>`);
  return html.split('\n').map(x => `<p>${x}</p>`).join('');
};
function poster(v) {
  $('#player').innerHTML = `<button type="button" class="cover" style="--hue:${HUE[v.topic]}" data-start="0" aria-label="Play ${esc(v.title)}">${cover(v, { lazy: false, size: 'big' })}</button>`;
}
function play(start) {
  const v = cat.byId.get(params().v), box = $('#player');
  if (!v || !box) return;
  if (v.noEmbed) { open(`https://www.youtube.com/watch?v=${v.id}${start ? `&t=${start}s` : ''}`, '_blank', 'noopener'); return; }
  const q = new URLSearchParams({ autoplay: 1, rel: 0, ...(start ? { start } : {}) });
  box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v.id}?${q}" title="${esc(v.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  box.scrollIntoView({ block: 'nearest' });
}

/* ---------- Other pages ---------- */
async function savedView(p, token) {
  const list = saved.list.map(id => cat.byId.get(id)).filter(Boolean);
  const q = await quotesFor(cat, list);
  if (token !== turn) return;
  document.title = 'Saved – Seconded';
  main.innerHTML = `<section class="page"><h1>Saved</h1><p class="lead">Kept in this browser only, newest first.</p>${list.length
    ? `<div class="axis"><span class="count">${plural(list.length, 'video')}</span>${axis()}</div><ol>${list.map((v, i) => row({ v, n: v.n }, i + 1, q(v))).join('')}</ol>`
    : '<div class="empty"><h2>Nothing saved yet</h2><p>Press Save under any video and it will wait for you here.</p><a class="btn" href="./" data-nav>Browse the list</a></div>'}</section>`;
}
async function channelsView(p, token) {
  const rows = await file('channels');
  if (token !== turn) return;
  document.title = 'Channels – Seconded';
  const some = rows.slice(0, 100);
  main.innerHTML = `<section class="page"><h1>Channels people send each other to</h1><p class="lead">Ranked by how many different people linked at least one of the channel’s listed videos. The videos shown are its three most linked.</p>
    <div class="axis chan"><span class="count">Top ${some.length}</span>${axis()}</div>
    <ol>${some.map(([c, n, vids, top, , packed], i) => { const name = cat.channels[c]; return `<li class="row chan"><span class="rank">${i + 1}</span><div><h2><a href="${esc(href({ channel: name }, {}))}" data-nav>${esc(name)}</a></h2><p class="meta"><span>${plural(vids, 'video')} listed</span></p><ul>${top.map(j => `<li><a href="${esc(href({ v: cat.videos[j].id }, {}))}" data-nav>${esc(cat.videos[j].title)}</a></li>`).join('')}</ul></div><div class="tallied"><p class="n"><strong>${num(n)}</strong>people</p>${tally(unpack(packed))}</div></li>`; }).join('')}</ol></section>`;
}
const wayback = id => `https://web.archive.org/web/2/https://www.youtube.com/watch?v=${id}`;
async function goneView(p, token) {
  const rows = await file('lost');
  if (token !== turn) return;
  document.title = 'Gone from YouTube – Seconded';
  main.innerHTML = `<section class="page"><h1>Recommended, then gone</h1><p class="lead">${rows.length} videos that at least five people linked, and that YouTube no longer plays. The Internet Archive kept some of them, and searching for the title sometimes turns up another copy.</p>
    <div class="axis gone"><span class="count">${plural(rows.length, 'video')}</span>${axis()}</div>
    <ol>${rows.map(([id, title, packed, q, last], i) => { const t = unpack(packed); return `<li class="row gone"><span class="rank">${i + 1}</span><div class="body"><h2>${title ? esc(title) : 'Title unknown'}</h2><p class="meta"><a href="${wayback(id)}" target="_blank" rel="noopener">Look on the Internet Archive</a>${commentLink(last, 'Latest comment')}</p>${quote(q)}</div><div class="tallied"><p class="n"><strong>${t.days.length}</strong>people</p>${tally(t)}</div></li>`; }).join('')}</ol></section>`;
}
async function lostView(p, token) {
  const rows = await file('lost').catch(() => []);
  if (token !== turn) return;
  const r = rows.find(x => x[0] === p.v);
  document.title = 'Not listed – Seconded';
  main.innerHTML = `<div class="empty"><h2>${r ? `${esc(r[1] || 'This video')} is gone from YouTube` : 'That video is not listed'}</h2><p>${r ? `${unpack(r[2]).days.length} people linked it on Hacker News before it was removed.` : 'Either too few people have linked it, or the address is wrong.'}</p>${r ? `<a class="btn" href="${wayback(p.v)}" target="_blank" rel="noopener">Look on the Internet Archive</a>` : '<a class="btn" href="./" data-nav>Browse the list</a>'}</div>`;
}
function aboutView() {
  document.title = 'How it works – Seconded';
  const day = new Date(cat.through * 1000).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
  main.innerHTML = `<section class="page"><h1>How it works</h1><div class="prose">
    <p>People on Hacker News often answer a question with “there’s a great talk about this”. Seconded collects those links and counts them.</p>
    <h2>The count</h2>
    <ul><li>It reads every Hacker News comment that contains a YouTube link: ${num(cat.comments)} of them, up to ${day}.</li>
    <li>One person counts once per video, however often they post it. Links inside quoted replies are not counted.</li>
    <li>When the same recording was uploaded several times, the well-known copies are added together and one that still plays is shown.</li>
    <li>${num(cat.linked)} different videos were linked. The ${num(cat.videos.length)} listed here had at least three people, or two in the past year, or one clear recommendation in the past 45 days.</li></ul>
    <h2>Linked is not always recommended</h2>
    <p>Some people link a video to make a point, or to disagree with it. A solid mark means the person’s own words were positive, such as <mark>highly recommend</mark> or <mark>worth watching</mark>. A pale mark means they just linked it. The check is a list of phrases, so it misses some praise and is sometimes fooled by sarcasm.</p>
    <p>Sketches and memes are linked constantly as punchlines. They have their own topic and stay out of the main list.</p>
    <h2>Topics</h2>
    <p>The best-known channels and videos were sorted by hand. A small text classifier places the rest from the title and the comments, so expect some odd ones further down.</p>
    <h2>Quotes</h2>
    <p>Quotes are cut from real comments, with links removed. The date under each one opens the original.</p>
    <h2>Your data</h2>
    <p>Saved and watched videos stay in this browser. Pictures come from YouTube’s image server. Videos play in YouTube’s privacy-enhanced player, which loads only when you press play and may show ads or suggestions of its own.</p>
    <h2>Videos that disappeared</h2>
    <p>YouTube loses things. <a href="?page=gone" data-nav>See what people recommended that no longer plays</a>.</p>
    <p>Seconded is not connected to Hacker News, Y Combinator or YouTube. Comments belong to the people who wrote them. The data comes from the <a href="https://hn.algolia.com/api" target="_blank" rel="noopener">Algolia HN Search API</a>.</p>
  </div></section>`;
}

/* ---------- Moving around ---------- */
let turn = 0;
const PAGES = { saved: savedView, channels: channelsView, about: aboutView, gone: goneView };
async function render({ focus = false } = {}) {
  const p = params(), token = ++turn;
  if (document.activeElement !== box) box.value = p.q || '';
  document.querySelectorAll('.top nav a').forEach(a => { const on = p.page && a.getAttribute('href') === `?page=${p.page}`; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  try {
    await (p.v ? videoView : PAGES[p.page] || listView)(p, token);
  } catch (e) {
    console.error(e);
    if (token === turn) main.innerHTML = '<div class="empty"><h2>That part of the list did not load</h2><p>Check the connection and try again.</p><button type="button" class="btn" id="retry">Try again</button></div>';
  }
  if (token !== turn) return;
  if (focus) main.focus({ preventScroll: true });
  scrollTo(0, history.state?.y || 0);
}
const remember = () => history.replaceState({ ...history.state, y: scrollY, shown }, '');
function go(url, replace = false) {
  if (!replace) remember();
  history[replace ? 'replaceState' : 'pushState']({ inside: true }, '', url);
  return render({ focus: true });
}
// A filter change keeps your place at the top of the list instead of jumping to the page header.
function refilter(changes) {
  const url = href({ ...changes });
  remember();
  history.pushState({ inside: true, y: scrollY }, '', url);
  return render();
}
history.scrollRestoration = 'manual';
addEventListener('popstate', () => render());
addEventListener('pagehide', remember);

document.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (a && (a.hasAttribute('data-nav') || a.hasAttribute('data-back')) && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
    e.preventDefault();
    if (a.hasAttribute('data-back') && history.state?.inside) return history.back();
    const u = a.getAttribute('href');
    if (a.closest('.topics, .axis')) {
      const same = a.closest('.axis') && a.getAttribute('aria-current');
      remember();
      history.pushState({ inside: true, y: scrollY }, '', same ? href({ when: null }) : u);
      return render();
    }
    return go(u);
  }
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.toggle) {
    const set = b.dataset.toggle === 'save' ? saved : watched, id = b.dataset.id, on = set.toggle(id);
    b.setAttribute('aria-pressed', on);
    $('span', b).textContent = b.dataset.toggle === 'save' ? (on ? 'Saved' : 'Save') : on ? 'Watched' : 'Mark watched';
    if (b.dataset.toggle === 'seen') $(`[data-row="${id}"]`)?.classList.toggle('seen', on);
    count();
  } else if (b.dataset.start !== undefined) play(+b.dataset.start);
  else if (b.id === 'pick') pick();
  else if (b.id === 'showmore') showMore();
  else if (b.id === 'retry') render();
  else if (b.id === 'theme') {
    const dark = getComputedStyle(document.documentElement).colorScheme === 'dark', t = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem('seconded.theme', t); } catch { /* not kept */ }
  }
});
main.addEventListener('change', e => {
  const k = e.target.dataset.param;
  if (!k) return;
  refilter({ [k]: e.target.type === 'checkbox' ? (e.target.checked ? '1' : null) : e.target.value || null }).then(() => $(`[data-param="${k}"]`)?.focus({ preventScroll: true }));
});
let timer;
function search(now) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    const p = params(), q = box.value.trim();
    if ((p.q || '') === q && !p.v && !p.page) return;
    // The first letters open a results page; the rest refine it, so Back leaves the search in one step.
    const typing = !!p.q && !p.v && !p.page;
    if (!typing) remember();
    history[typing ? 'replaceState' : 'pushState']({ inside: true }, '', q ? href({ q }, p.v || p.page ? {} : { ...p, by: null, channel: null }) : href({ q: null }));
    render();
  }, now ? 0 : 160);
}
box.addEventListener('input', () => search(false));
box.addEventListener('focus', () => { if (cat) searchIndex(); }, { once: true });
$('.search').addEventListener('submit', e => { e.preventDefault(); search(true); box.blur(); });
addEventListener('keydown', e => {
  if (e.key === '/' && !e.target.closest('input, select, textarea') && !e.metaKey && !e.ctrlKey) { e.preventDefault(); box.focus(); box.select(); }
});
const count = () => { $('#savedcount').textContent = saved.list.length || ''; };
addEventListener('storage', count);

count();
try {
  cat = await loadCatalogue();
  $('#foot').innerHTML = `<p>Comments up to ${new Date(cat.through * 1000).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}, from the Algolia HN Search API. Not connected to Hacker News or YouTube.</p><nav aria-label="More"><a href="?page=gone" data-nav>Gone from YouTube</a><a href="?page=about" data-nav>How it works</a></nav>`;
  await render();
} catch (e) {
  console.error(e);
  main.innerHTML = '<div class="empty"><h2>The list did not load</h2><p>If you opened the file directly, start the small server instead: run <b>npm start</b> in the project folder.</p></div>';
}
