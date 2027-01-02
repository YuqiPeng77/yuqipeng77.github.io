import { clamp, rand } from './math'
const { sin, cos, PI } = Math
type Point = { x: number; y: number; age: number }
type Bird = Point & { dir: number; speed: number; seed: number }
type Gust = Point & { dir: number; slope: number }
export function particles(wake: () => void) {
  let birds: Bird[] = [],
    rings: Point[] = [],
    gusts: Gust[] = [],
    wind = 0
  const trim = <T>(list: T[], entry: T, max: number) => {
    list.push(entry)
    if (list.length > max) list.shift()
  }
  function release(x: number, y: number, W: number, horizon: number) {
    if (y < horizon) {
      trim(
        birds,
        {
          x,
          y,
          age: 0,
          dir: x > W * 0.62 ? -1 : 1,
          speed: W * 0.11 + 42,
          seed: rand(x + y) * 5,
        },
        10,
      )
    } else trim(rings, { x, y, age: 0 }, 12)
    wake()
  }
  function breeze(x: number, y: number, dx: number, dy: number) {
    wind = Math.max(-1, Math.min(1, wind * 0.68 + dx / 38))
    trim(
      gusts,
      {
        x,
        y,
        age: 0,
        dir: Math.sign(dx) || 1,
        slope: Math.max(-0.4, Math.min(0.4, dy / (dx || 1))),
      },
      9,
    )
    wake()
  }
  function advance(dt: number, W: number) {
    wind *= Math.exp(-dt * 1.45)
    for (const b of birds) {
      b.age += dt
      b.x += dt * (b.speed * b.dir + wind * 58)
      b.y += dt * (sin(b.age * 2 + b.seed) * 13 - 38 * Math.exp(-b.age * 1.2))
    }
    for (const r of rings) {
      r.age += dt
      r.x += wind * dt * 25
    }
    for (const g of gusts) g.age += dt
    birds = birds.filter((b) => b.x > -50 && b.x < W + 50 && b.age < 10)
    rings = rings.filter((r) => r.age < 2.8)
    gusts = gusts.filter((g) => g.age < 1.45)
  }
  function interactions(
    ctx: CanvasRenderingContext2D,
    W: number,
    H: number,
    horizon: number,
    mobile: boolean,
    t: number,
  ) {
    const dark = document.body.classList.contains('dim')
    ctx.save()
    ctx.lineCap = 'round'
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, horizon, W, H - horizon)
    ctx.clip()
    for (const r of rings) {
      let a = r.age,
        depth = clamp((r.y - horizon) / (H - horizon))
      for (let j = 0; j < 4; j++) {
        let age = a - j * 0.17
        if (age < 0) continue
        let radius = (10 + age * (mobile ? 70 : 105)) * (0.62 + 0.6 * depth)
        ctx.globalAlpha = (1 - a / 2.8) ** 1.5 * (1 - j * 0.13)
        for (let k = 0; k < 2; k++) {
          ctx.beginPath()
          for (let i = 0; i <= 120; i++) {
            let q = (i * PI) / 60,
              d = radius + 2 * sin(8 * q + t * 2) + sin(19 * q - t)
            ctx.lineTo(r.x + d * cos(q), r.y + d * sin(q) * (0.12 + 0.18 * depth) + k * 2)
          }
          ctx.strokeStyle = k ? '#104b705e' : '#fffdf1'
          ctx.lineWidth = k ? 1.5 : 2.4
          ctx.stroke()
        }
      }
      for (let k = 0; k < 9 && a < 0.55; k++) {
        ctx.beginPath()
        ctx.fillStyle = '#fffbe6'
        ctx.arc(
          r.x + cos(k * 2.4) * a * 63,
          r.y - a * (68 + 45 * rand(k)) + 215 * a * a,
          2 * (1 - a / 0.55),
          0,
          2 * PI,
        )
        ctx.fill()
      }
    }
    ctx.restore()
    for (const g of gusts) {
      let u = g.age / 1.45
      ctx.save()
      ctx.translate(g.x + g.dir * u * W * 0.27, g.y + g.slope * g.dir * u * 60)
      ctx.scale(g.dir, 1)
      ctx.strokeStyle = dark ? '#c9eaff' : '#fffef9'
      for (let j = 0; j < 3; j++) {
        ctx.globalAlpha = 0.78 * (1 - u) ** 2
        ctx.lineWidth = 1.8 - j * 0.35
        ctx.beginPath()
        for (let i = 0; i < 65; i++) {
          let x = (i - 38) * (1 + u) * (2 - j * 0.4)
          ctx.lineTo(
            x,
            g.slope * x * g.dir + sin(i * 0.094 - u * 5 + j * 0.55) * (5 + u * 10) + j * 8,
          )
        }
        ctx.stroke()
      }
      ctx.restore()
    }
    for (const b of birds) {
      const lift = sin(b.age * 7 + b.seed) * 0.62 + 0.17,
        span = (mobile ? 19 : 25) * (1 - 0.45 * clamp(b.age / 6))
      ctx.save()
      ctx.translate(b.x, Math.max(36, Math.min(horizon - 12, b.y)))
      ctx.rotate(0.11 * sin(b.age * 3) + wind * 0.16)
      ctx.globalAlpha = clamp(10 - b.age)
      ctx.scale(span * b.dir, span)
      ctx.fillStyle = dark ? '#ecf6ff' : '#203e54'
      ctx.beginPath()
      ctx.moveTo(-0.12, 0.05)
      ctx.quadraticCurveTo(-0.46, -lift * 0.95 - 0.15, -1, -lift)
      ctx.quadraticCurveTo(-0.52, -lift * 0.62, 0.02, 0.14)
      ctx.quadraticCurveTo(0.5, -lift * 0.75, 1, -lift - 0.06)
      ctx.quadraticCurveTo(0.52, -lift - 0.17, 0.03, -0.035)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(0.02, 0.052, 0.17, 0.072, 0, 0, 2 * PI)
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }

  return {
    release,
    breeze,
    advance,
    interactions,
    get wind() {
      return wind
    },
    get moving() {
      return birds.length || rings.length || gusts.length || Math.abs(wind) > 0.001
    },
  }
}
