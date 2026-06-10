import * as THREE from 'three'

const _m = new THREE.Matrix4()
const _zero = new THREE.Matrix4().makeScale(0, 0, 0)

// All city geometry scrolls via uSlotZ, a per-slot world Z offset indexed
// by the aSlot instance attribute. Offsets stay within one ring span so
// shader-side numbers never grow and float precision never degrades.
function patchSlotScroll(material, uSlotZ, slots) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSlotZ = uSlotZ
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float aSlot;
uniform float uSlotZ[${slots}];`
      )
      .replace(
        '#include <project_vertex>',
        `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition.z += uSlotZ[ int( aSlot + 0.5 ) ];
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`
      )
  }
  material.customProgramCacheKey = () => `slot-scroll-${slots}`
}

function makePool(geometry, material, perSlot, slots) {
  const count = perSlot * slots
  const mesh = new THREE.InstancedMesh(geometry, material, count)
  // Bounding volumes ignore the shader-side slot offset, so culling would
  // drop pools that are actually on screen. Never enable it on scrolled pools.
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)

  const slotData = new Float32Array(count)
  for (let s = 0; s < slots; s++) slotData.fill(s, s * perSlot, (s + 1) * perSlot)
  geometry.setAttribute('aSlot', new THREE.InstancedBufferAttribute(slotData, 1))

  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, _zero)

  return { mesh, perSlot }
}

export function writeSlice(pool, slot, boxes) {
  const { mesh, perSlot } = pool
  const base = slot * perSlot
  const n = Math.min(boxes.length, perSlot)
  for (let i = 0; i < n; i++) {
    const b = boxes[i]
    _m.makeScale(b.sx, b.sy, b.sz)
    _m.setPosition(b.x, b.y, b.z)
    mesh.setMatrixAt(base + i, _m)
  }
  for (let i = n; i < perSlot; i++) {
    mesh.setMatrixAt(base + i, _zero)
  }
  mesh.instanceMatrix.addUpdateRange(base * 16, perSlot * 16)
  mesh.instanceMatrix.needsUpdate = true
}

export function createPools(cfg) {
  const slots = cfg.chunk.slots
  const uSlotZ = { value: new Float32Array(slots) }

  const cityMaterial = new THREE.MeshBasicMaterial({
    color: cfg.palette.building,
    fog: true
  })
  patchSlotScroll(cityMaterial, uSlotZ, slots)

  const corridor = makePool(
    new THREE.BoxGeometry(1, 1, 1),
    cityMaterial,
    cfg.pools.corridorPerSlot,
    slots
  )
  const skyline = makePool(
    new THREE.BoxGeometry(1, 1, 1),
    cityMaterial,
    cfg.pools.skylinePerSlot,
    slots
  )

  return {
    uSlotZ,
    cityMaterial,
    corridor,
    skyline,
    meshes: [corridor.mesh, skyline.mesh]
  }
}
