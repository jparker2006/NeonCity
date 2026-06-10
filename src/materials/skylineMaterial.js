import * as THREE from 'three'
import { patchCityShader, MIRROR_WOBBLE, MIRROR_DIM } from './slotScroll.js'

// Distant skyline: same idea as the corridor shader but coarser cells,
// one hash per window, dim and biased blue. These towers live deep in
// the fog, so detail would be wasted.
export function createSkylineMaterial(cfg, shared, mirror = false) {
  const material = new THREE.MeshBasicMaterial({
    color: cfg.palette.building,
    fog: true
  })
  patchCityShader(material, shared, {
    cacheKey: mirror ? 'skyline-mirror' : 'skyline',
    uniforms: mirror ? { uMirrorDim: shared.uMirrorDim } : {},
    postTransform: mirror ? MIRROR_WOBBLE : '',
    vertexHead: `
attribute float aSeed;
${mirror ? 'uniform float uTime;' : ''}
varying vec2 vWinUv;
varying float vSeed;
varying float vRoof;`,
    vertexMain: `
vec3 bScale = vec3(instanceMatrix[0][0], instanceMatrix[1][1], instanceMatrix[2][2]);
vec3 an = abs(normal);
if (an.x > 0.5) {
  vWinUv = vec2(position.z * bScale.z, (position.y + 0.5) * bScale.y);
} else if (an.z > 0.5) {
  vWinUv = vec2(position.x * bScale.x, (position.y + 0.5) * bScale.y);
} else {
  vWinUv = vec2(0.0);
}
vRoof = step(0.5, an.y);
vSeed = aSeed;`,
    fragmentHead: `
${mirror ? 'uniform float uMirrorDim;' : ''}
varying vec2 vWinUv;
varying float vSeed;
varying float vRoof;
float winHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}`,
    fragmentMain: `
{
  vec2 cell = vec2(2.4, 3.4);
  vec2 id = floor(vWinUv / cell);
  vec2 f = fract(vWinUv / cell);
  float h = winHash(id + vSeed * 17.3);
  float inWin = step(0.3, f.x) * step(f.x, 0.7) * step(0.32, f.y) * step(f.y, 0.7);
  diffuseColor.rgb += inWin * step(0.6, h) * mix(0.05, 0.32, h) * (1.0 - vRoof) * vec3(0.6, 0.72, 1.0);
  ${mirror ? MIRROR_DIM : ''}
}`
  })
  return material
}
