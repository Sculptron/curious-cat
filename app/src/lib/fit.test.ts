import assert from 'node:assert/strict'
import test from 'node:test'
import { fit } from './fit.ts'

test('phones use the full width, however wide', () => {
  for (const [w, h] of [[320, 568], [360, 640], [412, 915], [448, 997], [480, 1040]]) assert.equal(fit(w, h).column, w)
})

test('a picture always covers the height, and words stay readable', () => {
  for (const [w, h] of [[320, 568], [360, 800], [448, 997], [600, 960], [701, 841], [841, 701], [800, 1280], [1280, 800], [412, 450]]) {
    const { cover, type, column } = fit(w, h)
    assert.ok(cover * 844 >= h - 0.01, `${w}x${h}`)
    assert.ok(type >= 0.84 && column <= w, `${w}x${h}`)
  }
})
