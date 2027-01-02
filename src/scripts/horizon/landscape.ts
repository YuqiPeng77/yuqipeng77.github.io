import { solar, latitude as lat } from './solar.js'
import { clamp, rand } from './math'
const { sin, PI } = Math
function blend(a: string, b: string, u: number) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - u) + parseInt(b.slice(i, i + 2), 16) * u)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
const night = ['#091430', '#273770', '#53558c', '#0d2342', '#112346', '#141d38', '#101931']
const day = ['#58b9f1', '#c4efff', '#ecfcff', '#289bcc', '#b6cbd2', '#81aeba', '#37758e']
const dawn = ['#90c9ef', '#fbe6d5', '#ffc185', '#65bcd6', '#cbbbc1', '#97aebd', '#567f96']
const dusk = ['#62549e', '#fa9290', '#ffb857', '#71568f', '#985886', '#684d78', '#463d6f']
// Fix both the season and the time at 7:30 AM in Tucson (UTC−7).
const morningSun = solar(new Date('2026-03-20T07:30:00-07:00'))

export function landscape(
  bg: CanvasRenderingContext2D,
  W: number,
  H: number,
  mobile: boolean,
  active: boolean,
) {
  let X: number, Y: number, R: number, horizon: number, light: number
  function gradient(y: number, end: number, colors: [number, string][]) {
    let g = bg.createLinearGradient(0, y, 0, end)
    colors.forEach(([v, color]) => g.addColorStop(v, color))
    bg.fillStyle = g
    bg.fillRect(0, y, W, end - y)
  }
  function ridge(points: [number, number][], color: string, rough: number) {
    if (active)
      points = points.map(([x, y]) => [
        x < 0.65 ? x * (mobile ? 0.32 : 0.8) : 1 - (1 - x) * (mobile ? 0.64 : 0.29),
        y * (mobile ? 0.63 : 0.95),
      ])
    bg.beginPath()
    for (let i = 1; i < points.length; i++) {
      let [a, b] = points[i - 1],
        [d, e] = points[i]
      for (let x = a * W; x < d * W; x += 1) {
        let u = (x / W - a) / (d - a),
          n = (sin(0.1 * x) + 0.4 * sin(0.33 * x) + 0.19 * sin(1.5 * x) + 0.3 * rand(x)) * rough
        bg.lineTo(x, horizon + H * (b + (e - b) * u) + n)
      }
    }
    bg.lineTo(W, horizon + 4)
    bg.lineTo(0, horizon + 4)
    bg.closePath()
    bg.fillStyle = color
    bg.fill()
  }
  function drawSun(x: number, y: number) {
    bg.beginPath()
    bg.arc(x, y, R, 0, 2 * PI)
    bg.fillStyle = '#fffef0'
    bg.fill()
  }
  let { altitude, ha, dec, progress } = morningSun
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
  document.body.classList.toggle('dim', active && altitude < (morning ? -3 : 5))
  horizon = Math.round(H * (active ? (mobile ? 0.69 : 0.61) : 0.72))
  X = W * (mobile ? 0.22 + 0.56 * progress : 0.51 + 0.38 * progress)
  R = mobile ? Math.min(W * 0.087, 30) : Math.min(W * 0.05, H * 0.081)
  let rise = clamp((altitude + 0.833) / (90 - Math.abs(lat - dec) + 0.833))
  Y = horizon - R * 0.09 - rise * (mobile ? Math.min(82, horizon * 0.16) : horizon * 0.59)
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
    bg.fillRect(x, horizon + y, 2 + rand(i + 5) * (8 + 0.18 * y), 0.4 + rand(i + 11) * 1.15)
  }
  for (let i = 0; i < 28000; i++) {
    bg.fillStyle = i % 2 ? '#ffffff14' : '#2b65900a'
    bg.fillRect(rand(i) * W, rand(i + 5) * H, 1, 1)
  }
  bg.restore()
  return { X, R, horizon, light }
}
