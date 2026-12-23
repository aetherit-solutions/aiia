// The fabric as drawn: refined mesh, two-sided cloth shading, light passing through, artwork.
import * as THREE from 'three';
import { probe, lamps } from './lighting.js';
import { weaveNormal, WEAVE_TILE } from './textures.js';

const GX = 7, GY = 6;
export class Sheet {
  constructor(scene) {
    this.geo = new THREE.BufferGeometry(); this.mx = this.my = 0;
    this.weaves = {};
    const pd = new Uint16Array(GX * GY * 6 * 4).fill(THREE.DataUtils.toHalfFloat(1));
    this.probeTex = new THREE.DataTexture(pd, GX, GY * 6, THREE.RGBAFormat, THREE.HalfFloatType); this.probeTex.minFilter = this.probeTex.magFilter = THREE.LinearFilter; this.probeTex.needsUpdate = true;
    this.u = {
      uProbe: { value: this.probeTex }, uTrans: { value: .2 }, uCover: { value: .98 }, uFade: { value: 0 }, uSize: { value: new THREE.Vector2(3, 3) },
      uPile: { value: 0 }, uHem: { value: 1 },
    };
    this.mat = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, roughness: .85, metalness: 0, specularIntensity: .6 });
    this.mat.normalScale.set(.5, .5);
    this.mat.onBeforeCompile = (s) => this.patch(s);
    this.mesh = new THREE.Mesh(this.geo, this.mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
    // thin cloth casts a thinner shadow: drop some texels from the shadow map and let the blur average them
    const dm = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
    dm.onBeforeCompile = (s) => {
      s.uniforms.uCover = this.u.uCover;
      s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform float uCover;
        float b2( vec2 a ) { a = floor( a ); return fract( a.x / 2. + a.y * a.y * .75 ); }
        void main() { float d = b2( .5 * gl_FragCoord.xy ) * .25 + b2( gl_FragCoord.xy ); if ( d + .03 > pow( uCover, .8 ) ) discard;`);
    };
    this.mesh.customDepthMaterial = dm;
    scene.add(this.mesh);
  }

  patch(s) {
    Object.assign(s.uniforms, this.u);
    // Shadow lookups step off the cloth towards the light, whichever side is lit.
    const side = (src, kind) => src.replace(`shadowWorldNormal * ${kind}LightShadows[ i ].shadowNormalBias`, `shadowWorldNormal * ${kind}LightShadows[ i ].shadowNormalBias * ( ( ${kind === 'directional' ? 'directionalShadowMatrix[ i ] * vec4( shadowWorldNormal, 0. ) ).z' : 'spotLightMatrix[ i ] * vec4( shadowWorldNormal, 0. ) ).w'} > 0. ? -1. : 1. )`);
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float fold; varying float vFold; varying vec2 vSheet;\nvoid main() {\nvFold = fold; vSheet = uv;')
      .replace('#include <shadowmap_vertex>', side(side(THREE.ShaderChunk.shadowmap_vertex, 'directional'), 'spot'));
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uProbe; uniform float uTrans, uCover, uFade, uPile, uHem; uniform vec2 uSize; varying float vFold; varying vec2 vSheet;
        float gThru; vec3 gBase;
        vec3 probeAxis( float axis, vec2 uv ) { float v = clamp( uv.y * ${GY}. , .5, ${GY}. - .5 ); return texture2D( uProbe, vec2( mix( .5 / ${GX}., 1. - .5 / ${GX}., uv.x ), ( axis * ${GY}. + v ) / ${GY * 6}. ) ).rgb; }
        vec3 roomLight( vec3 n ) { vec3 q = n * n; vec2 uv = vec2( vSheet.x, 1. - vSheet.y );
          return q.x * probeAxis( n.x > 0. ? 0. : 1., uv ) + q.y * probeAxis( n.y > 0. ? 2. : 3., uv ) + q.z * probeAxis( n.z > 0. ? 4. : 5., uv ); }`)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        void RE_Direct_Cloth( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
          RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
          float back = saturate( - dot( geometryNormal, directLight.direction ) );
          float glow = 1. + 2. * pow( saturate( - dot( geometryViewDir, directLight.direction ) ), 10. );
          reflectedLight.directDiffuse += back * directLight.color * gBase * RECIPROCAL_PI * gThru * glow;
        }
        #undef RE_Direct
        #define RE_Direct RE_Direct_Cloth`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 edge = min( vSheet, 1. - vSheet ) * uSize; float hem = uHem * ( 1. - smoothstep( .022, .024, min( edge.x, edge.y ) ) );
        float stitch = uHem * smoothstep( .0035, .0015, abs( min( edge.x, edge.y ) - .021 ) );
        if ( ! gl_FrontFacing ) diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .78, .77, .74 ) * ( .8 + .2 * dot( diffuseColor.rgb, vec3( .33 ) ) ), uFade );
        diffuseColor.rgb *= 1. - .12 * stitch; gBase = diffuseColor.rgb; gThru = uTrans * ( 1. - .45 * hem );`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        { float nv = max( .12, abs( dot( normal, normalize( vViewPosition ) ) ) ); float c = 1. - ( 1. - uCover ) * ( 1. - uCover * .5 * hem ); diffuseColor.a = 1. - pow( 1. - min( c, .9999 ), 1. / nv ); }`)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        { vec3 wn = transformNormalByInverseViewMatrix( normal, viewMatrix );
          float f = gl_FrontFacing ? vFold : - vFold;
          float occ = 1. / ( 1. + 1.5 * max( 0., f ) ), occB = 1. / ( 1. + 1.5 * max( 0., - f ) );
          vec3 multi = pow( vec3( occ ), 1. - .55 * gBase );
          irradiance += roomLight( wn ) * multi;
          reflectedLight.indirectDiffuse += roomLight( - wn ) * occB * gThru * gBase * RECIPROCAL_PI;
          float nv2 = saturate( dot( normal, geometryViewDir ) );
          reflectedLight.indirectSpecular += roomLight( transformNormalByInverseViewMatrix( reflect( - geometryViewDir, normal ), viewMatrix ) ) * RECIPROCAL_PI * occ * ( material.specularColorBlended * material.dfg.x + material.dfg.y ) * .8;
          reflectedLight.indirectDiffuse += uPile * pow( 1. - nv2, 3. ) * irradiance * RECIPROCAL_PI * mix( gBase, vec3( 1. ), .25 ) * .9;
          if ( uPile > 0. ) gBase *= 1.; }`);
  }

  // cloth properties: weight class, translucency, coverage, look
  setLook(f) {
    this.u.uTrans.value = f.trans; this.u.uCover.value = f.cover; this.u.uPile.value = f.pile ? 1 : 0;
    this.mat.roughness = f.rough; this.mat.specularIntensity = f.pile ? .2 : f.rough < .6 ? 1 : .55;
    const sheer = f.cover < .985; if (this.mat.transparent !== sheer) { this.mat.transparent = sheer; this.mat.depthWrite = !sheer; this.mat.needsUpdate = true; }
    const key = f.pile ? 'pile' : 'w' + f.slub;
    this.weaves[key] ||= weaveNormal(f.slub, f.pile);
    if (this.mat.normalMap !== this.weaves[key]) { const first = !this.mat.normalMap; this.mat.normalMap = this.weaves[key]; if (first) this.mat.needsUpdate = true; }
    const k = f.pile ? .9 : f.rough < .6 ? .18 : .5; this.mat.normalScale.set(k, k);
    this.scaleWeave();
  }
  setSize(w, h) { this.u.uSize.value.set(w, h); this.scaleWeave(); }
  scaleWeave() { const s = this.u.uSize.value; for (const t of Object.values(this.weaves)) t.repeat.set(s.x / WEAVE_TILE, s.y / WEAVE_TILE); }

  setArt(cv) {
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const first = !this.mat.map; this.mat.map?.dispose(); this.mat.map = t; if (first) this.mat.needsUpdate = true;
  }

  frame(m) {
    const g = this.geo;
    if (m.mx !== this.mx || m.my !== this.my) {
      this.mx = m.mx; this.my = m.my; const n = m.mx * m.my, uv = new Float32Array(n * 2), idx = new Uint32Array((m.mx - 1) * (m.my - 1) * 6); let k = 0;
      for (let j = 0; j < m.my; j++) for (let i = 0; i < m.mx; i++) { const a = j * m.mx + i; uv[a * 2] = i / (m.mx - 1); uv[a * 2 + 1] = 1 - j / (m.my - 1); if (i < m.mx - 1 && j < m.my - 1) { idx[k++] = a; idx[k++] = a + m.mx; idx[k++] = a + 1; idx[k++] = a + 1; idx[k++] = a + m.mx; idx[k++] = a + m.mx + 1; } }
      g.dispose();
      for (const [name, size, arr] of [['position', 3, m.pos], ['normal', 3, m.nor], ['fold', 1, m.fold]]) { const b = new THREE.BufferAttribute(arr, size); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, b); }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    } else for (const [name, arr] of [['position', m.pos], ['normal', m.nor], ['fold', m.fold]]) { const b = g.attributes[name]; b.array = arr; b.needsUpdate = true; }
    g.boundingSphere = null;
  }

  // Soft room light, sampled over the sheet at rest.
  applyLight(sol, s) {
    const d = this.probeTex.image.data, o = new Float32Array(18);
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
      const x = (i / (GX - 1) - .5) * s.span, v = (j + .5) / GY, y = s.canopy ? s.topY : s.topY - v * Math.min(s.height, s.topY - .05), z = s.canopy ? s.railZ + (v - .5) * s.height : s.railZ;
      probe(sol, x, y, z, false, o);
      for (let a = 0; a < 6; a++) for (let c = 0; c < 3; c++) d[((a * GY + j) * GX + i) * 4 + c] = THREE.DataUtils.toHalfFloat(o[a * 3 + c]);
    }
    this.probeTex.needsUpdate = true;
  }
}
