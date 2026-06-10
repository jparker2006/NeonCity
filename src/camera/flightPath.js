function evalSines(terms, t) {
  let v = 0
  let dv = 0
  for (let i = 0; i < terms.length; i++) {
    const a = terms[i][0]
    const f = terms[i][1]
    const p = terms[i][2]
    v += a * Math.sin(f * t + p)
    dv += a * f * Math.cos(f * t + p)
  }
  return [v, dv]
}

// Layered sines with analytic derivatives: banking and yaw are computed
// from the same functions as the drift, so they stay phase-locked and
// every derivative is continuous. No shake, only drift.
export function flightPose(t, cam, camera, altBias = 0) {
  const [x, dx] = evalSines(cam.driftX, t)
  const [ySwell, dy] = evalSines(cam.driftY, t)

  const y = Math.max(cam.baseAltitude + ySwell + altBias, 5)
  camera.position.set(x, y, 0)

  const roll = Math.max(-cam.rollMax, Math.min(cam.rollMax, -cam.rollGain * dx))
  camera.rotation.set(
    cam.pitchBase + cam.pitchGain * dy,
    -cam.yawGain * dx,
    roll
  )
}
