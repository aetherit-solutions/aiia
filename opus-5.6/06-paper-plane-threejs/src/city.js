import * as THREE from 'three';
import { rng, C, Batch, patch, textures, signAtlas, SIGN_N, cityU, MAP, clamp } from './util.js';

export const AVE = [-224, -168, -112, -56, 0, 56, 112, 168, 224], STR = [-64, -12, 40, 92, 144, 196];
export const aHalf = x => x === 0 ? 10 : 8, aRoad = x => x === 0 ? 5 : 4.5, S_HALF = 8, S_ROAD = 4.5;
const QUAY = -84;

export function glassMaterial() {
  return patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.07, metalness: 0, envMapIntensity: 0.9 }), {
    vert: { head: 'attribute vec4 aD; attribute vec4 aE; varying vec2 vQ; varying vec4 vD; varying vec4 vE; varying vec3 vT; varying vec3 vB3;',
      body: 'vQ=uv; vD=aD; vE=aE; vT=normalize((instanceMatrix*vec4(1.,0.,0.,0.)).xyz); vB3=normalize((instanceMatrix*vec4(0.,0.,1.,0.)).xyz);' },
    head: `varying vec2 vQ; varying vec4 vD; varying vec4 vE; varying vec3 vT; varying vec3 vB3; float gFrame;
      float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      vec3 room(vec2 p, vec2 sz, float seed, float lit, float shop, vec3 V){
        vec3 d=vec3(dot(V,vT),V.y,-dot(V,vB3)); d.z=max(d.z,0.02); d.x+=step(abs(d.x),1e-4)*1e-3; d.y+=step(abs(d.y),1e-4)*1e-3;
        float rw=max(sz.x*0.5+0.35,1.5), fl=shop>0.5?-sz.y*0.5-0.3:-sz.y*0.5-0.75, ce=sz.y*0.5+0.4, dp=shop>0.5?5.0:3.8;
        vec3 o=vec3(p,0.0); float tx=((d.x>0.0?rw:-rw)-o.x)/d.x, ty=((d.y>0.0?ce:fl)-o.y)/d.y, tz=dp/d.z; float t=min(tx,min(ty,tz)); vec3 h=o+d*t;
        float k=fract(seed*7.31); vec3 wall=k<.3?vec3(.85,.72,.52):k<.55?vec3(.62,.66,.52):k<.75?vec3(.80,.52,.38):vec3(.60,.64,.72);
        vec3 c=wall;
        if(t==ty) c=d.y>0.0?vec3(.85,.80,.72):vec3(.36,.22,.13);
        else if(t==tz){ if(shop>0.5){ vec2 g=vec2(h.x*2.4,(h.y-fl)*1.9); vec2 id=floor(g); vec2 f=fract(g); float r=hs(id+seed*31.); vec3 it=vec3(hs(id+1.7),hs(id+4.1),hs(id+8.3)); c=(f.y<.12)?vec3(.30,.18,.10):mix(vec3(.45,.30,.18),mix(vec3(.9,.7,.45),it,.6),step(.12,f.x)*step(f.y,.25+.65*r)); }
          else { vec2 q=h.xy-vec2((fract(seed*3.7)-.5)*rw, fl+1.7); if(abs(q.x)<.42&&abs(q.y)<.32) c=vec3(.22,.28,.34)+.4*hs(floor(q*9.)+seed); if(h.y<fl+.85&&abs(h.x+rw*.3)<.95) c=vec3(.40,.20,.14); if(fract(seed*11.3)>.5&&abs(h.x-rw*.62)<.38&&h.y<fl+2.0) c=vec3(.30,.19,.12);} }
        vec3 L=vec3((fract(seed*5.1)-.5)*rw,ce-.45,dp*.55); float dl=length(h-L); float I=1.5/(0.55+dl*dl*0.42);
        vec3 tint=fract(seed*17.7)>.93?vec3(.55,.75,1.15):mix(vec3(1.0,.60,.26),vec3(1.0,.74,.42),fract(seed*23.1));
        vec3 e=c*tint*I*(lit*1.15+0.02);
        if(shop<0.5){ float cw=0.10+0.22*fract(seed*2.9); float ex=0.5-abs(p.x)/sz.x; if(ex<cw&&fract(seed*9.7)>.25){ float fo=.75+.25*sin(p.x*46.); e=vec3(.95,.80,.62)*fo*(lit*0.42*tint+0.012); }
          float bl=fract(seed*13.3); if(bl>.72&&p.y/sz.y+.5>1.0-(bl-.72)*2.2){ float s2=.8+.2*sin(p.y*70.); e=vec3(.95,.85,.70)*s2*(lit*0.36*tint+0.015);} }
        return e; }`,
    color: `{ vec2 sz=vD.xy; vec2 p=(vQ-0.5)*sz; vec2 cell=sz/vE.xy; vec2 m=abs(fract(vQ*vE.xy)-0.5); vec2 md=(0.5-m)*cell; float ed=min(sz.x*.5-abs(p.x),sz.y*.5-abs(p.y));
      float a1=fwidth(ed)+1e-4, a2=max(fwidth(p.x),fwidth(p.y))+1e-4; float fw=vE.w>0.5?0.05:0.075;
      gFrame=max(1.0-smoothstep(fw-a1*.7,fw+a1*.7,ed), 1.0-smoothstep(.028-a2*.7,.028+a2*.7,min(md.x,md.y)));
      vec3 fc=vE.z<0.5?vec3(.74,.71,.66):vE.z<1.5?vec3(.07,.075,.08):vE.z<2.5?vec3(.13,.23,.19):vec3(.30,.17,.09);
      vec3 V=normalize(vWP-cameraPosition); totalEmissiveRadiance += room(p,sz,vD.z,vD.w,vE.w,V)*(1.0-gFrame);
      diffuseColor.rgb=mix(vec3(0.012,0.015,0.018),fc,gFrame); }`,
  });
}

