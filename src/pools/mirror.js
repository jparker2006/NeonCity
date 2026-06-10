import * as THREE from 'three'
import { createBuildingMaterial } from '../materials/buildingMaterial.js'
import { createSkylineMaterial } from '../materials/skylineMaterial.js'
import { createNeonSignMaterial } from '../materials/neonSignMaterial.js'

// The fake reflection: flipped clones of the emissive pools, sharing
// geometry and every instance buffer with the originals, so a slice
// rebake updates both for free. This file is the single owner of clone
// wiring; replacing or resizing an attribute anywhere else would
// silently desync the pair. Rain and vehicles are not cloned (locked
// scope cut). Materials stay FrontSide: three flips winding by itself
// for negative-determinant world matrices.
function mirrorClone(srcMesh, material) {
  const m = new THREE.InstancedMesh(srcMesh.geometry, material, srcMesh.count)
  m.instanceMatrix = srcMesh.instanceMatrix
  if (srcMesh.instanceColor) m.instanceColor = srcMesh.instanceColor
  m.frustumCulled = false
  m.renderOrder = -2
  return m
}

export function createMirror(pools, cfg, shared) {
  const group = new THREE.Group()
  group.scale.y = -1

  const buildingMirror = createBuildingMaterial(cfg, shared, true)
  const skylineMirror = createSkylineMaterial(cfg, shared, true)
  const neonMirror = createNeonSignMaterial(cfg, shared, true)

  group.add(mirrorClone(pools.corridor.mesh, buildingMirror))
  group.add(mirrorClone(pools.skyline.mesh, skylineMirror))
  group.add(mirrorClone(pools.signs.mesh, neonMirror))
  group.add(mirrorClone(pools.lampHeads.mesh, neonMirror))

  return group
}
