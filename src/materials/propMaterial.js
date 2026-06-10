import * as THREE from 'three'
import { patchCityShader } from './slotScroll.js'

// Unlit dark material for rooftop props and lamp poles. Scroll patch only.
export function createPropMaterial(cfg, shared) {
  const material = new THREE.MeshBasicMaterial({
    color: 0x0c0f18,
    fog: true
  })
  patchCityShader(material, shared, { cacheKey: 'prop' })
  return material
}
