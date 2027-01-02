import { landscape } from './landscape'
import { particles } from './particles'
import { reflection } from './water'
import { bindInput } from './interaction'
// Keep the textured sky and sea on a separate surface. Only the reflection
// and user gestures need to be redrawn on animation frames.
export function mountScene(canvas: HTMLCanvasElement, { mode }: { mode?: string }) {
  const ctx = canvas.getContext('2d')!,
    scene = document.createElement('canvas'),
    bg = scene.getContext('2d')!
  if (!ctx || !bg || !window.ResizeObserver) return () => {}
  const active = mode === 'tucson'
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let W: number,
    H: number,
    X: number,
    R: number,
    horizon: number,
    light: number,
    scale: number,
    mobile: boolean,
    t = 0,
    prev = 0,
    frame = 0
  let paused = false
  const controller = new AbortController()
  const options = { signal: controller.signal }
  const effects = particles(wake)
  if (active)
    bindInput(
      canvas,
      options,
      (x, y) => effects.release(x, y, W, horizon),
      effects.breeze,
      () => ({ W, H, horizon }),
      () => {
        paused = !paused
        refresh()
      },
    )
  function paint() {
    ;({ X, R, horizon, light } = landscape(bg, W, H, mobile, active))
    draw()
    wake()
  }
  function draw() {
    ctx.drawImage(scene, 0, 0, W, H)
    reflection(ctx, H, horizon, X, R, active, effects.wind, t, light)
    if (active) effects.interactions(ctx, W, H, horizon, mobile, t)
  }
  function resize() {
    if (W === canvas.clientWidth && H === canvas.clientHeight) return
    W = canvas.clientWidth
    H = canvas.clientHeight
    if (!W || !H) return
    mobile = W <= 740
    scale = Math.min(devicePixelRatio, 1.6, Math.sqrt(5000000 / (W * H)))
    for (let c of [canvas, scene]) {
      c.width = Math.round(W * scale)
      c.height = Math.round(H * scale)
      c.getContext('2d')!.setTransform(scale, 0, 0, scale, 0, 0)
    }
    paint()
    canvas.dataset.painted = ''
    prev = performance.now()
  }

  function wake() {
    if (
      active &&
      !frame &&
      !document.hidden &&
      ((!paused && !motion.matches && light > 0) || effects.moving)
    )
      frame = requestAnimationFrame(loop)
  }
  function loop(now: number) {
    frame = 0
    if (document.hidden) return
    if (now - prev >= 33) {
      const dt = Math.min(0.075, (now - prev) / 1000)
      prev = now
      if (!paused && !motion.matches) t += dt
      effects.advance(dt * (motion.matches ? 2 : 1), W)
      draw()
    }
    wake()
  }
  function refresh() {
    cancelAnimationFrame(frame)
    frame = 0
    if (!document.hidden && W && H) paint()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  if (active) {
    document.addEventListener('visibilitychange', refresh, options)
    motion.addEventListener('change', refresh, options)
  }
  return () => {
    controller.abort()
    observer.disconnect()
    cancelAnimationFrame(frame)
    delete canvas.dataset.painted
    canvas.removeAttribute('tabindex')
    document.body.classList.remove('dim')
  }
}
