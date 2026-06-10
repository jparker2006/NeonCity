import * as THREE from 'three'
import { patchCityShader, MIRROR_WOBBLE, MIRROR_DIM } from './slotScroll.js'

// Corridor buildings: procedural window grid in the fragment shader.
// Facade UV is in world units (scale extracted from the diagonal of the
// axis-aligned instance matrix) so window cells stay a constant size on
// every building. Per-window hash drives lit state, brightness, warmth,
// and a rare slow on/off gate. The mirror variant renders the flipped
// reflection copy: dimmed and wobbled. FrontSide stays correct under
// the negative group scale because three flips winding automatically
// when the world matrix determinant is negative.
export function createBuildingMaterial(cfg, shared, mirror = false) {
  const material = new THREE.MeshBasicMaterial({
    color: cfg.palette.building,
    fog: true
  })
  patchCityShader(material, shared, {
    cacheKey: mirror ? 'building-mirror' : 'building',
    uniforms: mirror ? { uMirrorDim: shared.uMirrorDim } : {},
    postTransform: mirror ? MIRROR_WOBBLE : '',
    vertexHead: `
attribute float aSeed;
${mirror ? 'uniform float uTime;' : ''}
varying vec2 vWinUv;
varying float vSeed;
varying float vLocalY;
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
vSeed = aSeed;
vLocalY = (position.y + 0.5) * bScale.y;`,
    fragmentHead: `
uniform float uTime;
${mirror ? 'uniform float uMirrorDim;' : ''}
varying vec2 vWinUv;
varying float vSeed;
varying float vLocalY;
varying float vRoof;
float winHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}`,
    fragmentMain: `
{
  vec2 cell = vec2(1.7, 2.6);
  vec2 id = floor(vWinUv / cell);
  vec2 f = fract(vWinUv / cell);
  float h1 = winHash(id + vSeed * 13.7);
  float h2 = winHash(id + vSeed * 31.3 + 7.0);
  float h3 = winHash(id + vSeed * 57.1 + 19.0);
  float inWin = step(0.25, f.x) * step(f.x, 0.75) * step(0.28, f.y) * step(f.y, 0.72);
  float lit = step(0.55, h1);
  float gate = step(0.04, fract(h3 + uTime * (0.004 + 0.006 * h2)));
  float bright = mix(0.04, 0.9, h2 * h2);
  vec3 winColor = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.78, 0.5), step(0.92, h3));
  float ao = clamp(vLocalY / 22.0, 0.25, 1.0);
  diffuseColor.rgb += inWin * lit * gate * bright * ao * (1.0 - vRoof) * winColor;
  ${mirror ? MIRROR_DIM : ''}
}`
  })
  return material
}
