// Debug overlay, enabled with ?debug in the URL. Reads renderer.info after
// the frame renders, so autoReset has not wiped the counts yet.
export function createStats(renderer, getScale) {
  if (!new URLSearchParams(window.location.search).has('debug')) {
    return { tick() {} }
  }
  const el = document.createElement('div')
  el.id = 'stats'
  el.style.cssText =
    'position:fixed;top:8px;left:8px;color:#9fb8c8;font:12px/1.5 monospace;' +
    'z-index:10;white-space:pre;pointer-events:none;text-shadow:0 1px 2px #000'
  document.body.appendChild(el)

  let ema = 16.7
  let acc = 0
  return {
    tick(dt) {
      ema += (dt * 1000 - ema) * 0.05
      acc += dt
      if (acc < 0.25) return
      acc = 0
      const r = renderer.info.render
      el.textContent =
        `${(1000 / ema).toFixed(0)} fps  ${ema.toFixed(1)} ms\n` +
        `calls ${r.calls}  tris ${(r.triangles / 1000).toFixed(1)}k\n` +
        `scale ${(getScale ? getScale() : 1).toFixed(2)}`
    }
  }
}
