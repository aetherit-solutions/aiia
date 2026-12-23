// Soft light in the room: windows, sun, spotlights and the light bouncing between walls, floor and fabric.
// Solved as radiosity on a coarse set of patches (runs in a worker), then used as lightmaps and light probes.

export const FACE_N = 22;   // patches per side of each wall
const CLOTH_N = 10;

export const FLOOR_ALBEDO = [0.40, 0.385, 0.365];

export function windowRect(room) { // opening in the left wall
  const m = Math.min(1.1, room.d * 0.14);
  return { z0: -room.d / 2 + m, z1: room.d / 2 - m, y0: 0.45, y1: Math.max(1.5, room.h - 0.55) };
}

// The six inside faces. Position = o + u*U + v*V with u,v in 0..1; normal points into the room.
export function faces({ w, d, h }) {
  const x = w / 2, z = d / 2;
  return [
    { name: 'floor', o: [-x, 0, z], U: [w, 0, 0], V: [0, 0, -d], n: [0, 1, 0], lu: w, lv: d },
    { name: 'ceiling', o: [-x, h, -z], U: [w, 0, 0], V: [0, 0, d], n: [0, -1, 0], lu: w, lv: d },
    { name: 'back', o: [-x, 0, -z], U: [w, 0, 0], V: [0, h, 0], n: [0, 0, 1], lu: w, lv: h },
    { name: 'front', o: [x, 0, z], U: [-w, 0, 0], V: [0, h, 0], n: [0, 0, -1], lu: w, lv: h },
    { name: 'left', o: [-x, 0, z], U: [0, 0, -d], V: [0, h, 0], n: [1, 0, 0], lu: d, lv: h },
    { name: 'right', o: [x, 0, -z], U: [0, 0, d], V: [0, h, 0], n: [-1, 0, 0], lu: d, lv: h },
  ];
}

const norm = (v) => { const l = Math.hypot(...v); return v.map((a) => a / l); };

