import assert from 'node:assert/strict'
import test from 'node:test'
import { spread, twoLines, withUnit } from './diagram.ts'

test('numbers read naturally with their unit', () => {
  assert.equal(withUnit(12000, 'km'), '12,000 km')
  assert.equal(withUnit(5.3, '%'), '5.3%')
  assert.equal(withUnit(-78, '°C'), '−78°C')
  assert.equal(withUnit(40, '$'), '$40')
  assert.equal(withUnit(4, 'pH'), '4 pH')
})

test('labels break into two even lines and lose nothing', () => {
  assert.deepEqual(twoLines('Air pulses', 14), ['Air pulses'])
  assert.deepEqual(twoLines('Dutch settlement starts', 14), ['Dutch settlement', 'starts'])
  assert.deepEqual(twoLines('Photosynthesis', 6), ['Photosynthesis'])
})

test('labels on the same spot are pushed apart and stay inside', () => {
  const out = spread([50, 52, 54], [60, 60, 60], 0, 300)
  assert.ok(out[1] - out[0] >= 65 && out[2] - out[1] >= 65)
  assert.ok(out[0] >= 30 && out[2] <= 270)
})
