// Is Joe open right now? Uses the visitor's own clock. To preview another time, add ?at=21:30 to the address.
const OPENS = 7 * 60, CLOSES = 18 * 60;
const shop = { open: true };

function checkHours() {
  const now = new Date(), at = /[?&]at=(\d{1,2}):(\d\d)/.exec(location.search);
  const was = shop.open;
  const t = at ? at[1] * 60 + +at[2] : now.getHours() * 60 + now.getMinutes();
  shop.open = t >= OPENS && t < CLOSES;
  const left = CLOSES - t, sticker = document.getElementById('now');
  const text = !shop.open ? 'Closed now' : left <= 60 ? `Closes in ${left} min` : 'Open now';
  if (sticker && sticker.textContent !== text) { sticker.textContent = text; sticker.hidden = false; }
  document.documentElement.classList.toggle('closed', !shop.open);
  light(t);
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--ground').trim();
  if (was !== shop.open) document.dispatchEvent(new Event('shophours'));
}

// The sun crosses the counter from left to right between opening and closing: long shadows to the
// right at seven, short ones at half past twelve, long ones to the left by six, in warmer light.
function light(t) {
  const root = document.documentElement, set = (k, v) => root.style.setProperty(k, v);
  const mix = (a, b, f) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * f)).join() + ')';
  if (!shop.open) {                                    // one lamp over the counter
    for (const k of ['--sx', '--sy', '--ground', '--shade']) root.style.removeProperty(k);
    return root.classList.remove('afternoon');
  }
  const day = (t - OPENS) / (CLOSES - OPENS) * 2 - 1;  // -1 at opening, 0 midday, 1 at closing
  set('--sx', (-1.5 * day).toFixed(3));
  set('--sy', (.7 + .5 * day * day).toFixed(3));
  const late = Math.max(0, (day - .45) / .55), early = Math.max(0, (-day - .5) / .5);
  const ground = late ? mix([255, 198, 26], [255, 185, 50], late) : mix([255, 198, 26], [255, 211, 84], early);
  const shade = late ? mix([240, 168, 0], [226, 130, 22], late) : mix([240, 168, 0], [240, 180, 40], early);
  set('--ground', ground); set('--shade', shade);
  root.classList.toggle('afternoon', day > .05);
}
checkHours();                                            // in the head, so the page never flashes the wrong colour
document.addEventListener('DOMContentLoaded', checkHours);
setInterval(checkHours, 15000);
document.addEventListener('visibilitychange', () => document.hidden || checkHours());
