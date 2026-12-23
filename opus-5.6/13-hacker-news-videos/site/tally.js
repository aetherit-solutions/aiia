// The tally: one mark per person, stacked by date on a time axis shared by the whole site.
import { toDate } from './store.js';

const FIRST = 2007;
const LAST = Math.max(2026, new Date().getUTCFullYear());
const YEARS = LAST - FIRST + 1;
const W = 300;

/** Column of a day when each year is split into `per` columns. */
function column(day, per) {
  const d = toDate(day), y = Math.max(0, d.getUTCFullYear() - FIRST);
  return d.getUTCFullYear() < FIRST ? 0 : Math.min(YEARS * per - 1, y * per + Math.floor(d.getUTCMonth() * per / 12));
}

export function tally(v, { inside = null, per = 2, height = 54, unit = 4, picks = false } = {}) {
  const cols = YEARS * per, w = W / cols, fill = Array.from({ length: cols }, () => []);
  for (let i = 0; i < v.days.length; i++) fill[column(v.days[i], per)].push(i);
  const top = Math.max(...fill.map(c => c.length));
  const u = Math.min(unit, height / top), gap = u > 2 ? 1 : u * 0.28;
  const H = Math.ceil(u * top) + 2;
  const paths = { on: '', off: '', 'on out': '', 'off out': '' };
  let rects = '';
  fill.forEach((c, k) => {
    // praise at the bottom, so the stacks read as "solid plus the rest"
    c.sort((a, b) => v.good[b] - v.good[a]);
    c.forEach((i, j) => {
      const x = (k * w + 0.5).toFixed(2), y = (H - 1.5 - (j + 1) * u + gap / 2).toFixed(2), ww = (w - 1).toFixed(2), h = (u - gap).toFixed(2);
      if (picks) rects += `<rect class="${v.good[i] ? 'on' : 'off'}" data-k="${i}" x="${x}" y="${y}" width="${ww}" height="${h}"/>`;
      else paths[(v.good[i] ? 'on' : 'off') + (inside && !inside(v.days[i]) ? ' out' : '')] += `M${x} ${y}h${ww}v${h}h-${ww}z`;
    });
  });
  const shapes = picks ? rects : Object.entries(paths).filter(p => p[1]).map(([c, d]) => `<path class="${c}" d="${d}"/>`).join('');
  const a = toDate(v.days[0]).getUTCFullYear(), b = toDate(v.days[v.days.length - 1]).getUTCFullYear();
  return `<svg class="tally" viewBox="0 0 ${W} ${H}" role="img" aria-label="Linked ${a === b ? `in ${a}` : `from ${a} to ${b}`}"><rect class="base" x="0" y="${H - 1}" width="${W}" height="1"/>${shapes}</svg>`;
}

/** Year labels that line up with the tallies. `link(year)` makes them clickable. */
export function axis(link, current) {
  let s = '';
  for (let y = 2008; y <= LAST - 1; y += 4) {
    const label = `’${String(y).slice(2)}`, left = ((y - FIRST) / YEARS * 100).toFixed(2);
    s += `<a style="left:${left}%"${link ? ` href="${link(y)}" data-nav title="Only what people linked in ${y}"` : ''}${String(y) === current ? ' aria-current="true"' : ''}>${label}</a>`;
  }
  return `<div class="years">${s}</div>`;
}
export const allYears = Array.from({ length: YEARS }, (_, i) => LAST - i);
