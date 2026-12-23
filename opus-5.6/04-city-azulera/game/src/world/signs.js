// Shop signs, posters, plates and the painted shop interiors. All names are invented.
import * as THREE from 'three';
import { rng } from '../util.js';

export const SHOPS = [
  { n: 'Padaria Amparo', t: 0, bg: '#7a2f1c', fg: '#fff0cf', f: 'serif' }, { n: 'Café Maresia', t: 1, bg: '#123a5e', fg: '#ffe7b8', f: 'script' },
  { n: 'Livros do Cais', t: 2, bg: '#20402f', fg: '#f6e6c2', f: 'serif' }, { n: 'Mercearia Salgado', t: 3, bg: '#f1e2c0', fg: '#8a3418', f: 'sans' },
  { n: 'Flores da Graça', t: 4, bg: '#e9ddc6', fg: '#275a45', f: 'script' }, { n: 'Barbearia Lino', t: 5, bg: '#1d2c4c', fg: '#f4ead2', f: 'sans' },
  { n: 'Azul & Barro', t: 6, bg: '#f3ead6', fg: '#1d3f8a', f: 'serif' }, { n: 'Peixaria do Molhe', t: 7, bg: '#0f5a66', fg: '#eaf6ee', f: 'sans' },
  { n: 'Gelados Nuvem', t: 1, bg: '#e7a08a', fg: '#fffaf0', f: 'script' }, { n: 'Discos Vela Preta', t: 2, bg: '#26202a', fg: '#ffb45e', f: 'sans' },
  { n: 'Tasca do Farol', t: 1, bg: '#5a1f1b', fg: '#ffe2ae', f: 'serif' }, { n: 'Farmácia Sol-Posto', t: 5, bg: '#e8efe2', fg: '#1d6a4a', f: 'sans' },
  { n: 'Velas & Cordame', t: 7, bg: '#2a3b44', fg: '#f2d9a0', f: 'serif' }, { n: 'Doces Marezinha', t: 0, bg: '#f2d9c4', fg: '#97324a', f: 'script' },
  { n: 'Relojoaria Tempo Lento', t: 6, bg: '#33261b', fg: '#e9c987', f: 'serif' }, { n: 'Frutas Laranjal', t: 3, bg: '#c55a1e', fg: '#fff3d6', f: 'sans' },
  { n: 'Papelaria Tinta Fina', t: 2, bg: '#dfe6e6', fg: '#23395c', f: 'serif' }, { n: 'Cantina Boa Onda', t: 1, bg: '#156a78', fg: '#fff0c8', f: 'script' },
  { n: 'Oficina Quilha', t: 7, bg: '#3b3f42', fg: '#ffc45c', f: 'sans' }, { n: 'Atelier Pilar', t: 6, bg: '#efe3d0', fg: '#3a2a22', f: 'script' },
  { n: 'Mercado do Porto', t: 3, bg: '#17375f', fg: '#ffe9bd', f: 'sans' }, { n: 'Hotel Miralva', t: 1, bg: '#143257', fg: '#ffe0a0', f: 'serif' },
  { n: 'Pensão Estrelinha', t: 1, bg: '#6a2b20', fg: '#ffeac4', f: 'serif' }, { n: 'Capitania do Porto', t: 2, bg: '#e6dcc4', fg: '#20405f', f: 'sans' },
];
const FONT = { serif: '600 ##px Georgia, "Times New Roman", serif', script: 'italic 600 ##px "Palatino Linotype", Palatino, Georgia, serif', sans: '700 ##px "Trebuchet MS", "Gill Sans", Verdana, sans-serif' };
const font = (k, px) => FONT[k].replace('##', px);
export const W = 2048, H = 2048;
// sign i -> uv rect (u0,v0,u1,v1)
export const signUV = (i) => { const c = i % 2, r = Math.floor(i / 2); return [c / 2, 1 - (r + 1) / 16, (c + 1) / 2, 1 - r / 16]; };
export const cellUV = (k) => { const c = k % 8, r = Math.floor(k / 8); return [c / 8, 1 - (r + 13) * 128 / H - 128 / H, (c + 1) / 8, 1 - (r + 13) * 128 / H]; }; // 256x128 small cells
export const POSTERS = 8;
export const posterUV = (k) => [(k % 8) / 8 + .002, 1 - 2046 / H, (k % 8 + 1) / 8 - .002, 1 - 1794 / H];

