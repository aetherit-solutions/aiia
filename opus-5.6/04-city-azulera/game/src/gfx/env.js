// Golden-hour light: shared GLSL for sky, haze and sun, plus the patches three's shaders need.
import * as THREE from 'three';

export const SUN = new THREE.Vector3(0.60, 0.285, -0.75).normalize();
export const SUN_COLOR = new THREE.Color(1.0, 0.70, 0.43);
const f = (v) => v.toFixed(5);
export const SKY_GLSL = /* glsl */`
const vec3 SUN_DIR = vec3(${f(SUN.x)},${f(SUN.y)},${f(SUN.z)});
vec3 skyBase(vec3 d){
  float y=max(d.y,0.); vec2 h=normalize(d.xz+vec2(1e-5)); float az=dot(h,normalize(SUN_DIR.xz))*.5+.5; float s=max(dot(d,SUN_DIR),0.);
  vec3 zen=vec3(.155,.235,.46), mid=mix(vec3(.42,.36,.53),vec3(.98,.50,.36),az), hor=mix(vec3(.70,.46,.46),vec3(1.62,.80,.33),pow(az,1.9));
  vec3 c=mix(hor,mid,smoothstep(.0,.30,y)); c=mix(c,zen,smoothstep(.16,.86,y));
  c+=vec3(1.1,.52,.16)*pow(s,7.)*.42+vec3(1.4,.8,.36)*pow(s,60.)*.75;
  return c; }
vec3 hazeColor(vec3 d){ vec3 e=normalize(vec3(d.x,max(d.y,0.)*.35+.015,d.z)); return skyBase(e)*vec3(.86,.86,.9); }
`;
const CLOUD = /* glsl */`
float ch(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float cn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+vec2(1,1)),f.x),f.y); }
float cf(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*cn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
vec3 skyFull(vec3 d, float t){
  vec3 c=skyBase(d); float s=max(dot(d,SUN_DIR),0.);
  if(d.y>.005){ vec2 p=d.xz/(d.y+.16); 
    float hi=smoothstep(.50,.86,cf(p*vec2(.9,2.6)+vec2(t*.004,3.)+cf(p*1.3)*.9)); vec3 lit=mix(vec3(.86,.52,.50),vec3(1.7,.92,.50),pow(s,3.)+.18);
    c=mix(c,lit,hi*.55*smoothstep(.01,.16,d.y));
    float lo=smoothstep(.56,.80,cf(vec2(atan(d.z,d.x)*5.,d.y*26.)+7.)); vec3 lc=mix(vec3(.46,.35,.44),vec3(1.5,.72,.36),pow(s,2.)*.8+.08); c=mix(c,lc,lo*.62*smoothstep(.02,.07,d.y)*(1.-smoothstep(.16,.32,d.y))); }
  c+=vec3(30.,17.,7.)*smoothstep(.99962,.99982,dot(d,SUN_DIR));
  return c; }
`;
export const SKY_FULL = SKY_GLSL + CLOUD;

export const FOG_DENSITY = 0.00125;
export function patchChunks() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogW;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n vFogW = mvPosition.xyz * mat3( viewMatrix );\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying vec3 vFogW;\n' + SKY_GLSL + '\n#endif';
  C.fog_fragment = `#ifdef USE_FOG
    float fogD = length( vFogW ); vec3 fogDir = vFogW / fogD;
    float fogH = exp( -max( cameraPosition.y + vFogW.y * .5, 0. ) * .012 );
    float fogA = 1. - exp( - fogD * fogDensity * fogH ); fogA = max( min( fogA, .96 ), smoothstep( 1100., 2300., fogD ) );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeColor( fogDir ), fogA );
  #endif`;
  // Light 0 follows the player and holds moving things only; light 1 is the town's fixed shadow
  // map, drawn once. Both are the same sun, so their shadows multiply and light 1 adds nothing.
  const dir = C.lights_fragment_begin;
  const a = dir.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = dir.indexOf('#pragma unroll_loop_end', a), e = dir.indexOf('#endif', b);
  if (a < 0 || b < 0) throw new Error('three.js light chunk changed');
  C.lights_fragment_begin = dir.slice(0, a) + `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
    getDirectionalLightInfo( directionalLights[ 0 ], directLight );
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
      if ( receiveShadow ) directLight.color *= townShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, vDirectionalShadowCoord[ 1 ].xyz )
        * townShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, vDirectionalShadowCoord[ 0 ].xyz );
    #endif
    directLight.color *= smoothstep( .03, .22, dot( nonPerturbedNormal, directLight.direction ) );
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  ` + dir.slice(e);
  C.shadowmap_pars_fragment += `
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    // fixed 9-tap tent (each tap is a 2x2 hardware comparison): soft, no noise, no crawl
    float townShadow( sampler2DShadow m, vec2 size, float bias, vec3 c ) {
      if ( any( lessThan( c.xy, vec2( .001 ) ) ) || any( greaterThan( c.xy, vec2( .999 ) ) ) || c.z > 1. ) return 1.;
      c.z += bias; vec2 t = 1.35 / size; float s = 0.;
      s += texture( m, c ) * 4.;
      s += ( texture( m, vec3( c.xy + vec2( t.x, 0. ), c.z ) ) + texture( m, vec3( c.xy - vec2( t.x, 0. ), c.z ) ) + texture( m, vec3( c.xy + vec2( 0., t.y ), c.z ) ) + texture( m, vec3( c.xy - vec2( 0., t.y ), c.z ) ) ) * 2.;
      s += texture( m, vec3( c.xy + t, c.z ) ) + texture( m, vec3( c.xy - t, c.z ) ) + texture( m, vec3( c.xy + vec2( t.x, -t.y ), c.z ) ) + texture( m, vec3( c.xy + vec2( -t.x, t.y ), c.z ) );
      return s / 16.;
    }
  #endif`;
}