// Lamps for each light mode; `fill` is general room light spread over the ceiling. Same numbers drive the live lights and the bounce solution.
export function lamps(mode, room, sheet) {
  const { w, d, h } = room, zr = sheet.railZ, top = sheet.topY, mid = sheet.canopy ? top : top - Math.min(sheet.height, top) / 2;
  const half = sheet.span / 2;
  if (mode === 'day') return { sky: [2.9, 3.35, 4.0], sun: { to: norm([-0.80, 0.50, 0.50]), color: [11, 9.6, 7.7] }, spots: [], exposure: 0.92, dark: false };
  if (mode === 'gallery') {
    const y = h - 0.22, z = Math.min(d / 2 - 0.3, zr + Math.max(1.6, (h - mid) * 0.95)), xs = Math.min(w / 2 - 0.4, Math.max(1.0, half * 0.75));
    const reach2 = (z - zr) ** 2 + (y - mid) ** 2, I = [9.5 * reach2, 8.6 * reach2, 7.2 * reach2];
    const angle = Math.min(0.85, Math.atan2(Math.max(half * 0.8, sheet.height * 0.55) + 0.35, Math.sqrt(reach2)));
    return { sky: [0.07, 0.10, 0.18], fill: [0.42, 0.385, 0.33], sun: null, exposure: 1.08, dark: true, spots: [-1, 1].map((s) => ({ pos: [s * xs, y, z], at: [s * half * 0.35, mid, zr], color: I, angle, penumbra: 0.75 })) };
  }
  // from behind
  const y = sheet.canopy ? h - 0.2 : h - 0.3, z = sheet.canopy ? zr : Math.max(-d / 2 + 0.3, zr - 2.0);
  const r2 = sheet.canopy ? Math.max(0.3, (y - top) ** 2) : (z - zr) ** 2 + (y - mid) ** 2;
  return { sky: [0.10, 0.13, 0.2], fill: [0.26, 0.245, 0.22], sun: null, exposure: 1.05, dark: true, spots: [-1, 1].map((s) => ({ pos: [s * half * 0.6, y, z], at: [s * half * 0.4, mid, sheet.canopy ? zr + 0.01 : zr], color: [6 * r2, 5.5 * r2, 4.8 * r2], angle: 0.85, penumbra: 0.9 })) };
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// { room, sheet:{span,height,topY,railZ,canopy,open,trans,color:Float32Array|null,avg}, wall:[r,g,b], mode }
export function solve({ room, sheet, wall, mode }) {
  const L = lamps(mode, room, sheet), win = windowRect(room), n = FACE_N;
  const F = faces(room), total = 6 * n * n + 2 * CLOTH_N * CLOTH_N;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), area = new Float32Array(total);
  const alb = new Float32Array(total * 3), emit = new Float32Array(total * 3), dir = new Float32Array(total * 3), group = new Uint8Array(total);
  let k = 0;
  const wallShade = { floor: FLOOR_ALBEDO, ceiling: [0.78, 0.78, 0.77] };
  F.forEach((f, fi) => {
    const du = f.lu / n, dv = f.lv / n, a = wallShade[f.name] || wall;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
      const u = (i + .5) / n, v = (j + .5) / n;
      for (let c = 0; c < 3; c++) { pos[k * 3 + c] = f.o[c] + f.U[c] * u + f.V[c] * v; nor[k * 3 + c] = f.n[c]; }
      area[k] = du * dv; group[k] = fi;
      let open = 0;
      if (f.name === 'left') {
        const z = pos[k * 3 + 2], y = pos[k * 3 + 1];
        open = Math.max(0, Math.min(win.z1, z + du / 2) - Math.max(win.z0, z - du / 2)) / du * Math.max(0, Math.min(win.y1, y + dv / 2) - Math.max(win.y0, y - dv / 2)) / dv;
      }
      for (let c = 0; c < 3; c++) { alb[k * 3 + c] = a[c] * (1 - open); emit[k * 3 + c] = L.sky[c] * Math.PI * open * 0.9 + (f.name === 'ceiling' && L.fill ? L.fill[c] * Math.PI : 0); }
    }
  });
  // Fabric: a flat two-sided sheet at its resting place.
  const S = sheet, hgt = S.canopy ? S.height : Math.min(S.height, S.topY - 0.02), base = k;
  for (let side = 0; side < 2; side++) for (let j = 0; j < CLOTH_N; j++) for (let i = 0; i < CLOTH_N; i++, k++) {
    const u = (i + .5) / CLOTH_N - .5, v = (j + .5) / CLOTH_N, s = side ? -1 : 1, o = k * 3;
    pos[o] = u * S.span;
    if (S.canopy) { pos[o + 1] = S.topY; pos[o + 2] = S.railZ + (v - .5) * hgt; nor[o + 1] = s; } else { pos[o + 1] = S.topY - v * hgt; pos[o + 2] = S.railZ; nor[o + 2] = s; }
    area[k] = S.span * hgt / CLOTH_N ** 2; group[k] = 6 + side;
    for (let c = 0; c < 3; c++) alb[o + c] = (S.color ? S.color[((j * CLOTH_N + i) * 3) + c] : 0.5) * (1 - S.open);
  }
  const ax = S.canopy ? 1 : 2, plane = S.canopy ? S.topY : S.railZ;
  // How much light passes between two points as far as the sheet is concerned.
  const past = (ox, oy, oz, px, py, pz) => {
    const a = ax === 1 ? oy : oz, b = ax === 1 ? py : pz;
    if ((a - plane) * (b - plane) >= 0) return 1;
    const t = (plane - a) / (b - a), x = ox + (px - ox) * t;
    if (Math.abs(x) > S.span / 2) return 1;
    if (ax === 2) { const y = oy + (py - oy) * t; return y < S.topY && y > S.topY - hgt ? S.open : 1; }
    const z = oz + (pz - oz) * t; return Math.abs(z - S.railZ) < hgt / 2 ? S.open : 1;
  };
  // Direct sun and spotlights on every patch.
  for (let i = 0; i < total; i++) {
    const o = i * 3, x = pos[o], y = pos[o + 1], z = pos[o + 2];
    if (L.sun) {
      const s = L.sun.to, cos = nor[o] * s[0] + nor[o + 1] * s[1] + nor[o + 2] * s[2];
      if (cos > 0 && group[i] !== 4) {
        const t = (-room.w / 2 - x) / s[0], wy = y + s[1] * t, wz = z + s[2] * t;
        if (wy > win.y0 && wy < win.y1 && wz > win.z0 && wz < win.z1) {
          const f = cos * 0.88 * (i < base ? past(x, y, z, x + s[0] * t, wy, wz) : 1);
          for (let c = 0; c < 3; c++) dir[o + c] += L.sun.color[c] * f;
        }
      }
    }
    for (const p of L.spots) {
      const dx = p.pos[0] - x, dy = p.pos[1] - y, dz = p.pos[2] - z, r = Math.hypot(dx, dy, dz) + 1e-6;
      const cos = (nor[o] * dx + nor[o + 1] * dy + nor[o + 2] * dz) / r; if (cos <= 0) continue;
      const ad = norm([p.at[0] - p.pos[0], p.at[1] - p.pos[1], p.at[2] - p.pos[2]]);
      const ca = -(ad[0] * dx + ad[1] * dy + ad[2] * dz) / r;
      const f = cos / (r * r) * smooth(Math.cos(p.angle), Math.cos(p.angle * (1 - p.penumbra)), ca) * (i < base ? past(x, y, z, ...p.pos) : 1);
      for (let c = 0; c < 3; c++) dir[o + c] += p.color[c] * f;
    }
  }
  const B = new Float32Array(total * 3), E = new Float32Array(total * 3);
  const update = () => {
    for (let i = 0; i < total; i++) for (let c = 0; c < 3; c++) {
      const o = i * 3 + c; let b = alb[o] * (E[o] + dir[o]);
      if (i >= base) { const q = i + (i < base + CLOTH_N * CLOTH_N ? 1 : -1) * CLOTH_N * CLOTH_N; b += S.trans * alb[o] * (E[q * 3 + c] + dir[q * 3 + c]); }
      B[o] = emit[o] + b;
    }
  };
  update();
  for (let bounce = 0; bounce < 5; bounce++) {
    E.fill(0);
    for (let i = 0; i < total; i++) {
      const a = i * 3, x = pos[a], y = pos[a + 1], z = pos[a + 2], nx = nor[a], ny = nor[a + 1], nz = nor[a + 2];
      for (let j = i + 1; j < total; j++) {
        if (group[j] === group[i]) continue;
        const b = j * 3, dx = pos[b] - x, dy = pos[b + 1] - y, dz = pos[b + 2] - z;
        const ci = nx * dx + ny * dy + nz * dz, cj = -(nor[b] * dx + nor[b + 1] * dy + nor[b + 2] * dz);
        if (ci <= 0 || cj <= 0) continue;
        const r2 = dx * dx + dy * dy + dz * dz;
        let f = ci * cj / (r2 * (Math.PI * r2 + 0.5 * (area[i] + area[j])));
        if (j < base) f *= past(x, y, z, pos[b], pos[b + 1], pos[b + 2]);
        const fa = f * area[j], fb = f * area[i];
        E[a] += B[b] * fa; E[a + 1] += B[b + 1] * fa; E[a + 2] += B[b + 2] * fa;
        E[b] += B[a] * fb; E[b + 1] += B[a + 1] * fb; E[b + 2] += B[a + 2] * fb;
      }
    }
    update();
  }
  return { E: E.slice(0, base * 3), pos, nor, area, B, base, total };
}

// Light arriving at a point from six directions (+x -x +y -y +z -z), as irradiance.
export function probe(sol, x, y, z, withCloth, out, at = 0) {
  const { pos, nor, area, B } = sol, n = withCloth ? sol.total : sol.base;
  for (let c = 0; c < 18; c++) out[at + c] = 0;
  for (let j = 0; j < n; j++) {
    const b = j * 3, dx = pos[b] - x, dy = pos[b + 1] - y, dz = pos[b + 2] - z;
    const cj = -(nor[b] * dx + nor[b + 1] * dy + nor[b + 2] * dz); if (cj <= 0) continue;
    const r2 = dx * dx + dy * dy + dz * dz, f = cj * area[j] / (r2 * (Math.PI * r2 + area[j]));
    const D = [dx, dy, dz];
    for (let a = 0; a < 3; a++) { const s = D[a], o = at + (s > 0 ? a * 2 : a * 2 + 1) * 3, g = f * Math.abs(s); out[o] += B[b] * g; out[o + 1] += B[b + 1] * g; out[o + 2] += B[b + 2] * g; }
  }
  return out;
}
export const SHEET_PATCHES = CLOTH_N;
