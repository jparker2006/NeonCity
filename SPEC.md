# NeonCity Spec

Endless cinematic flythrough of a neon city at night. Browser, Vite + vanilla Three.js, static deploy to Vercel. Portfolio-grade: cinematic mood, 60fps on a mid laptop, atmosphere over geometry detail.

## Locked decisions

### Palette (magenta/cyan classic)
- Base sky: #05060e (near black, blue bias). Fog tint: #0a0f24.
- Neon primaries: #ff2d95 magenta, #19e6ff cyan.
- Accent: #ffb347 sodium amber, sparse (about 10% of signage).
- Windows: #b8d0ff dim cool white with warmth variance.
- Rule: 2 dominant hues + 1 sparse accent, never 4.

### Atmosphere
- Heavy exponential fog (FogExp2, density about 0.004). Buildings swallowed within 500 to 700 units. Near-black sky. Neon is effectively the only light.
- Fog deliberately hides chunk spawn/despawn and LOD seams.

### Camera
- Mid-low endless drift: constant slow forward glide down a boulevard corridor, noise-based lateral drift, gentle banking phase-locked to drift, slow altitude swells between street-skimming and just above low rooflines.
- Endless procedural: the city streams toward the camera in recycled chunks; the camera stays near the origin so float precision never degrades.
- Smooth drift only. No shake.

### City
- Detailed corridor + cheap skyline. Corridor: signage, lit window grids, rooftop antennas and water tanks, street lamps, varied footprints with setbacks (stacked boxes). Beyond about two blocks out: plain instanced boxes with emissive window treatment fading into fog.
- Fully deterministic from a world seed: same seed reproduces the same city.

### Wet street reflections (faked mirror)
- Vertically flipped copy of emissive city instances rendered below a semi-transparent dark street plane. Puddle mask + fresnel + ripple shimmer on the street shader. Subtle vertex wobble on the mirrored geometry fakes water distortion.
- Reflects buildings, signs, lamp glows only. Rain and vehicles are not reflected (scope cut). No planar reflector pass, no SSR.

### Rain
- Heavy GPU-instanced rain streaks (about 6000) in a volume following the camera, motion-stretched, slanted against apparent flight motion, faint neon tinting, fading into fog.
- No lens droplets or streaks. Street shimmer implies impact.

### Life
- Animated + flickering neon signage (per-instance phase and flicker style).
- Sparse flying vehicles with light trails on slow paths between towers, spawning and vanishing only inside fog.
- Window light variation in the building shader: per-window brightness and warmth, rare slow on/off.
- No pedestrians.

### Post-processing
- Bloom: selective threshold in linear HDR pre-tonemap; neon blooms, fog never does.
- Film grain: subtle, animated, post-tonemap (also dithers banding).
- Vignette: gentle.
- Chromatic aberration: barely visible, screen edges only.
- Tone mapping: ACES Filmic in the composer; renderer tone mapping off.

### Interactivity
- Passive autoplay. Fade in from black. No title card, no instructional copy.
- Auto-hiding control cluster on mouse move (hides after about 2.5s): pause, speed, camera altitude bias, hide UI, audio toggle. Keyboard: space, arrows, H. Icon tooltips only.

### Audio
- Procedural ambience via WebAudio: rain hiss (filtered looping noise) + low city hum (bandpassed noise + faint 50Hz sine). No audio files. Muted by default, speaker toggle, 1.2s gain ramps. Built last, cleanly removable.

### Performance
- devicePixelRatio capped at 1.5. All budgets tuned for 60fps at that cap on a mid laptop.
- Adaptive resolution: render scale steps down toward 0.67 when frame time stays over budget, recovers slowly. Visual features are never auto-disabled.

### Scope cuts (v1 will not include)
- Mobile/touch tuning (it should still load and render).
- Multiple moods, weather states, day cycle, palette switcher.
- Intro title card or any text overlay in the canvas.
- True reflections of dynamic objects (rain, vehicles).
- Pedestrians. Lens water.

## Dependencies
- three (pinned exact), postprocessing (pmndrs, pinned exact), vite (dev).
- postprocessing justification: merged single fullscreen pass for CA + tonemap + vignette + grain instead of 4 passes, and mipmap bloom that is cheaper, smoother, and resolution-independent (matters with the adaptive scaler). Bloom is the centerpiece of the whole look.
- No lil-gui: tuning happens by editing src/config.js with Vite HMR re-applying values live. ?debug URL flag enables a stats overlay.

## Constraints
- No em dashes anywhere: code comments, UI copy, docs.
- No filler copy in the UI.
- Static build, deploys to Vercel with zero server config.