export function makeSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { t: { value: 0 }, uEnv: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: SKY_FULL + `varying vec3 vD; uniform float t, uEnv; void main(){ vec3 d=normalize(vD); vec3 c=skyFull(d,t);
      if(uEnv>.5){ c=min(c,vec3(6.)); if(d.y<0.){ vec3 sea=mix(vec3(.10,.13,.17),vec3(.62,.42,.28),pow(max(dot(normalize(d.xz),normalize(SUN_DIR.xz)),0.),6.)); vec3 land=vec3(.34,.25,.19); c=mix(c,mix(land,sea,smoothstep(.0,.5,d.x)),smoothstep(.0,.05,-d.y)); } }
      else if(d.y<0.) c=hazeColor(d);
      gl_FragColor=vec4(c,1.); }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), m);
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  return mesh;
}
export function makeEnv(renderer, sky) {
  const pm = new THREE.PMREMGenerator(renderer), s = new THREE.Scene(), k = sky.clone();
  k.material = sky.material.clone(); k.material.uniforms.uEnv.value = 1; s.add(k);
  const rt = pm.fromScene(s, 0.012, 0.1, 50); pm.dispose();
  return rt.texture;
}

export function makeSun(scene, hi) {
  const mk = (I) => { const l = new THREE.DirectionalLight(SUN_COLOR, I); l.castShadow = true; scene.add(l, l.target); return l; };
  const dyn = mk(6.4), stat = mk(0.0001);
  dyn.shadow.mapSize.set(2048, 2048); dyn.shadow.camera.layers.set(2); dyn.shadow.bias = -0.0012; dyn.shadow.normalBias = 0.055;
  const R = 46, c = dyn.shadow.camera; c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 260;
  // town map: fitted to the whole walkable area in light space
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN).normalize(), up = new THREE.Vector3().crossVectors(SUN, right);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const x of [-290, 90]) for (const z of [-250, 330]) { const p = new THREE.Vector3(x, x < 0 ? 15 : -2, z); x0 = Math.min(x0, p.dot(right)); x1 = Math.max(x1, p.dot(right)); y0 = Math.min(y0, p.dot(up)); y1 = Math.max(y1, p.dot(up)); }
  y1 += 22; y0 -= 2;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, D = 600;
  stat.position.copy(right).multiplyScalar(cx).addScaledVector(up, cy).addScaledVector(SUN, D); stat.target.position.copy(right).multiplyScalar(cx).addScaledVector(up, cy);
  const s = stat.shadow, w = (x1 - x0) / 2, h = (y1 - y0) / 2; s.camera.left = -w; s.camera.right = w; s.camera.top = h; s.camera.bottom = -h; s.camera.near = 10; s.camera.far = 1200;
  s.mapSize.set(hi ? 8192 : 4096, hi ? 4096 : 2048); s.camera.layers.set(1); s.bias = -0.00025; s.normalBias = 0.07; s.autoUpdate = false; s.needsUpdate = true;
  stat.updateMatrixWorld(); stat.target.updateMatrixWorld();
  const texel = (2 * R) / 2048, tmp = new THREE.Vector3();
  return {
    dyn, stat,
    follow(p) { // move only in whole shadow-map texels so edges never swim
      const a = Math.round(p.dot(right) / texel) * texel, b = Math.round(p.dot(up) / texel) * texel, d = Math.round(p.dot(SUN));
      tmp.copy(right).multiplyScalar(a).addScaledVector(up, b).addScaledVector(SUN, d);
      dyn.target.position.copy(tmp); dyn.position.copy(tmp).addScaledVector(SUN, 130); dyn.target.updateMatrixWorld(); dyn.updateMatrixWorld();
    },
  };
}

// what glossy paint sees: the real avenue, captured once from the middle of the road
export function captureEnv(renderer, scene, at) {
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }), cc = new THREE.CubeCamera(0.5, 2400, rt); cc.position.copy(at); scene.add(cc); cc.update(renderer, scene); scene.remove(cc); const pm = new THREE.PMREMGenerator(renderer), t = pm.fromCubemap(rt.texture).texture; pm.dispose(); rt.dispose(); return t;
}
