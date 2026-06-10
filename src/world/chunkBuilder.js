import { buildChunkLayout } from './layout.js'
import { writeSlice } from '../pools/pools.js'

export function bakeChunk(pools, cfg, slot, chunkIndex) {
  const layout = buildChunkLayout(chunkIndex, cfg)
  writeSlice(pools.corridor, slot, layout.corridor)
  writeSlice(pools.skyline, slot, layout.skyline)
  writeSlice(pools.signs, slot, layout.signs)
  writeSlice(pools.lampPoles, slot, layout.lampPoles)
  writeSlice(pools.lampHeads, slot, layout.lampHeads)
  writeSlice(pools.antennas, slot, layout.antennas)
  writeSlice(pools.tanks, slot, layout.tanks)
}
