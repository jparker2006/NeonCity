// Shared shader surgery for every city material: the per-slot scroll
// offset in the vertex stage, plus optional hooks for window shading.
// vertexMain runs before the instance transform, so it sees raw
// object-space position, normal, and instanceMatrix.
export function patchCityShader(material, shared, opts) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSlotZ = shared.uSlotZ
    shader.uniforms.uTime = shared.uTime
    Object.assign(shader.uniforms, opts.uniforms || {})
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float aSlot;
uniform float uSlotZ[${shared.slots}];
${opts.vertexHead || ''}`
      )
      .replace(
        '#include <project_vertex>',
        `${opts.vertexMain || ''}
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition.z += uSlotZ[ int( aSlot + 0.5 ) ];
${opts.postTransform || ''}
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
${opts.fragmentHead || ''}`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
${opts.fragmentMain || ''}`
      )
  }
  material.customProgramCacheKey = () => `city-${opts.cacheKey}`
}

// Mirror variant snippets: a small animated wobble that grows with
// height (depth below the street once the group flips Y) fakes water
// distortion, and a dim blue-shifted multiply reads as wet asphalt.
export const MIRROR_WOBBLE = `
float wob = sin(mvPosition.z * 0.35 + uTime * 1.7) * 0.12 + sin(mvPosition.x * 0.5 + uTime * 1.1) * 0.08;
mvPosition.x += wob * clamp(mvPosition.y * 0.12, 0.0, 1.4);`

export const MIRROR_DIM = `
diffuseColor.rgb *= uMirrorDim * vec3(0.8, 0.9, 1.15);`
