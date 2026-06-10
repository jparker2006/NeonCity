import * as THREE from 'three'
import { createBuildingMaterial } from '../materials/buildingMaterial.js'
import { createSkylineMaterial } from '../materials/skylineMaterial.js'

const _m = new THREE.Matrix4()
const _zero = new THREE.Matrix4().makeScale(0, 0, 0)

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

  const seedAttr = new THREE.InstancedBufferAttribute(new Float32Array(count), 1)
  seedAttr.setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute('aSeed', seedAttr)

  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, _zero)

  return { mesh, perSlot }
}

export function writeSlice(pool, slot, boxes) {
  const { mesh, perSlot } = pool
  const base = slot * perSlot
  const n = Math.min(boxes.length, perSlot)
  const seedAttr = mesh.geometry.getAttribute('aSeed')
  for (let i = 0; i < n; i++) {
    const b = boxes[i]
    _m.makeScale(b.sx, b.sy, b.sz)
    _m.setPosition(b.x, b.y, b.z)
    mesh.setMatrixAt(base + i, _m)
    seedAttr.array[base + i] = b.seed || 0
  }
  for (let i = n; i < perSlot; i++) {
    mesh.setMatrixAt(base + i, _zero)
  }
  mesh.instanceMatrix.addUpdateRange(base * 16, perSlot * 16)
  mesh.instanceMatrix.needsUpdate = true
  seedAttr.addUpdateRange(base, perSlot)
  seedAttr.needsUpdate = true
}

export function createPools(cfg) {
  const slots = cfg.chunk.slots
  const shared = {
    slots,
    uSlotZ: { value: new Float32Array(slots) },
    uTime: { value: 0 }
  }

  const buildingMaterial = createBuildingMaterial(cfg, shared)
  const skylineMaterial = createSkylineMaterial(cfg, shared)

  const corridor = makePool(
    new THREE.BoxGeometry(1, 1, 1),
    buildingMaterial,
    cfg.pools.corridorPerSlot,
    slots
  )
  const skyline = makePool(
    new THREE.BoxGeometry(1, 1, 1),
    skylineMaterial,
    cfg.pools.skylinePerSlot,
    slots
  )

  return {
    shared,
    uSlotZ: shared.uSlotZ,
    buildingMaterial,
    skylineMaterial,
    corridor,
    skyline,
    meshes: [corridor.mesh, skyline.mesh]
  }
}
