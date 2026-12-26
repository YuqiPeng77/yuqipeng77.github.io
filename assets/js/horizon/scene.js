import { solar, latitude as lat } from './solar.js'
const clamp = (x) => Math.max(0, Math.min(1, x))
const { sin, cos, PI } = Math
function ripple(y, t, A) {
  return A * Math.sin(0.17 * y - 2 * t)
}
function rand(i) {
  let z = sin(i * 123.33) * 4567
  return z - Math.floor(z)
}
function blend(a, b, u) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          parseInt(a.slice(i, i + 2), 16) * (1 - u) +
            parseInt(b.slice(i, i + 2), 16) * u,
        )
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
const night = [
  '#091430',
  '#273770',
  '#53558c',
  '#0d2342',
  '#112346',
  '#141d38',
  '#101931',
]
const day = [
  '#58b9f1',
  '#c4efff',
  '#ecfcff',
  '#289bcc',
  '#b6cbd2',
  '#81aeba',
  '#37758e',
]
const dawn = [
  '#90c9ef',
  '#fbe6d5',
  '#ffc185',
  '#65bcd6',
  '#cbbbc1',
  '#97aebd',
  '#567f96',
]
const dusk = [
  '#62549e',
  '#fa9290',
  '#ffb857',
  '#71568f',
  '#985886',
  '#684d78',
  '#463d6f',
]

