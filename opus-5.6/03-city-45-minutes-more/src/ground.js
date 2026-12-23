// Asphalt, markings, pavements, terrain, beach, hill road, pier deck, sea.
import { THREE, M, GB, col, canvas, tex, normalFrom, RNG, clamp, lerp, sstep, hyp, noise2, fbm, U, PI, TAU } from './core.js';
import * as L from './layout.js';
const { XS, ZS, XW, ZW, AV, ST, SW, CURB, RECT } = L;

export function noiseTex(n = 256, seed = 1, fine = 1) { // tiling grain
  const r = RNG(seed), [c, x] = canvas(n); const im = x.createImageData(n, n); const lay = [];
  for (const g of [4, 8, 16, 32, 64]) { const a = new Float32Array(g * g); for (let i = 0; i < a.length; i++) a[i] = r(); lay.push([g, a]); }
  for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) {
    let v = 0, w = 0; for (const [g, a] of lay) { const fx = i / n * g, fy = y / n * g, x0 = fx | 0, y0 = fy | 0; let tx = fx - x0, ty = fy - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty); const q = (p, s) => a[(s % g) * g + p % g]; const k = 1 / Math.sqrt(g); v += k * lerp(lerp(q(x0, y0), q(x0 + 1, y0), tx), lerp(q(x0, y0 + 1), q(x0 + 1, y0 + 1), tx), ty); w += k; }
    const s = v / w, f = r(); const p = (y * n + i) * 4; im.data[p] = s * 255; im.data[p + 1] = f * 255; im.data[p + 2] = clamp(s * .7 + f * .3 * fine) * 255; im.data[p + 3] = 255;
  }
  x.putImageData(im, 0, 0); return tex(c, { srgb: false });
}
export const T = {};
export function initTex() {
  T.noise = noiseTex(256, 5); U.uNoise = { value: T.noise };
  // paving: square slabs with joints
  const mk = (n, draw, k) => { const [c, x] = canvas(n), [h, y] = canvas(n); draw(x, y, n); return [tex(c), tex(normalFrom(h, k), { srgb: false })]; };
  const r = RNG(11);
  T.pave = mk(512, (x, y, n) => { x.fillStyle = '#8d867d'; x.fillRect(0, 0, n, n); y.fillStyle = '#444'; y.fillRect(0, 0, n, n); const k = 8, s = n / k; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { const v = 176 + r() * 26; const ox = j % 2 ? s / 2 : 0; for (const dx of [0, -n]) { x.fillStyle = `rgb(${v},${v * .965},${v * .905})`; x.fillRect(i * s + ox + 1.5 + dx, j * s + 1.5, s - 3, s - 3); y.fillStyle = `rgb(${150 + r() * 60 | 0},0,0)`; y.fillStyle = '#bbb'; y.fillRect(i * s + ox + 2 + dx, j * s + 2, s - 4, s - 4); } } }, 1.6);
  // Amberline's own street mosaic: overlapping kestrel-feather scales
  T.mosaic = mk(1024, (x, y, n) => {
    x.fillStyle = '#d8ccb6'; x.fillRect(0, 0, n, n); const cx = 4, s = n / cx;
    for (let j = 9; j >= -1; j--) for (let i = -1; i <= cx; i++) { const ox = i * s + (j % 2 ? s / 2 : 0), oy = j * s / 2; [['#8a7a8c', .5], ['#d8ccb6', .43], ['#cda468', .30], ['#d8ccb6', .25], ['#8a7a8c', .12]].forEach(([c, q]) => { x.fillStyle = c; x.beginPath(); x.ellipse(ox + s / 2, oy, s * q, s * q, 0, 0, TAU); x.fill(); }); }
    y.fillStyle = '#999'; y.fillRect(0, 0, n, n); const g = 48, q = n / g; for (let i = 0; i < g; i++) for (let j = 0; j < g; j++) { const v = r(); x.fillStyle = `rgba(${v > .5 ? '255,250,235' : '40,25,40'},${Math.abs(v - .5) * .25})`; x.fillRect(i * q, j * q, q, q); } x.strokeStyle = 'rgba(60,48,50,.35)'; x.lineWidth = 1.6; y.strokeStyle = '#333'; y.lineWidth = 2.4; for (let i = 0; i <= g; i++) for (const c of [x, y]) { c.beginPath(); c.moveTo(i * q, 0); c.lineTo(i * q, n); c.moveTo(0, i * q); c.lineTo(n, i * q); c.stroke(); }
  }, 1.4);
  T.brick = mk(512, (x, y, n) => { x.fillStyle = '#7c6a5c'; x.fillRect(0, 0, n, n); y.fillStyle = '#333'; y.fillRect(0, 0, n, n); const a = 16, b = 32, w = n / a, h = n / b; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const v = r(); const o = j % 2 ? w / 2 : 0; for (const d of [0, -n]) { x.fillStyle = `rgb(${182 + v * 30 | 0},${128 + v * 26 | 0},${98 + v * 22 | 0})`; x.fillRect(i * w + o + 1 + d, j * h + 1, w - 2, h - 2); y.fillStyle = '#aaa'; y.fillRect(i * w + o + 1.5 + d, j * h + 1.5, w - 3, h - 3); } } }, 1.4);
}
const N = 'uniform sampler2D uNoise;\n';
export const mats = {};
export function initMats() {
  mats.asphalt = M({ roughness: .92 }, { key: 'asph', ground: 1, uniforms: { uNoise: U.uNoise }, fHead: N, fColor: `
    vec2 q=vWPos.xz; vec3 n1=texture2D(uNoise,q*.31).rgb; vec3 n2=texture2D(uNoise,q*.021+.3).rgb; vec3 n3=texture2D(uNoise,q*vec2(.11,.09)+.7).rgb;
    float g=.098+.04*(n1.g-.5)*smoothstep(90.,10.,length(vViewPosition))+.036*(n2.r-.5)+.02*(n3.r-.5); 
    float crack=smoothstep(.012,.0,abs(n3.r-.5))*smoothstep(.52,.62,n2.r); g*=1.-.2*crack; float patch_=smoothstep(.60,.612,texture2D(uNoise,floor(q*.22)*.137).r)*.012; g-=patch_;
    diffuseColor.rgb=vec3(g*1.06,g,g*.95);`, fRough: 'roughnessFactor=.93-.25*smoothstep(.55,.75,texture2D(uNoise,vWPos.xz*.021+.3).r);' });
  mats.mark = M({ roughness: .75, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, vertexColors: true }, { key: 'mark', uniforms: { uNoise: U.uNoise }, fHead: N, fColor: `float w=texture2D(uNoise,vWPos.xz*.23).b; float w2=texture2D(uNoise,vWPos.xz*.05+.2).r; diffuseColor.a=.86*(1.-.75*smoothstep(.5,.72,w*.6+w2*.45));` });
  const pav = (t, k) => M({ map: t[0], normalMap: t[1], roughness: .85, vertexColors: true }, { key: 'pave', ground: 1, uniforms: { uNoise: U.uNoise }, fHead: N, fColor: `float w=texture2D(uNoise,vWPos.xz*.037).r; float w3=texture2D(uNoise,vWPos.xz*.21).b; diffuseColor.rgb*=.72+.42*w+.18*(w3-.5);` });
  mats.pave = pav(T.pave); mats.mosaic = pav(T.mosaic); mats.brick = pav(T.brick);
  mats.curb = M({ roughness: .85, vertexColors: true }, { key: 'grit', ground: 1, uniforms: { uNoise: U.uNoise }, fHead: N, fColor: `float w=texture2D(uNoise,vWPos.xz*.3+vWPos.y*.37).b; float w2=texture2D(uNoise,vWPos.zx*.05+vWPos.y*.05).r; diffuseColor.rgb*=.78+.3*w+.24*(w2-.5);` });
  mats.grass = M({ roughness: .95, vertexColors: true }, { key: 'grass', ground: 1, dull: 1, uniforms: { uNoise: U.uNoise }, fHead: N, fColor: `float a=texture2D(uNoise,vWPos.xz*.9).g, b=texture2D(uNoise,vWPos.xz*.06).r, c=texture2D(uNoise,vWPos.xz*.33).b; diffuseColor.rgb*=mix(vec3(.62,.74,.5),vec3(1.2,1.05,.78),smoothstep(.3,.7,b))*(.5+.62*c+.3*(a-.3)*smoothstep(60.,6.,length(vViewPosition)));` });
  mats.terrain = M({ roughness: .96, vertexColors: true }, { key: 'terr', uniforms: { uNoise: U.uNoise }, vHead: 'varying vec3 vNw;', vMain: 'vNw=normal;', fHead: N + 'varying vec3 vNw;', fColor: `
    vec2 q=vWPos.xz; float a=texture2D(uNoise,q*.5).b,b=texture2D(uNoise,q*.017).r,c=texture2D(uNoise,q*.11).b,e=texture2D(uNoise,q*.0051).r; float sl=1.-normalize(vNw).y; float near_=smoothstep(120.,10.,length(vViewPosition));
    vec3 dry=vec3(.40,.29,.115), green=vec3(.135,.17,.055), rock=vec3(.27,.20,.165), sand=vec3(.60,.47,.31), wet=vec3(.29,.215,.145);
    vec3 g=mix(dry,green,smoothstep(.42,.62,b*.55+e*.5)); g=mix(g,green*.55,smoothstep(.56,.66,c)*.7); g*=.75+.5*a*mix(.6,1.,near_);
    g=mix(g,rock*(.65+.7*c),smoothstep(.2,.36,sl+(c-.5)*.14));
    float tide=smoothstep(-1.45,-1.9,vWPos.y); vec3 s=mix(sand*(.85+.22*a+.12*(b-.5)),wet,tide); float sm=smoothstep(-.35,-.75,vWPos.y+(c-.5)*.35);
    diffuseColor.rgb=mix(g,s,sm)*vColor.rgb;`, fRough: 'roughnessFactor=mix(.96,.4,smoothstep(-1.55,-1.9,vWPos.y));', ownColor: true });
}
const white = col('#e9e4d8'), amber = col('#e8a63a');
export function buildGround(scene) {
  const g = new GB(); g.quad([RECT.x0, 0, RECT.z1], [RECT.x1, 0, RECT.z1], [RECT.x1, 0, RECT.z0], [RECT.x0, 0, RECT.z0], col('#fff')); scene.add(g.mesh(mats.asphalt, { cast: false }));
  // ---- markings ----
  const m = new GB(); const Y = .012;
  const strip = (x0, z0, x1, z1, w, c) => { const d = hyp(x1 - x0, z1 - z0), nx = -(z1 - z0) / d * w / 2, nz = (x1 - x0) / d * w / 2; const a = [x0 + nx, Y, z0 + nz], b = [x1 + nx, Y, z1 + nz], e = [x1 - nx, Y, z1 - nz], f = [x0 - nx, Y, z0 - nz]; m.quad(a, b, e, f, c); };
  const dash = (x0, z0, x1, z1, w, c, on, off) => { const d = hyp(x1 - x0, z1 - z0), ux = (x1 - x0) / d, uz = (z1 - z0) / d; for (let s = off / 2; s < d - on * .5; s += on + off) strip(x0 + ux * s, z0 + uz * s, x0 + ux * Math.min(d, s + on), z0 + uz * Math.min(d, s + on), w, c); };
  const seg = (ax, az, bx, bz, hw, ha, hb) => { // road piece between junction centres
    const d = hyp(bx - ax, bz - az), ux = (bx - ax) / d, uz = (bz - az) / d, px = -uz, pz = ux; const s0 = ha + L.BOX, s1 = d - hb - L.BOX; const at = (s, o) => [ax + ux * s + px * o, az + uz * s + pz * o];
    const ln = (o, w, c, a = s0, b = s1) => strip(...at(a, o), ...at(b, o), w, c), dl = (o, w, c, on, off) => dash(...at(s0, o), ...at(s1, o), w, c, on, off);
    if (hw === AV) { for (const q of [-1, 1]) { ln(q * 1.25, .13, amber); dl(q * 4.6, .13, white, 3, 5); ln(q * 7.85, .12, white); } }
    else { dl(0, .13, amber, 2.4, 3.2); for (const q of [-1, 1]) { for (let s = s0 + 1; s < s1 - 1; s += 5.8) strip(...at(s, q * 3.5), ...at(s, q * 5.35), .09, white); ln(q * 3.45, .09, white, s0 + 1, s1 - 1); } }
    // stop lines and zebra crossings
    for (const [s, q] of [[s0 - .3, 1], [s1 + .3, -1]]) { const o0 = q * -.1 + (hw === AV ? -q * 1.2 : 0), o1 = -q * (hw === AV ? 7.9 : 3.4); strip(...at(s, o0), ...at(s, o1), .42, white); }
    for (const s of [ha + 1.3, d - hb - 4.5]) for (let o = -hw + .55; o < hw - .2; o += 1.05) strip(...at(s, o), ...at(s + 3.2, o), .55, white);
  };
  for (let j = 0; j < ZS.length; j++) for (let i = 0; i < XS.length; i++) { if (L.hRoad(i, j)) seg(XS[i], ZS[j], XS[i + 1], ZS[j], ZW[j], XW[i], XW[i + 1]); if (L.vRoad(i, j)) seg(XS[i], ZS[j], XS[i], ZS[j + 1], XW[i], ZW[j], ZW[j + 1]); }
  for (const l of L.lanes) if (l.av && l.len > 40) { // lane arrows
    const s = l.len - 9, X = (a, o) => [l.x0 + l.dx * a - l.dz * o, Y, l.z0 + l.dz * a + l.dx * o]; const tri = (a, b, c) => { const k = m.v(...a, 0, 1, 0, 0, 0, white); m.v(...b, 0, 1, 0, 0, 0, white); m.v(...c, 0, 1, 0, 0, 0, white); m.i.push(k, k + 1, k + 2, k, k + 2, k + 1); };
    strip(X(s - 2.4, 0)[0], X(s - 2.4, 0)[2], X(s + .8, 0)[0], X(s + .8, 0)[2], .16, white); tri(X(s + 2.2, 0), X(s + .7, .42), X(s + .7, -.42));
  }
  // force upward normals
  for (let i = 0; i < m.n.length; i += 3) { m.n[i] = 0; m.n[i + 1] = 1; m.n[i + 2] = 0; } for (let i = 0; i < m.i.length; i += 3) { const [a, b, c] = [m.i[i], m.i[i + 1], m.i[i + 2]]; const P = m.p, ux = P[b * 3] - P[a * 3], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vz = P[c * 3 + 2] - P[a * 3 + 2]; if (uz * vx - ux * vz < 0) { m.i[i + 1] = c; m.i[i + 2] = b; } }
  const mm = m.mesh(mats.mark, { cast: false }); mm.renderOrder = 1; scene.add(mm);
  // ---- pavements ----
  const pave = new GB(), curb = new GB(), brick = new GB(), grass = new GB(), mos = new GB(); const cw = col('#ffffff'), cs = col('#b9b2a4'), grc = col('#76804f');
  const curbWall = (P, y0, y1, c) => { for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; curb.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], c); } };
  for (const b of L.blocks) {
    const O = L.rrect(b.x0, b.z0, b.x1, b.z1, b.r), K = L.rrect(b.x0 + .32, b.z0 + .32, b.x1 - .32, b.z1 - .32, b.r - .32), I = L.rrect(b.x0 + SW, b.z0 + SW, b.x1 - SW, b.z1 - SW, .3, 2);
    curbWall(O, 0, CURB, cs); curb.poly(O, CURB, cs, 1, [K]);
    const pv = b.kind === 'SEAF' || b.kind === 'PLAZA' ? mos : pave; const sc = pv === mos ? 5 : 4; pv.poly(K, CURB, cw, sc, [I]);
    b.inner = { x0: b.x0 + SW, x1: b.x1 - SW, z0: b.z0 + SW, z1: b.z1 - SW };
    if (b.kind === 'PLAZA') mos.poly(I, CURB, cw, 9); else if (b.kind === 'PARK' || b.kind === 'RES') { b.kind === 'PARK' ? 0 : grass.poly(I, CURB, grc); } else if (b.kind === 'OLD') brick.poly(I, CURB, cw, 3); else pave.poly(I, CURB, b.kind === 'HARB' ? col('#a8a5a0') : cw, 6);
    if (b.kind === 'PARK') buildPark(b, I, { brick, grass, curb, cs, grc, cw });
  }
  // strips around the border roads + promenade
  const S = (x0, z0, x1, z1, b, sc, c = cw) => { if (x1 > x0 && z1 > z0) b.quad([x0, CURB, z1], [x1, CURB, z1], [x1, CURB, z0], [x0, CURB, z0], c, [x0 / sc, -z1 / sc, x1 / sc, -z1 / sc, x1 / sc, -z0 / sc, x0 / sc, -z0 / sc]); };
  const wx = XS[0] - ST, ex = XS[8] + ST, nz = ZS[0] - ST, sz = ZS[7] + AV;
  const edge = (x0, z0, x1, z1) => curb.quad([x0, 0, z0], [x1, 0, z1], [x1, CURB, z1], [x0, CURB, z0], cs);
  S(RECT.x0, nz, wx - SW, sz, grass, 1, grc); S(wx - SW, nz, wx, sz, pave, 4); edge(wx, sz, wx, nz);
  S(ex + SW, nz, RECT.x1, sz, grass, 1, grc); S(ex, nz, ex + SW, sz, pave, 4); edge(ex, nz, ex, sz);
  const ga = 80 - 7, gb = 80 + 7; for (const [a, b] of [[RECT.x0, ga], [gb, RECT.x1]]) { S(a, RECT.z0, b, nz - SW, grass, 1, grc); S(a, nz - SW, b, nz, pave, 4); edge(a, nz, b, nz); }
  edge(ga, nz, ga, RECT.z0); edge(gb, RECT.z0, gb, nz);
  S(RECT.x0, sz, RECT.x1, RECT.z1, mos, 6); edge(ex, sz, wx, sz);
  // sea wall and slab skirt
  const sk = col('#a99b86'); const W = (x0, z0, x1, z1, y) => curb.quad([x0, -9, z0], [x1, -9, z1], [x1, y, z1], [x0, y, z0], sk);
  W(RECT.x0, RECT.z1, RECT.x1, RECT.z1, CURB); W(RECT.x1, RECT.z1, RECT.x1, RECT.z0, CURB); W(RECT.x0, RECT.z0, RECT.x0, RECT.z1, CURB); W(RECT.x1, RECT.z0, RECT.x0, RECT.z0, CURB);
  for (const [a, b] of [[RECT.x0, -404], [-396, L.PIER.x0], [L.PIER.x1, RECT.x1]]) { curb.box((a + b) / 2, CURB + .28, RECT.z1 - .35, b - a, .56, .5, col('#d8cbb2')); L.addBox(a, RECT.z1 - .6, b, RECT.z1 - .1, -1, .72, { low: 1 }); }
  scene.add(pave.mesh(mats.pave, { cast: false }), curb.mesh(mats.curb, { cast: false }), brick.mesh(mats.brick, { cast: false }), grass.mesh(mats.grass, { cast: false }), mos.mesh(mats.mosaic, { cast: false }));
  buildTerrain(scene); buildSea(scene); buildPier(scene);
}
export const park = {};
function buildPark(b, I, o) { // paths, pond, lawn
  const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; Object.assign(park, { cx, cz, x0: b.x0 + SW, x1: b.x1 - SW, z0: b.z0 + SW, z1: b.z1 - SW, pond: { x: cx + 38, z: cz - 2, a: 24, b: 15 }, paths: [] });
  const y = CURB, pond = [], pondO = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, k = 1 + .12 * Math.sin(a * 3 + 1) + .07 * Math.sin(a * 5); pond.push([park.pond.x + Math.cos(a) * park.pond.a * k, park.pond.z + Math.sin(a) * park.pond.b * k]); pondO.push([park.pond.x + Math.cos(a) * (park.pond.a * k + .7), park.pond.z + Math.sin(a) * (park.pond.b * k + .7)]); }
  o.grass.poly(I, y, o.grc, 1, [pondO]); o.curb.poly(pondO, y + .02, o.cs, 1, [pond]);
  const wm = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pond.map(p => new THREE.Vector2(p[0], -p[1])))), M({ color: '#1d3a3a', roughness: .06, metalness: .15 }, { key: 'pond', fNormal: `{vec2 q=vWPos.xz; float t=uTime; normal=normalize(normal+.05*vec3(sin(q.x*3.+t*1.3)+sin(q.y*4.1-t),0.,cos(q.y*3.3+t)));}` })); wm.rotation.x = -PI / 2; wm.position.y = y - .06; park.water = wm; wm.receiveShadow = true;
  for (let i = 0; i < 40; i++) { const a = pond[i], c = pond[(i + 1) % 40]; o.curb.quad([a[0], y - .1, a[1]], [c[0], y - .1, c[1]], [c[0], y + .02, c[1]], [a[0], y + .02, a[1]], o.cs); }
  L.addPoly(pond, -1, 2, { soft: 1, low: 1 });
  // paths drawn a hand's height above the lawn as their own thin slabs
  const path = (P, w) => { park.paths.push(P); const n = P.length; for (let i = 0; i < n - 1; i++) { const a = P[Math.max(0, i - 1)], p = P[i], q = P[i + 1], d = P[Math.min(n - 1, i + 2)]; const nn = (u, v) => { const l = hyp(v[0] - u[0], v[1] - u[1]) || 1; return [-(v[1] - u[1]) / l * w / 2, (v[0] - u[0]) / l * w / 2]; }; const n0 = nn(a, q), n1 = nn(p, d), Y = y + .035; o.brick.quad([p[0] + n0[0], Y, p[1] + n0[1]], [q[0] + n1[0], Y, q[1] + n1[1]], [q[0] - n1[0], Y, q[1] - n1[1]], [p[0] - n0[0], Y, p[1] - n0[1]], o.cw, [0, i * .7, 0, i * .7 + .7, w / 3, i * .7 + .7, w / 3, i * .7]); } };
  const cat = (P, n = 26) => new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], 0, p[1]))).getSpacedPoints(n).map(p => [p.x, p.z]);
  path(cat([[park.x0, park.z0], [cx - 60, cz - 14], [cx - 20, cz], [cx - 4, cz + 24], [cx + 30, park.z1 - 12], [park.x1, park.z1]], 60), 3.2);
  path(cat([[park.x0, park.z1], [cx - 62, cz + 16], [cx - 28, cz + 4], [cx - 14, cz - 16], [cx + 24, park.z0 + 9], [park.x1, park.z0]], 60), 3.2);
  path(cat([[cx - 4, cz + 24], [cx + 4, cz], [cx + 2, cz - 22]], 14), 2.6);
}
function buildTerrain(scene) {
  const ax = (a, b, s) => { const o = []; const n = Math.max(1, Math.round((b - a) / s)); for (let i = 0; i < n; i++) o.push(a + (b - a) * i / n); return o; };
  const X = [...ax(-1300, -700, 30), ...ax(-700, -475, 11), ...ax(-475, -205, 9), ...ax(-205, 230, 3.4), ...ax(230, 435, 9), ...ax(435, 700, 11), ...ax(700, 1300, 30), 1300];
  const Z = [...ax(-1500, -940, 26), ...ax(-940, -425, 3.6), ...ax(-425, 170, 12), ...ax(170, 292, 7), ...ax(292, 360, 3), ...ax(360, 470, 14), 470];
  // columns outside the road corridor do not need fine rows, but one tensor grid has no cracks and never changes
  const nx = X.length, nz = Z.length, pos = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3), co = new Float32Array(nx * nz * 3).fill(1), idx = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = X[i], z = Z[j], k = (j * nx + i) * 3; let y = L.terrainH(x, z); if (z === 292 && x >= RECT.x0 && x <= RECT.x1) y = L.beachH(x, 292.01);
    if (z < RECT.z0) { const r = L.nearHill(x, z); if (r) y -= .5 * (1 - sstep(L.ROADW + .9, L.ROADW + 3.2, r.d)); if (hyp(x - 40, z + 885) < L.HILLTOP.r - 2) y -= .3; }
    const e = 1.5, hx = L.terrainH(x + e, z) - L.terrainH(x - e, z), hz = L.terrainH(x, z + e) - L.terrainH(x, z - e); const l = 1 / hyp(hx, 2 * e, hz); const flat = z > RECT.z1 - 1; pos.set([x, y, z], k); nor.set(flat ? [0, 1, 0] : [-hx * l, 2 * e * l, -hz * l], k);
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { if (X[i] > RECT.x0 - .01 && X[i + 1] < RECT.x1 + .01 && Z[j] > RECT.z0 - .01 && Z[j + 1] < RECT.z1 + .01) continue; const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
  // split in chunks for culling
  const CH = 6, buckets = new Map(); for (let t = 0; t < idx.length; t += 6) { const a = idx[t], i = a % nx, j = (a - i) / nx; const k = Math.floor((X[i] + 1300) / 450) + ',' + Math.floor((Z[j] + 1500) / 400); (buckets.get(k) || buckets.set(k, []).get(k)).push(...idx.slice(t, t + 6)); }
  for (const B of buckets.values()) { const map = new Map(), P = [], Nn = [], I = []; for (const v of B) { let q = map.get(v); if (q === undefined) { q = P.length / 3; map.set(v, q); P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); Nn.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]); } I.push(q); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3)); g.setIndex(I); const m = new THREE.Mesh(g, mats.terrain); m.receiveShadow = true; m.castShadow = false; m.matrixAutoUpdate = false; scene.add(m); }
  // hill road ribbon + lines + posts
  const r = new GB(), ln = new GB(), pst = new GB(), HRd = L.hillRoad, W = L.ROADW; const wc = col('#fff');
  for (let i = 0; i < HRd.length - 1; i++) {
    const p = HRd[i], q = HRd[i + 1]; const e = (p, o, y = 0) => [p.x - p.tz * o, p.y + .02 + y, p.z + p.tx * o];
    r.quad(e(p, W), e(q, W), e(q, -W), e(p, -W), wc); r.quad(e(p, W + 1, -.7), e(q, W + 1, -.7), e(q, W), e(p, W), wc); r.quad(e(p, -W), e(q, -W), e(q, -W - 1, -.7), e(p, -W - 1, -.7), wc);
    if (p.s > 30) { for (const s of [-1, 1]) ln.quad(e(p, s * 4.4 + .07, .012), e(q, s * 4.4 + .07, .012), e(q, s * 4.4 - .07, .012), e(p, s * 4.4 - .07, .012), white); if (i % 3 < 2) ln.quad(e(p, .07, .012), e(q, .07, .012), e(q, -.07, .012), e(p, -.07, .012), amber); }
    if (i % 3 === 0 && p.s > 36) for (const s of [-1, 1]) { const o = s * (W + .6), x = p.x - p.tz * o, z = p.z + p.tx * o; pst.box(x, p.y + .35, z, .14, .9, .14, col('#efe6d2'), Math.atan2(p.tx, p.tz)); pst.box(x, p.y + .68, z, .15, .16, .15, col('#c4552d'), Math.atan2(p.tx, p.tz)); }
  }
  r.poly([...Array(40)].map((_, i) => [40 + Math.cos(i / 40 * TAU) * L.HILLTOP.r, -885 + Math.sin(i / 40 * TAU) * L.HILLTOP.r]), L.HILLTOP.y + .015, wc);
  scene.add(r.mesh(mats.asphalt, { cast: false }), pst.mesh(mats.curb)); const lm = ln.mesh(mats.mark, { cast: false }); lm.renderOrder = 1; scene.add(lm);
}
function buildSea(scene) {
  const n = 512, S = 2600, [c, x] = canvas(n), im = x.createImageData(n, n); // depth map for foam and shallows
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const wx = (i / n - .5) * S, wz = (j / n - .5) * S; let h = (wx > RECT.x0 && wx < RECT.x1 && wz > RECT.z0 && wz < RECT.z1) ? 5 : wz < 100 ? 5 : L.terrainH(wx, wz); if (wx > L.MOLE.x0 - 3 && wx < L.MOLE.x1 + 3 && wz > 292 && wz < L.MOLE.z1 + 8) h = Math.max(h, -2.05); const d = clamp((L.SEA - h) / 8 + .25) * 255; im.data.set([d, d, d, 255], (j * n + i) * 4); }
  x.putImageData(im, 0, 0); const dt = tex(c, { srgb: false, repeat: false }); dt.flipY = false; dt.needsUpdate = true;
  const mat = M({ color: '#0c3b45', roughness: .12, metalness: 0 }, {
    key: 'sea', uniforms: { uDepth: { value: dt }, uNoise: U.uNoise }, fHead: N + `uniform sampler2D uDepth;
    vec2 wv(vec2 p,float t){ vec2 g=vec2(0.); float a=1.; float f=.09; for(int i=0;i<7;i++){ float an=float(i)*1.9+.6; vec2 d=vec2(sin(an)*.8,cos(an)*.6+.55); d=normalize(d); float ph=dot(d,p)*f+t*sqrt(f*9.8)*.9+float(i)*2.; float s=cos(ph)*exp(sin(ph)-1.); g+=d*s*a*f; f*=1.72; a*=.62; p+=d*s*.6/f*.2; } return g; }`,
    fColor: `float dd=1.; {vec2 q=vWPos.xz/${S.toFixed(1)}+.5; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) dd=(texture2D(uDepth,q).r-.25)*8.;}
     vec3 deep=vec3(.006,.045,.07), mid=vec3(.02,.17,.19), shal=vec3(.12,.36,.33); diffuseColor.rgb=mix(shal,mix(mid,deep,smoothstep(1.5,8.,dd)),smoothstep(.0,1.7,dd));
     float sw=.5+.5*sin(uTime*.55+vWPos.x*.013); float nn=texture2D(uNoise,vWPos.xz*.045+uTime*.006).r, n2=texture2D(uNoise,vWPos.xz*.21-uTime*.012).b;
     float edge=dd+(nn-.5)*.5-sw*.16; float foam=smoothstep(.2,.02,edge)*smoothstep(.36,.52,n2+.12); float band=smoothstep(.09,.0,abs(fract(dd*1.15-uTime*.085+nn*.35)-.5))*smoothstep(1.35,.35,dd)*smoothstep(.45,.6,n2); foam=max(foam,band*.75);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.88,.86),foam);`,
    fRough: 'roughnessFactor=mix(.1+.12*smoothstep(100.,900.,length(vViewPosition)),.9,foam);',
    fNormal: `{vec2 g=wv(vWPos.xz,uTime)*(1.-.6*smoothstep(120.,900.,length(vViewPosition))); vec2 g2=(texture2D(uNoise,vWPos.xz*.17+uTime*.02).rb-.5)*.22+(texture2D(uNoise,vWPos.zx*.23-uTime*.025).rb-.5)*.18; g+=g2*smoothstep(160.,10.,length(vViewPosition)); vec3 wn=normalize(vec3(-g.x,1.,-g.y)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`,
  });
  const g = new THREE.PlaneGeometry(9000, 7000, 1, 1); g.rotateX(-PI / 2); const m = new THREE.Mesh(g, mat); m.position.set(0, L.SEA, 3500 + 120); m.receiveShadow = true; scene.add(m);
  // sea to the sides south of the headlands
}
function buildPier(scene) {
  const P = L.PIER, g = new GB(), wood = col('#a5825c'), dark = col('#6b5340'); 
  for (let z = P.z0; z < P.z1; z += .5) g.box((P.x0 + P.x1) / 2, P.y - .08, z + .25, P.x1 - P.x0, .16, .47, col(['#a5825c', '#b08d66', '#9a7853', '#ab8a68'][(z * 2 * 7 | 0) % 4]), 0, 'y');
  for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, b = (i + 1) / 48 * TAU; for (const [r0, r1, c] of [[0, 14.8, wood], [15, P.hr, col('#b59470')]]) { const q = (a, r) => [P.hx + Math.sin(a) * r, P.y - .005, P.hz + Math.cos(a) * r]; g.quad(q(a, r1), q(b, r1), q(b, r0), q(a, r0), i % 2 ? c : col('#a17d58')); } const q = (a, y) => [P.hx + Math.sin(a) * P.hr, y, P.hz + Math.cos(a) * P.hr]; g.quad(q(a, P.y - .7), q(b, P.y - .7), q(b, P.y), q(a, P.y), dark); }
  g.box(P.x0 + .2, P.y - .4, (P.z0 + P.z1) / 2 - 24, .4, .8, P.z1 - P.z0 - 48, dark); g.box(P.x1 - .2, P.y - .4, (P.z0 + P.z1) / 2 - 24, .4, .8, P.z1 - P.z0 - 48, dark);
  for (let z = P.z0 + 6; z < P.z1; z += 9) for (const x of [P.x0 + 2, -20, P.x1 - 2]) g.cyl(x, -10, z, .32, P.y - .1, .32, dark, 8, false);
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; g.cyl(P.hx + Math.sin(a) * 26, -10, P.hz + Math.cos(a) * 26, .4, P.y - .1, .4, dark, 8, false); }
  // railings
  const post = (x, z) => g.box(x, P.y + .5, z, .09, 1, .09, col('#f2ead8')); const rail = (a, b) => { for (const y of [.55, 1]) { const d = hyp(b[0] - a[0], b[1] - a[1]); g.box((a[0] + b[0]) / 2, P.y + y, (a[1] + b[1]) / 2, .06, .06, d, col('#f2ead8'), Math.atan2(b[0] - a[0], b[1] - a[1])); } };
  for (const x of [P.x0 + .25, P.x1 - .25]) { for (let z = P.z0; z <= 401; z += 2.2) post(x, z); rail([x, P.z0], [x, 402]); L.addBox(x - .1, P.z0, x + .1, 402, 0, 1.6, { low: 1 }); }
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, b = (i + 1) / 60 * TAU; if (Math.cos(a) < -.9) continue; const r = P.hr - .3, p = [P.hx + Math.sin(a) * r, P.hz + Math.cos(a) * r], q = [P.hx + Math.sin(b) * r, P.hz + Math.cos(b) * r]; post(...p); if (Math.cos(b) > -.9) { rail(p, q); L.addPoly([p, q, [q[0] * 1.001 + Math.sin(b) * .2, q[1] + Math.cos(b) * .2], [p[0] * 1.001 + Math.sin(a) * .2, p[1] + Math.cos(a) * .2]], 0, 1.6, { low: 1 }); } }
  // stone mole
  const Q = L.MOLE, st = col('#9c9284'); g.box((Q.x0 + Q.x1) / 2, Q.y - 3, (Q.z0 + Q.z1) / 2, Q.x1 - Q.x0, 6, Q.z1 - Q.z0, st); g.cyl(-400, -8, 426, 16, Q.y, 14, st, 28); const r = RNG(4);
  for (let i = 0; i < 240; i++) { const s = r() < .5 ? -1 : 1, z = r.range(330, 440), x = -400 + s * r.range(4.2, 8) * (z > 412 ? 2.1 : 1); if (hyp(x + 400, z - 426) < 13) continue; const k = r.range(.9, 2.2); g.box(x, -1.9 + r() * .9, z, k, k * .8, k, col(r() < .5 ? '#857c70' : '#a0968a'), r() * 3); }
  scene.add(g.mesh(mats.curb));
}
