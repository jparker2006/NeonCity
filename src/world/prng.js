export function hash32(a, b) {
  let h = (a | 0) ^ Math.imul(b | 0, 0x9e3779b1)
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}

export function mulberry32(seed) {
  let s = seed >>> 0
  return function () {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Deterministic stream per chunk: a recycled slot regenerating chunk N
// always produces identical content, and the whole city reproduces from
// the world seed.
export function streamFor(chunkIndex, worldSeed) {
  return mulberry32(hash32(chunkIndex, worldSeed))
}
