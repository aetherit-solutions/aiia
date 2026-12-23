// Procedural surfaces: weave, concrete, plaster, and a few ready-made artworks.
import * as THREE from 'three';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Repeating smooth noise, `cells` lumps across, values -1..1
function tileNoise(size, cells, seed) {
  const r = rng(seed), g = Float32Array.from({ length: cells * cells }, () => r() * 2 - 1), o = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = x / size * cells, fy = y / size * cells, i = fx | 0, j = fy | 0; let a = fx - i, b = fy - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
    const at = (p, q) => g[(p % cells) + (q % cells) * cells];
    o[y * size + x] = (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  }
  return o;
}
const fbm = (size, cells, oct, seed) => { const o = new Float32Array(size * size); let a = .5; for (let k = 0; k < oct; k++, cells *= 2, a *= .5) { const n = tileNoise(size, cells, seed + k); for (let i = 0; i < o.length; i++) o[i] += a * n[i]; } return o; };

function normalFrom(height, size, strength) {
  const c = canvas(size, size), g = c.getContext('2d'), im = g.createImageData(size, size), m = size - 1;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (height[y * size + ((x + 1) & m)] - height[y * size + ((x - 1) & m)]) * strength, dy = (height[((y + 1) & m) * size + x] - height[((y - 1) & m) * size + x]) * strength;
    const l = Math.hypot(dx, dy, 1), o = (y * size + x) * 4;
    im.data[o] = 127.5 - 127.5 * dx / l; im.data[o + 1] = 127.5 + 127.5 * dy / l; im.data[o + 2] = 127.5 + 127.5 / l; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

// One repeat covers WEAVE_TILE metres. slub = how uneven the yarn is.
export const WEAVE_TILE = 0.09;
export function weaveNormal(slub, pile) {
  const S = 512, T = 64, h = new Float32Array(S * S), r = rng(5);
  if (pile) { const a = fbm(S, 64, 3, 3), b = fbm(S, 8, 2, 9); for (let i = 0; i < h.length; i++) h[i] = a[i] * 0.9 + b[i] * 0.5; return normalFrom(h, S, 1.4); }
  const wu = Array.from({ length: T }, () => 1 + slub * (r() - .5)), wv = Array.from({ length: T }, () => 1 + slub * (r() - .5));
  const thick = tileNoise(S, 16, 8), P = S / T;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (x / P) | 0, j = (y / P) | 0, a = (x % P + .5) / P, b = (y % P + .5) / P, over = (i + j) & 1;
    const warp = Math.sin(Math.PI * a) * wu[i] * (over ? 1 : .55), weft = Math.sin(Math.PI * b) * wv[j] * (over ? .55 : 1);
    h[y * S + x] = Math.max(warp, weft) + slub * .5 * thick[y * S + x];
  }
  return normalFrom(h, S, 0.9);
}

export function floorMaps() {
  const S = 1024, a = fbm(S, 4, 6, 21), b = fbm(S, 3, 4, 77), f = fbm(S, 128, 2, 5), c = canvas(S, S), q = canvas(S, S);
  const g = c.getContext('2d'), h = q.getContext('2d'), im = g.createImageData(S, S), ir = h.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    const v = 1 + a[i] * 0.20 + b[i] * 0.10 + f[i] * 0.07, o = i * 4;
    im.data[o] = Math.min(255, 214 * v); im.data[o + 1] = Math.min(255, 213 * v * (1 + b[i] * .008)); im.data[o + 2] = Math.min(255, 211 * v); im.data[o + 3] = 255;
    const r = 128 + 95 * a[i] - 70 * b[i] + 40 * f[i]; ir.data[o] = ir.data[o + 1] = ir.data[o + 2] = r; ir.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); h.putImageData(ir, 0, 0);
  const wrap = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: wrap(c, true), rough: wrap(q, false) };
}
export const plasterNormal = () => normalFrom(fbm(512, 24, 4, 40), 512, 1.1);

