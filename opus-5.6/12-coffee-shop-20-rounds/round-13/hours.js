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
  if (sticker.textContent !== text) sticker.textContent = text;
  sticker.hidden = false;
  document.documentElement.classList.toggle('closed', !shop.open);
  if (was !== shop.open) document.dispatchEvent(new Event('shophours'));
}
checkHours();
setInterval(checkHours, 15000);
document.addEventListener('visibilitychange', () => document.hidden || checkHours());
