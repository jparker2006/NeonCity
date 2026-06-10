// Every tunable lives here. Edit while the dev server runs and HMR
// re-applies live values without losing camera position or city state.
// Structural values (chunk slots, pool sizes) need a manual reload.
export const CONFIG = {
  seed: 1337,

  palette: {
    sky: 0x05060e,
    fog: 0x0e1530,
    neonMagenta: 0xff2d95,
    neonCyan: 0x19e6ff,
    accentAmber: 0xffb347,
    window: 0xb8d0ff,
    building: 0x04050a,
    ground: 0x030408
  },

  fog: {
    density: 0.004
  },

  speed: 14,

  chunk: {
    length: 100,
    slots: 12,
    recycleZ: 150
  },

  pools: {
    corridorPerSlot: 36,
    skylinePerSlot: 56,
    signsPerSlot: 14,
    lampsPerSlot: 12,
    antennasPerSlot: 12,
    tanksPerSlot: 8
  },

  sign: {
    boost: 4.0
  },

  street: {
    mirrorDim: 0.35
  },

  vehicles: {
    count: 8
  },

  rain: {
    count: 6000,
    fall: 22,
    wind: 1.5,
    length: 1.15,
    width: 0.022,
    alpha: 0.36,
    volume: [70, 56, 90]
  },

  post: {
    bloomIntensity: 0.9,
    bloomRadius: 0.7,
    bloomThreshold: 1.0,
    caOffset: 0.0012,
    vignetteDarkness: 0.35,
    vignetteOffset: 0.3,
    grain: 0.05,
    exposure: 1.1
  },

  city: {
    boulevardHalf: 19
  },

  camera: {
    fov: 58,
    near: 0.1,
    far: 1500,
    baseAltitude: 17,
    // [amplitude, frequency, phase] sine terms, summed.
    // Irrational frequency ratios keep the path from ever repeating.
    driftX: [
      [4.5, 0.05, 0],
      [2.0, 0.113, 1.7],
      [0.8, 0.227, 4.1]
    ],
    driftY: [
      [8.0, 0.023, 0],
      [2.5, 0.061, 0.9]
    ],
    yawGain: 0.35,
    rollGain: 0.9,
    rollMax: 0.09,
    pitchGain: 0.25,
    pitchBase: -0.02
  },

  dprCap: 1.5
}
