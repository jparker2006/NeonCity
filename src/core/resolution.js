// Adaptive render scale on top of the capped device pixel ratio.
// Steps down fast when frame time stays over budget, recovers slowly,
// and never touches visual features. Asymmetric thresholds plus dwell
// times prevent oscillation.
export function createResolution(renderer, composer, cfg) {
  let scale = 1
  let ema = 16.7
  let overTime = 0
  let underTime = 0
  let sinceStep = 1e9

  function apply() {
    const dpr = Math.min(window.devicePixelRatio, cfg.dprCap)
    renderer.setPixelRatio(dpr * scale)
    composer.setSize(window.innerWidth, window.innerHeight)
  }
  apply()

  return {
    get scale() {
      return scale
    },
    resize: apply,
    tick(dt) {
      const ms = dt * 1000
      if (ms > 100) return
      ema += (ms - ema) * 0.1
      sinceStep += dt

      // A vsync-locked 60fps frame reports ~16.7ms between RAFs, so the
      // recovery threshold must sit just above that line, not below it.
      if (ema > 17.5) {
        overTime += dt
        underTime = 0
      } else if (ema < 16.9) {
        underTime += dt
        overTime = 0
      } else {
        overTime = 0
        underTime = 0
      }

      if (sinceStep < 3) return
      if (overTime > 2 && scale > 0.67) {
        scale = Math.max(0.67, scale - 0.125)
        sinceStep = 0
        apply()
      } else if (underTime > 12 && scale < 1) {
        scale = Math.min(1, scale + 0.0625)
        sinceStep = 0
        apply()
      }
    }
  }
}
