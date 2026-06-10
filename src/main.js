import * as THREE from 'three'
import { CONFIG } from './config.js'
import { createRenderer } from './core/renderer.js'
import { createStats } from './core/stats.js'
import { createPools } from './pools/pools.js'
import { ChunkManager } from './world/chunkManager.js'
import { flightPose } from './camera/flightPath.js'
import { createPost, applyPostConfig } from './fx/post.js'
import { createResolution } from './core/resolution.js'
import { createMirror } from './pools/mirror.js'
import { createStreetMaterial } from './materials/streetMaterial.js'
import { createRain } from './fx/rain.js'
import { createVehicles } from './fx/vehicles.js'
import { createHud } from './ui/hud.js'
import { createAmbience } from './audio/ambience.js'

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

scene.add(createMirror(pools, cfg, pools.shared))

const streetMaterial = createStreetMaterial(cfg, pools.shared)
const street = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1600), streetMaterial)
street.rotation.x = -Math.PI / 2
street.position.z = -550
// After the mirror (-2), before everything else; seals y < 0 via depth.
street.renderOrder = -1
scene.add(street)

const rain = createRain(cfg, pools.shared)
scene.add(rain.mesh)

const vehicles = createVehicles(cfg)
scene.add(vehicles.mesh)

const chunks = new ChunkManager(cfg, pools)
chunks.init()

const post = createPost(renderer, scene, camera, cfg)
const resolution = createResolution(renderer, post.composer, cfg)
const stats = createStats(renderer, () => resolution.scale)

const controls = { paused: false, speedMul: 1, altBias: 0 }
const ambience = createAmbience()
const hud = createHud(controls, {
  toggleAudio: () => ambience.toggle()
})
hud.fadeIn()

// The composer renders several internal passes per frame; autoReset
// would leave info holding only the last one.
renderer.info.autoReset = false

let t = 0
let timeScale = 1
let speedSm = 1
let altSm = 0
let last = performance.now()
renderer.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min((now - last) / 1000, 0.1)
  last = now

  // Critically damped smoothing: pause eases, speed and altitude
  // changes glide, nothing ever steps.
  timeScale += ((controls.paused ? 0 : 1) - timeScale) * (1 - Math.exp(-5 * dt))
  speedSm += (controls.speedMul - speedSm) * (1 - Math.exp(-3 * dt))
  altSm += (controls.altBias - altSm) * (1 - Math.exp(-2 * dt))

  const sdt = dt * timeScale
  t += sdt
  renderer.info.reset()

  const effSpeed = cfg.speed * speedSm
  chunks.update(effSpeed * sdt)
  pools.shared.uTime.value = t
  flightPose(t, cfg.camera, camera, altSm)
  rain.update(camera, effSpeed)
  vehicles.update(sdt)
  post.composer.render(dt)
  resolution.tick(dt)
  stats.tick(dt)
})

if (new URLSearchParams(window.location.search).has('debug')) {
  window.__neon = {
    scene,
    chunks,
    renderer,
    camera,
    pools,
    post,
    resolution,
    street,
    rain,
    vehicles,
    controls,
    ambience,
    getConfig: () => cfg
  }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
  resolution.resize()
})

function applyConfig(next) {
  cfg = next
  scene.background.setHex(cfg.palette.fog)
  scene.fog.color.setHex(cfg.palette.fog)
  scene.fog.density = cfg.fog.density
  pools.buildingMaterial.color.setHex(cfg.palette.building)
  pools.skylineMaterial.color.setHex(cfg.palette.building)
  pools.shared.uSignBoost.value = cfg.sign.boost
  pools.shared.uMirrorDim.value = cfg.street.mirrorDim
  streetMaterial.uniforms.uBase.value.setHex(cfg.palette.ground)
  streetMaterial.uniforms.uFogColor.value.setHex(cfg.palette.fog)
  streetMaterial.uniforms.uFogDensity.value = cfg.fog.density
  const ru = rain.material.uniforms
  ru.uFall.value = cfg.rain.fall
  ru.uWind.value = cfg.rain.wind
  ru.uLen.value = cfg.rain.length
  ru.uWidth.value = cfg.rain.width
  ru.uAlpha.value = cfg.rain.alpha
  ru.uVolume.value.set(...cfg.rain.volume)
  ru.uFogDensity.value = cfg.fog.density
  applyPostConfig(post, renderer, cfg)
  groundMaterial.color.setHex(cfg.palette.ground)
  camera.fov = cfg.camera.fov
  camera.updateProjectionMatrix()
}

if (import.meta.hot) {
  import.meta.hot.accept('./config.js', (mod) => {
    if (mod) applyConfig(mod.CONFIG)
  })
}
