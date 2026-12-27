import assert from 'node:assert/strict'
import test from 'node:test'
import { fit } from './fit.ts'
import { SPARKS, pickSparks } from './sparks.ts'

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

test('each opening offers new questions, and never one already asked', () => {
  const asked = new Set([SPARKS[0].question, SPARKS[3].question])
  let shown: string[] = []
  const seen: string[] = []
  for (let i = 0; i < Math.floor((SPARKS.length - 2) / 5); i++) {
    const next = pickSparks(5, asked, shown)
    shown = next.shown
    seen.push(...next.picked.map((s) => s.question))
  }
  assert.equal(new Set(seen).size, seen.length)
  assert.ok(!seen.some((q) => asked.has(q)))
  const again = pickSparks(5, asked, shown)
  assert.equal(new Set(again.picked).size, 5)
  assert.equal(pickSparks(5, new Set(SPARKS.map((s) => s.question)), []).picked.length, 5)
})

test('no question is listed twice', () => assert.equal(new Set(SPARKS.map((s) => s.question)).size, SPARKS.length))
