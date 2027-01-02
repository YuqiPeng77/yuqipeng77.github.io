export const clamp = (x: number) => Math.max(0, Math.min(1, x))
const { sin } = Math
export function rand(i: number) {
  let z = sin(i * 123.33) * 4567
  return z - Math.floor(z)
}
