// Small shader snippets shared by the room, the sheet and the props.
import * as THREE from 'three';

export const CUBE_GLSL = /* glsl */`
uniform vec3 uCube[6];
vec3 cubeLight(vec3 n) { vec3 s = n * n; return s.x * (n.x > 0. ? uCube[0] : uCube[1]) + s.y * (n.y > 0. ? uCube[2] : uCube[3]) + s.z * (n.z > 0. ? uCube[4] : uCube[5]); }`;

// Props take their soft light from a six-direction probe measured where they stand.
export function probeLit(params) {
  const m = new THREE.MeshStandardMaterial(params);
  m.userData.cube = { value: Array.from({ length: 6 }, () => new THREE.Vector3(1, 1, 1)) };
  m.onBeforeCompile = (s) => {
    s.uniforms.uCube = m.userData.cube;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + CUBE_GLSL)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        vec3 wn = transformNormalByInverseViewMatrix( normal, viewMatrix );
        irradiance += cubeLight( wn );
        reflectedLight.indirectSpecular += cubeLight( transformNormalByInverseViewMatrix( reflect( -geometryViewDir, normal ), viewMatrix ) ) * RECIPROCAL_PI * ( material.specularColorBlended * material.dfg.x + material.dfg.y ) * 0.7;`);
  };
  return m;
}
