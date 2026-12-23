// Coffee you can stir. A small fluid simulation runs in each cup, on the CPU:
// velocity on a coarse grid, colour on a finer one, then drawn in three flat tones
// so it matches the painted look of the page. It sleeps as soon as the liquid is still.
const VN = 48, DN = 176;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const solid = new Uint8Array(VN * VN);            // outside the cup
for (let j = 0; j < VN; j++) for (let i = 0; i < VN; i++)
  solid[j * VN + i] = Math.hypot(i + .5 - VN / 2, j + .5 - VN / 2) > VN / 2 - 1.2 ? 1 : 0;

function sample(f, n, x, y) {                     // bilinear, x and y in cells
  x = x < 0 ? 0 : x > n - 1.001 ? n - 1.001 : x; y = y < 0 ? 0 : y > n - 1.001 ? n - 1.001 : y;
  const i = x | 0, j = y | 0, a = x - i, b = y - j, k = j * n + i;
  return (f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + n] * (1 - a) + f[k + n + 1] * a) * b;
}

class Liquid {
  // tones: three [r,g,b] and the two levels that divide them; fill(x, y): 0..1 at a point of the unit disc
  constructor(tones, fill) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'liquid';
    this.ctx = this.canvas.getContext('2d');
    this.tones = tones;
    this.u = new Float32Array(VN * VN); this.v = new Float32Array(VN * VN);
    this.u2 = new Float32Array(VN * VN); this.v2 = new Float32Array(VN * VN);
    this.p = new Float32Array(VN * VN); this.div = new Float32Array(VN * VN);
    this.dye = new Float32Array(DN * DN); this.dye2 = new Float32Array(DN * DN);
    for (let j = 0; j < DN; j++) for (let i = 0; i < DN; i++) this.dye[j * DN + i] = fill((i + .5) / DN * 2 - 1, (j + .5) / DN * 2 - 1);
    this.spin = 0; this.pours = []; this.milk = 0;
    let last = null;
    const el = this.canvas;
    el.addEventListener('pointermove', e => {
      const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      if (last && e.timeStamp - last.t < 120) this.push(x, y, (x - last.x) * 9, (y - last.y) * 9);
      if (last) travel += Math.hypot(x - last.x, y - last.y);
      last = { x, y, t: e.timeStamp };
    });
    let travel = 0;                                            // a press that wandered was a stir, not a tap
    el.addEventListener('click', e => { if (travel > .08) return; const b = el.getBoundingClientRect(); this.pour((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); });
    for (const n of ['pointerleave', 'pointercancel', 'pointerdown']) el.addEventListener(n, () => { last = null; travel = 0; });
  }

  // Draw at the size it is really shown, no finer.
  size(px) {
    px = Math.round(Math.min(448, Math.max(96, px)) / 16) * 16;
    if (px === this.px) return;
    this.px = this.canvas.width = this.canvas.height = px;
    this.image = this.ctx.createImageData(px, px);
    this.paint();
  }

