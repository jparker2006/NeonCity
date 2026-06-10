import * as THREE from 'three'
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  BloomEffect,
  ChromaticAberrationEffect,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
  NoiseEffect,
  BlendFunction
} from 'postprocessing'

// One render pass plus one merged effect pass. Order inside the pass:
// bloom samples linear HDR before the tone curve, grain lands after it
// so it survives and dithers the dark gradients. The renderer itself
// must keep toneMapping = NoToneMapping or the curve applies twice.
export function createPost(renderer, scene, camera, cfg) {
  const composer = new EffectComposer(renderer, {
    frameBufferType: THREE.HalfFloatType
  })
  composer.addPass(new RenderPass(scene, camera))

  const bloom = new BloomEffect({
    mipmapBlur: true,
    intensity: cfg.post.bloomIntensity,
    radius: cfg.post.bloomRadius,
    luminanceThreshold: cfg.post.bloomThreshold,
    luminanceSmoothing: 0.1
  })
  const aberration = new ChromaticAberrationEffect({
    offset: new THREE.Vector2(cfg.post.caOffset, cfg.post.caOffset),
    radialModulation: true,
    modulationOffset: 0.6
  })
  const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC })
  const vignette = new VignetteEffect({
    darkness: cfg.post.vignetteDarkness,
    offset: cfg.post.vignetteOffset
  })
  const grain = new NoiseEffect({
    blendFunction: BlendFunction.OVERLAY,
    premultiply: true
  })
  grain.blendMode.opacity.value = cfg.post.grain

  composer.addPass(new EffectPass(camera, bloom, aberration, tone, vignette, grain))
  renderer.toneMappingExposure = cfg.post.exposure

  return { composer, bloom, aberration, tone, vignette, grain }
}

export function applyPostConfig(post, renderer, cfg) {
  post.bloom.intensity = cfg.post.bloomIntensity
  post.bloom.mipmapBlurPass.radius = cfg.post.bloomRadius
  post.bloom.luminanceMaterial.threshold = cfg.post.bloomThreshold
  post.aberration.offset.set(cfg.post.caOffset, cfg.post.caOffset)
  post.vignette.darkness = cfg.post.vignetteDarkness
  post.vignette.offset = cfg.post.vignetteOffset
  post.grain.blendMode.opacity.value = cfg.post.grain
  renderer.toneMappingExposure = cfg.post.exposure
}
