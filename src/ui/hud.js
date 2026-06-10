// Auto-hiding control cluster. Owns all control state and writes it
// into the shared controls object; main reads smoothed copies per
// frame. No text anywhere, icon tooltips only.
export function createHud(controls, handlers) {
  const hud = document.getElementById('hud')
  const fade = document.getElementById('fade')
  const btnPause = document.getElementById('btn-pause')
  const btnAudio = document.getElementById('btn-audio')
  const btnHide = document.getElementById('btn-hide')
  const ctlSpeed = document.getElementById('ctl-speed')
  const ctlAlt = document.getElementById('ctl-alt')

  let hideTimer = null
  let hiddenAll = false

  function poke() {
    if (hiddenAll) return
    hud.classList.remove('gone')
    hud.classList.add('visible')
    clearTimeout(hideTimer)
    hideTimer = setTimeout(() => hud.classList.remove('visible'), 2500)
  }

  function setPaused(next) {
    controls.paused = next
    btnPause.classList.toggle('swapped', next)
    btnPause.title = next ? 'Play' : 'Pause'
  }

  function setHiddenAll(next) {
    hiddenAll = next
    if (next) {
      hud.classList.remove('visible')
      hud.classList.add('gone')
    } else {
      poke()
    }
  }

  function toggleAudio() {
    const on = handlers.toggleAudio()
    btnAudio.classList.toggle('swapped', !on)
  }

  window.addEventListener('mousemove', poke)
  btnPause.addEventListener('click', () => setPaused(!controls.paused))
  btnAudio.addEventListener('click', toggleAudio)
  btnHide.addEventListener('click', () => setHiddenAll(true))
  ctlSpeed.addEventListener('input', () => {
    controls.speedMul = parseFloat(ctlSpeed.value)
  })
  ctlAlt.addEventListener('input', () => {
    controls.altBias = parseFloat(ctlAlt.value)
  })

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault()
      setPaused(!controls.paused)
      poke()
    } else if (e.code === 'ArrowRight') {
      ctlSpeed.value = String(Math.min(2, parseFloat(ctlSpeed.value) + 0.25))
      controls.speedMul = parseFloat(ctlSpeed.value)
      poke()
    } else if (e.code === 'ArrowLeft') {
      ctlSpeed.value = String(Math.max(0.25, parseFloat(ctlSpeed.value) - 0.25))
      controls.speedMul = parseFloat(ctlSpeed.value)
      poke()
    } else if (e.code === 'ArrowUp') {
      ctlAlt.value = String(Math.min(10, parseFloat(ctlAlt.value) + 1))
      controls.altBias = parseFloat(ctlAlt.value)
      poke()
    } else if (e.code === 'ArrowDown') {
      ctlAlt.value = String(Math.max(-8, parseFloat(ctlAlt.value) - 1))
      controls.altBias = parseFloat(ctlAlt.value)
      poke()
    } else if (e.code === 'KeyH') {
      setHiddenAll(!hiddenAll)
    }
  })

  return {
    fadeIn() {
      requestAnimationFrame(() => {
        fade.style.opacity = '0'
      })
    }
  }
}
