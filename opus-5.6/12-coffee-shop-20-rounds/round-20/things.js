// Everything that can stand on Joe's counter, drawn from above.
// Units: one item is drawn round 0,0; `r` is how much room it needs.
// Shadows are flat copies moved by --sx and --sy, which follow the sun (see hours.js); --d is how high the thing stands.
const INK = { red: '#d3221b', blue: '#1c2a86', cream: '#fff4dc', dip: '#f3dfb8', cast: '#dcbf8c', white: '#fffdf7' };
let uid = 0;

const shadow = (r, d) => `<g class="shade"><circle class="cast" style="--d:${d}px" r="${r}"/></g>`;

// What lies over the liquid: the shadow of the cup's own wall, and a glint.
const over = r => `<svg class="over" viewBox="-200 -200 400 400" aria-hidden="true"><g><g transform="scale(${r / 84})">
    <path fill="#c79a6c" style="mix-blend-mode:multiply" d="M0-84A84 84 0 0 0-84 0A84 84 0 0 0-59.4 59.4A92 92 0 0 1 59.4-59.4A84 84 0 0 0 0-84Z"/>
    <path fill="#fff" opacity=".6" d="M46 30q12-10 14-26 8 22-6 34-8 6-11 1-1-5 3-9zM30 50q5 0 9-4 0 8-7 10-6 0-2-6z"/></g></g></svg>`;

const saucer = (r, colour) => {
  return `<circle fill="${colour}" r="${r}"/>
    <circle fill="none" stroke="${INK.cream}" stroke-width="5" r="${r - 8}"/>
    <circle fill="${INK.cream}" r="${r - 53}"/>
    <circle fill="${INK.dip}" cx="-3" cy="-3" r="${r - 66}"/><circle fill="${INK.cream}" cx="2" cy="2" r="${r - 69}"/>`;
};

// The banner is its own layer, so turning it redraws nothing else.
const banner = r => {
  const id = 'ring' + ++uid, mid = r - 39, len = Math.round(2 * Math.PI * mid) - 5;
  return `<div class="turntable"><svg class="ring" viewBox="-224 -224 448 448" aria-hidden="true"><path id="${id}" fill="none" d="M0-${mid}a${mid} ${mid} 0 1 1-.01 0"/>
    <text textLength="${len}" lengthAdjust="spacing"><textPath href="#${id}" textLength="${len}">best coffee in town • come now • open 7am–6pm •&#160;</textPath></text></svg></div>`;
};

// A cup: outside radius, colours, handle length, and where its shadow lands.
const cup = (r, o) => {
  const h = o.handle, w = o.grip || 44, turn = 'transform="rotate(38)"';
  return `<g ${o.castClass ? 'class="shade"' : `fill="#7d3f00" opacity=".26"`}><g class="cast" style="--d:${o.d}px"><circle r="${r}"/><rect x="${r - 32}" y="${-w / 2}" width="${h}" height="${w}" rx="19" ${turn}/></g></g>
    <rect x="${r - 32}" y="${-w / 2}" width="${h}" height="${w}" rx="19" fill="${o.body}" ${turn}/>
    <rect x="${r - 16}" y="${-w / 2 + 13}" width="${h - 30}" height="${w - 26}" rx="${(w - 26) / 2}" fill="${o.castClass ? 'var(--shade)' : INK.cast}" ${turn}/>
    <circle fill="${o.body}" r="${r}"/><circle fill="${o.wall}" r="${r - 11}"/>`;
};

const THINGS = {
  coffee: { r: 190, banner: true, label: 'coffee', draw: () => shadow(190, 20) + saucer(190, INK.red) + cup(102, { d: 15, handle: 72, body: INK.white, wall: '#ead2a4' }), pour: [84, 'black', 'black'] },
  latte: { r: 212, banner: true, label: 'latte', draw: () => shadow(212, 20) + saucer(212, 'var(--mug)') + cup(128, { d: 14, handle: 68, body: INK.white, wall: '#ead2a4' }), pour: [112, 'milky', 'heart'] },
  big: { r: 174, label: 'big coffee', draw: () => cup(136, { d: 36, handle: 96, grip: 62, castClass: true, body: 'var(--mug)', wall: 'var(--mug-in)' }) + `<circle r="131" fill="none" stroke="var(--rim)" stroke-width="4"/>`, pour: [120, 'black', 'black'] },
  muffin: { r: 112, label: 'blueberry muffin', draw: muffin },
};
THINGS.house = { ...THINGS.coffee };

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
  return `<g class="shade"><path class="cast" style="--d:24px" d="${edge}Z"/></g>
    <path fill="${INK.white}" d="${edge}Z"/><path stroke="${INK.cast}" stroke-width="3.5" fill="none" d="${pleats}"/>
    <path fill="#a85a20" d="M4-82c30-6 52 10 66 30 18 20 16 44 8 64-4 28-24 50-50 60-26 14-54 6-72-6-26-10-38-34-38-58-8-26 4-50 22-66 16-18 40-28 64-24z"/>
    <path fill="#dc9440" d="M-4-80c28-4 48 8 60 26 16 18 14 38 8 56-6 26-22 42-44 50-24 12-48 6-64-6-22-10-32-30-32-52-6-22 4-44 20-58 14-14 32-20 52-16z"/>
    <path fill="#f0b765" d="M-14-66c18-6 34 0 42 10-22-2-44 6-58 22-10 12-16 28-14 40-16-18-14-40-2-54 8-10 18-16 32-18z"/>
    ${berries.map(([x, y, r]) => `<g transform="translate(${x} ${y})"><circle r="${r + 3}" fill="#a85a20"/><circle r="${r}" fill="#26306f"/><circle r="${r * .55}" cx="${-r * .25}" cy="${-r * .25}" fill="#5162b8"/><circle r="${r * .22}" fill="#26306f"/></g>`).join('')}
    <g fill="#fff4dc"><circle cx="-16" cy="-52" r="3"/><circle cx="-58" cy="0" r="3"/><circle cx="12" cy="-18" r="3"/><circle cx="-20" cy="20" r="3"/><circle cx="52" cy="24" r="3"/><circle cx="18" cy="26" r="2.5"/><circle cx="46" cy="-34" r="3"/></g>`;
}

// The spoon: its bowl sits at 0,0 and the handle runs up from it.
const SPOON = `<svg viewBox="-60 -330 120 380" aria-hidden="true">
  <path class="spoon-cast" d="M0 34C-17 34-25 16-24-2C-23-20-12-32-6-46L-6-230C-7-250-14-272-12-292C-10-312 10-312 12-292C14-272 7-250 6-230L7-46C12-32 23-20 24-2C25 16 17 34 0 34Z"/>
  <g class="spoon-bowl"><path fill="#cfc8bb" d="M0 34C-17 34-25 16-24-2C-23-20-12-32-6-46H6C12-32 23-20 24-2C25 16 17 34 0 34Z"/><path fill="#fffdf7" d="M0 27C-12 27-18 14-17-1C-16-14-9-22 0-24C-7-10-9 10 0 27Z"/></g>
  <path fill="#cfc8bb" d="M-6-46L-6-230C-7-250-14-272-12-292C-10-312 10-312 12-292C14-272 7-250 6-230L7-46Z"/>
  <path fill="#fffdf7" d="M-4-50L-3-230C-4-250-10-272-8-290C-6-302 0-302 0-290L0-50Z"/></svg>`;