// ---- artworks -------------------------------------------------------------
// Each draws into a canvas of the sheet's proportions; w,h in pixels, W,H in metres.
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const ARTWORKS = {
  dye: { name: 'Dip dye', draw(g, w, h) {
    // three dye baths, each with a wandering wet edge
    const im = g.createImageData(w, h), n = fbm(256, 3, 5, 12), e = fbm(256, 6, 4, 31), stops = [['#f2c9a0', 0], ['#ee8a4c', .3], ['#d8402c', .56], ['#7d1735', .84], ['#4a1030', 1]].map(([c, t]) => [hex(c), t]);
    const at = (a, u, v) => { const x = u * 255, y = v * 255, i = x | 0, j = y | 0, p = x - i, q = y - j, r = (b, c) => a[(b & 255) + (c & 255) * 256]; return (r(i, j) * (1 - p) + r(i + 1, j) * p) * (1 - q) + (r(i, j + 1) * (1 - p) + r(i + 1, j + 1) * p) * q; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h, k = at(n, u, v * .35);
      let t = v + k * 0.10;
      for (const b of [.3, .56, .84]) { const d = t - b; t += 0.035 * Math.tanh(d * 60) * Math.exp(-Math.abs(d) * 14); }
      t = Math.min(.9999, Math.max(0, t)); let i = 0; while (t > stops[i + 1][1]) i++;
      const a = stops[i], b = stops[i + 1]; let s = (t - a[1]) / (b[1] - a[1]); s = s * s * (3 - 2 * s);
      const m = 1 + at(e, u * 2 % 1, v * 2 % 1) * 0.10, o = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) im.data[o + c] = Math.max(0, Math.min(255, (a[0][c] + (b[0][c] - a[0][c]) * s) * m)); im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  } },
  shibori: { name: 'Shibori', draw(g, w, h, W, H) {
    // folded, clamped and dipped in indigo: soft resist lattice
    const n = fbm(256, 4, 5, 51), im = g.createImageData(w, h), A = hex('#17305e'), B = hex('#e9ebe4'), cell = Math.min(W, H) / Math.max(3, Math.round(Math.min(W, H) / .55));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = x / w * W / cell, Y = y / h * H / cell, k = n[((x / w * 255) | 0) + ((y / h * 255) | 0) * 256], k2 = n[((x / w * 1023) & 255) + ((y / h * 1023) & 255) * 256];
      const fx = Math.abs((X % 1) - .5) * 2, fy = Math.abs((Y % 1) - .5) * 2;
      const d = Math.min(Math.abs(fx + fy - 1) * .85, Math.hypot(fx, fy) * 1.3, Math.hypot(1 - fx, 1 - fy) * 1.6), s = 0.10 + k * .16 + k2 * .06;
      let t = 1 / (1 + Math.exp((d - s) * 17)); t = Math.max(0, Math.min(1, t * .92 + .04 + k2 * .06));
      const o = (y * w + x) * 4; for (let c = 0; c < 3; c++) im.data[o + c] = (A[c] * (1 - t) + B[c] * t) * (1 + k * .22 * (1 - t)); im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  } },
  bands: { name: 'Woven bands', draw(g, w, h, W, H) {
    g.fillStyle = '#e8e2d3'; g.fillRect(0, 0, w, h);
    const r = rng(9), P = h / H; let y = .12;
    const cols = ['#1f4d46', '#d9a226', '#1b1c22', '#c2492e', '#7fa39a', '#1f4d46'];
    let i = 0; while (y < H - .1) { const b = [.05, .22, .03, .42, .09][i % 5] * (.7 + r() * .6); g.fillStyle = cols[i % cols.length]; g.fillRect(0, y * P, w, Math.min(b, H - .1 - y) * P); y += b + [.05, .16, .03, .26][i % 4]; i++; }
    g.globalAlpha = .06; for (let x = 0; x < w; x += 2) { g.fillStyle = r() > .5 ? '#000' : '#fff'; g.fillRect(x, 0, 1, h); } g.globalAlpha = 1;
  } },
  grid: { name: 'Measuring grid', draw(g, w, h, W, H) {
    g.fillStyle = '#f3f3ef'; g.fillRect(0, 0, w, h);
    const P = w / W, Q = h / H;
    for (let i = 1; i < W * 10; i++) { const big = i % 10 === 0; g.fillStyle = big ? '#c7321f' : '#9fb0bb'; const t = big ? 5 : 1.6; g.fillRect(i / 10 * P - t / 2, 0, t, h); }
    for (let i = 1; i < H * 10; i++) { const big = i % 10 === 0; g.fillStyle = big ? '#c7321f' : '#9fb0bb'; const t = big ? 5 : 1.6; g.fillRect(0, i / 10 * Q - t / 2, w, t); }
    g.fillStyle = '#1d2227'; g.font = `600 ${0.12 * Q}px "Instrument Sans Variable", sans-serif`; g.textBaseline = 'top';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g.fillText(`${x},${y}`, (x + .03) * P, (y + .03) * Q);
  } },
};
export const artCanvas = canvas;
