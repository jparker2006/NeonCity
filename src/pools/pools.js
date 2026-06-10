import * as THREE from 'three'
import { createBuildingMaterial } from '../materials/buildingMaterial.js'
import { createSkylineMaterial } from '../materials/skylineMaterial.js'
import { createNeonSignMaterial } from '../materials/neonSignMaterial.js'
import { createPropMaterial } from '../materials/propMaterial.js'

const _m = new THREE.Matrix4()
const _zero = new THREE.Matrix4().makeScale(0, 0, 0)
const _p = new THREE.Vector3()
const _q = new THREE.Quaternion()
const _s = new THREE.Vector3()
const _yAxis = new THREE.Vector3(0, 1, 0)

function makePool(geometry, material, perSlot, slots, withColor) {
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

  const auxAttr = new THREE.InstancedBufferAttribute(new Float32Array(count), 1)
  auxAttr.setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute('aAux', auxAttr)

  if (withColor) {
    mesh.instanceColor = new THREE.InstancedBufferAttribute(
      new Float32Array(count * 3).fill(1),
      3
    )
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage)
  }

  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, _zero)

  return { mesh, perSlot }
}

export function writeSlice(pool, slot, items) {
  const { mesh, perSlot } = pool
  const base = slot * perSlot
  const n = Math.min(items.length, perSlot)
  const seedAttr = mesh.geometry.getAttribute('aSeed')
  const auxAttr = mesh.geometry.getAttribute('aAux')
  for (let i = 0; i < n; i++) {
    const b = items[i]
    _p.set(b.x, b.y, b.z)
    _q.setFromAxisAngle(_yAxis, b.rotY || 0)
    _s.set(b.sx, b.sy, b.sz)
    _m.compose(_p, _q, _s)
    mesh.setMatrixAt(base + i, _m)
    seedAttr.array[base + i] = b.seed || 0
    auxAttr.array[base + i] = b.aux || 0
    if (mesh.instanceColor && b.color) {
      mesh.instanceColor.array[(base + i) * 3] = b.color[0]
      mesh.instanceColor.array[(base + i) * 3 + 1] = b.color[1]
      mesh.instanceColor.array[(base + i) * 3 + 2] = b.color[2]
    }
  }
  for (let i = n; i < perSlot; i++) {
    mesh.setMatrixAt(base + i, _zero)
  }
  mesh.instanceMatrix.addUpdateRange(base * 16, perSlot * 16)
  mesh.instanceMatrix.needsUpdate = true
  seedAttr.addUpdateRange(base, perSlot)
  seedAttr.needsUpdate = true
  auxAttr.addUpdateRange(base, perSlot)
  auxAttr.needsUpdate = true
  if (mesh.instanceColor) {
    mesh.instanceColor.addUpdateRange(base * 3, perSlot * 3)
    mesh.instanceColor.needsUpdate = true
  }
}

export function createPools(cfg) {
  const slots = cfg.chunk.slots
  const shared = {
    slots,
    uSlotZ: { value: new Float32Array(slots) },
    uTime: { value: 0 },
    uSignBoost: { value: cfg.sign.boost },
    uMirrorDim: { value: cfg.street.mirrorDim },
    uPuddleScroll: { value: 0 }
  }

  const buildingMaterial = createBuildingMaterial(cfg, shared)
  const skylineMaterial = createSkylineMaterial(cfg, shared)
  const neonMaterial = createNeonSignMaterial(cfg, shared)
  const propMaterial = createPropMaterial(cfg, shared)

  const box = () => new THREE.BoxGeometry(1, 1, 1)
  const p = cfg.pools

  const corridor = makePool(box(), buildingMaterial, p.corridorPerSlot, slots)
  const skyline = makePool(box(), skylineMaterial, p.skylinePerSlot, slots)
  const signs = makePool(new THREE.PlaneGeometry(1, 1), neonMaterial, p.signsPerSlot, slots, true)
  const lampPoles = makePool(box(), propMaterial, p.lampsPerSlot, slots)
  const lampHeads = makePool(box(), neonMaterial, p.lampsPerSlot, slots, true)
  const antennas = makePool(box(), propMaterial, p.antennasPerSlot, slots)
  const tanks = makePool(
    new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    propMaterial,
    p.tanksPerSlot,
    slots
  )

  return {
    shared,
    uSlotZ: shared.uSlotZ,
    buildingMaterial,
    skylineMaterial,
    neonMaterial,
    propMaterial,
    corridor,
    skyline,
    signs,
    lampPoles,
    lampHeads,
    antennas,
    tanks,
    meshes: [
      corridor.mesh,
      skyline.mesh,
      signs.mesh,
      lampPoles.mesh,
      lampHeads.mesh,
      antennas.mesh,
      tanks.mesh
    ]
  }
}