  // A spoon at x,y (0..1) moving by dx,dy.
  push(x, y, dx, dy) {
    const m = Math.hypot(dx, dy), max = 1.6;
    if (m > max) { dx *= max / m; dy *= max / m; }
    const cx = x * VN, cy = y * VN, R = VN * .1;
    for (let j = 1; j < VN - 1; j++) for (let i = 1; i < VN - 1; i++) {
      const g = Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) / (R * R)), k = j * VN + i;
      this.u[k] += dx * g; this.v[k] += dy * g;
    }
    this.wake();
  }

  // One turn of the whole cup.
  swirl(amount) {
    for (let j = 0; j < VN; j++) for (let i = 0; i < VN; i++) {
      const x = (i + .5) / VN * 2 - 1, y = (j + .5) / VN * 2 - 1, r = Math.hypot(x, y), f = amount * Math.max(0, 1 - r * r) * (1 + .6 * Math.sin(3 * Math.atan2(y, x)));
      this.u[j * VN + i] -= y * f; this.v[j * VN + i] += x * f;
    }
    this.wake();
  }

  // A drop of milk at x,y (0..1). It blooms for half a second and pushes the coffee aside.
  pour(x, y) {
    if (this.milk++ > 7) return;
    const a = Math.atan2(.5 - y, .5 - x) + (Math.random() - .5);
    this.pours.push({ x, y, t: 0, a });
    this.wake();
  }

  bloom() {
    for (const o of this.pours) {
      const r = DN * .15 * Math.sqrt(++o.t / 26), cx = o.x * DN, cy = o.y * DN;
      for (let j = Math.max(0, cy - r - 2 | 0); j < Math.min(DN, cy + r + 2); j++) for (let i = Math.max(0, cx - r - 2 | 0); i < Math.min(DN, cx + r + 2); i++) {
        const f = Math.min(1, Math.max(0, r - Math.hypot(i - cx, j - cy)));
        const k = j * DN + i; this.dye[k] = Math.max(this.dye[k], f);
      }
      this.push(o.x, o.y, Math.cos(o.a) * .12, Math.sin(o.a) * .12);
    }
    this.pours = this.pours.filter(o => o.t < 26);
  }

  wake() { this.awake = true; Liquid.start(); }

  step() {
    if (this.pours.length) this.bloom();
    const { u, v, u2, v2, p, div } = this, dt = VN * .02;
    for (let j = 1; j < VN - 1; j++) for (let i = 1; i < VN - 1; i++) {
      const k = j * VN + i;
      if (solid[k]) { u2[k] = v2[k] = 0; continue; }
      const x = i - u[k] * dt, y = j - v[k] * dt;
      u2[k] = sample(u, VN, x, y) * .982; v2[k] = sample(v, VN, x, y) * .982;
    }
    for (let j = 1; j < VN - 1; j++) for (let i = 1; i < VN - 1; i++) {
      const k = j * VN + i;
      div[k] = solid[k] ? 0 : .5 * (u2[k + 1] - u2[k - 1] + v2[k + VN] - v2[k - VN]);
      p[k] *= .8;
    }
    for (let n = 0; n < 18; n++) for (let j = 1; j < VN - 1; j++) for (let i = 1; i < VN - 1; i++) {
      const k = j * VN + i;
      if (solid[k]) continue;
      const c = p[k];
      p[k] = ((solid[k - 1] ? c : p[k - 1]) + (solid[k + 1] ? c : p[k + 1]) + (solid[k - VN] ? c : p[k - VN]) + (solid[k + VN] ? c : p[k + VN]) - div[k]) / 4;
    }
    let energy = 0, turn = 0;
    for (let j = 1; j < VN - 1; j++) for (let i = 1; i < VN - 1; i++) {
      const k = j * VN + i;
      if (solid[k]) { u[k] = v[k] = 0; continue; }
      const c = p[k];
      u[k] = u2[k] - .5 * ((solid[k + 1] ? c : p[k + 1]) - (solid[k - 1] ? c : p[k - 1]));
      v[k] = v2[k] - .5 * ((solid[k + VN] ? c : p[k + VN]) - (solid[k - VN] ? c : p[k - VN]));
      energy = Math.max(energy, Math.abs(u[k]) + Math.abs(v[k]));
      turn += (i - VN / 2) * v[k] - (j - VN / 2) * u[k];
    }
    this.spin = turn / (VN * VN * VN) * 60;

    const { dye, dye2 } = this, three = this.tones.three, q = VN / DN, dd = DN * .02, R = DN / 2 - 1.5;
    for (let j = 0; j < DN; j++) for (let i = 0; i < DN; i++) {
      const cx = i + .5 - DN / 2, cy = j + .5 - DN / 2, k = j * DN + i;
      if (cx * cx + cy * cy > (R + 3) * (R + 3)) continue;
      const vx = (i + .5) * q - .5, vy = (j + .5) * q - .5;
      let x = cx - sample(u, VN, vx, vy) * dd, y = cy - sample(v, VN, vx, vy) * dd;
      const m = x * x + y * y;
      if (m > R * R) { const f = R / Math.sqrt(m); x *= f; y *= f; }
      const c = sample(dye, DN, x + DN / 2 - .5, y + DN / 2 - .5), moved = Math.min(1, Math.abs(x - cx) + Math.abs(y - cy));
      // where it moves, keep the edges from going muddy: pull each point back to its nearest tone
      dye2[k] = c + moved * (three ? -.03 * Math.sin(4 * Math.PI * c) : .3 * c * (1 - c) * (c - .5));
    }
    this.dye = dye2; this.dye2 = dye;
    this.awake = energy > .02;
  }

  paint() {
    const PX = this.px;
    const d = this.image.data, [a, b, c] = this.tones.rgb, [lo, hi] = this.tones.at, f = DN / PX, dye = this.dye;
    const w = 9;                                             // how hard the edges between tones are
    for (let j = 0, o = 0; j < PX; j++) for (let i = 0; i < PX; i++, o += 4) {
      const s = sample(dye, DN, (i + .5) * f - .5, (j + .5) * f - .5);
      let m = (s - lo) * w + .5, l = (s - hi) * w + .5;
      m = m < 0 ? 0 : m > 1 ? 1 : m; l = l < 0 ? 0 : l > 1 ? 1 : l;
      for (let n = 0; n < 3; n++) { const t = a[n] + (b[n] - a[n]) * m; d[o + n] = t + (c[n] - t) * l; }
      d[o + 3] = 255;
    }
    this.ctx.putImageData(this.image, 0, 0);
  }

  // Sixty steps a second whatever the screen's rate, and never more than about 9 ms of
  // work a frame: with many cups moving on a slow machine they take turns.
  static start() {
    if (Liquid.raf) return;
    let last = 0, debt = 0;
    const tick = now => {
      debt = Math.min(2, debt + (last ? (now - last) * .06 : 1)); last = now;
      const steps = Math.floor(debt + .1);
      debt -= steps;
      const awake = [...Liquid.all].filter(l => l.awake), t0 = performance.now();
      if (steps > 0) for (const l of awake) {
        for (let n = 0; n < steps && l.awake; n++) { l.step(); if (l.onturn) l.onturn(l.spin); }
        l.paint();
        Liquid.all.delete(l); Liquid.all.add(l);             // to the back of the queue
        if (performance.now() - t0 > 9) break;
      }
      Liquid.raf = awake.length ? requestAnimationFrame(tick) : 0;
    };
    Liquid.raf = requestAnimationFrame(tick);
  }
}
Liquid.all = new Set();

