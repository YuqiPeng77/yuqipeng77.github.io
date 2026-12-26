import assert from 'node:assert/strict'
import { solar } from '../assets/js/horizon/solar.js'

// Clock strings are local to Tucson, independent of the viewer's timezone.
function at(date, hour) {
  return solar(new Date(date + 'T' + hour + ':00-07:00'))
}
for (const date of ['2026-06-21', '2026-12-21', '2028-02-29']) {
  const morning = at(date, '08:00'),
    noon = at(date, '12:25'),
    evening = at(date, '16:00')
  assert(morning.progress < noon.progress && noon.progress < evening.progress)
  assert(noon.altitude > morning.altitude && noon.altitude > evening.altitude)
  assert(at(date, '23:00').altitude < -10)
}
assert(at('2026-06-21', '06:00').altitude > 0)
assert(at('2026-12-21', '06:00').altitude < 0)
assert(at('2026-06-21', '19:00').altitude > 0)
assert(at('2026-12-21', '19:00').altitude < 0)
console.log('Tucson solar checks passed')
