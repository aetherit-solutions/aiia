// The guest check: tap + to order, and it adds itself up.
const rows = [...document.querySelectorAll('[data-item]')];
const total = document.getElementById('total');
const order = {};
const MAX = 9;
const money = cents => '$' + (cents / 100).toFixed(2);

for (const row of rows) {
  const id = row.dataset.item, name = row.querySelector('th').textContent;
  order[id] = 0;
  const cell = document.createElement('td');
  cell.className = 'qty';
  cell.innerHTML = `<div>
    <button type="button" class="less" aria-label="One less ${name}"><span><svg viewBox="0 0 16 16"><path d="M2 8h12"/></svg></span></button>
    <output></output>
    <button type="button" class="more" aria-label="Add ${name}"><span><svg viewBox="0 0 16 16"><path d="M2 8h12M8 2v12"/></svg></span></button></div>`;
  row.querySelector('th').after(cell);
  cell.querySelector('.less').onclick = () => { change(id, -1); if (!order[id]) cell.querySelector('.more').focus(); };
  cell.querySelector('.more').onclick = () => change(id, 1);
}

function change(id, by) {
  order[id] = Math.min(MAX, Math.max(0, order[id] + by));
  show();
}

function show() {
  let cents = 0;
  for (const row of rows) {
    const n = order[row.dataset.item];
    cents += n * row.dataset.cents;
    row.classList.toggle('empty', !n);
    row.querySelector('output').textContent = n || '';
  }
  total.hidden = false;
  total.innerHTML = cents ? `Total <b>${money(cents)}</b>` : 'Tap + to start an order.';
}
show();
