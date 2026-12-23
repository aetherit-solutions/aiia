import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { U, COMMON, Parts, material, BOX, iSection, smooth, clamp, lerp } from './shared.js';
import { buildTower, front, H } from './tower.js';
import { buildBeam, beamGlow, signed } from './beam.js';
import { buildCrane } from './crane.js';
import { buildGround, buildSite } from './site.js';
import { buildCity } from './city.js';
import { buildBridge, buildHall, buildArena } from './projects.js';
import { buildWater } from './water.js';
import * as K from './timeline.js';

const V = (...a) => new THREE.Vector3(...a);
const TIERS = {
  high: { px: 3.4e6, dpr: 2, shadow: 4096, bloom: true, mirror: 0.6, msaa: 4 },
  mid: { px: 1.9e6, dpr: 1.5, shadow: 2048, bloom: true, mirror: 0.45, msaa: 4 },
  low: { px: 1.1e6, dpr: 1, shadow: 2048, bloom: false, mirror: 0.35, msaa: 0 },
  min: { px: 0.5e6, dpr: 1, shadow: 1024, bloom: false, mirror: 0, msaa: 0 },
};
const ORDER = ['high', 'mid', 'low', 'min'];

export class Stage {
  constructor(canvas, { tier } = {}) {
    const gl = this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    gl.outputColorSpace = THREE.SRGBColorSpace; gl.toneMapping = THREE.NeutralToneMapping;
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
    const dbg = gl.getContext().getExtension('WEBGL_debug_renderer_info');
    this.gpu = dbg ? gl.getContext().getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '';
    this.software = /swiftshader|llvmpipe|software|basic render/i.test(this.gpu);
    const small = Math.min(screen.width, screen.height) < 600;
    this.tier = tier || (this.software ? 'min' : small ? 'mid' : 'high'); this.locked = !!tier;

    const scene = this.scene = new THREE.Scene();
    const cam = this.cam = new THREE.PerspectiveCamera(36, 1, 0.5, 5000);

    // sky
    const sky = this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...U },
      vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*1000.,1.); gl_Position=p; }',
      fragmentShader: `varying vec3 vD; ${COMMON}
        void main(){ vec3 d=normalize(vD); vec3 c=nbSky(d);
          if(d.y>0.){ vec2 q=d.xz/(d.y+.12); float n=nbFbm(q*1.1+vec2(uTime*.004,2.)), m=nbFbm(q*2.7+n*1.5+vec2(uTime*.006,0.));
            float cl=smoothstep(.42,.78,n*.62+m*.5)*smoothstep(.015,.22,d.y); float s=max(dot(d,uSun),0.);
            vec3 cc=mix(uHor*1.08,uGlow*.8+uHor*.5,.12+.5*pow(s,3.))*mix(1.,.55,uNight); c=mix(c,cc,cl*mix(.62,.30,uNight));
            vec2 g=vec2(atan(d.x,d.z)*160.,asin(d.y)*190.); vec2 id=floor(g); float h=nbH(id); vec2 o=fract(g)-.5-(vec2(nbH(id+3.),nbH(id+7.))-.5)*.6;
            c+=step(.986,h)*smoothstep(.13,.0,length(o))*uNight*(1.-cl)*smoothstep(.05,.4,d.y)*(.4+.6*nbH(id+11.)); }
          float sd=dot(d,uSun); c+=uGlow*smoothstep(.99985,.99993,sd)*6.*step(-.02,uSun.y)*(1.-uNight);
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

    // lights
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true;
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.12; this.sun.shadow.radius = 2.2;
    this.hemi = new THREE.HemisphereLight('#fff', '#776f66', 1);
    this.moon = new THREE.DirectionalLight('#8fa9e0', 0); this.moon.position.set(-0.5, 0.8, 0.6);
    scene.add(this.sun, this.sun.target, this.hemi, this.moon);
    this.env();

    this.tower = buildTower(); this.site = buildSite(); this.city = buildCity(); this.crane = buildCrane();
    const res = small ? 2048 : 4096, aniso = Math.min(16, gl.capabilities.getMaxAnisotropy());
    this.beam = buildBeam('NORTHBEAM', { names: true, aniso, res });
    this.next = buildBeam('YOUR PROJECT', { aniso, res }); this.nextPos = V(90, 34, 340);
    this.bridge = buildBridge(); this.hall = buildHall(); this.arena = buildArena(); this.water = buildWater();
    scene.add(buildGround(), this.site.group, this.tower.group, this.city.group, this.crane.group, this.beam, this.next, this.bridge, this.hall, this.arena, this.water.group);

    // steel bundle the crane feeds to the frame
    const lp = new Parts(), I = iSection(), lm = new THREE.Matrix4();
    for (let i = 0; i < 3; i++) lp.add(new THREE.Matrix4().makeRotationZ(Math.PI / 2).multiply(lm.makeScale(0.5, 9, 0.5)).setPosition(0, -4.6, (i - 1) * 0.55));
    this.load = new THREE.Group(); this.load.add(lp.build(I, material({ color: '#59636a', roughness: 0.5, metalness: 0.5 })));
    const sl = new Parts(); for (const x of [-3, 3]) sl.add(new THREE.Matrix4().makeRotationZ(Math.atan2(x, 4.4)).multiply(new THREE.Matrix4().makeScale(0.07, 5.3, 0.07)).setPosition(x / 2, -2.2, 0));
    sl.box(0, 0.4, 0, 0.8, 1.3, 0.5); this.load.add(sl.build(BOX, material({ color: '#23282b' }))); scene.add(this.load);

    this.bufs(); this.resize(); this.applyTier();
  }

  env() {
    const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(this.gl);
    s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec3 d; void main(){ vec3 n=normalize(d); vec3 c=n.y>0.?mix(vec3(.92,.95,.97),vec3(.42,.58,.76),pow(n.y,.55)):mix(vec3(.50,.48,.45),vec3(.22,.21,.20),pow(-n.y,.4)); c+=vec3(1.4,1.2,.95)*pow(max(dot(n,normalize(vec3(.4,.5,.75))),0.),14.); gl_FragColor=vec4(c,1.); }' })));
    this.scene.environment = pm.fromScene(s, 0, 0.1, 50).texture;
  }

  bufs() {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.comp = new EffectComposer(this.gl, rt);
    this.comp.addPass(new RenderPass(this.scene, this.cam));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.3, 0.55, 1.0); this.comp.addPass(this.bloom);
    const out = new OutputPass();
    out.material.fragmentShader = out.material.fragmentShader.replace(/}\s*$/, `
      vec2 q=vUv-.5; gl_FragColor.rgb*=1.-dot(q,q)*.22;
      gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; }`);
    this.comp.addPass(out);
  }

  applyTier() {
    const T = this.T = TIERS[this.tier];
    if (this.sun.shadow.mapSize.x !== T.shadow) { this.sun.shadow.mapSize.set(T.shadow, T.shadow); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
    this.comp.renderTarget1.samples = this.comp.renderTarget2.samples = T.msaa;
    this.resize();
  }
  stepDown() {
    if (this.locked) return false;
    const i = ORDER.indexOf(this.tier); if (i >= ORDER.length - 1) return false;
    this.tier = ORDER[i + 1]; this.applyTier(); return true;
  }
  resize() {
    const w = this.w = innerWidth, h = this.h = Math.max(innerHeight, this.gl.domElement.clientHeight || 0);
    const T = this.T || TIERS[this.tier];
    const dpr = Math.min(devicePixelRatio || 1, T.dpr, Math.sqrt(T.px / (w * h)));
    this.gl.setPixelRatio(dpr); this.gl.setSize(w, h, false);
    this.comp.setPixelRatio(dpr); this.comp.setSize(w, h);
    this.water.resize(w * dpr * (T.mirror || 0.2), h * dpr * (T.mirror || 0.2));
    this.cam.aspect = w / h;
  }

  update(t, time) {
    const { cam, sun } = this; this.t = t;
    U.uTime.value = time;
    U.uGround.value = K.clocks.ground(t); U.uFrame.value = K.clocks.frame(t); U.uFacade.value = K.clocks.facade(t);
    U.uLights.value = K.clocks.lights(t); U.uDone.value = K.clocks.done(t); U.uNight.value = K.clocks.night(t);
    signed.value = K.clocks.signed(t);
    const night = U.uNight.value;

    // ---- light ----
    const sd = V(...K.sunDir(t)).normalize(); U.uSun.value.copy(sd); U.uHalo.value.set(...K.haloDir(t)).normalize();
    K.zenith(t, U.uZen.value); K.horizon(t, U.uHor.value); K.glowC(t, U.uGlow.value);
    U.uFogD.value = K.fogD(t); U.uMist.value = K.mist(t); U.uMistH.value = 13;
    const amb = K.ambient(t), si = K.sunInt(t);
    sun.intensity = si; K.sunCol(t, sun.color); this.gl.shadowMap.autoUpdate = si > 0.02;   // toggling castShadow itself would recompile every shader
    this.hemi.color.copy(U.uZen.value).lerp(U.uHor.value, 0.28).multiplyScalar(1.25); this.hemi.groundColor.copy(U.uHor.value).multiplyScalar(0.34);
    this.hemi.intensity = 0.5 + night * 0.7; this.scene.environmentIntensity = amb * 0.5; this.moon.intensity = night * 0.42;
    this.gl.toneMappingExposure = K.exposure(t);
    const gm = this.tower.glassMat.uniforms; gm.uAmb.value.copy(U.uHor.value).lerp(U.uZen.value, 0.3).multiplyScalar(1.2); gm.uSunC.value.copy(sun.color).multiplyScalar(si * 0.4);
    beamGlow.value = night * 0.62;

    // ---- the build ----
    const top = this.tower.update(U.uFrame.value);
    this.site.update(U.uGround.value, U.uDone.value);
    const bp = V(...K.beamPos(t)), held = t < 0.9 || (t > 2.42 && t < 3.735);
    const sway = held && t < 3.5 ? 1 : 0;
    this.beam.position.copy(bp);
    this.beam.rotation.set(Math.sin(time * 0.62) * 0.010 * sway, Math.sin(time * 0.37) * 0.018 * sway + Math.sin(clamp((t - 2.5) / 1.05) * Math.PI) * 0.16, Math.sin(time * 0.5 + 1) * 0.0035 * sway);
    this.beam.userData.rig.visible = held;
    const jib = Math.max(58, Math.min(154, top + 30));
    if (t < 7.2) {
      const down = smooth(3.8, 4.42, t), h = lerp(jib, 0, down);
      let hook;
      const feeding = !held && t <= 2.42;
      if (held) hook = bp.clone().add(V(0, this.beam.userData.hook + 0.1, 0));
      else if (feeding) {
        const c = (t - 0.9) / (2.42 - 0.9), ph = c * 3, u = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2), wgt = 1;
        const a = V(4, 13.2, 36), b = V(Math.sin(ph * 2.1) * 12, Math.max(16, top + 14), -4);
        hook = a.lerp(b, u * wgt); this.load.visible = u > 0.02 && ph % 1 < 0.5; this.load.position.copy(hook); this.load.rotation.y = Math.sin(ph * 3) * 0.7;
      } else hook = V(lerp(0, 20, smooth(3.735, 4.1, t)), Math.max(2, Math.min(139.9 + 6 * smooth(3.735, 3.85, t), h - 6)), -6);
      if (!feeding) this.load.visible = false;
      this.crane.group.visible = h > 6; this.crane.pose(V(-31, 0, 6), h, hook);
    } else { this.load.visible = false; this.crane.group.visible = true; this.crane.pose(V(130, 0, 350), 62, this.nextPos.clone().add(V(0, 10.7, 0))); }
    this.next.visible = t > 7.2; this.next.position.copy(this.nextPos);
    this.next.rotation.set(Math.sin(time * 0.6) * 0.010, Math.sin(time * 0.36) * 0.016, Math.sin(time * 0.5) * 0.003);
    this.city.pts.visible = night > 0.02;
    const grow = smooth(0.35, 1, U.uDone.value); this.city.plotTrees.visible = grow > 0.02; this.city.plotTrees.scale.set(1, Math.max(grow, 0.01), 1);

    // ---- camera ----
    const asp = this.w / this.h, P = V(...K.camPos(t)), G = V(...K.camTgt(t)), w = K.camW(t);
    const pull = 1 + w * Math.max(0, 1.62 / asp - 1);
    U.uMist.value /= Math.pow(pull, 0.8);   // same haze on a phone, where the camera stands further back
    P.sub(G).multiplyScalar(pull).add(G); P.y = Math.max(P.y, 5);
    if (!this.still) { P.x += Math.sin(time * 0.21) * 0.12; P.y += Math.sin(time * 0.27) * 0.08; }
    cam.position.copy(P); cam.fov = K.camFov(t); cam.up.set(0, 1, 0); cam.lookAt(G);
    const [sx, sy] = K.camShift(t), wide = smooth(0.8, 1.35, asp);
    cam.setViewOffset(this.w, this.h, -sx * wide * this.w, lerp(0.17, sy, wide) * this.h, this.w, this.h);
    cam.near = t < 0.3 || Math.abs(t - 3) < 0.3 || t > 8.7 ? 0.5 : 1.5;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();

    // ---- shadows follow the subject ----
    if (si > 0.02) {
      const R = K.shadowR(t), c = sun.shadow.camera, tgt = G.clone(); if (t > 1.3 && t < 2.8) tgt.y = Math.max(30, G.y * 0.8);
      const tex = (2 * R) / this.T.shadow, m = new THREE.Matrix4().lookAt(sd, V(0, 0, 0), V(0, 1, 0)), im = m.clone().invert();
      tgt.applyMatrix4(im); tgt.x = Math.round(tgt.x / tex) * tex; tgt.y = Math.round(tgt.y / tex) * tex; tgt.applyMatrix4(m);
      c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 900; c.updateProjectionMatrix();
      sun.target.position.copy(tgt); sun.position.copy(tgt).addScaledVector(sd, 450); sun.target.updateMatrixWorld();
      sun.shadow.normalBias = 0.05 + tex * 0.9;
    }
    // the river only mirrors the scene when it is worth paying for
    this.water.use(this.T.mirror > 0 && t > 3.6);
    this.bloom.strength = 0.05 + night * 0.33;
    this.elev = held && t > 2.5 ? null : { y: top };
  }
  /** Screen position of the top of the frame, for the height mark. */
  mark(out) {
    const t = this.t, h = clamp(U.uFrame.value / 1.0) * H, y = Math.min(h, H);
    const p = V(20.9, y, front(y) + 0.9).project(this.cam);
    out.x = (p.x * 0.5 + 0.5) * this.w; out.y = (-p.y * 0.5 + 0.5) * this.h; out.h = y; return out;
  }
  render() { if (this.T.bloom) this.comp.render(); else { this.gl.setRenderTarget(null); this.gl.render(this.scene, this.cam); } }
  async warm() {
    // compile everything before the first frame, including objects hidden at t = 0
    const vis = []; this.scene.traverse((o) => { vis.push([o, o.visible]); o.visible = true; });
    this.gl.setRenderTarget(this.T.bloom ? this.comp.renderTarget1 : null);
    try { await this.gl.compileAsync(this.scene, this.cam); } catch { /* falls back to lazy compile */ }
    this.gl.setRenderTarget(null); this.gl.shadowMap.autoUpdate = true;
    this.render();                      // also builds the shadow and reflection variants
    vis.forEach(([o, v]) => { o.visible = v; });
  }
}
