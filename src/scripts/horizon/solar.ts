const { sin, cos, PI } = Math
export const latitude = 32.2226
const rad = PI / 180,
  lat = latitude,
  lon = -110.9747
const clamp = (x: number) => Math.max(0, Math.min(1, x))
export function solar(now: Date) {
  // Tucson observes MST (UTC−7) all year. Fractional-year solar approximation.
  let local = new Date(now.getTime() - 7 * 3600000),
    year = local.getUTCFullYear()
  let day = Math.floor((local.getTime() - Date.UTC(year, 0, 1)) / 86400000)
  let hours = local.getUTCHours() + local.getUTCMinutes() / 60 + local.getUTCSeconds() / 3600
  let days = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000
  let g = ((2 * PI) / days) * (day + (hours - 12) / 24)
  let eq =
    229.18 *
    (0.000075 +
      0.001868 * cos(g) -
      0.032077 * sin(g) -
      0.014615 * cos(2 * g) -
      0.040849 * sin(2 * g))
  let dec =
    0.006918 -
    0.399912 * cos(g) +
    0.070257 * sin(g) -
    0.006758 * cos(2 * g) +
    0.000907 * sin(2 * g) -
    0.002697 * cos(3 * g) +
    0.00148 * sin(3 * g)
  let ha = (hours * 60 + eq + 4 * lon + 420) / 4 - 180
  let a = sin(lat * rad) * sin(dec),
    b = cos(lat * rad) * cos(dec)
  let altitude = Math.asin(a + b * cos(ha * rad)) / rad
  let edge = Math.acos((sin(-0.833 * rad) - a) / b) / rad
  return {
    altitude,
    ha,
    dec: dec / rad,
    progress: clamp(0.5 + ha / (2 * edge)),
  }
}
