import { streamFor } from './prng.js'

// Generates the full content description for one chunk. Consumption order
// of the rng stream is fixed (corridor left, corridor right, skyline,
// mega towers) so per-pool rebakes of the same chunkIndex are identical.
export function buildChunkLayout(chunkIndex, cfg) {
  const rng = streamFor(chunkIndex, cfg.seed)
  const L = cfg.chunk.length
  const corridor = []
  const skyline = []

  for (const side of [-1, 1]) {
    let z = rng() * 6
    while (z < L - 12) {
      const lotW = 12 + rng() * 12
      if (z + lotW > L - 2) break
      const depth = 14 + rng() * 12
      let height = 18 + rng() * rng() * 80
      if (rng() < 0.08) height = height * 1.6 + 30
      const x = side * (cfg.city.boulevardHalf + 2 + rng() * 5 + depth / 2)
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
      z += lotW + 2 + rng() * 8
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

  return { corridor, skyline }
}