export function buildCity(scene, pathPts) {
  const R = rng(20), T = textures(), colliders = [], glass = [], lampPos = [], trees = [], blobs = [], rects = [], shopGlow = [];
  const std = (o, p) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, ...o }), p);
  const B = { brick: new Batch(std({ map: T.brick })), plaster: new Batch(std({ map: T.plaster })), trim: new Batch(std({ roughness: .8 })), tile: new Batch(std({ map: T.tile, roughness: .75 })), roof: new Batch(std({ map: T.gravel })), metal: new Batch(std({ roughness: .45, metalness: .55 })), asphalt: new Batch(std({ map: T.asphalt, roughness: .82 })), paving: new Batch(std({ map: T.paving, roughness: .85 })), grass: new Batch(std({ map: T.grass, roughness: 1 })), paint: new Batch(std({ roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), glow: new Batch(new THREE.MeshBasicMaterial({ vertexColors: true })), sigA: new Batch(new THREE.MeshBasicMaterial({ vertexColors: true })), sigB: new Batch(new THREE.MeshBasicMaterial({ vertexColors: true })), sign: new Batch(patch(new THREE.MeshStandardMaterial({ map: signAtlas(), emissiveMap: null, roughness: .6, vertexColors: true }))) };
  const near = (x0, z0, x1, z1) => { let m = 1e9; for (const p of pathPts) { const dx = Math.max(x0 - p.x, 0, p.x - x1), dz = Math.max(z0 - p.z, 0, p.z - z1); m = Math.min(m, Math.hypot(dx, dz)); } return m; };
  const col = (x0, y0, z0, x1, y1, z1, n) => colliders.push({ x0, y0, z0, x1, y1, z1, n });

  // ---- face-local helper: u along the wall (left to right seen from outside), y up, o = outwards
  function face(r, side) {
    const W = side === 'S' || side === 'N' ? r.x1 - r.x0 : r.z1 - r.z0;
    const at = (u, y, o) => side === 'S' ? [r.x0 + u, y, r.z1 + o] : side === 'N' ? [r.x1 - u, y, r.z0 - o] : side === 'E' ? [r.x1 + o, y, r.z1 - u] : [r.x0 - o, y, r.z0 + u];
    const ry = { S: 0, N: Math.PI, E: Math.PI / 2, W: -Math.PI / 2 }[side], back = { S: 'N', N: 'S', E: 'W', W: 'E' }[side];
    return { W, at, ry, side,
      box(b, u0, y0, u1, y1, o0, o1, c, skip) { const p = at(u0, y0, o0), q = at(u1, y1, o1); b.bb(Math.min(p[0], q[0]), y0, Math.min(p[2], q[2]), Math.max(p[0], q[0]), y1, Math.max(p[2], q[2]), c, (skip ?? '') + (o0 <= 0 ? back : '')); },
      glass(u, y, w, h, o, nx, ny, fc, lit, shop = 0) { const p = at(u, y, o); glass.push({ p, ry, w, h, nx, ny, fc, lit, shop, seed: R() }); } };
  }
  const WALLS = { brick: ['#a8705c', '#9a6152', '#b98a6c', '#8c5a4c', '#c6a386', '#a3877a'], plaster: ['#ead9bd', '#e6c79c', '#dda98a', '#d9b7a0', '#c9d0c4', '#b9c6cc', '#efe6d6', '#d3a08a', '#dfc48c', '#a9b8a4'] };
  const TRIM = ['#efe6d8', '#e4d8c4', '#d8cdbd', '#cfc6b8'], SHUT = ['#3e5c50', '#39536b', '#6b3b30', '#51604a', '#7a6a55'], AWN = [['#b8322a', '#f2e8d8'], ['#2f5f4c', '#f0e8d8'], ['#2d4c78', '#f0ead8'], ['#c9812b', '#f4ead6']];

  function shopfront(f, fh, near_, trim) { // ground floor
    const dark = C(R.pick(['#1f2a28', '#3a1e18', '#1c2438', '#2b2b2b', '#4a3420'])), n = Math.max(1, Math.round(f.W / 5.5)), w = f.W / n, fci = R.i(1, 3);
    for (let i = 0; i < n; i++) {
      const u = i * w, m = .35, sg = R.i(0, SIGN_N - 1);
      f.box(B.trim, u + .12, 0.15, u + w - .12, fh - .1, 0, .10, dark);
      const dw = 1.1, side = R.ch(.5); const gx0 = side ? u + m + dw + .2 : u + m, gx1 = side ? u + w - m : u + w - m - dw - .2;
      f.glass((gx0 + gx1) / 2, .55 + 1.15, gx1 - gx0, 2.3, .115, Math.max(1, Math.round((gx1 - gx0) / 1.6)), 1, fci, R.r(.75, 1.25), 1);
      f.glass(side ? u + m + dw / 2 : u + w - m - dw / 2, .2 + 1.2, dw, 2.4, .115, 1, 1, fci, R.r(.6, 1), 1);
      // sign board
      const a = f.at(u + .5, fh - .75, .2), b = f.at(u + w - .5, fh - .75, .2), y0 = fh - .82, y1 = fh - .16, uu = (sg % 2) * .5, vv = 1 - (Math.floor(sg / 2) + 1) / 8;
      const sw = Math.min(w - .8, 3.4), mid = u + w / 2, p = f.at(mid - sw / 2, 0, .2), q = f.at(mid + sw / 2, 0, .2);
      f.box(B.trim, mid - sw / 2 - .05, y0 - .05, mid + sw / 2 + .05, y1 + .05, .05, .19, C('#2a2420'));
      B.sign.quad([p[0], y0, p[2]], [q[0], y0, q[2]], [q[0], y1, q[2]], [p[0], y1, p[2]], C('#ffffff'), [uu, vv, uu + .5, vv, uu + .5, vv + .125, uu, vv + .125]);
      if (near_ && R.ch(.62)) { // striped awning
        const c = R.pick(AWN), s = Math.round((w - .5) / .42), sw2 = (w - .5) / s, yt = fh - .95, yb = yt - .55, o = 1.35;
        for (let k = 0; k < s; k++) { const cc = C(c[k % 2]), A = f.at(u + .25 + k * sw2, 0, .12), D = f.at(u + .25 + (k + 1) * sw2, 0, .12), E = f.at(u + .25 + k * sw2, 0, o), F = f.at(u + .25 + (k + 1) * sw2, 0, o);
          B.trim.quad([E[0], yb, E[2]], [F[0], yb, F[2]], [D[0], yt, D[2]], [A[0], yt, A[2]], cc); B.trim.quad([F[0], yb - .02, F[2]], [E[0], yb - .02, E[2]], [A[0], yt - .02, A[2]], [D[0], yt - .02, D[2]], cc.clone().multiplyScalar(.6)); B.trim.quad([E[0], yb - .24, E[2]], [F[0], yb - .24, F[2]], [F[0], yb, F[2]], [E[0], yb, E[2]], cc); }
      }
      const g = f.at(mid, 0, 1.5); shopGlow.push([g[0], g[2]]);
    }
  }
  function windows(f, y0, floors, fh, st, det, blankEnds) {
    const n = Math.max(1, Math.floor((f.W - .8) / st.pitch)), gap = f.W / n;
    for (let j = 0; j < floors; j++) for (let i = 0; i < n; i++) {
      const u = gap * (i + .5), y = y0 + j * fh, w = st.w, h = st.h, cy = y + st.sill + h / 2; if (blankEnds && R.ch(.25)) continue;
      f.glass(u, cy, w, h, .03, st.nx, st.ny, st.fc, R.ch(st.litP) ? R.r(.45, 1.1) : R.r(0, .03));
      if (!det) continue;
      const t = st.trim;
      f.box(B.trim, u - w / 2 - .16, cy - h / 2 - .14, u + w / 2 + .16, cy - h / 2, 0, .2, t);
      f.box(B.trim, u - w / 2 - .12, cy + h / 2, u + w / 2 + .12, cy + h / 2 + .2, 0, st.hood ? .22 : .12, t);
      f.box(B.trim, u - w / 2 - .12, cy - h / 2, u - w / 2, cy + h / 2, 0, .12, t); f.box(B.trim, u + w / 2, cy - h / 2, u + w / 2 + .12, cy + h / 2, 0, .12, t);
      if (st.shut) for (const s of [-1, 1]) { const a = u + s * (w / 2 + .12 + .26); f.box(B.trim, a - .25, cy - h / 2, a + .25, cy + h / 2, 0, .07, st.shut); }
      if (st.balc && (i + j) % st.balc === 0 && j > 0 || st.fullB && j === st.fullB) {
        const bw = w / 2 + .45, yb = y + .02; f.box(B.trim, u - bw, yb - .16, u + bw, yb, 0, .95, t);
        const ir = C('#24262a'); f.box(B.metal, u - bw, yb + .95, u + bw, yb + 1.0, .88, .93, ir); f.box(B.metal, u - bw, yb + .95, u - bw + .05, yb + 1.0, 0, .93, ir); f.box(B.metal, u + bw - .05, yb + .95, u + bw, yb + 1.0, 0, .93, ir);
        for (let k = 0; k <= 10; k++) { const q = u - bw + .02 + (2 * bw - .04) * k / 10; f.box(B.metal, q - .012, yb, q + .012, yb + .95, .89, .915, ir, 'DU'); }
        for (let k = 1; k < 5; k++) for (const s of [-1, 1]) { const q = u + s * (bw - .025); f.box(B.metal, q - .012, yb, q + .012, yb + .95, .9 * k / 5, .9 * k / 5 + .025, ir, 'DU'); }
        if (R.ch(.4)) for (let k = 0; k < 3; k++) { const q = u - .5 + k * .5; f.box(B.trim, q - .18, yb, q + .18, yb + .25, .5, .8, C('#a3583a')); f.box(B.trim, q - .22, yb + .25, q + .22, yb + .55, .46, .84, C(R.pick(['#4d6b35', '#5f7a3a', '#a84a5a']))); }
      } else if (R.ch(.12) && j > 0) { f.box(B.metal, u - .38, cy - h / 2 - .75, u + .38, cy - h / 2 - .2, 0, .32, C('#c8c8c4')); }
      else if (R.ch(.16)) { f.box(B.trim, u - w / 2, cy - h / 2, u + w / 2, cy - h / 2 + .16, .13, .34, C('#6b4630')); for (let k = 0; k < 5; k++) { const q = u - w / 2 + (k + .5) * w / 5; f.box(B.trim, q - .11, cy - h / 2 + .16, q + .11, cy - h / 2 + R.r(.26, .42), .14, .34, C(R.pick(['#557038', '#6d8440', '#c4506a', '#d98a3a']))); } }
    }
  }
  function roofClutter(r, y, det) {
    const w = r.x1 - r.x0, d = r.z1 - r.z0; if (!det && R.ch(.4)) return;
    const put = (sx, sy, sz, f) => { const x = R.r(r.x0 + 1 + sx / 2, r.x1 - 1 - sx / 2), z = R.r(r.z0 + 1 + sz / 2, r.z1 - 1 - sz / 2); f(x, z); col(x - sx / 2, y, z - sz / 2, x + sx / 2, y + sy, z + sz / 2, 'clutter'); };
    if (w < 6 || d < 6) return;
    put(2.6, 2.5, 3.2, (x, z) => { B.plaster.box(x, y, z, 2.6, 2.4, 3.2, C('#cbbfae')); B.trim.box(x, y + 2.4, z, 2.9, .14, 3.5, C('#8a8178'), ''); });
    for (let i = R.i(1, 3); i--;) put(1.5, 1.1, 1.1, (x, z) => { B.metal.box(x, y + .15, z, 1.4, .95, 1.0, C('#b9bbb8')); B.metal.cyl(x, y + 1.1, z, .36, .36, .06, C('#3a3c3e'), 12); });
    if (R.ch(.45)) put(2.3, 4.2, 2.3, (x, z) => { for (const a of [-.7, .7]) for (const b of [-.7, .7]) B.metal.box(x + a, y, z + b, .1, 1.5, .1, C('#4b3a30')); B.trim.cyl(x, y + 1.5, z, 1.05, 1.05, 1.9, C('#8a5f42'), 14); B.metal.cyl(x, y + 3.4, z, 1.15, .06, .7, C('#5a5552'), 14); });
    if (R.ch(.5)) put(.1, 3.4, .1, (x, z) => { B.metal.box(x, y, z, .05, 3.2, .05, C('#55575a')); for (let k = 0; k < 4; k++) B.metal.box(x, y + 2 + k * .3, z, .9 - k * .14, .03, .03, C('#55575a')); });
    if (R.ch(.35)) put(4.2, .6, 2.2, (x, z) => { for (let k = 0; k < 2; k++) B.metal.quad([x - 2, y + .15, z + k * 1.2], [x + 2, y + .15, z + k * 1.2], [x + 2, y + .65, z + k * 1.2 - .9], [x - 2, y + .65, z + k * 1.2 - .9], C('#1c2a4a')); });
  }
  function building(r, sides, o = {}) { // sides: {S:'front'|'back', ...} missing = party wall
    const w = r.x1 - r.x0, d = r.z1 - r.z0, dist = near(r.x0, r.z0, r.x1, r.z1), det = dist < 34, det2 = dist < 60;
    const kind = o.kind ?? (R.ch(.5) ? 'plaster' : 'brick'), floors = o.floors ?? R.i(3, 5), fh = 3.15, gh = 4.0;
    const modern = o.modern ?? R.ch(.16), wall = C(R.pick(WALLS[kind])), trim = C(R.pick(TRIM));
    wall.offsetHSL(R.r(-.012, .012), R.r(-.05, .05), R.r(-.04, .03));
    const H = gh + floors * fh, b = B[kind], rtype = o.roof ?? (modern ? 'flat' : R.pick(['flat', 'flat', 'hip', 'mansard', 'mansard']));
    const st = modern ? { pitch: 3.1, w: 2.3, h: 1.75, sill: .85, nx: 2, ny: 1, fc: 1, litP: .5 } : R.pick([{ pitch: 2.5, w: 1.15, h: 1.75, sill: .8, nx: 2, ny: 2, fc: 0, litP: .42, shut: R.ch(.6) ? C(R.pick(SHUT)) : null }, { pitch: 2.35, w: 1.2, h: 2.25, sill: .18, nx: 2, ny: 3, fc: 0, litP: .42, balc: R.i(1, 3), hood: true }, { pitch: 2.7, w: 1.35, h: 1.8, sill: .75, nx: 2, ny: 3, fc: R.i(0, 3), litP: .45, hood: true, fullB: R.ch(.5) ? 2 : 0 }]);
    st.trim = trim;
    b.bb(r.x0, 0.1, r.z0, r.x1, H, r.z1, wall, 'DU');
    for (const s of 'SNEW') {
      const k = sides[s]; if (!k) continue; const f = face(r, s);
      if (k === 'front') { shopfront(f, gh, det2, trim); f.box(B.trim, 0, gh - .06, f.W, gh + .2, 0, .24, trim); }
      else windows(f, .4, 1, gh, st, det, true);
      windows(f, gh, floors, fh, st, det && k === 'front');
      if (k === 'front' && det2) { if (!modern) for (let j = 1; j < floors; j++) if (R.ch(.5)) f.box(B.trim, 0, gh + j * fh - .02, f.W, gh + j * fh + .1, 0, .07, trim); }
      if (!modern) { f.box(B.trim, -.1, H - .45, f.W + .1, H - .2, 0, .22, trim, ''); f.box(B.trim, -.2, H - .2, f.W + .2, H + .05, 0, .45, trim, ''); if (det) for (let q = .25; q < f.W; q += .5) f.box(B.trim, q - .09, H - .42, q + .09, H - .2, 0, .38, trim, 'U'); }
    }
    let top = H;
    if (rtype === 'flat') { B.roof.bb(r.x0, H - .1, r.z0, r.x1, H, r.z1, C(R.pick(['#8d8078', '#7c7773', '#a08c7c'])), 'DSNEW');
      const p = .85, t = .28, pc = modern ? trim : wall; const q = modern ? B.trim : b; q.bb(r.x0, H, r.z0, r.x1, H + p, r.z0 + t, pc); q.bb(r.x0, H, r.z1 - t, r.x1, H + p, r.z1, pc); q.bb(r.x0, H, r.z0 + t, r.x0 + t, H + p, r.z1 - t, pc, 'DNS'); q.bb(r.x1 - t, H, r.z0 + t, r.x1, H + p, r.z1 - t, pc, 'DNS');
      roofClutter(r, H, det2); top = H + p;
    } else {
      const man = rtype === 'mansard', e = man ? .1 : .45, rise = man ? 2.9 : Math.min(w, d) * .30, long = w > d; const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
      const ix = man ? w / 2 - 1.3 : long ? (w - d) / 2 : .02, iz = man ? d / 2 - 1.3 : long ? .02 : (d - w) / 2, y0 = H + .05, y1 = y0 + rise;
      const rc = man ? C(R.pick(['#565d6b', '#4c5058', '#5e5a62'])) : C(R.pick(['#b8623e', '#a8553a', '#c47650', '#8d4a36']));
      const X0 = r.x0 - e, X1 = r.x1 + e, Z0 = r.z0 - e, Z1 = r.z1 + e, a = [cx - ix, y1, cz + iz], bb = [cx + ix, y1, cz + iz], c = [cx + ix, y1, cz - iz], dd = [cx - ix, y1, cz - iz], sl = Math.hypot(rise, man ? 1.4 : Math.min(w, d) / 2);
      const Q = (p1, p2, p3, p4, L, i0) => B.tile.quad(p1, p2, p3, p4, rc, [0, 0, L, 0, L - i0, sl, i0, sl]);
      Q([X0, y0, Z1], [X1, y0, Z1], bb, a, X1 - X0, w / 2 + e - ix); Q([X1, y0, Z0], [X0, y0, Z0], dd, c, X1 - X0, w / 2 + e - ix);
      Q([X1, y0, Z1], [X1, y0, Z0], c, bb, Z1 - Z0, d / 2 + e - iz); Q([X0, y0, Z0], [X0, y0, Z1], a, dd, Z1 - Z0, d / 2 + e - iz);
      if (!man) B.trim.quad([X0, y0, Z0], [X1, y0, Z0], [X1, y0, Z1], [X0, y0, Z1], trim);
      if (man) { B.roof.quad(a, bb, c, dd, C('#77716c')); for (const s of 'SNEW') { if (sides[s] !== 'front') continue; const f = face(r, s), n = Math.max(1, Math.floor(f.W / 3.2)); for (let i = 0; i < n; i++) { const u = f.W * (i + .5) / n; f.box(B.trim, u - .7, y0 + .3, u + .7, y0 + 2.2, -1.2, -.12, trim, ''); f.box(B.tile, u - .85, y0 + 2.2, u + .85, y0 + 2.38, -1.4, .02, rc, ''); f.glass(u, y0 + 1.25, 1.0, 1.55, -.10, 2, 2, 0, R.ch(.5) ? R.r(.6, 1.1) : 0); } } }
      for (let i = R.i(1, 2); i--;) { const x = R.r(r.x0 + 1.2, r.x1 - 1.2), z = R.r(cz - 1.5, cz + 1.5), ch = rise + 1.3; B.brick.box(x, y0 + .3, z, 1.2, ch, .7, C('#9c5a46')); B.trim.box(x, y0 + .3 + ch, z, 1.4, .16, .9, C('#cfc2b0'), ''); for (const q of [-.3, .3]) B.tile.cyl(x + q, y0 + .46 + ch, z, .14, .12, .45, C('#b8623e'), 8); col(x - .7, H, z - .45, x + .7, y0 + ch + 1, z + .45, 'chimney'); }
      top = y1;
    }
    col(r.x0, 0, r.z0, r.x1, top, r.z1, 'building'); rects.push([r.x0, r.z0, r.x1, r.z1, H + (top - H) * .6]);
  }
  function tower(r, floors, colr) { // glass office tower with fins
    const fh = 3.5, H = 5 + floors * fh; B.trim.bb(r.x0, .1, r.z0, r.x1, H, r.z1, colr, 'D');
    for (const s of 'SNEW') { const f = face(r, s), n = Math.round(f.W / 3.4), g = f.W / n; for (let i = 0; i < n; i++) { f.glass(g * (i + .5), 2.5, g - .4, 4.2, .04, 2, 1, 1, 1, 1); for (let j = 0; j < floors; j++) f.glass(g * (i + .5), 5 + j * fh + 1.85, g - .5, 2.7, .04, 2, 1, 1, R.ch(.5) ? R.r(.35, .9) : .01); } for (let i = 0; i <= n; i++) f.box(B.trim, clamp(g * i - .15, 0, f.W - .3), 5, clamp(g * i + .15, .3, f.W), H + .6, 0, .35, colr); }
    B.trim.bb(r.x0 + 2, H, r.z0 + 2, r.x1 - 2, H + 3, r.z1 - 2, colr.clone().multiplyScalar(.75)); B.metal.box((r.x0 + r.x1) / 2, H + 3, (r.z0 + r.z1) / 2, .2, 9, .2, C('#777')); B.glow.box((r.x0 + r.x1) / 2, H + 12, (r.z0 + r.z1) / 2, .35, .35, .35, new THREE.Color(9, .7, .4), '');
    col(r.x0, 0, r.z0, r.x1, H + 3, r.z1, 'tower'); rects.push([r.x0, r.z0, r.x1, r.z1, H]);
  }
  const tree = (x, z, s = 1, y = .15) => { trees.push([x, y, z, s * R.r(.88, 1.12), R()]); blobs.push([x, z, 2.2 * s, .75]); };
  function lamp(x, z, dx, dz) { // post with a curved-ish arm towards (dx,dz)
    const m = C('#23282a'); B.metal.cyl(x, .15, z, .14, .1, .9, m, 8); B.metal.cyl(x, 1.0, z, .065, .05, 4.6, m, 6); const ax = x + dx * 1.3, az = z + dz * 1.3; B.metal.bb(Math.min(x, ax) - .035, 5.5, Math.min(z, az) - .035, Math.max(x, ax) + .035, 5.57, Math.max(z, az) + .035, m, '');
    B.metal.cyl(ax, 5.36, az, .24, .1, .22, m, 10); B.glow.cyl(ax, 5.2, az, .13, .19, .17, new THREE.Color(15, 8.2, 3.2), 10); lampPos.push([ax, az]);
  }

  // ---- blocks -------------------------------------------------------------
  const road = C('#4a484c'), pave = C('#a59c92'), kerb = C('#c2bab0');
  B.asphalt.quad([-240, 0, 212], [240, 0, 212], [240, 0, -72], [-240, 0, -72], road, [-240, -212, 240, -212, 240, 72, -240, 72]);
  B.grass.quad([-420, -.25, 420], [420, -.25, 420], [420, -.25, -83.5], [-420, -.25, -83.5], C('#59603a'), [-420, -420, 420, -420, 420, 84, -420, 84]);
  for (let ci = 0; ci < AVE.length - 1; ci++) for (let ri = 0; ri < STR.length - 1; ri++) {
    const xa = AVE[ci], xb = AVE[ci + 1], za = STR[ri], zb = STR[ri + 1], r = { x0: xa + aHalf(xa), x1: xb - aHalf(xb), z0: za + S_HALF, z1: zb - S_HALF };
    const sx0 = xa + aRoad(xa), sx1 = xb - aRoad(xb), sz0 = za + S_ROAD, sz1 = zb - S_ROAD;
    B.paving.bb(sx0, 0, sz0, sx1, .15, sz1, pave); for (const q of [[sx0 - .02, sz0 - .02, sx1 + .02, sz0 + .22], [sx0 - .02, sz1 - .22, sx1 + .02, sz1 + .02], [sx0 - .02, sz0 + .22, sx0 + .22, sz1 - .22], [sx1 - .22, sz0 + .22, sx1 + .02, sz1 - .22]]) B.trim.bb(q[0], 0, q[1], q[2], .17, q[3], kerb);
    const plaza = ci === 2 && (ri === 1 || ri === 2), church = ci === 3 && ri === 0, outer = ci < 2 || ci > 5 || ri > 2;
    if (plaza) { for (let i = 0; i < 16; i++) { const x = R.r(r.x0 + 2, r.x1 - 2), z = ri === 1 ? R.r(r.z0 + 1, r.z1 - 14) : R.r(r.z0 + 14, r.z1 - 1); tree(x, z, R.r(.9, 1.2)); } B.grass.bb(r.x0, .1, ri === 1 ? r.z0 : r.z0 + 12, r.x1, .19, ri === 1 ? r.z1 - 12 : r.z1, C('#6a7340')); continue; }
    if (church) { buildChurch(r); continue; }
    const ew = 13, X = r.x1 - r.x0, Z = r.z1 - r.z0, lots = 3, lz = Z / lots, seaRow = ri === 0;
    const fl = () => outer ? R.i(2, 4) : seaRow ? R.i(2, 4) : R.i(3, 5);
    for (const side of [0, 1]) for (let k = 0; k < lots; k++) {
      const q = { x0: side ? r.x1 - ew : r.x0, x1: side ? r.x1 : r.x0 + ew, z0: r.z0 + k * lz, z1: r.z0 + (k + 1) * lz }, s = {}; s[side ? 'E' : 'W'] = 'front'; if (k === 0) s.N = 'front'; if (k === lots - 1) s.S = 'front';
      const far = Math.abs((q.x0 + q.x1) / 2) > 75;
      if (far && !outer && k === 1 && R.ch(.55) || (ci === 5 && ri === 3 && side === 0 && k === 1) || (ci === 1 && ri === 1 && side && k === 1)) tower({ x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1 }, R.i(8, 13), C(R.pick(['#b8a898', '#8f9aa2', '#c4b6a2']))); else building(q, s, { floors: fl() });
    }
    const mx0 = r.x0 + ew, mx1 = r.x1 - ew, dp = 12;
    building({ x0: mx0, x1: mx1, z0: r.z0, z1: r.z0 + dp }, { N: 'front', S: 'back' }, { floors: fl() }); building({ x0: mx0, x1: mx1, z0: r.z1 - dp, z1: r.z1 }, { S: 'front', N: 'back' }, { floors: fl() });
    B.grass.bb(mx0, .1, r.z0 + dp, mx1, .2, r.z1 - dp, C('#6a7340')); tree((mx0 + mx1) / 2 + R.r(-3, 3), (r.z0 + r.z1) / 2 + R.r(-3, 3), 1.1);
  }
  function buildChurch(r) {
    const st = C('#cdb79a'), st2 = C('#e2d2b8'), cx = -24, z0 = -49.6, z1 = -29.6; B.grass.bb(r.x0, .1, r.z0, r.x1, .19, r.z1, C('#6a7340')); B.paving.bb(cx - 3, .1, z1 + 3, cx + 3, .21, r.z1, pave);
    B.plaster.bb(cx - 6, 0, z0, cx + 6, 10, z1, st, 'DU'); const rc = C('#5b5f6e'), y = 10, h = 6;
    B.tile.quad([cx + 6.5, y - .4, z1], [cx + 6.5, y - .4, z0], [cx, y + h, z0], [cx, y + h, z1], rc);
    B.tile.quad([cx - 6.5, y - .4, z0], [cx - 6.5, y - .4, z1], [cx, y + h, z1], [cx, y + h, z0], rc);
    B.plaster.quad([cx - 6, y, z1], [cx + 6, y, z1], [cx, y + h, z1], [cx, y + h, z1], st); B.plaster.quad([cx + 6, y, z0], [cx - 6, y, z0], [cx, y + h, z0], [cx, y + h, z0], st);
    for (let i = 0; i < 5; i++) for (const s of ['E', 'W']) { const f = face({ x0: cx - 6, x1: cx + 6, z0, z1 }, s); const u = 2 + i * 4; f.glass(u, 5, 1.3, 5, .04, 2, 4, 1, .95); f.box(B.trim, u + 1.7, 0, u + 2.3, 8.5, 0, .7, st2); f.box(B.trim, u - .8, 7.5, u + .8, 7.8, 0, .2, st2); f.box(B.trim, u - .8, 2.2, u + .8, 2.5, 0, .25, st2); }
    const t = 3.1, tz = z1 + 2.6; B.plaster.bb(cx - t, 0, tz - t, cx + t, 24, tz + t, st, 'DU'); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.trim.box(cx + a * t, 0, tz + b * t, .9, 24.4, .9, st2);
    for (const yy of [9, 16, 23.6]) B.trim.box(cx, yy, tz, 2 * t + .8, .45, 2 * t + .8, st2, '');
    const tr = { x0: cx - t, x1: cx + t, z0: tz - t, z1: tz + t }; for (const s of 'SNEW') { const f = face(tr, s); f.glass(t, 20, 1.5, 4.4, .05, 2, 5, 1, .5); f.box(B.trim, t - 1, 22.2, t + 1, 22.5, 0, .25, st2); const g = new THREE.CylinderGeometry(1.35, 1.35, .16, 28).rotateX(Math.PI / 2); const p = f.at(t, 13.1, .08), m = new THREE.Matrix4().makeRotationY(f.ry).setPosition(...p); B.glow.geo(g, m, new THREE.Color(1.9, 1.25, .62)); const p2 = f.at(t, 13.1, .17), m2 = a => new THREE.Matrix4().makeRotationY(f.ry).multiply(new THREE.Matrix4().makeRotationZ(a)).setPosition(...p2); B.trim.geo(new THREE.BoxGeometry(.15, 1.15, .04).translate(0, .5, 0), m2(-.45), C('#1a1512')); B.trim.geo(new THREE.BoxGeometry(.2, .78, .04).translate(0, .34, 0), m2(1.0), C('#1a1512')); for (let i = 0; i < 12; i++) B.trim.geo(new THREE.BoxGeometry(i % 3 ? .07 : .12, i % 3 ? .16 : .26, .03).translate(0, 1.13, 0), m2(i * Math.PI / 6), C('#1a1512')); B.trim.geo(new THREE.TorusGeometry(1.4, .1, 6, 28), m2(0), st2); }
    f0(tr); function f0() { const g = new THREE.ConeGeometry(t * 1.36, 13, 8).rotateY(Math.PI / 8).toNonIndexed(); g.computeVertexNormals(); B.tile.geo(g, new THREE.Matrix4().makeTranslation(cx, 24.05 + 6.5, tz), rc); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const h2 = new THREE.ConeGeometry(.6, 3, 4).rotateY(Math.PI / 4).toNonIndexed(); h2.computeVertexNormals(); B.tile.geo(h2, new THREE.Matrix4().makeTranslation(cx + a * t, 25.9, tz + b * t), rc); } B.metal.box(cx, 37, tz, .12, 2.2, .12, C('#c9a04a')); B.metal.box(cx, 38.2, tz, 1.0, .12, .12, C('#c9a04a')); }
    const f = face(tr, 'S'); f.box(B.trim, t - 1.3, .15, t + 1.3, 4.2, 0, .3, st2); f.box(B.trim, t - .9, .15, t + .9, 3.6, .3, .34, C('#4a2d1c'));
    col(cx - 6, 0, z0, cx + 6, 16, z1, 'church'); col(cx - t, 0, tz - t, cx + t, 38, tz + t, 'church tower'); rects.push([cx - 6, z0, cx + 6, z1, 13], [cx - t, tz - t, cx + t, tz + t, 30]);
    for (const [x, z, s] of [[-43, -50, 1.2], [-44, -38, 1.1], [-42, -26, 1.2], [-14.5, -52, 1.1], [-14, -42, 1], [-13.5, -24, 1], [-34, -24, 1.1], [-35, -36, 1], [-34, -52, 1.1]]) tree(x, z, s);
  }
  { // city hall with dome, closing the view down the cross street
    const x0 = -152, x1 = -128, z0 = 24, z1 = 56, st = C('#e2d0b2'), st2 = C('#f0e4cd'), r = { x0, x1, z0, z1 }; B.paving.bb(-163.5, 0, 24, -116.5, .16, 56, pave); B.plaster.bb(x0, 0, z0, x1, 13, z1, st, 'D');
    for (const s of 'SNEW') { const f = face(r, s), n = Math.round(f.W / 3.2); for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { f.glass(f.W * (i + .5) / n, 4 + j * 5, 1.4, 2.8, .05, 2, 3, 0, R.ch(.75) ? 1 : .02); f.box(B.trim, f.W * (i + .5) / n - .9, 5.5 + j * 5, f.W * (i + .5) / n + .9, 5.75 + j * 5, 0, .3, st2); } f.box(B.trim, -.4, 12.2, f.W + .4, 13.2, 0, .7, st2, ''); f.box(B.trim, 0, 0, f.W, 1.6, 0, .4, st2); }
    const f = face(r, 'E'); for (let i = 0; i < 6; i++) { const p = f.at(8.5 + i * 3, 0, 2.6); B.trim.cyl(p[0], 1.2, p[2], .6, .5, 9.4, st2, 14); } f.box(B.trim, 6.8, 0, 25.2, 1.2, 0, 3.6, st2); f.box(B.trim, 6.8, 10.6, 25.2, 11.8, 0, 3.4, st2, '');
    { const a = f.at(6.6, 11.8, 3.5), b = f.at(25.4, 11.8, 3.5), m = f.at(16, 15.4, 3.5), a2 = f.at(6.6, 11.8, -2), b2 = f.at(25.4, 11.8, -2), m2 = f.at(16, 15.4, -2); B.trim.quad(a, b, m, m, st2); B.tile.quad(b, b2, m2, m, C('#5b6b66')); B.tile.quad(a2, a, m, m2, C('#5b6b66')); }
    const cx = -140, cz = 40; B.trim.cyl(cx, 13, cz, 6.6, 6.6, 1.4, st2, 32); B.plaster.cyl(cx, 14.4, cz, 5.6, 5.6, 5, st, 32); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; B.trim.cyl(cx + Math.cos(a) * 6.1, 14.4, cz + Math.sin(a) * 6.1, .32, .3, 4.8, st2, 8); } B.trim.cyl(cx, 19.2, cz, 6.7, 6.7, .7, st2, 32);
    B.metal.geo(new THREE.SphereGeometry(5.8, 36, 14, 0, 6.2832, 0, Math.PI / 2).scale(1, 1.15, 1), new THREE.Matrix4().makeTranslation(cx, 19.9, cz), C('#6f9a88')); B.trim.cyl(cx, 26.3, cz, 1.2, 1.1, 2.4, st2, 14); B.metal.geo(new THREE.SphereGeometry(1.25, 16, 8, 0, 6.2832, 0, Math.PI / 2), new THREE.Matrix4().makeTranslation(cx, 28.7, cz), C('#6f9a88')); B.metal.box(cx, 29.8, cz, .12, 6, .12, C('#c9a04a'));
    B.trim.quad([cx, 33.6, cz + .05], [cx + 2.6, 33.4, cz + .4], [cx + 2.6, 35, cz + .4], [cx, 35.3, cz + .05], C('#c23a30')); B.trim.quad([cx + 2.6, 33.4, cz + .38], [cx, 33.6, cz + .03], [cx, 35.3, cz + .03], [cx + 2.6, 35, cz + .38], C('#c23a30'));
    col(x0, 0, z0, x1, 20, z1, 'hall'); rects.push([x0, z0, x1, z1, 14]);
  }
  // ---- road paint ----------------------------------------------------------
  const wh = C('#d8d2c6'), ye = C('#d9a548'); const P = (x0, z0, x1, z1, c, y = .02) => B.paint.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c);
  for (const a of AVE) for (let i = 0; i < STR.length - 1; i++) { const z0 = STR[i] + 9.5, z1 = STR[i + 1] - 9.5; for (let z = z0; z < z1 - 1; z += 4.5) P(a - .07, z, a + .07, z + 2.4, ye); if (a === 0) for (const s of [-1, 1]) for (let z = z0; z < z1 - 5; z += 5.6) P(a + s * 3.05 - .05, z, a + s * 3.05 + .05, z + 5.6, wh.clone().multiplyScalar(.8)); }
  for (const s of STR) for (let i = 0; i < AVE.length - 1; i++) for (let x = AVE[i] + 11; x < AVE[i + 1] - 12; x += 4.5) P(x, s - .07, x + 2.4, s + .07, ye);
  for (const a of AVE) for (const s of STR) { const w = aRoad(a); for (let q = -w + .35; q < w - .3; q += 1.0) { P(a + q, s + 5.2, a + q + .5, s + 8.0, wh); P(a + q, s - 8.0, a + q + .5, s - 5.2, wh); } for (let q = -S_ROAD + .3; q < S_ROAD - .3; q += 1.0) { P(a + w + .6, s + q, a + w + 3.2, s + q + .5, wh); P(a - w - 3.2, s + q, a - w - .6, s + q + .5, wh); }
    P(a + .15, s + 8.6, a + w - .1, s + 9.0, wh); P(a - w + .1, s - 9.0, a - .15, s - 8.6, wh); }
  for (const [x, z] of [[1.6, 20], [-1.8, 5], [2, -30], [20, 38], [-1.6, -40]]) { B.paint.geo(new THREE.CircleGeometry(.42, 20).rotateX(-Math.PI / 2), new THREE.Matrix4().makeTranslation(x, .02, z), C('#2d2b2c')); }
  // ---- street furniture -----------------------------------------------------
  for (let i = 0; i < STR.length - 1; i++) for (const a of AVE) for (const s of [-1, 1]) {
    const e = aRoad(a), m = a === 0, z0 = STR[i] + 13, z1 = STR[i + 1] - 13, n = 4; if (Math.abs(a) > 170) continue;
    for (let k = 0; k <= n; k++) { const z = z0 + (z1 - z0) * k / n; if (k % 2 === 0) lamp(a + s * (e + .7), z, -s, 0); else if (m || Math.abs(a) < 120) tree(a + s * (e + (m ? 2.3 : 1.3)), z, m ? 1 : .8); }
    if (m) { for (const z of [z0 + 4, z1 - 3]) { const x = s * 7.6; B.trim.box(x, .55, z, .5, .07, 1.7, C('#7a4e2e'), ''); B.trim.box(x + s * .27, .75, z, .06, .5, 1.7, C('#7a4e2e'), ''); for (const q of [-.7, .7]) B.metal.box(x, .15, z + q, .45, .42, .06, C('#222')); } const z = z0 + 9; B.trim.cyl(s * 6.0, .15, z, .24, .24, .85, C('#2e4a3a'), 10); }
  }
  for (const st of STR) for (let i = 0; i < AVE.length - 1; i++) { const x0 = AVE[i] + 14, x1 = AVE[i + 1] - 14; if (Math.abs(AVE[i] + 28) > 120) continue; for (let k = 0; k < 3; k++) { const x = x0 + (x1 - x0) * k / 2; if (st === 40 && AVE[i] === -112) continue; lamp(x, st + (S_ROAD + .6) * (k % 2 ? 1 : -1), 0, k % 2 ? -1 : 1); if (k < 2 && st !== 40) tree(x + (x1 - x0) / 4, st + (k ? -1 : 1) * (S_ROAD + 1.3), .75); } }
  // traffic lights at the main junctions
  for (const [a, s] of [[0, 40], [0, -12], [56, 40], [-56, 40]]) for (const [dx, dz] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) { const x = a + dx * (aRoad(a) + .6), z = s + dz * (S_ROAD + .6); B.metal.cyl(x, .15, z, .08, .07, 3.6, C('#23282a'), 6); B.metal.box(x, 2.9, z, .34, 1.0, .34, C('#1b1d1e'), ''); for (const [ox, oz] of [[.18, 0], [-.18, 0], [0, .18], [0, -.18]]) { const bx = (b, g) => b.box(x + ox, g ? 3.05 : 3.62, z + oz, ox ? .02 : .2, .2, oz ? .02 : .2, g ? new THREE.Color(.5, 6, 2.4) : new THREE.Color(8, .7, .4), ''); const cross = !!ox; if (cross !== dx * dz > 0) continue; if (a === 0 && s === 40) { bx(B.sigA, cross); bx(B.sigB, !cross); } else bx(B.glow, a === 0 ? !cross : cross); } }
  // string lights across the avenue
  const bulbs = []; for (const z of [22, 11, 0]) { const y = 12.2, sag = 1.5, n = 44; let q = null; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, x = u * 10, yy = y - sag * (1 - u * u); if (q) { const g = new THREE.CylinderGeometry(.016, .016, Math.hypot(x - q[0], yy - q[1]), 4, 1), m = new THREE.Matrix4().makeRotationZ(Math.atan2(yy - q[1], x - q[0]) - Math.PI / 2).setPosition((x + q[0]) / 2, (yy + q[1]) / 2, z); B.metal.geo(g, m, C('#1c1a1a')); } q = [x, yy]; if (i % 2 && i < n) bulbs.push([x, yy - .12, z]); } col(-10, 10.5, z - .1, 10, 12.3, z + .1, 'string lights'); }
  { const g = new THREE.InstancedMesh(new THREE.SphereGeometry(.085, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 5, 2) }), bulbs.length), m = new THREE.Matrix4(); bulbs.forEach((b, i) => g.setMatrixAt(i, m.makeTranslation(...b))); g.frustumCulled = false; scene.add(g); }
  // ---- waterfront -------------------------------------------------------------
  B.paving.bb(-240, 0, QUAY, 240, .15, -68.5, C('#b5a792')); B.trim.bb(-240, -6, QUAY - .8, 240, .32, QUAY, C('#a39786')); for (let x = -236; x < 240; x += 4) { B.metal.box(x, .3, QUAY - .4, .08, 1, .08, C('#2a2d30')); } for (const y of [.75, 1.25]) B.metal.bb(-240, y, QUAY - .44, 240, y + .05, QUAY - .36, C('#2a2d30'), '');
  for (let x = -114; x <= 114; x += 9.5) { if (Math.abs(x) < 5) continue; tree(x, -74, .8); if (Math.round((x + 114) / 9.5) % 2) lamp(x + 4.7, -80, 0, 1); }
  const wood = C('#8a6446'); for (const [px, L] of [[13, 46], [-38, 38], [62, 40]]) { B.trim.bb(px - 1.8, -.35, QUAY - L, px + 1.8, 0, QUAY - .8, wood, ''); for (let z = 3; z < L; z += 5) for (const s of [-1.7, 1.7]) B.trim.cyl(px + s, -4, QUAY - z, .17, .17, 4.7, C('#5d4433'), 7); lamp(px, QUAY - L + 1.5, 0, 1); lamp(px, QUAY - L / 2, 0, 1); }
  const boat = (x, z, ry, s, sail) => { const m = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(s, s, s)).setPosition(x, -1.6, z), hull = new THREE.Shape(); hull.moveTo(-1, -3); hull.lineTo(1, -3); hull.quadraticCurveTo(1.35, 1, 0, 4); hull.quadraticCurveTo(-1.35, 1, -1, -3); const g = new THREE.ExtrudeGeometry(hull, { depth: 1.1, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -.25, 0); B.trim.geo(g, m, C(R.pick(['#f2ece0', '#e9e2d4', '#2c4a66', '#a43c30']))); B.trim.geo(new THREE.BoxGeometry(1.2, .6, 2.2).translate(0, 1.1, .4), m, C('#ded2bc')); B.metal.geo(new THREE.CylinderGeometry(.05, .06, 8.5, 6).translate(0, 5, -.6), m, C('#c8b8a0')); if (sail) { for (const [p, c] of [[[[0, 1.6, .55], [0, 1.6, 3.0], [0, 9, .55]], '#fff3de'], [[[0, 1.4, -.8], [0, 1.4, -3.4], [0, 8, -.8]], '#f7e6cc']]) { const q = p.map(v => new THREE.Vector3(...v).applyMatrix4(m).toArray()); B.trim.quad(q[0], q[1], q[2], q[2], C(c)); B.trim.quad(q[1], q[0], q[2], q[2], C(c)); } } };
  for (let i = 0; i < 9; i++) { boat(13 + (i % 2 ? 5 : -5), QUAY - 8 - i * 4.4, R.r(-.15, .15) + (i % 2 ? 1.57 : -1.57), .8, false); if (i < 7) boat(-38 + (i % 2 ? 5 : -5), QUAY - 8 - i * 4.4, (i % 2 ? 1.57 : -1.57), .8, false); }
  for (const [x, z, a, s] of [[40, -210, .7, 1.7], [-75, -260, 2.2, 1.8], [90, -330, 1.2, 2], [-22, -390, .9, 2], [150, -240, 2, 1.8]]) boat(x, z, a, s, true);
  { const x = 74, z = -235; B.brick.cyl(x, -5, z, 13, 9, 5.5, C('#6b6058'), 11); B.plaster.cyl(x, .4, z, 3.2, 2.1, 19, C('#f2e9da'), 24); for (const y of [4.5, 11]) B.trim.cyl(x, y, z, 2.98 - (y - .4) * .055, 2.80 - (y - .4) * .055, 3, C('#b83a2c'), 24); B.metal.cyl(x, 19.4, z, 2.8, 2.8, .4, C('#33363a'), 20); B.glow.cyl(x, 19.8, z, 1.2, 1.2, 2, new THREE.Color(9, 6, 3), 14); B.metal.cyl(x, 21.8, z, 1.8, .1, 1.7, C('#8d3a2c'), 16); }

  // ---- outskirts + hills ------------------------------------------------------
  const nz = rng(9), G = Array.from({ length: 4096 }, () => nz()), n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, s = t => t * t * (3 - 2 * t), h = (a, b) => G[((a & 63) + (b & 63) * 64)]; const u = s(f), v = s(g); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
  const land = (x, z) => { const bay = z < -84 ? Math.abs(x) - (330 + 60 * Math.sin(z * .006 + (x > 0 ? 0 : 2)) + (-84 - z) * .16) : 99; const out = Math.max(Math.abs(x) - 250, z - 225, 0), o2 = z < -84 ? bay : out; let h = n2(x * .006 + 9, z * .006) * 60 + n2(x * .016, z * .016 + 4) * 22 + n2(x * .05, z * .05) * 5; const k = clamp(o2 / 260), far = clamp(1 - (Math.max(0, -z - 500)) / 700); h = -2.5 + clamp(o2 / 14) * 2.6 + h * k * k * (3 - 2 * k) * 1.25 * far; if (z < -84) h = Math.min(h, bay * .5 - 3); return h; };
  { const n = 220, S = 1500, p = [], c = [], id = [], a = C('#4f5a32'), b = C('#6f6a3e'), k = C('#38472e'); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const w = t => Math.sign(t) * Math.pow(Math.abs(t), 1.35), x = w(i / n * 2 - 1) * S, z = w(j / n * 2 - 1) * S; p.push(x, land(x, z), z); const q = a.clone().lerp(b, n2(x * .02, z * .02)).lerp(k, clamp(n2(x * .05 + 7, z * .05) * 1.8 - .7)); c.push(q.r, q.g, q.b); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i; id.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals(); const m = new THREE.Mesh(g, std({ roughness: 1 })); scene.add(m); }
  for (let i = 0; i < 800; i++) { const a = R() * 6.283, d = 235 + Math.pow(R(), 1.6) * 420, x = Math.cos(a) * d * 1.05, z = Math.sin(a) * d; if (Math.abs(x) < 246 && z > -90 && z < 220) continue; const y = land(x, z); if (y < -.2 || y > 60) continue; const w = R.r(7, 12), dd = R.r(7, 11), h = R.r(3.2, 5.6), r = { x0: x - w / 2, x1: x + w / 2, z0: z - dd / 2, z1: z + dd / 2 }; B.plaster.bb(r.x0, y - 4, r.z0, r.x1, y + h, r.z1, C(R.pick(WALLS.plaster))); const rc = C(R.pick(['#b8623e', '#a8553a', '#8d4a36', '#6a625e'])), yy = y + h, t = yy + 3; B.tile.quad([r.x0 - .4, yy, r.z1 + .4], [r.x1 + .4, yy, r.z1 + .4], [r.x1 + .4, t, z], [r.x0 - .4, t, z], rc); B.tile.quad([r.x1 + .4, yy, r.z0 - .4], [r.x0 - .4, yy, r.z0 - .4], [r.x0 - .4, t, z], [r.x1 + .4, t, z], rc); B.plaster.quad([r.x1, yy, r.z1], [r.x1, yy, r.z0], [r.x1, t, z], [r.x1, t, z], C('#e2d2ba')); B.plaster.quad([r.x0, yy, r.z0], [r.x0, yy, r.z1], [r.x0, t, z], [r.x0, t, z], C('#e2d2ba')); for (const s of 'SNEW') { const f = face(r, s); for (let k = 0; k < 2; k++) if (R.ch(.8)) f.glass(f.W * (k + .5) / 2, y + h - 1.7, 1.5, 1.6, .05, 2, 1, 0, R.ch(.5) ? 1.3 : .02); } }
  for (let i = 0; i < 1900; i++) { const a = R() * 6.283, d = 232 + Math.pow(R(), 1.3) * 330, x = Math.cos(a) * d * 1.05, z = Math.sin(a) * d; if (Math.abs(x) < 240 && z > -95 && z < 215) continue; const y = land(x, z); if (y < .2) continue; trees.push([x, y - .3, z, R.r(1.1, 2.0), R()]); }

  // ---- upload ----------------------------------------------------------------
  for (const k in B) { if (!B[k].p.length) continue; const m = B[k].mesh(!['paint', 'glow', 'sigA', 'sigB', 'asphalt', 'grass', 'sign'].includes(k), k !== 'glow'); m.name = k; m.frustumCulled = false; scene.add(m); }
  { // glass
    const g = new THREE.PlaneGeometry(1, 1), n = glass.length, D = new Float32Array(n * 4), E = new Float32Array(n * 4), im = new THREE.InstancedMesh(g, glassMaterial(), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    glass.forEach((w, i) => { m.compose(new THREE.Vector3(...w.p), q.setFromAxisAngle(Y, w.ry), new THREE.Vector3(w.w, w.h, 1)); im.setMatrixAt(i, m); D.set([w.w, w.h, w.seed, w.lit], i * 4); E.set([w.nx, w.ny, w.fc, w.shop], i * 4); });
    g.setAttribute('aD', new THREE.InstancedBufferAttribute(D, 4)); g.setAttribute('aE', new THREE.InstancedBufferAttribute(E, 4)); im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  }
  { const hi = trees.filter(t => near(t[0], t[2], t[0], t[2]) < 42), lo = trees.filter(t => !hi.includes(t)), mid = lo.filter(t => Math.abs(t[0]) < 240 && t[2] < 220), far = lo.filter(t => !mid.includes(t)); buildTrees(scene, hi, 4600, .60); buildTrees(scene, mid, 1000, 1.2); buildTrees(scene, far, 300, 2.1); }
  for (const [x, y, z, s] of trees) if (Math.abs(x) < 40 && Math.abs(z) < 90) col(x - 1.9 * s, y, z - 1.9 * s, x + 1.9 * s, y + 6.6 * s, z + 1.9 * s, 'tree');
  cityMapTexture(rects, lampPos, shopGlow, blobs);
  return { colliders, lampPos, stats: { windows: glass.length, trees: trees.length, buildings: rects.length } };
}

