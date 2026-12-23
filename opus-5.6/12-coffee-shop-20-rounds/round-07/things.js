// Everything that can stand on Joe's counter, drawn from above.
// Units: one item is drawn round 0,0; `r` is how much room it needs.
// Light comes from the upper left, so every shadow falls to the lower right.
const INK = { red: '#d3221b', blue: '#1c2a86', cream: '#fff4dc', dip: '#f3dfb8', cast: '#dcbf8c', white: '#fffdf7' };
let uid = 0;

const shadow = (r, d) => `<circle class="shade" cx="${d}" cy="${d}" r="${r}"/>`;

const liquid = (r, top, mid, dark) => {
  const id = 'liq' + ++uid;
  return `<clipPath id="${id}"><circle r="${r}"/></clipPath><g clip-path="url(#${id})">
    <circle r="${r}" fill="${top}"/><circle r="${r * .93}" cx="${r * .05}" cy="${r * .05}" fill="${mid}"/>${dark}</g>`;
};
const glint = r => `<path fill="#fff" opacity=".28" transform="scale(${r / 84})" d="M20 38q20-2 27-22 6 22-13 32-9 3-14-10zM-6 56q7 3 12-1-1 9-8 9-6-2-4-8z"/>`;

const saucer = (r, colour) => {
  const id = 'ring' + ++uid, mid = r - 39, len = Math.round(2 * Math.PI * mid) - 5;
  return `<circle fill="${colour}" r="${r}"/>
    <circle fill="none" stroke="${INK.cream}" stroke-width="5" r="${r - 8}"/>
    <path id="${id}" fill="none" d="M0-${mid}a${mid} ${mid} 0 1 1-.01 0"/>
    <g class="ring"><text textLength="${len}" lengthAdjust="spacing"><textPath href="#${id}" textLength="${len}">best coffee in town • come now • open 7am–6pm •&#160;</textPath></text></g>
    <circle fill="${INK.cream}" r="${r - 53}"/>
    <circle fill="${INK.dip}" cx="-3" cy="-3" r="${r - 66}"/><circle fill="${INK.cream}" cx="2" cy="2" r="${r - 69}"/>`;
};

// A cup: outside radius, colours, handle length, and where its shadow lands.
const cup = (r, o) => {
  const h = o.handle, w = o.grip || 44, turn = 'transform="rotate(38)"';
  return `<g ${o.castClass ? 'class="shade"' : `fill="${INK.cast}"`}><circle cx="${o.d}" cy="${o.d}" r="${r}"/><rect x="${r - 32 + o.d}" y="${-w / 2 + 5}" width="${h}" height="${w}" rx="19" ${turn}/></g>
    <rect x="${r - 32}" y="${-w / 2}" width="${h}" height="${w}" rx="19" fill="${o.body}" ${turn}/>
    <rect x="${r - 16}" y="${-w / 2 + 13}" width="${h - 30}" height="${w - 26}" rx="${(w - 26) / 2}" ${o.castClass ? 'class="shade"' : `fill="${INK.cast}"`} ${turn}/>
    <circle fill="${o.body}" r="${r}"/><circle fill="${o.wall}" r="${r - 11}"/>`;
};

const black = r => liquid(r, '#b06a32', '#4b2415', `<path fill="#2f140b" opacity=".55" transform="scale(${r / 84})" d="M-90-90H90V-20A84 84 0 0 0-20 90H-90Z"/>`) + glint(r);
const milky = r => liquid(r, '#8a4a22', '#b87a45', `<g fill="${INK.cream}" transform="scale(${r / 100})">
    <path d="M0 62C-14 44-62 26-62-12c0-26 34-34 62-12C28-46 62-38 62-12 62 26 14 44 0 62Z"/></g>
    <g fill="none" stroke="#b87a45" stroke-width="7" transform="scale(${r / 100})"><path d="M0 40C-10 28-44 16-44-10c0-15 24-18 44 0 20-18 44-15 44 0C44 16 10 28 0 40Z"/></g>`) + glint(r);

const THINGS = {
  coffee: { r: 190, label: 'coffee', draw: () => shadow(190, 20) + saucer(190, INK.red) + cup(102, { d: 15, handle: 72, body: INK.white, wall: '#ead2a4' }) + black(84) },
  latte: { r: 212, label: 'latte', draw: () => shadow(212, 20) + saucer(212, INK.blue) + cup(128, { d: 14, handle: 68, body: INK.white, wall: '#ead2a4' }) + milky(110) },
  big: { r: 174, label: 'big coffee', draw: () => cup(136, { d: 36, handle: 96, grip: 62, castClass: true, body: INK.blue, wall: '#101a5c' }) + `<circle r="131" fill="none" stroke="#4b5cc4" stroke-width="4"/>` + black(114) },
  muffin: { r: 112, label: 'blueberry muffin', draw: muffin },
};

function muffin() {
  // pleated paper case
  let pleats = '', edge = '';
  const n = 26;
  for (let i = 0; i < n * 2; i++) {
    const a = i * Math.PI / n, r = i % 2 ? 98 : 110;
    edge += `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
    if (!(i % 2)) pleats += `M${(Math.cos(a) * 74).toFixed(1)} ${(Math.sin(a) * 74).toFixed(1)}L${(Math.cos(a) * 106).toFixed(1)} ${(Math.sin(a) * 106).toFixed(1)}`;
  }
  const berries = [[-34, -26, 14], [18, -44, 11], [38, -4, 15], [2, 8, 12], [-42, 22, 11], [-8, 48, 14], [34, 42, 10]];
  return `<path class="shade" transform="translate(24 24)" d="${edge}Z"/>
    <path fill="${INK.white}" d="${edge}Z"/><path stroke="${INK.cast}" stroke-width="3.5" fill="none" d="${pleats}"/>
    <path fill="#a85a20" d="M4-82c30-6 52 10 66 30 18 20 16 44 8 64-4 28-24 50-50 60-26 14-54 6-72-6-26-10-38-34-38-58-8-26 4-50 22-66 16-18 40-28 64-24z"/>
    <path fill="#dc9440" d="M-4-80c28-4 48 8 60 26 16 18 14 38 8 56-6 26-22 42-44 50-24 12-48 6-64-6-22-10-32-30-32-52-6-22 4-44 20-58 14-14 32-20 52-16z"/>
    <path fill="#f0b765" d="M-14-66c18-6 34 0 42 10-22-2-44 6-58 22-10 12-16 28-14 40-16-18-14-40-2-54 8-10 18-16 32-18z"/>
    ${berries.map(([x, y, r]) => `<g transform="translate(${x} ${y})"><circle r="${r + 3}" fill="#a85a20"/><circle r="${r}" fill="#26306f"/><circle r="${r * .55}" cx="${-r * .25}" cy="${-r * .25}" fill="#5162b8"/><circle r="${r * .22}" fill="#26306f"/></g>`).join('')}
    <g fill="#fff4dc"><circle cx="-16" cy="-52" r="3"/><circle cx="-58" cy="0" r="3"/><circle cx="12" cy="-18" r="3"/><circle cx="-20" cy="20" r="3"/><circle cx="52" cy="24" r="3"/><circle cx="18" cy="26" r="2.5"/><circle cx="46" cy="-34" r="3"/></g>`;
}
