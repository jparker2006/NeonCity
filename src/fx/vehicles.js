import * as THREE from 'three'
import { mulberry32 } from '../world/prng.js'

// Sparse aircraft drifting between distant towers. Each craft is two
// instances of one pool: a bright head and a long dim tail that bloom
// turns into a light trail. They live in world space (not the scrolled
// city), cross the boulevard on lateral lanes deep in the fog, and
// their color ramps to black near the lane ends so spawn and despawn
// always happen fully swallowed.
const COLORS = [
  [2.2, 2.0, 1.8],
  [2.5, 0.5, 0.4],
  [2.4, 1.5, 0.6]
]
const LANE_X = 320
const FADE_START = 260

export function createVehicles(cfg) {
  const count = cfg.vehicles.count
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true }),
    count * 2
  )
  mesh.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(count * 2 * 3).fill(1),
    3
  )
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage)

  const rng = mulberry32(cfg.seed ^ 0x564548)
  const crafts = []

  function respawn(c) {
    const dirX = rng() < 0.5 ? 1 : -1
    c.x = -dirX * (LANE_X - rng() * 30)
    c.y = 40 + rng() * 80
    c.z = -(120 + rng() * 330)
    c.vx = dirX * (9 + rng() * 14)
    c.vz = cfg.speed * (0.25 + rng() * 0.6)
    c.color = COLORS[Math.floor(rng() * COLORS.length)]
    c.trail = 4 + rng() * 5
  }
  for (let i = 0; i < count; i++) {
    const c = {}
    respawn(c)
    c.x = (rng() * 2 - 1) * LANE_X
    crafts.push(c)
  }

  const m = new THREE.Matrix4()
  const color = new THREE.Color()

  return {
    mesh,
    update(dt) {
      for (let i = 0; i < crafts.length; i++) {
        const c = crafts[i]
        c.x += c.vx * dt
        c.z += c.vz * dt
        if (Math.abs(c.x) > LANE_X || c.z > -60) respawn(c)

        const fade = 1 - THREE.MathUtils.smoothstep(Math.abs(c.x), FADE_START, LANE_X)
        const dir = Math.sign(c.vx)

        m.makeScale(1.4, 0.45, 0.45)
        m.setPosition(c.x, c.y, c.z)
        mesh.setMatrixAt(i * 2, m)
        color.setRGB(c.color[0] * fade, c.color[1] * fade, c.color[2] * fade)
        mesh.setColorAt(i * 2, color)

        m.makeScale(c.trail, 0.16, 0.16)
        m.setPosition(c.x - dir * (0.7 + c.trail / 2), c.y, c.z)
        mesh.setMatrixAt(i * 2 + 1, m)
        color.multiplyScalar(0.4)
        mesh.setColorAt(i * 2 + 1, color)
      }
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor.needsUpdate = true
    }
  }
}