const TONES = {
  black: { rgb: [[52, 23, 12], [184, 112, 56], [255, 244, 220]], at: [.25, .75], three: true },   // coffee, crema, milk
  milky: { rgb: [[138, 74, 34], [186, 124, 70], [255, 244, 220]], at: [.3, .62] },
};
// Draw with a 2D context on a 200-unit cup, read back as a fill function. Made on first use.
function art(draw) {
  let fill;
  return (x, y) => (fill ??= bake(draw))(x, y);
}
function bake(draw) {
  const c = document.createElement('canvas'), n = c.width = c.height = DN * 2, g = c.getContext('2d', { willReadFrequently: true });
  g.fillRect(0, 0, n, n); g.setTransform(n / 200, 0, 0, n / 200, n / 2, n / 2);
  draw(g);
  const d = g.getImageData(0, 0, n, n).data;
  const at = (i, j) => d[(Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))) * 4] / 255;
  return (x, y) => { const i = Math.round((x + 1) / 2 * n), j = Math.round((y + 1) / 2 * n); let s = 0; for (let a = -2; a < 2; a++) for (let b = -2; b < 2; b++) s += at(i + a, j + b); return s / 16; };
}
const tone = (g, v) => { g.fillStyle = `rgb(${v * 255},${v * 255},${v * 255})`; };
function heart(g, x, y, s, v) {
  tone(g, v); g.beginPath(); g.moveTo(x, y + s * .95);
  g.bezierCurveTo(x - s * .35, y + s * .5, x - s * 1.05, y + s * .2, x - s, y - s * .3);
  g.bezierCurveTo(x - s * .95, y - s * .85, x - s * .25, y - s * .9, x, y - s * .42);
  g.bezierCurveTo(x + s * .25, y - s * .9, x + s * .95, y - s * .85, x + s, y - s * .3);
  g.bezierCurveTo(x + s * 1.05, y + s * .2, x + s * .35, y + s * .5, x, y + s * .95); g.fill();
}
const FILLS = {
  // a dark cup with a rim of crema and a swirl left from the pour
  black: art(g => {
    tone(g, .5); g.fillRect(-100, -100, 200, 200);
    tone(g, 0); g.beginPath(); g.ellipse(3, 3, 85, 81, .6, 0, 7); g.fill();
    g.strokeStyle = 'rgb(128,128,128)'; g.lineCap = 'round';
    for (let k = 0; k < 2; k++) for (let i = 0; i < 46; i++) {
      const a = i * .075 + k * 3.3, r = 66 - i * .95;
      g.lineWidth = 9 * Math.sin((i + 1) / 47 * Math.PI);
      g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + .08) * (r - 1), Math.sin(a + .08) * (r - 1)); g.stroke();
    }
  }),
  // latte art, drawn as shapes: 1 is milk, .45 the tan halo round it
  heart: art(g => {
    heart(g, 0, 8, 74, .45); heart(g, 0, 6, 64, 1); heart(g, 0, -2, 44, 0); heart(g, 0, -4, 33, 1);
  }),
  tulip: art(g => {
    tone(g, .45); g.beginPath(); g.ellipse(0, 0, 72, 82, 0, 0, 7); g.fill();
    tone(g, 0); g.beginPath(); g.ellipse(0, 0, 66, 77, 0, 0, 7); g.fill();
    [[30, 58], [4, 52], [-20, 44]].forEach(([y, s]) => { heart(g, 0, y - 3, s + 8, 0); heart(g, 0, y, s, 1); });
    heart(g, 0, -44, 34, 0); heart(g, 0, -46, 25, 1);
  }),
  rosetta: art(g => {
    const leaf = s => { g.beginPath(); g.moveTo(0, 84 * s); g.bezierCurveTo(-70 * s, 40 * s, -78 * s, -30 * s, -30 * s, -66 * s); g.quadraticCurveTo(0, -84 * s, 30 * s, -66 * s); g.bezierCurveTo(78 * s, -30 * s, 70 * s, 40 * s, 0, 84 * s); };
    tone(g, .45); leaf(1.06); g.fill();
    g.save(); leaf(.98); g.clip(); tone(g, 0); g.fillRect(-100, -100, 200, 200);
    g.strokeStyle = '#fff'; g.lineWidth = 8.5;
    for (let y = -52; y < 90; y += 17) { g.beginPath(); g.moveTo(-74, y - 40); g.quadraticCurveTo(-34, y - 6, 0, y + 6); g.quadraticCurveTo(34, y - 6, 74, y - 40); g.stroke(); }
    g.restore();
    g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -50); g.lineTo(0, 84); g.stroke();
    heart(g, 0, -56, 24, 0); heart(g, 0, -58, 17, 1);
  }),
};
const LATTE_ART = ['rosetta', 'heart', 'tulip'];
