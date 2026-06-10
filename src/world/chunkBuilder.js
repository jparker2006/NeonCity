import { buildChunkLayout } from './layout.js'
import { writeSlice } from '../pools/pools.js'

export function bakeChunk(pools, cfg, slot, chunkIndex) {
  const layout = buildChunkLayout(chunkIndex, cfg)
  writeSlice(pools.corridor, slot, layout.corridor)
  writeSlice(pools.skyline, slot, layout.skyline)
}