export function drawAtlas() {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); const R = rng(77);
  x.fillStyle = '#ddd3bf'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle';
  SHOPS.forEach((s, i) => {
    const X = (i % 2) * 1024, Y = Math.floor(i / 2) * 128; x.fillStyle = s.bg; x.fillRect(X, Y, 1024, 128);
    for (let k = 0; k < 60; k++) { x.fillStyle = `rgba(${R() > 0.5 ? '255,240,210' : '0,0,0'},${0.03 * R()})`; x.fillRect(X, Y + R() * 128, 1024, 1 + R() * 4); }
    x.strokeStyle = s.fg; x.globalAlpha = 0.75; x.lineWidth = 3; x.strokeRect(X + 12, Y + 12, 1000, 104); x.globalAlpha = 1;
    let px = 78; x.font = font(s.f, px); while (x.measureText(s.n).width > 830) x.font = font(s.f, --px);
    x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowOffsetY = 3; x.shadowBlur = 3; x.fillStyle = s.fg; x.fillText(s.n, X + 512, Y + 68); x.shadowColor = 'transparent';
    const w = x.measureText(s.n).width / 2 + 38; for (const sg of [-1, 1]) { x.beginPath(); for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; x.moveTo(X + 512 + sg * w, Y + 66); x.lineTo(X + 512 + sg * w + Math.cos(a) * 14, Y + 66 + Math.sin(a) * 14); } x.strokeStyle = s.fg; x.lineWidth = 4; x.stroke(); }
  });
  // small plates: 0-7 street names, 8-15 misc
  const plates = ['Avenida da Maré', 'Rua do Sal', 'Rua das Oliveiras', 'Alto da Vigia', 'Travessa do Vento', 'Beco da Âncora', 'Calçada do Farol', 'Largo da Lota', 'PARAGEM', 'PRAIA', 'PORTO', 'TÁXI', 'MIRADOURO', '30', 'P', 'RODA LIVRE'];
  plates.forEach((t, k) => {
    const X = (k % 8) * 256, Y = 1664 - 0 + Math.floor(k / 8) * 128 - 128 + 128; // rows 13..14
    if (k < 8) { x.fillStyle = '#f5efdf'; x.fillRect(X, Y, 256, 128); x.strokeStyle = '#1b3f8f'; x.lineWidth = 8; x.strokeRect(X + 8, Y + 8, 240, 112); x.lineWidth = 2; x.strokeRect(X + 18, Y + 18, 220, 92); x.fillStyle = '#1b3f8f'; const w = t.split(' '), a = w[0], b = w.slice(1).join(' '); x.font = font('serif', 28); x.fillText(a, X + 128, Y + 46); let px = 38; x.font = font('serif', px); while (x.measureText(b).width > 200) x.font = font('serif', --px); x.fillText(b, X + 128, Y + 84); }
    else if (t === '30') { x.fillStyle = '#ddd3bf'; x.fillRect(X, Y, 256, 128); x.fillStyle = '#fff'; x.beginPath(); x.arc(X + 128, Y + 64, 60, 0, 7); x.fill(); x.lineWidth = 13; x.strokeStyle = '#c33622'; x.beginPath(); x.arc(X + 128, Y + 64, 52, 0, 7); x.stroke(); x.fillStyle = '#222'; x.font = font('sans', 58); x.fillText('30', X + 128, Y + 68); }
    else { x.fillStyle = k === 11 ? '#f0b52c' : k === 9 ? '#17788a' : '#1c4176'; x.fillRect(X, Y, 256, 128); x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(X + 9, Y + 9, 238, 110); x.fillStyle = k === 11 ? '#2a2118' : '#fff'; let px = 60; x.font = font('sans', px); while (x.measureText(t).width > 210) x.font = font('sans', --px); x.fillText(t, X + 128, Y + 67); }
  });
  // posters
  const pt = [['Festa', 'das Lanternas', '#173a63', '#ffcf73'], ['Regata', 'da Baía', '#e7d9ba', '#1c5f7b'], ['Noite', 'de Guitarras', '#7a2a22', '#ffe0a6'], ['Cinema', 'ao Ar Livre', '#26253c', '#ff9b62'], ['Feira', 'do Peixe', '#1d6f72', '#f8ecd0'], ['Azulera', 'à tarde', '#e39a5c', '#4a2030'], ['Roda', 'Livre', '#f2e8d2', '#2151a1'], ['Mercado', 'de Flores', '#3f6a47', '#ffd9cc']];
  pt.forEach((p, k) => {
    const X = k * 256, Y = 1794; x.fillStyle = p[2]; x.fillRect(X, Y, 256, 254); x.fillStyle = p[3];
    x.save(); x.beginPath(); x.rect(X, Y, 256, 254); x.clip();
    if (k % 3 === 0) { x.beginPath(); x.arc(X + 128, Y + 160, 62, 0, 7); x.fill(); x.fillStyle = p[2]; for (let i = 0; i < 6; i++) x.fillRect(X, Y + 160 + i * 12, 256, 4 + i); }
    else if (k % 3 === 1) { x.beginPath(); x.moveTo(X + 120, Y + 90); x.lineTo(X + 120, Y + 200); x.lineTo(X + 50, Y + 200); x.fill(); x.beginPath(); x.moveTo(X + 130, Y + 110); x.lineTo(X + 130, Y + 200); x.lineTo(X + 190, Y + 200); x.fill(); x.fillRect(X + 40, Y + 208, 170, 10); }
    else for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(X + 28 + i * 25, Y + 180 - 40 * Math.sin((i / 8) * Math.PI), 12, 0, 7); x.fill(); }
    x.fillStyle = p[3]; x.font = font('serif', 42); x.fillText(p[0], X + 128, Y + 36); x.font = font('script', 28); x.fillText(p[1], X + 128, Y + 72); x.restore();
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// eight shop interiors: top row back walls, bottom row the goods standing in front of them
export function drawRooms() {
  const C = 512, cv = document.createElement('canvas'); cv.width = C * 8; cv.height = C * 2; const x = cv.getContext('2d'); const R = rng(5);
  const pick = (a) => a[Math.floor(R() * a.length)]; const box = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  const walls = ['#e2bf8a', '#c9905c', '#8a5f3c', '#e8d3a2', '#e6dcc0', '#d9d2c0', '#f0e4cc', '#bcd3d0'];
  const goods = [['#c98742', '#e0a35a', '#a8622b', '#f0c98a'], ['#f3ead8', '#7a3e22', '#d9b37a', '#4a7a6a'], ['#a33a2c', '#2f5a7a', '#c99a3a', '#3f6a4a', '#e6d9bd', '#6a3a5a'], ['#e58a24', '#c43f2a', '#7ba03a', '#f0c63a', '#8a3a6a'], ['#e0607a', '#f2c04a', '#f3f0ea', '#a45ab0', '#e8762f'], ['#cfe0e6', '#e8e2d2', '#7aa0b4', '#d06a4a'], ['#2a55a4', '#f4eee0', '#6d93c9', '#c9743f'], ['#9fc0cc', '#e7a08a', '#d8dfe0', '#4d7d8a']];
  for (let t = 0; t < 8; t++) {
    const X = t * C; x.save(); x.beginPath(); x.rect(X, 0, C, C); x.clip(); box(walls[t], X, 0, C, C); const gr = x.createLinearGradient(0, 0, 0, C); gr.addColorStop(0, 'rgba(255,244,214,.55)'); gr.addColorStop(1, 'rgba(60,30,10,.35)'); x.fillStyle = gr; x.fillRect(X, 0, C, C);
    if (t === 6) { for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { const px = X + 24 + a * 80, py = 40 + b * 92; box('#f4eee0', px, py, 68, 68); x.strokeStyle = '#2a55a4'; x.lineWidth = 6; x.beginPath(); x.arc(px + 34, py + 34, 10 + 6 * ((a + b) % 4), 0, 7); x.stroke(); x.beginPath(); x.moveTo(px + 6, py + 6); x.lineTo(px + 62, py + 62); x.moveTo(px + 62, py + 6); x.lineTo(px + 6, py + 62); x.lineWidth = 3; x.stroke(); } }
    else if (t === 5) { for (let a = 0; a < 3; a++) { box('#f6f1e4', X + 40 + a * 156, 90, 120, 190); box('#9fb7bd', X + 50 + a * 156, 100, 100, 170); box('rgba(255,255,255,.5)', X + 60 + a * 156, 110, 26, 150); } box('#5a3a26', X, 320, C, 24); for (let a = 0; a < 14; a++) { x.fillStyle = pick(goods[t]); x.fillRect(X + 16 + a * 35, 286 - R() * 14, 20, 34); } for (let a = 0; a < 6; a++) box('rgba(90,58,38,.55)', X + 6 + a * 86, 348, 74, 150); }
    else { const n = t === 2 ? 5 : 4; for (let r = 0; r < n; r++) { const y = 70 + ((r + 1) * 330) / n; let a = X + 22; while (a < X + C - 34) { const w = t === 2 ? 8 + R() * 13 : 20 + R() * 32, h = (t === 2 ? 44 : 26) + R() * (t === 2 ? 18 : 30); x.fillStyle = pick(goods[t]); if (t === 0 || t === 4) { x.beginPath(); x.ellipse(a + w / 2, y - h / 3, w / 2, h / 2.4, 0, 0, 7); x.fill(); } else if (t === 1 || t === 7) { x.fillRect(a + w * .25, y - h, w * .5, h); x.fillRect(a + w * .1, y - h * .65, w * .8, h * .65); } else x.fillRect(a, y - h, w, h); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(a + 2, y - h, 3, h); a += w + (t === 2 ? 1.5 : 7); } box('#5b3a22', X + 14, y, C - 28, 12); box('rgba(0,0,0,.28)', X + 14, y + 12, C - 28, 9); } box('#5b3a22', X + 8, 60, 12, 380); box('#5b3a22', X + C - 20, 60, 12, 380); }
    x.restore();
    // foreground layer (alpha)
    const Y = C; x.save(); x.beginPath(); x.rect(X + 2, Y + 2, C - 4, C - 2); x.clip();
    const top = Y + C - 150; box('#6b4128', X + 50, top, 290, 150); box('#8c5a38', X + 42, top - 10, 306, 14); for (let k = 0; k < 6; k++) box('rgba(0,0,0,.2)', X + 58 + k * 48, top + 14, 3, 130);
    if (t === 1) { for (let k = 0; k < 3; k++) { const c = X + 385 + k * 46; box('#4a2f1e', c, Y + C - 96, 34, 8); box('#4a2f1e', c + 14, Y + C - 96, 6, 96); } box('#8d8f90', X + 90, top - 74, 100, 66); box('#c2c4c2', X + 98, top - 66, 84, 18); }
    else for (let k = 0; k < 9; k++) { x.fillStyle = pick(goods[t]); const px = X + 58 + k * 31, h = 18 + R() * 36; if (t === 4) { x.fillRect(px + 8, top - 40, 4, 34); x.beginPath(); x.arc(px + 10, top - 46, 14, 0, 7); x.fill(); } else x.fillRect(px, top - 10 - h, 24, h); }
    if (t === 3 || t === 4 || t === 0) for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { box('#9a6b3f', X + 370 + j * 66, Y + C - 60 - k * 58, 60, 44); for (let m = 0; m < 7; m++) { x.fillStyle = goods[t][(k + j) % goods[t].length]; x.beginPath(); x.arc(X + 378 + j * 66 + m * 7.5, Y + C - 62 - k * 58 - (m % 2) * 6, 8, 0, 7); x.fill(); } }
    // shopkeeper
    const px = X + 210 + (t % 3) * 30; x.fillStyle = ['#a8663f', '#7a4a30', '#d09a72'][t % 3]; x.beginPath(); x.ellipse(px, top - 118, 19, 24, 0, 0, 7); x.fill(); x.fillStyle = '#2b1a12'; x.beginPath(); x.ellipse(px, top - 130, 21, 17, 0, 0, 7); x.fill(); x.fillStyle = ['#e9e0cc', '#34567a', '#7a3a2a'][t % 3]; x.beginPath(); x.roundRect(px - 36, top - 92, 72, 90, 18); x.fill();
    for (let k = 0; k < 3; k++) { const lx = X + 90 + k * 160; box('#3a2a1e', lx - 1, Y + 2, 3, 80); x.fillStyle = '#ffeeb8'; x.beginPath(); x.arc(lx, Y + 92, 15, 0, 7); x.fill(); }
    x.restore();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.anisotropy = 4; return t;
}

export class SignGeo {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; }
  quad(a, b, c, d, uv, glow = 0) { // a bottom-left seen from the front
    const i = this.P.length / 3, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...n);
    for (const p of [a, b, c, d]) { this.P.push(...p); this.N.push(n[0] / l, n[1] / l, n[2] / l); this.C.push(glow); } this.U.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]); this.I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  mesh(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(this.C, 1)); g.setIndex(this.I); const m = new THREE.Mesh(g, mat); m.name = 'signs'; m.matrixAutoUpdate = false; return m; }
}
export function signMat(map) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.55 });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aGlow;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vG;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vG;'); };
  return m;
}
