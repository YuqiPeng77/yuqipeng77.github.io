export function bindInput(
  canvas: HTMLCanvasElement,
  options: AddEventListenerOptions,
  release: (x: number, y: number) => void,
  breeze: (x: number, y: number, dx: number, dy: number) => void,
  size: () => { W: number; H: number; horizon: number },
  toggle: () => void,
) {
  let drag: { x: number; y: number; id: number; moved: boolean } | null = null
  function pointer(e: PointerEvent) {
    const r = canvas.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  canvas.tabIndex = 0
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0) return
      canvas.setPointerCapture(e.pointerId)
      drag = { ...pointer(e), id: e.pointerId, moved: false }
    },
    options,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!drag || e.pointerId !== drag.id) return
      let { x, y } = pointer(e),
        dx = x - drag.x,
        dy = y - drag.y
      if (Math.abs(dx) < (drag.moved ? 22 : 9) || Math.abs(dx) < Math.abs(dy)) {
        if (Math.abs(dy) > 9) drag.moved = true
        return
      }
      breeze(x, y, dx, dy)
      drag = { x, y, id: e.pointerId, moved: true }
    },
    options,
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (!drag || e.pointerId !== drag.id) return
      if (!drag.moved) release(drag.x, drag.y)
      drag = null
    },
    options,
  )
  for (const event of ['lostpointercapture', 'pointercancel'])
    canvas.addEventListener(
      event,
      () => {
        drag = null
      },
      options,
    )
  canvas.addEventListener(
    'keydown',
    (e) => {
      const { W, H, horizon } = size()
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.repeat) {
        if (['Enter', ' ', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault()
        return
      }
      if (e.key.toLowerCase() === 'p') {
        toggle()
      } else if (e.key === 'Enter') release(0.72 * W, 0.65 * horizon)
      else if (e.key === ' ') release(0.65 * W, horizon + 0.48 * (H - horizon))
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        breeze(0.66 * W, 0.8 * horizon, e.key === 'ArrowLeft' ? -48 : 48, 0)
      else return
      e.preventDefault()
    },
    options,
  )
}
