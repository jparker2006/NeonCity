// Procedural ambience, no audio files: rain hiss is bandpassed looping
// noise with a slow swell LFO, the city hum is the same noise through
// two high-Q bandpasses plus a faint detuning 50Hz sine. Everything is
// created lazily inside the first user gesture (the speaker toggle),
// so autoplay policy never complains. Master gain ramps over 1.2s.
export function createAmbience() {
  let ctx = null
  let master = null
  let on = false

  function build() {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)

    const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = noiseBuf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

    const rainSrc = ctx.createBufferSource()
    rainSrc.buffer = noiseBuf
    rainSrc.loop = true
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 1500
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 9000
    const rainGain = ctx.createGain()
    rainGain.gain.value = 0.42
    rainSrc.connect(hp).connect(lp).connect(rainGain).connect(master)

    const swell = ctx.createOscillator()
    swell.frequency.value = 0.08
    const swellAmt = ctx.createGain()
    swellAmt.gain.value = 0.1
    swell.connect(swellAmt).connect(rainGain.gain)

    const humSrc = ctx.createBufferSource()
    humSrc.buffer = noiseBuf
    humSrc.loop = true
    humSrc.playbackRate.value = 0.91
    const humMix = ctx.createGain()
    humMix.gain.value = 3.2
    for (const freq of [55, 110]) {
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = freq
      bp.Q.value = 12
      humSrc.connect(bp).connect(humMix)
    }
    humMix.connect(master)

    const sine = ctx.createOscillator()
    sine.frequency.value = 50
    const sineGain = ctx.createGain()
    sineGain.gain.value = 0.018
    sine.connect(sineGain).connect(master)
    const drift = ctx.createOscillator()
    drift.frequency.value = 0.05
    const driftAmt = ctx.createGain()
    driftAmt.gain.value = 7
    drift.connect(driftAmt).connect(sine.detune)

    rainSrc.start()
    humSrc.start()
    swell.start()
    sine.start()
    drift.start()
  }

  return {
    toggle() {
      if (!ctx) build()
      if (ctx.state === 'suspended') ctx.resume()
      on = !on
      const t = ctx.currentTime
      master.gain.cancelScheduledValues(t)
      master.gain.setValueAtTime(master.gain.value, t)
      master.gain.linearRampToValueAtTime(on ? 0.32 : 0, t + 1.2)
      return on
    },
    context: () => ctx,
    masterNode: () => master
  }
}