function buildTrees(scene, trees, LEAVES, LS) {
  const V = 4, bark = patch(new THREE.MeshStandardMaterial({ color: '#4b3a2e', roughness: 1 })), leaf = patch(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .85, side: THREE.DoubleSide, vertexColors: true }), { trans: 1.1, transTint: '1.25,1.05,0.5' });
  const PAL = ['#5f7a34', '#73863a', '#8f8a38', '#b8862f', '#b5652c'];
  for (let v = 0; v < V; v++) {
    const r = rng(100 + v), tr = new Batch(bark), p = [], n = [], c = [], a = new THREE.Vector3(), clumps = [];
    tr.cyl(0, 0, 0, .17, .11, 2.6, C('#fff'), 7); for (let i = 0; i < 6; i++) { const an = i * 1.05 + r(), l = r.r(1.3, 2.1), el = r.r(.7, 1.1); const m = new THREE.Matrix4().makeRotationY(an).multiply(new THREE.Matrix4().makeRotationZ(-(Math.PI / 2 - el))).setPosition(0, 2.2 + i * .12, 0); tr.geo(new THREE.CylinderGeometry(.03, .07, l, 5).translate(0, l / 2, 0), m, C('#fff')); }
    clumps.push([0, 4.6, 0, 1.45]); for (let i = 0; i < 11; i++) { const an = i / 11 * 6.283 * 2 + r() * .5, R = r.r(.75, 1.3), y = r.r(3.0, 5.4); clumps.push([Math.cos(an) * R, y, Math.sin(an) * R, r.r(.6, .95)]); }
    for (let i = 0; i < LEAVES; i++) { const q = clumps[Math.floor(r() * clumps.length)], th = r() * 6.283, cz = r() * 2 - 1, s = Math.sqrt(1 - cz * cz), rad = q[3] * Math.pow(r(), .28), d = new THREE.Vector3(s * Math.cos(th), cz, s * Math.sin(th)), o = new THREE.Vector3(q[0], q[1], q[2]).addScaledVector(d, rad);
      const nn = d.clone().multiplyScalar(.7).add(o.clone().sub(new THREE.Vector3(0, 4.2, 0)).multiplyScalar(.35)).normalize(), t1 = new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize(), t2 = new THREE.Vector3().crossVectors(t1, new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize()).normalize(), z = r.r(.11, .2) * LS, depth = .55 + .45 * clamp(rad / q[3]) * (.75 + .25 * d.y), k = depth * r.r(.8, 1.15);
      const P = [o.clone().addScaledVector(t1, -z * 1.3), o.clone().addScaledVector(t2, z * .75), o.clone().addScaledVector(t1, z * 1.3), o.clone().addScaledVector(t2, -z * .75)]; for (const i of [0, 1, 2, 0, 2, 3]) { p.push(P[i].x, P[i].y, P[i].z); n.push(nn.x, nn.y, nn.z); c.push(k, k, k); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const mine = trees.filter((_, i) => i % V === v), L = new THREE.InstancedMesh(g, leaf, mine.length), K = new THREE.InstancedMesh(tr.geometry(), bark, mine.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    mine.forEach((t, i) => { m.compose(new THREE.Vector3(t[0], t[1], t[2]), q.setFromAxisAngle(Y, t[4] * 6.283), new THREE.Vector3(t[3], t[3], t[3])); L.setMatrixAt(i, m); K.setMatrixAt(i, m); const f = (t[4] * 7919) % 1; L.setColorAt(i, C(PAL[f < .3 ? 0 : f < .55 ? 1 : f < .72 ? 2 : f < .88 ? 3 : 4])); });
    for (const o of [L, K]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); }
  }
}
function cityMapTexture(rects, lamps, shops, blobs) {
  const N = 2048, k = N / MAP, X = x => (x + MAP / 2) * k, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return [c, c.getContext('2d')]; };
  const [h, hx] = mk(); hx.fillStyle = '#000'; hx.fillRect(0, 0, N, N); for (const [a, b, c, d, y] of rects) { hx.fillStyle = `rgb(${Math.min(255, y / 40 * 255) | 0},0,0)`; hx.fillRect(X(a), X(b), (c - a) * k, (d - b) * k); }
  const [o, x] = mk(); x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .5; x.filter = `blur(${3 * k}px)`; x.drawImage(h, 0, 0); x.filter = `blur(${8 * k}px)`; x.drawImage(h, 0, 0); x.filter = 'none'; x.globalAlpha = 1;
  const rad = (px, pz, r, f) => { const g = x.createRadialGradient(X(px), X(pz), 0, X(px), X(pz), r * k); for (let i = 0; i <= 8; i++) { const t = i / 8, [G, Bl] = f(t); g.addColorStop(t, `rgb(0,${G * 255 | 0},${Bl * 255 | 0})`); } x.fillStyle = g; x.fillRect(X(px) - r * k, X(pz) - r * k, 2 * r * k, 2 * r * k); };
  for (const [a, b] of lamps) rad(a, b, 9, t => [.62 * Math.pow(1 - t, 2.2), 0]); for (const [a, b] of shops) rad(a, b, 5, t => [.30 * Math.pow(1 - t, 1.6), 0]); for (const [a, b, r, s] of blobs) rad(a, b, r, t => [0, s * Math.pow(1 - t, 1.4)]);
  const t = new THREE.CanvasTexture(o); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; cityU.cityMap.value = t;
}
