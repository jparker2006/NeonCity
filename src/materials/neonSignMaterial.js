import * as THREE from 'three'
import { patchCityShader } from './slotScroll.js'

// Emissive neon: per-instance color via instanceColor, per-instance
// phase (aSeed) and flicker style (aAux). Styles: 0 steady, 1 slow
// pulse, 2 sputter. uSignBoost lifts colors into HDR once the bloom
// pipeline lands; before that it stays near 1 so hues do not clip.
export function createNeonSignMaterial(cfg, shared) {
  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    fog: true,
    side: THREE.DoubleSide
  })
  patchCityShader(material, shared, {
    cacheKey: 'neon',
    vertexHead: `
attribute float aSeed;
attribute float aAux;
varying float vPhase;
varying float vStyle;`,
    vertexMain: `
vPhase = aSeed;
vStyle = aAux;`,
    fragmentHead: `
uniform float uTime;
uniform float uSignBoost;
varying float vPhase;
varying float vStyle;
float neonHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}`,
    fragmentMain: `
{
  float s1 = step(0.5, vStyle) - step(1.5, vStyle);
  float s2 = step(1.5, vStyle);
  float pulse = 0.82 + 0.18 * sin(uTime * (0.6 + vPhase) + vPhase * 40.0);
  float drop = step(0.93, neonHash(vec2(floor(uTime * (7.0 + vPhase * 6.0)), vPhase * 97.0)));
  float buzz = 1.0 + 0.06 * sin(uTime * 47.0 + vPhase * 13.0);
  float inten = mix(1.0, pulse, s1);
  inten = mix(inten, pulse * buzz * (1.0 - drop * 0.92), s2);
  diffuseColor.rgb *= inten * uSignBoost;
}`
  })
  const baseOnBeforeCompile = material.onBeforeCompile
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSignBoost = shared.uSignBoost
    baseOnBeforeCompile(shader)
  }
  return material
}
