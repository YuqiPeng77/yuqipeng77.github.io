import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

// Replay fixed timestamps and gestures without wall-clock or GPU variance.
// Golden traces were recorded from the version 43 homepage.
function replay(bundle, width, height) {
  const hash = createHash('sha256')
  const record = (...args) => hash.update(JSON.stringify(args))
  const gradient = {
    addColorStop(...args) {
      record('color', ...args)
    },
  }
  function surface(id) {
    const ctx = new Proxy(
      {},
      {
        get(_, k) {
          return (...args) => {
            record(id, k, ...args)
            if (k.startsWith('create')) return gradient
          }
        },
        set(_, k, val) {
          record(id, k, val)
          return true
        },
      },
    )
    return { getContext: () => ctx }
  }
  const handlers = {}
  let tick
  const canvas = {
    ...surface('screen'),
    clientWidth: width,
    clientHeight: height,
    dataset: { scene: 'tucson' },
    addEventListener(k, fn) {
      handlers[k] = fn
    },
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    setPointerCapture() {},
  }
  const document = {
    body: {
      classList: {
        toggle() {},
        contains() {
          return false
        },
      },
    },
    querySelector: () => canvas,
    createElement: () => surface('background'),
    addEventListener(k, fn) {
      handlers[k] = fn
    },
  }
  class ResizeObserver {
    observe() {}
  }
  runInNewContext(bundle, {
    document,
    ResizeObserver,
    window: { ResizeObserver },
    AbortController,
    devicePixelRatio: 2,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    performance: { now: () => 0 },
    requestAnimationFrame(fn) {
      tick = fn
      return 1
    },
    cancelAnimationFrame() {
      tick = null
    },
  })
  assert.equal(canvas.dataset.painted, '')
  const key = (key) => handlers.keydown({ key, preventDefault() {} })
  tick(16)
  tick(34)
  key('p')
  assert.equal(tick, null)
  key('p')
  for (const k of ['Enter', ' ', 'ArrowRight', 'ArrowLeft']) key(k)
  const pointer = { isPrimary: true, button: 0, clientX: 120, clientY: 100, pointerId: 1 }
  handlers.pointerdown(pointer)
  handlers.pointermove({ ...pointer, clientX: 180 })
  handlers.pointerup(pointer)
  for (let i = 2; i < 12; i++) tick(i * 34)
  document.hidden = true
  handlers.visibilitychange()
  assert.equal(tick, null)
  return hash.digest('hex')
}
const code = readFileSync('dist/assets/index.js', 'utf8')
for (const [width, height, expected] of [
  [1231, 822, 'e1454c94b59cd9752e047ccccc20d9ee7f362b1ef5b84c625226e48971b55af9'],
  [390, 844, '659d176850a5d8469c24b6d821e6df772c943cea7371c88f9ce958c37c97b52d'],
])
  test('Canvas drawing trace at ' + width, () =>
    assert.equal(replay(code, width, height), expected),
  )
