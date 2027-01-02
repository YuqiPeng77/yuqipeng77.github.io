import { rand } from './math'
const { sin, cos } = Math
function ripple(y: number, t: number, A: number) {
  return A * Math.sin(0.17 * y - 2 * t)
}

export function reflection(
  ctx: CanvasRenderingContext2D,
  H: number,
  horizon: number,
  X: number,
  R: number,
  active: boolean,
  wind: number,
  t: number,
  light: number,
) {
  let A = 16 + (active ? Math.abs(wind) * 18 : 0)
  ctx.globalAlpha = light
  ctx.globalCompositeOperation = 'lighter'
  for (let y = 1; y < H - horizon; y += 1.25) {
    let f = y / (H - horizon),
      x = X + ripple(y, active ? t : 0, A) + sin(0.51 * y + (active ? t : 0)) * (0.6 + y * 0.075)
    let w = R * (0.26 + rand(y) * 0.57 + 0.18 * cos(0.35 * y + (active ? t : 0))) * (1 + 0.35 * f)
    ctx.fillStyle = 'rgba(255,188,109,' + (1 - f) ** 3 * (0.3 + rand(y + 1) * 0.66) + ')'
    ctx.fillRect(x - w, horizon + y, w * 2, 1.2 + rand(y + 3))
    for (let j = 0; j < 3; j++) {
      let dx = (rand(y + j * 3) - 0.5) * (R * 5 + y * 0.6)
      ctx.fillStyle = 'rgba(255,182,103,' + (1 - f) ** 2 * rand(y + j + 9) * 0.6 + ')'
      ctx.fillRect(x + dx, horizon + y, 3 + rand(y + 6) * 24, 0.95)
    }
  }
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = 1
}