// Keep the textured sky and sea on a separate surface. Only the reflection
// and user gestures need to be redrawn between solar updates.
export function mountScene(canvas, { mode }) {
  const ctx = canvas.getContext('2d'),
    scene = document.createElement('canvas'),
    bg = scene.getContext('2d')
  if (!ctx || !bg || !window.ResizeObserver) return () => {}
  const active = mode === 'tucson'
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let W,
    H,
    X,
    Y,
    R,
    horizon,
    scale,
    t = 0,
    prev = 0,
    mobile,
    frame = 0
  let paused = false
  const controller = new AbortController()
  const options = { signal: controller.signal }
  function gradient(y, end, colors) {
    let g = bg.createLinearGradient(0, y, 0, end)
    colors.forEach(([v, color]) => g.addColorStop(v, color))
    bg.fillStyle = g
    bg.fillRect(0, y, W, end - y)
  }
  function ridge(points, color, rough) {
    if (active)
      points = points.map(([x, y]) => [
        x < 0.65
          ? x * (mobile ? 0.32 : 0.8)
          : 1 - (1 - x) * (mobile ? 0.64 : 0.29),
        y * (mobile ? 0.63 : 0.95),
      ])
    bg.beginPath()
    for (let i = 1; i < points.length; i++) {
      let [a, b] = points[i - 1],
        [d, e] = points[i]
      for (let x = a * W; x < d * W; x += 1) {
        let u = (x / W - a) / (d - a),
          n =
            (sin(0.1 * x) +
              0.4 * sin(0.33 * x) +
              0.19 * sin(1.5 * x) +
              0.3 * rand(x)) *
            rough
        bg.lineTo(x, horizon + H * (b + (e - b) * u) + n)
      }
    }
    bg.lineTo(W, horizon + 4)
    bg.lineTo(0, horizon + 4)
    bg.closePath()
    bg.fillStyle = color
    bg.fill()
  }
  let birds = [],
    rings = [],
    gusts = [],
    drag = null,
    wind = 0
  const trim = (list, entry, max) => {
    list.push(entry)
    if (list.length > max) list.shift()
  }
  function release(x, y) {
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
  function breeze(x, y, dx, dy) {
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
  function pointer(e) {
    const r = canvas.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  if (active) {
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
        if (
          Math.abs(dx) < (drag.moved ? 22 : 9) ||
          Math.abs(dx) < Math.abs(dy)
        ) {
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
        if (e.altKey || e.ctrlKey || e.metaKey) return
        if (e.repeat) {
          if (['Enter', ' ', 'ArrowLeft', 'ArrowRight'].includes(e.key))
            e.preventDefault()
          return
        }
        if (e.key.toLowerCase() === 'p') {
          paused = !paused
          refresh()
        } else if (e.key === 'Enter') release(0.72 * W, 0.65 * horizon)
        else if (e.key === ' ')
          release(0.65 * W, horizon + 0.48 * (H - horizon))
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
          breeze(0.66 * W, 0.8 * horizon, e.key === 'ArrowLeft' ? -48 : 48, 0)
        else return
        e.preventDefault()
      },
      options,
    )
  }
  function advance(dt) {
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
  function interactions() {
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
            ctx.lineTo(
              r.x + d * cos(q),
              r.y + d * sin(q) * (0.12 + 0.18 * depth) + k * 2,
            )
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
            g.slope * x * g.dir +
              sin(i * 0.094 - u * 5 + j * 0.55) * (5 + u * 10) +
              j * 8,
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

  let light
  function drawSun(x, y) {
    bg.beginPath()
    bg.arc(x, y, R, 0, 2 * PI)
    bg.fillStyle = '#fffef0'
    bg.fill()
  }
  function paint(now = new Date()) {
    let { altitude, ha, dec, progress } = solar(now)
    if (!active) {
      altitude = 10
      ha = -65
      progress = 0.6
    }
    let morning = ha < 0,
      visible = altitude >= -0.833,
      twilight = clamp((altitude + 10) / 10)
    let palette = (morning ? dawn : dusk).map((col, i) =>
      blend(blend(night[i], col, twilight), day[i], clamp((altitude - 7) / 32)),
    )
    let [zenith, mid, line, sea, far, hills, near] = palette
    light = visible ? clamp((altitude + 0.833) / 2) : 0
    document.body.classList.toggle(
      'dim',
      active && altitude < (morning ? -3 : 5),
    )
    horizon = Math.round(H * (active ? (mobile ? 0.69 : 0.61) : 0.72))
    X = W * (mobile ? 0.22 + 0.56 * progress : 0.51 + 0.38 * progress)
    R = mobile ? Math.min(W * 0.087, 30) : Math.min(W * 0.05, H * 0.081)
    let rise = clamp((altitude + 0.833) / (90 - Math.abs(lat - dec) + 0.833))
    Y =
      horizon -
      R * 0.09 -
      rise * (mobile ? Math.min(82, horizon * 0.16) : horizon * 0.59)
    if (!active) {
      X = W * 0.793
      R = Math.min(40, W * 0.068)
      Y = horizon - 1.32 * R
    }
    gradient(0, horizon, [
      [0, zenith],
      [0.61, mid],
      [1, line],
    ])
    bg.save()
    bg.globalAlpha = twilight
    let glow = bg.createRadialGradient(X, Y, 0, X, Y, R * 5.3)
    ;['#ffeb9c', '#ffbd55da', '#ffb67370', '#ff604400'].forEach((col, i) =>
      glow.addColorStop([0, 0.24, 0.51, 1][i], col),
    )
    if (altitude > 7) bg.globalAlpha = 1 - 0.68 * clamp((altitude - 7) / 25)
    bg.fillStyle = glow
    bg.fillRect(0, 0, W, horizon)
    bg.restore()
    bg.save()
    bg.globalAlpha = 0.12 + 0.88 * twilight
    for (let i = 0; i < 28; i++) {
      let cx = W * rand(i + 14),
        cy = horizon * (0.24 + 0.4 * rand(i + 1))
      bg.save()
      bg.translate(cx, cy)
      bg.scale(8, 1)
      let mist = bg.createRadialGradient(0, 0, 0, 0, 0, H * 0.019)
      mist.addColorStop(0, '#ffffff52')
      mist.addColorStop(1, '#ffffff00')
      bg.fillStyle = mist
      bg.fillRect(-H * 0.02, -H * 0.02, H * 0.04, H * 0.04)
      bg.restore()
    }
    for (let i = 0; i < 65; i++) {
      bg.fillStyle = '#ffffff38'
      bg.fillRect(
        rand(i) * W,
        horizon * (0.52 + 0.45 * rand(i + 3)),
        W * 0.13 * rand(i + 4),
        rand(i + 8) * 2,
      )
    }
    bg.restore()
    if (!visible) {
      for (let j = 0; j < Math.round(180 * (1 - twilight)); j++) {
        bg.fillStyle = 'rgba(255,250,240,' + (0.3 + 0.7 * rand(j + 35)) + ')'
        let size = rand(j + 70) * 1.9 + 0.35
        bg.fillRect(W * rand(j + 11), horizon * rand(j + 6), size, size)
      }
    }
    if (visible) {
      bg.save()
      bg.beginPath()
      bg.rect(0, 0, W, horizon)
      bg.clip()
      bg.shadowColor = '#ffab42'
      bg.shadowBlur = 32
      drawSun(X, Y)
      bg.restore()
    }
    if (active && visible) {
      bg.save()
      bg.strokeStyle = '#365769bf'
      bg.lineCap = 'round'
      for (let [a, b, k] of [
        [0.805, 0.37, 1],
        [0.845, 0.32, 0.73],
        [0.88, 0.39, 0.54],
      ]) {
        let x = W * a,
          y = horizon * (mobile ? b * 0.27 + 0.67 : b),
          l = Math.min(12, W * 0.011) * k
        bg.lineWidth = 1.5 * k
        bg.beginPath()
        bg.moveTo(x - l, y - 0.25 * l)
        bg.quadraticCurveTo(x - l * 0.4, y - 0.3 * l, x, y + 0.22 * l)
        bg.quadraticCurveTo(x + l * 0.4, y - 0.5 * l, x + l, y - 0.46 * l)
        bg.stroke()
      }
      bg.restore()
    }
    ridge(
      [
        [0, -0.26],
        [0.19, -0.12],
        [0.33, -0.21],
        [0.46, -0.08],
        [0.49, -0.09],
        [0.59, 0.01],
        [0.715, 0.02],
        [0.81, -0.087],
        [0.85, -0.07],
        [0.945, -0.2],
        [1, -0.14],
      ],
      far,
      1.5,
    )
    ridge(
      [
        [0, -0.31],
        [0.24, -0.14],
        [0.32, -0.17],
        [0.39, -0.082],
        [0.43, -0.095],
        [0.52, 0.01],
        [0.74, 0.01],
        [0.85, -0.075],
        [0.87, -0.065],
        [0.95, -0.16],
        [1, -0.22],
      ],
      hills,
      1.9,
    )
    ridge(
      [
        [0, -0.22],
        [0.18, -0.15],
        [0.3, -0.08],
        [0.38, -0.061],
        [0.45, 0.014],
        [0.78, 0.015],
        [0.9, -0.06],
        [0.96, -0.125],
        [1, -0.16],
      ],
      near,
      1.5,
    )
    gradient(horizon, H, [
      [0, blend(line, sea, 0.4)],
      [0.33, sea],
      [1, blend(sea, '#0a2544', 0.38)],
    ])
    bg.save()
    bg.globalAlpha = 0.17 + 0.83 * twilight
    for (let i = 1; i < 5800; i++) {
      let y = rand(i + 33) ** 2 * (H - horizon),
        x = rand(i) * W
      bg.fillStyle = i % 2 ? '#1c638126' : '#ffffff60'
      bg.fillRect(
        x,
        horizon + y,
        2 + rand(i + 5) * (8 + 0.18 * y),
        0.4 + rand(i + 11) * 1.15,
      )
    }
    for (let i = 0; i < 28000; i++) {
      bg.fillStyle = i % 2 ? '#ffffff14' : '#2b65900a'
      bg.fillRect(rand(i) * W, rand(i + 5) * H, 1, 1)
    }
    bg.restore()
    draw()
    wake()
  }
  function draw() {
    ctx.drawImage(scene, 0, 0, W, H)
    let A = 16 + (active ? Math.abs(wind) * 18 : 0)
    ctx.globalAlpha = light
    ctx.globalCompositeOperation = 'lighter'
    for (let y = 1; y < H - horizon; y += 1.25) {
      let f = y / (H - horizon),
        x =
          X +
          ripple(y, active ? t : 0, A) +
          sin(0.51 * y + (active ? t : 0)) * (0.6 + y * 0.075)
      let w =
        R *
        (0.26 + rand(y) * 0.57 + 0.18 * cos(0.35 * y + (active ? t : 0))) *
        (1 + 0.35 * f)
      ctx.fillStyle =
        'rgba(255,188,109,' + (1 - f) ** 3 * (0.3 + rand(y + 1) * 0.66) + ')'
      ctx.fillRect(x - w, horizon + y, w * 2, 1.2 + rand(y + 3))
      for (let j = 0; j < 3; j++) {
        let dx = (rand(y + j * 3) - 0.5) * (R * 5 + y * 0.6)
        ctx.fillStyle =
          'rgba(255,182,103,' + (1 - f) ** 2 * rand(y + j + 9) * 0.6 + ')'
        ctx.fillRect(x + dx, horizon + y, 3 + rand(y + 6) * 24, 0.95)
      }
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    if (active) interactions()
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
      c.getContext('2d').setTransform(scale, 0, 0, scale, 0, 0)
    }
    paint()
  }

  function wake() {
    if (
      active &&
      !frame &&
      !document.hidden &&
      ((!paused && !motion.matches && light > 0) ||
        birds.length ||
        rings.length ||
        gusts.length ||
        Math.abs(wind) > 0.001)
    )
      frame = requestAnimationFrame(loop)
  }
  function loop(now) {
    frame = 0
    if (document.hidden) return
    if (now - prev >= 33) {
      const dt = Math.min(0.075, (now - prev) / 1000)
      prev = now
      if (!paused && !motion.matches) t += dt
      advance(dt * (motion.matches ? 2 : 1))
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
  let timer
  if (active) {
    document.addEventListener('visibilitychange', refresh, options)
    motion.addEventListener('change', refresh, options)
    timer = setInterval(() => {
      if (!document.hidden && W && H) paint()
    }, 30000)
  }
  return () => {
    controller.abort()
    observer.disconnect()
    clearInterval(timer)
    cancelAnimationFrame(frame)
    canvas.removeAttribute('tabindex')
    document.body.classList.remove('dim')
  }
}
