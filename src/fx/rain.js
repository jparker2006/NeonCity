import * as THREE from 'three'
import { mulberry32 } from '../world/prng.js'
import { createRainMaterial } from '../materials/rainMaterial.js'

export function createRain(cfg, shared) {
  const quad = new THREE.PlaneGeometry(1, 1)
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.index = quad.index
  geometry.setAttribute('position', quad.getAttribute('position'))
  geometry.setAttribute('uv', quad.getAttribute('uv'))
  geometry.instanceCount = cfg.rain.count

  const rng = mulberry32(cfg.seed ^ 0x52414e)
  const seeds = new Float32Array(cfg.rain.count * 4)
  for (let i = 0; i < seeds.length; i++) seeds[i] = rng()
  geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4))

  const material = createRainMaterial(cfg, shared)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 10

  return {
    mesh,
    material,
    update(camera, scrollSpeed) {
      material.uniforms.uCamPos.value.copy(camera.position)
      material.uniforms.uScrollSpeed.value = scrollSpeed
    }
  }
}
