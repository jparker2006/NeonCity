import { streamFor } from './prng.js'

const MAGENTA = [1.0, 0.176, 0.584]
const CYAN = [0.098, 0.902, 1.0]
const AMBER = [1.0, 0.702, 0.278]
const LAMP = [1.0, 0.62, 0.3]

function pickSignColor(r) {
  if (r < 0.1) return AMBER
  if (r < 0.58) return MAGENTA
  return CYAN
}

// Generates the full content description for one chunk. The rng stream
// is a pure function of (chunkIndex, seed), so a recycled slot rebaking
// the same chunkIndex always reproduces identical content.
export function buildChunkLayout(chunkIndex, cfg) {
  const rng = streamFor(chunkIndex, cfg.seed)
  const L = cfg.chunk.length
  const bh = cfg.city.boulevardHalf
  const corridor = []
  const skyline = []
  const signs = []
  const lamps = []
  const antennas = []
  const tanks = []

  for (const side of [-1, 1]) {
    let z = rng() * 6
    while (z < L - 12) {
      const lotW = 12 + rng() * 12
      if (z + lotW > L - 2) break
      const depth = 14 + rng() * 12
      let height = 18 + rng() * rng() * 80
      if (rng() < 0.08) height = height * 1.6 + 30
      const front = bh + 2 + rng() * 5
      const x = side * (front + depth / 2)
      const zc = -(z + lotW / 2)
      // Towers rise in 1 to 3 tiers with shrinking footprints, the
      // classic stepped-setback silhouette.
      const tiers = height > 40 ? 1 + Math.floor(rng() * 2.6) : 1
      let baseY = 0
      let left = height
      let sx = depth
      let sz = lotW
      for (let i = 0; i < tiers; i++) {
        const tierH = i === tiers - 1 ? left : left * (0.45 + rng() * 0.25)
        corridor.push({
          x,
          y: baseY + tierH / 2,
          z: zc,
          sx,
          sy: tierH,
          sz,
          seed: 1 + rng() * 255
        })
        baseY += tierH
        left -= tierH
        sx *= 0.68 + rng() * 0.16
        sz *= 0.68 + rng() * 0.16
      }

      // Signage on the facade front. Mostly vertical blades facing down
      // the boulevard, some wall panels facing across it.
      const signCount = (rng() < 0.85 ? 1 : 0) + (rng() < 0.4 ? 1 : 0)
      for (let i = 0; i < signCount; i++) {
        const vertical = rng() < 0.7
        const w = vertical ? 1.6 + rng() * 2.4 : 5 + rng() * 9
        const h = vertical ? 5 + rng() * 12 : 1.6 + rng() * 2.2
        const yTop = Math.min(height * 0.85, 36)
        const y = Math.min(4 + rng() * 28, yTop) + h / 2
        const styleR = rng()
        signs.push({
          x: side * (front - 0.6),
          y,
          z: zc + (rng() - 0.5) * lotW * 0.6,
          sx: w,
          sy: h,
          sz: 1,
          rotY: rng() < 0.3 ? Math.PI / 2 : 0,
          color: pickSignColor(rng()),
          seed: rng(),
          aux: styleR < 0.45 ? 0 : styleR < 0.85 ? 1 : 2
        })
      }

      // Rooftop props on the top tier.
      const antennaR = rng()
      const antennaH = 3 + rng() * 7
      const ax = (rng() - 0.5) * sx * 0.5
      const az = (rng() - 0.5) * sz * 0.5
      if (height > 30 && antennaR < 0.5) {
        antennas.push({
          x: x + ax,
          y: height + antennaH / 2,
          z: zc + az,
          sx: 0.25,
          sy: antennaH,
          sz: 0.25
        })
      }
      const tankR = rng()
      const tankD = 2.8 + rng() * 2
      const tankH = 2.2 + rng() * 1.5
      const tx = (rng() - 0.5) * sx * 0.4
      const tz = (rng() - 0.5) * sz * 0.4
      if (height > 20 && height < 60 && tankR < 0.35) {
        tanks.push({
          x: x + tx,
          y: height + tankH / 2,
          z: zc + tz,
          sx: tankD,
          sy: tankH,
          sz: tankD
        })
      }

      z += lotW + 2 + rng() * 8
    }
  }

  // Street lamps along both sidewalk edges.
  for (const side of [-1, 1]) {
    let z = 4 + rng() * 8
    while (z < L - 4) {
      lamps.push({
        x: side * (bh - 3),
        y: 0,
        z: -z,
        seed: rng()
      })
      z += 20 + rng() * 8
    }
  }

  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      const baseX = 48 + row * 38
      let z = rng() * 10
      while (z < L - 8) {
        const sx = 14 + rng() * 16
        const sz = 14 + rng() * 16
        const skip = rng() > 0.82
        const height = 24 + Math.pow(rng(), 1.6) * (90 + row * 35)
        const jitter = (rng() - 0.5) * 22
        const seed = 1 + rng() * 255
        if (!skip) {
          skyline.push({
            x: side * (baseX + jitter),
            y: height / 2,
            z: -(z + sz / 2),
            sx,
            sy: height,
            sz,
            seed
          })
        }
        z += sz + 6 + rng() * 14
      }
    }
  }

  for (const side of [-1, 1]) {
    const spawn = rng() < 0.5
    const height = 130 + rng() * 110
    const x = side * (190 + rng() * 70)
    const z = -rng() * L
    const sx = 26 + rng() * 18
    const sz = 26 + rng() * 18
    const seed = 1 + rng() * 255
    if (spawn) {
      skyline.push({ x, y: height / 2, z, sx, sy: height, sz, seed })
    }
  }

  const lampPoles = lamps.map((l) => ({
    x: l.x,
    y: 3.5,
    z: l.z,
    sx: 0.25,
    sy: 7,
    sz: 0.25
  }))
  const lampHeads = lamps.map((l) => ({
    x: l.x - Math.sign(l.x) * 0.9,
    y: 7.1,
    z: l.z,
    sx: 1.5,
    sy: 0.3,
    sz: 0.5,
    color: LAMP,
    seed: l.seed,
    aux: 0
  }))

  return { corridor, skyline, signs, lampPoles, lampHeads, antennas, tanks }
}
