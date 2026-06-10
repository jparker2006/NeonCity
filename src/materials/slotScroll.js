// Shared shader surgery for every city material: the per-slot scroll
// offset in the vertex stage, plus optional hooks for window shading.
// vertexMain runs before the instance transform, so it sees raw
// object-space position, normal, and instanceMatrix.
export function patchCityShader(material, shared, opts) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSlotZ = shared.uSlotZ
    shader.uniforms.uTime = shared.uTime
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
