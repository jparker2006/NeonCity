import * as THREE from 'three'
import { CONFIG } from './config.js'
import { createRenderer } from './core/renderer.js'
import { createStats } from './core/stats.js'
import { createPools } from './pools/pools.js'
import { ChunkManager } from './world/chunkManager.js'
import { flightPose } from './camera/flightPath.js'

let cfg = CONFIG

const renderer = createRenderer(cfg)
const scene = new THREE.Scene()
scene.background = new THREE.Color(cfg.palette.fog)
scene.fog = new THREE.FogExp2(cfg.palette.fog, cfg.fog.density)

const camera = new THREE.PerspectiveCamera(
  cfg.camera.fov,
  window.innerWidth / window.innerHeight,
  cfg.camera.near,
  cfg.camera.far
)
camera.rotation.order = 'YXZ'

const pools = createPools(cfg)
for (const mesh of pools.meshes) scene.add(mesh)

const groundMaterial = new THREE.MeshBasicMaterial({
  color: cfg.palette.ground,
  fog: true
})
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1600), groundMaterial)
ground.rotation.x = -Math.PI / 2
ground.position.z = -550
scene.add(ground)

const chunks = new ChunkManager(cfg, pools)
chunks.init()

const stats = createStats(renderer)

let t = 0
let last = performance.now()
renderer.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min((now - last) / 1000, 0.1)
  last = now
  t += dt

  chunks.update(cfg.speed * dt)
  pools.shared.uTime.value = t
  flightPose(t, cfg.camera, camera)
  renderer.render(scene, camera)
  stats.tick(dt)
})

if (new URLSearchParams(window.location.search).has('debug')) {
  window.__neon = { scene, chunks, renderer, camera, pools, getConfig: () => cfg }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})

function applyConfig(next) {
  cfg = next
  scene.background.setHex(cfg.palette.fog)
  scene.fog.color.setHex(cfg.palette.fog)
  scene.fog.density = cfg.fog.density
  pools.buildingMaterial.color.setHex(cfg.palette.building)
  pools.skylineMaterial.color.setHex(cfg.palette.building)
  pools.shared.uSignBoost.value = cfg.sign.boost
  groundMaterial.color.setHex(cfg.palette.ground)
  camera.fov = cfg.camera.fov
  camera.updateProjectionMatrix()
}

if (import.meta.hot) {
  import.meta.hot.accept('./config.js', (mod) => {
    if (mod) applyConfig(mod.CONFIG)
  })
}
