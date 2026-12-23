import * as THREE from 'three';
import { faces, windowRect, lamps, FACE_N, FLOOR_ALBEDO, probe } from './lighting.js';
import { floorMaps, plasterNormal } from './textures.js';
import { probeLit } from './shared-shaders.js';
import { buildFigure } from './figure.js';
import { FAN_DIAMETER, FAN_HUB_Y } from './wind.js';

const BICUBIC = /* glsl */`
vec3 softLight(sampler2D t, vec2 uv) { // cubic B-spline lookup: hides the coarse patches
  vec2 S = vec2(textureSize(t, 0)), p = uv * S - .5, f = fract(p), i = p - f;
  vec2 w0 = (1.-f)*(1.-f)*(1.-f)/6., w1 = (4.-6.*f*f+3.*f*f*f)/6., w3 = f*f*f/6., w2 = 1.-w0-w1-w3;
  vec2 g0 = w0+w1, g1 = w2+w3, a = (i-.5+w1/g0)/S, b = (i+1.5+w3/g1)/S;
  return (texture2D(t,a).rgb*g0.x + texture2D(t,vec2(b.x,a.y)).rgb*g1.x)*g0.y + (texture2D(t,vec2(a.x,b.y)).rgb*g0.x + texture2D(t,b).rgb*g1.x)*g1.y;
}`;

const V = (a) => new THREE.Vector3(...a);
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const rod = (r, a, b, mat, seg = 14) => { const p = V(a), q = V(b), l = p.distanceTo(q), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, seg), mat); m.position.copy(p).lerp(q, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize()); m.castShadow = m.receiveShadow = true; return m; };

export class Room {
  constructor(scene) {
    this.scene = scene; this.shell = new THREE.Group(); scene.add(this.shell);
    this.props = new THREE.Group(); scene.add(this.props);
    this.maps = floorMaps(); this.plaster = plasterNormal();
    this.lm = {}; this.sol = null;
    this.sun = new THREE.DirectionalLight(0xffffff, 1); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.02; this.sun.shadow.radius = 2.2;
    this.spots = [0, 1].map(() => { const s = new THREE.SpotLight(0xffffff, 1, 0, .6, .7, 2); s.castShadow = true; s.shadow.mapSize.set(1536, 1536); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.02; s.shadow.radius = 4.5; s.shadow.camera.near = .15; s.shadow.camera.far = 16; scene.add(s, s.target); return s; });
    scene.add(this.sun, this.sun.target);
    this.floorU = { tRefl: { value: null }, uReflVP: { value: new THREE.Matrix4() }, uReflOn: { value: 1 } };
    this.steel = probeLit({ color: 0x1b1d1f, roughness: .42, metalness: .55 });
    this.white = probeLit({ color: 0xc9c9c6, roughness: .8 });
    this.lampGlow = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.buildProps();
  }

