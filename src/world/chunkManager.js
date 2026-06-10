import { bakeChunk } from './chunkBuilder.js'

// Ring of chunk slots. Each slot owns a fixed instance slice in every pool
// and a world Z offset in uSlotZ. Content is baked in chunk-local space,
// so recycling a slot only rewrites its slices and jumps its offset back
// by the full ring span. The camera never travels.
export class ChunkManager {
  constructor(cfg, pools) {
    this.cfg = cfg
    this.pools = pools
    this.slotZ = pools.uSlotZ.value
    this.chunkOf = new Int32Array(cfg.chunk.slots)
    this.queue = []
    this.scrollTotal = 0
  }

  init() {
    const { length: L, slots } = this.cfg.chunk
    for (let m = 0; m < slots; m++) {
      this.slotZ[m] = 100 - m * L
      this.chunkOf[m] = m
      bakeChunk(this.pools, this.cfg, m, m)
    }
  }

  update(scrollDelta) {
    const { length: L, slots, recycleZ } = this.cfg.chunk
    const span = slots * L
    // Puddle noise has world period 300, so the wrapped scroll is seamless.
    this.scrollTotal = (this.scrollTotal + scrollDelta) % 300
    this.pools.shared.uPuddleScroll.value = this.scrollTotal
    for (let m = 0; m < slots; m++) {
      this.slotZ[m] += scrollDelta
      if (this.slotZ[m] >= recycleZ) {
        this.slotZ[m] -= span
        this.chunkOf[m] += slots
        this.queue.push(m)
      }
    }
    // One rebake per frame keeps recycle cost off any single frame.
    // The slot just jumped to the far end of the fog, so a few frames
    // of stale content are invisible.
    if (this.queue.length > 0) {
      const m = this.queue.shift()
      bakeChunk(this.pools, this.cfg, m, this.chunkOf[m])
    }
  }
}
