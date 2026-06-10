import * as THREE from 'three'

export function createRenderer(cfg) {
  // MSAA does not survive the offscreen composer targets, so antialias
  // stays off. Grain and fog mask the difference at the capped dpr.
  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    stencil: false,
    powerPreference: 'high-performance'
  })
  renderer.toneMapping = THREE.NoToneMapping
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, cfg.dprCap))
  renderer.setSize(window.innerWidth, window.innerHeight)
  document.body.appendChild(renderer.domElement)
  return renderer
}