  wallMaterial(name, face, color) {
    const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(...color), roughness: name === 'floor' ? .55 : .95, metalness: 0 });
    const n = FACE_N, data = new Uint16Array(n * n * 4).fill(THREE.DataUtils.toHalfFloat(1));
    const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.channel = 1; t.needsUpdate = true;
    this.lm[name] = t; m.lightMap = t;
    if (name === 'floor') { m.map = this.maps.map; m.roughnessMap = this.maps.rough; m.color.setRGB(...FLOOR_ALBEDO.map((c) => c / .66)); }
    else { m.normalMap = this.plaster; m.normalScale.set(.1, .1); }
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <lightmap_pars_fragment>', '#include <lightmap_pars_fragment>\n' + BICUBIC)
        .replace('#include <lights_fragment_maps>', 'irradiance += softLight( lightMap, vLightMapUv );');
      if (name !== 'floor') return;
      Object.assign(s.uniforms, this.floorU);
      s.vertexShader = s.vertexShader.replace('void main() {', 'uniform mat4 uReflVP; varying vec4 vRefl; varying vec3 vW;\nvoid main() {')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wp0 = modelMatrix * vec4( transformed, 1.0 ); vRefl = uReflVP * wp0; vW = wp0.xyz;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D tRefl; uniform float uReflOn; varying vec4 vRefl; varying vec3 vW;\nvoid main() {')
        .replace('#include <opaque_fragment>', /* glsl */`
        { // cut lines in the slab every 3 m
          vec2 j = abs( fract( vW.xz / 3. + .5 ) - .5 ) * 3.; vec2 aw = fwidth( vW.xz );
          vec2 l = 1. - smoothstep( vec2( .003 ), vec2( .003 ) + aw * 1.2, j ); l *= min( vec2( 1. ), .006 / aw );
          outgoingLight *= 1. - .45 * max( l.x, l.y );
        }
        if ( uReflOn > .5 ) {
          vec2 ruv = vRefl.xy / vRefl.w * .5 + .5; float r = texture2D( roughnessMap, vRoughnessMapUv ).g;
          float ang = 6.283 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ), rad = .007 + .011 * r;
          vec3 c = vec3( 0. );
          for ( int i = 0; i < 6; i ++ ) { float k = sqrt( ( float( i ) + .5 ) / 6. ), t = ang + float( i ) * 2.39996; c += textureLod( tRefl, ruv + vec2( cos( t ), 1.7 * sin( t ) ) * k * rad, 2. + r ).rgb; }
          float cosv = saturate( dot( normalize( cameraPosition - vW ), vec3( 0., 1., 0. ) ) );
          float F = .035 + .55 * pow( 1. - cosv, 4. );
          outgoingLight = outgoingLight * ( 1. - F * .8 ) + c / 6. * F * ( 1.15 - .5 * r );
        }
        #include <opaque_fragment>`);
    };
    return m;
  }

  // Walls, window, ceiling track. Called when the room size changes.
  build(room, wallColor) {
    this.room = room;
    this.shell.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); this.shell.clear();
    this.mats ||= {};
    const win = windowRect(room), W = room.w, D = room.d, H = room.h;
    for (const f of faces(room)) {
      const m = this.mats[f.name] ||= this.wallMaterial(f.name, f, f.name === 'ceiling' ? [.78, .78, .77] : wallColor);
      if (f.name !== 'ceiling' && f.name !== 'floor') m.color.setRGB(...wallColor);
      // split the window wall around its opening
      let rects = [[0, 0, 1, 1]];
      if (f.name === 'left') { const a = (D / 2 - win.z1) / D, b = (D / 2 - win.z0) / D, c = win.y0 / H, d = win.y1 / H; rects = [[0, 0, 1, c], [0, d, 1, 1], [0, c, a, d], [b, c, 1, d]]; }
      const pos = [], uv = [], uv1 = [], nor = [], idx = [], tile = f.name === 'floor' ? 4 : 2.2;
      for (const [a, b, c, d] of rects) {
        const o = pos.length / 3;
        for (const [u, v] of [[a, b], [c, b], [c, d], [a, d]]) { for (let k = 0; k < 3; k++) { pos.push(f.o[k] + f.U[k] * u + f.V[k] * v); nor.push(f.n[k]); } uv.push(u * f.lu / tile, v * f.lv / tile); uv1.push(u, v); }
        idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2)); g.setIndex(idx);
      const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; 
      if (f.name === 'floor') this.floor = mesh;
      this.shell.add(mesh);
    }
    // Outer shell that only blocks the sun: wider than the room so no light slips in at the corners.
    const block = this.block ||= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
    const wall0 = (w, h, d, a, b, c) => { const m = box(w, h, d, block, a, b, c); m.receiveShadow = false; this.shell.add(m); }, T = .2, lx = -W / 2 - T / 2;
    wall0(W + 4, T, D + 4, 0, H + T / 2, 0); wall0(W + 4, H + 1, T, 0, H / 2, D / 2 + T / 2); wall0(W + 4, H + 1, T, 0, H / 2, -D / 2 - T / 2);
    wall0(T, win.y0 + 1, D + 4, lx, win.y0 / 2 - .5, 0); wall0(T, H - win.y1 + 1, D + 4, lx, (H + win.y1 + 1) / 2, 0);
    wall0(T, H + 1, win.z0 + D / 2 + 2, lx, H / 2, (win.z0 - D / 2 - 2) / 2); wall0(T, H + 1, D / 2 + 2 - win.z1, lx, H / 2, (win.z1 + D / 2 + 2) / 2);
    // Window: reveal, frame, bars and the sky behind
    const x = -W / 2, zc = (win.z0 + win.z1) / 2, yc = (win.y0 + win.y1) / 2, zl = win.z1 - win.z0, yl = win.y1 - win.y0, dep = .22;
    const rev = this.white, fr = this.steel;
    this.shell.add(box(dep, .04, zl, rev, x - dep / 2, win.y0 - .02, zc), box(dep, .04, zl, rev, x - dep / 2, win.y1 + .02, zc), box(dep, yl + .08, .04, rev, x - dep / 2, yc, win.z0 - .02), box(dep, yl + .08, .04, rev, x - dep / 2, yc, win.z1 + .02));
    const fx = x - dep + .05, bars = Math.max(2, Math.round(zl / 1.25));
    for (let i = 0; i <= bars; i++) this.shell.add(box(.05, yl, .045, fr, fx, yc, win.z0 + .02 + (zl - .04) * i / bars));
    for (const y of [win.y0 + .02, win.y0 + yl * .68, win.y1 - .02]) this.shell.add(box(.05, .045, zl, fr, fx, y, zc));
    this.skyMat ||= new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Vector3(1, 1, 1) } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'varying vec2 v; uniform vec3 c; void main(){ float h = smoothstep(.0,.55,v.y); gl_FragColor = vec4(c * mix(vec3(.62,.63,.60), vec3(1.), h), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(zl + .3, yl + .3), this.skyMat); sky.rotation.y = Math.PI / 2; sky.position.set(x - dep - .02, yc, zc); this.shell.add(sky);
    // skirting shadow gap
    const gap = this.gap ||= new THREE.MeshBasicMaterial({ color: 0x55565a });
    for (const [w, h, px, pz, ry] of [[W, .014, 0, -D / 2 + .002, 0], [D, .014, W / 2 - .002, 0, -Math.PI / 2], [D, .014, -W / 2 + .002, 0, Math.PI / 2], [W, .014, 0, D / 2 - .002, Math.PI]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gap); p.position.set(px, h / 2, pz); p.rotation.y = ry; this.shell.add(p); }
    // sun shadow covers the whole room
    const c = this.sun.shadow.camera, R = Math.hypot(W, D, H) / 2 + .4; c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = .5; c.far = 2 * R + 6; c.updateProjectionMatrix();
    this.bench.position.set(Math.min(W / 2 - 1.1, 2.9), 0, D / 2 - 1.0);
    this.ghost(this.bench);
  }

  setLamps(mode, sheet) {
    const L = this.L = lamps(mode, this.room, sheet), H = this.room.h;
    this.sun.visible = !!L.sun;
    if (L.sun) { const R = Math.hypot(this.room.w, this.room.d, H) / 2 + 3; this.sun.target.position.set(0, H / 2, 0); this.sun.position.copy(V(L.sun.to)).multiplyScalar(R).add(this.sun.target.position); this.sun.color.setRGB(...L.sun.color.map((c) => c / L.sun.color[0])); this.sun.intensity = L.sun.color[0]; }
    this.lampMesh?.traverse((o) => o.geometry?.dispose()); if (this.lampMesh) this.scene.remove(this.lampMesh);
    this.lampMesh = new THREE.Group(); this.scene.add(this.lampMesh);
    this.spots.forEach((s, i) => {
      const l = L.spots[i]; s.visible = !!l; if (!l) return;
      s.position.set(...l.pos); s.target.position.set(...l.at); s.angle = l.angle; s.penumbra = l.penumbra;
      s.color.setRGB(...l.color.map((c) => c / l.color[0])); s.intensity = l.color[0];
      const aim = V(l.at).sub(V(l.pos)).normalize(), p = V(l.pos), a = p.clone().addScaledVector(aim, -.2), b = p.clone().addScaledVector(aim, -.03);
      const can = rod(.045, a.toArray(), b.toArray(), this.steel, 24); can.castShadow = false; this.lampMesh.add(can);
      const g = new THREE.Mesh(new THREE.CircleGeometry(.038, 24), this.lampGlow); g.position.copy(b).addScaledVector(aim, .001); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), aim); this.lampMesh.add(g);
      const stem = rod(.01, a.toArray(), [a.x, H, a.z], this.steel); stem.castShadow = false; this.lampMesh.add(stem);
    });
    if (L.spots.length) { const t = box(Math.abs(L.spots[1].pos[0] - L.spots[0].pos[0]) + 1.2, .035, .035, this.steel, 0, H - .018, L.spots[0].pos[2]); t.castShadow = false; this.lampMesh.add(t); this.lampGlow.color.setRGB(9, 8.2, 7); }
    this.gap.color.setScalar(L.dark ? .012 : .09);
    this.skyMat.uniforms.c.value.set(...L.sky).multiplyScalar(L.sun ? 1.05 : 1);
  }

  // New bounce solution: fill lightmaps and re-light the props.
  applyLight(sol) {
    this.sol = sol; const n = FACE_N;
    faces(this.room).forEach((f, fi) => {
      const t = this.lm[f.name], d = t.image.data;
      for (let i = 0; i < n * n; i++) for (let c = 0; c < 3; c++) d[i * 4 + c] = THREE.DataUtils.toHalfFloat(sol.E[(fi * n * n + i) * 3 + c]);
      t.needsUpdate = true;
    });
    const D = this.room.d / 2;
    this.light(this.steel, 0, this.room.h - .6, 0); this.light(this.white, -this.room.w / 2 + .3, this.room.h / 2, 0);
    for (const p of [this.person, this.bench, this.fan]) this.lightProp(p);
  }
  light(mat, x, y, z) { if (!this.sol) return; const o = probe(this.sol, x, y, z, true, new Float32Array(18)); mat.userData.cube.value.forEach((v, i) => v.set(o[i * 3], o[i * 3 + 1], o[i * 3 + 2])); }
  lightProp(p) { for (const m of p.userData.mats) this.light(m, p.position.x, p.userData.probeY, p.position.z); }

  buildProps() {
    const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.85)'); r.addColorStop(.35, 'rgba(0,0,0,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
    const blob = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: .75, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.position.y = .002; m.renderOrder = -1; return m; };
    // person
    const pm = probeLit({ vertexColors: true, roughness: .85 }), person = this.person = new THREE.Group(), body = new THREE.Mesh(buildFigure(), pm);
    body.castShadow = body.receiveShadow = true; person.add(body, blob(.75, .75)); person.userData = { mats: [pm], probeY: 1.1, drag: 'person' }; person.position.set(2.3, 0, .1); person.rotation.y = Math.PI + .45;
    // bench
    const oak = probeLit({ color: 0x9a6f45, roughness: .6 }), leg = probeLit({ color: 0x1b1d1f, roughness: .5 }), bench = this.bench = new THREE.Group();
    bench.add(box(1.5, .06, .38, oak, 0, .43, 0), box(.03, .4, .32, leg, -.6, .2, 0), box(.03, .4, .32, leg, .6, .2, 0), blob(2, .8)); bench.userData = { mats: [oak, leg], probeY: .5 };
    // pedestal fan
    const fm = probeLit({ color: 0xb9bcbc, roughness: .4, metalness: .1 }), dk = probeLit({ color: 0x24282b, roughness: .5 }), fan = this.fan = new THREE.Group(), R = FAN_DIAMETER / 2;
    fan.add(new THREE.Mesh(new THREE.CylinderGeometry(.2, .215, .03, 40), dk)); fan.children[0].position.y = .015; fan.children[0].castShadow = true;
    fan.add(rod(.014, [0, .03, 0], [0, FAN_HUB_Y - .12, 0], fm), blob(.9, .9));
    const headG = this.fanHead = new THREE.Group(); headG.position.y = FAN_HUB_Y; headG.rotation.order = 'YXZ'; fan.add(headG);
    headG.add(rod(.06, [0, 0, -.2], [0, 0, -.04], dk, 24), rod(.02, [0, -.14, -.12], [0, -.02, -.12], dk));
    for (const [r, z] of [[R, .02], [R * .97, .07], [R * .97, -.03], [R * .66, .085], [R * .33, .095]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, r === R ? .008 : .0028, 6, 48), fm); t.position.z = z; t.castShadow = true; headG.add(t); }
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (const z of [1, -1]) { const w = rod(.0016, [c * .045, s * .045, .02 + z * .078], [c * R * .985, s * R * .985, .02 + z * .035], fm, 5); w.castShadow = false; headG.add(w); } }
    const blades = this.blades = new THREE.Group(); blades.position.z = .02; headG.add(blades); blades.add(rod(.045, [0, 0, -.02], [0, 0, .03], dk, 24));
    for (let i = 0; i < 4; i++) { const sh = new THREE.Shape(); sh.moveTo(.03, -.02); sh.bezierCurveTo(.09, -.1, .2, -.11, R * .86, -.055); sh.bezierCurveTo(R * .9, .01, R * .82, .05, R * .7, .055); sh.bezierCurveTo(.12, .06, .07, .04, .03, .02); const g = new THREE.ShapeGeometry(sh, 10), b = new THREE.Mesh(g, dk); dk.side = THREE.DoubleSide; b.rotation.order = 'ZXY'; b.rotation.z = i * Math.PI / 2; b.rotation.x = .42; b.castShadow = true; blades.add(b); }
    fan.userData = { mats: [fm, dk], probeY: 1.2, drag: 'fan' }; fan.visible = false;
    this.props.add(person, bench, fan);
    this.rig = new THREE.Group(); this.scene.add(this.rig);
  }

  // Keep props inside the room
  ghost(o, m = .35) { const { w, d } = this.room; o.position.x = Math.max(-w / 2 + m, Math.min(w / 2 - m, o.position.x)); o.position.z = Math.max(-d / 2 + m, Math.min(d / 2 - m, o.position.z)); }

  // Rail / clips / cables holding the sheet. s: {mode, span, height, topY, railZ, clips:[[x,z]...], ties}
  buildRig(s) {
    this.rig.traverse((o) => o.geometry?.dispose()); this.rig.clear();
    const H = this.room.h, m = this.steel, g = this.rig, half = s.span / 2;
    if (s.mode === 'canopy') {
      for (const [x, z] of s.clips) { g.add(rod(.0028, [x, .03, z], [x, H - s.topY, z], m, 6), box(.05, .035, .05, m, x, .012, z)); }
    } else {
      const y = s.mode === 'rail' ? .012 : .075, L = half + (s.mode === 'rail' ? .06 : .1);
      g.add(rod(.0165, [-L, y, 0], [L, y, 0], m, 20));
      for (const e of [-1, 1]) g.add(rod(.024, [e * L, y, 0], [e * (L + .02), y, 0], m, 20));
      const k = Math.max(2, Math.ceil(2 * L / 2.4) + 1);
      for (let i = 0; i < k; i++) { const x = -L + .12 + (2 * L - .24) * i / (k - 1); if (H - s.topY > .1) g.add(rod(.003, [x, y, 0], [x, H - s.topY, 0], m, 6), rod(.022, [x - .012, y, 0], [x + .012, y, 0], m, 16)); }
      if (s.mode === 'hooks') for (const [x] of s.clips) { const t = new THREE.Mesh(new THREE.TorusGeometry(.024, .0035, 8, 24), m); t.position.set(x, y - .008, 0); t.rotation.y = Math.PI / 2; t.castShadow = true; g.add(t, box(.052, .04, .014, m, x, .012, 0)); }
    }
    g.position.set(0, this.rigAt ? this.rigAt[0] : s.topY, this.rigAt ? this.rigAt[1] : s.railZ);
    this.rigGoal = [s.topY, s.railZ]; this.rigAt ||= [s.topY, s.railZ];
  }
  // The rig travels at the same speed as the fixings in the solver (1.6 m/s).
  moveRig(dt) {
    if (!this.rigGoal) return; const a = this.rigAt, g = this.rigGoal, dy = g[0] - a[0], dz = g[1] - a[1], l = Math.hypot(dy, dz), f = l > 1.6 * dt ? 1.6 * dt / l : 1;
    a[0] += dy * f; a[1] += dz * f; this.rig.position.set(0, a[0], a[1]);
  }

  spinFan(wind, dt) {
    if (!this.fan.visible) return;
    this.fan.position.set(wind.fanPos[0], 0, wind.fanPos[2]);
    this.fanHead.rotation.y = Math.atan2(wind.d[0], wind.d[2]); this.fanHead.rotation.x = -Math.asin(wind.d[1]);
    this.blades.rotation.z -= dt * wind.U * 5.5;
  }
}
