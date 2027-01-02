import assert from 'node:assert/strict'
import { test } from 'node:test'
import { character, mayShow, nextOn, putOn, shelfToOffer, sidesOf, wornOf } from './cat.ts'
import { newlyFound, pickToday, shelfOf } from './daily.ts'
import { scarfPieces } from './scarf.ts'

const ALL = Array.from({ length: 60 }, (_, i) => i + 1)
const have = (...ids: number[]) => ids.map((n, i) => newlyFound(n, 1e12 + i))

test('three from a shelf bring out its side, the most read first', () => {
  assert.deepEqual(sidesOf(have(21, 22)), [])
  assert.deepEqual(sidesOf(have(1, 2, 3, 21, 22, 23, 24)), [2, 0])
  assert.equal(character([2, 1, 0]), 'watchful and stubborn')
})
test('it wears two things at most, one in each place', () => {
  assert.deepEqual(wornOf([2, 3, 1], null, [1, 2, 3]), [2, 1])
  assert.deepEqual(putOn([2, 1], 3), [1, 3])
  assert.deepEqual(putOn([2, 1], 4), [1, 4])
})
test('a choice stands until something new comes', () => {
  assert.deepEqual(wornOf([2, 1], [], [1, 2]), [])
  assert.deepEqual(wornOf([2, 1], [2], [2]), [2, 1])
  assert.deepEqual(wornOf([2, 1], [2, 5], [1, 2]), [2])
})
test('one new thing a day, and each only once', () => {
  assert.ok(mayShow('tap', { scarf: '2027-01-05' }, '2027-01-06'))
  assert.ok(!mayShow('tap', { scarf: '2027-01-05' }, '2027-01-05'))
  assert.ok(!mayShow('tap', { tap: '2027-01-05' }, '2027-01-07'))
})
test('following is offered after two from a shelf with something left', () => {
  assert.equal(shelfToOffer(24, have(30), ALL, []), null)
  assert.equal(shelfToOffer(24, have(30, 24), ALL, []), 2)
  assert.equal(shelfToOffer(24, have(30, 24), ALL, [2]), null)
  assert.equal(shelfToOffer(24, have(30, 24), [24, 30, 1], []), null)
  assert.equal(nextOn(2, ALL, have(21, 22)), 23)
  assert.equal(nextOn(2, [1, 24], have(24)), null)
})
test('one of the three comes from a followed shelf, and the others are surprises', () => {
  for (let d = 10; d < 29; d++) {
    const t = pickToday(ALL, have(1, 11), null, `2027-02-${d}`, [], [4])
    assert.equal(t.own?.why, 'follow')
    assert.deepEqual(t.ids.map(shelfOf).filter((s) => s === 4).length, 1)
    assert.equal(new Set(t.ids.map(shelfOf)).size, 3)
  }
})
test('followed shelves take turns, and an empty one is skipped', () => {
  const own = (day: string, made = ALL) => shelfOf(pickToday(made, have(1), null, day, [], [4, 5]).own!.n)
  assert.notEqual(own('2027-02-10'), own('2027-02-11'))
  assert.equal(own('2027-02-10', [2, 12, 22, 51]), 5)
  assert.equal(own('2027-02-11', [2, 12, 22, 51]), 5)
})
test('without following, the shelf read most is the usual one', () => {
  const t = pickToday(ALL, have(1, 31, 32, 11), null, '2027-02-10')
  assert.equal(t.own?.why, 'usual')
  assert.equal(shelfOf(t.own!.n), 3)
  assert.equal(pickToday(ALL, have(1, 31), null, '2027-02-10').own, undefined)
})
test('a half-finished story from the followed shelf counts as that shelf’s', () => {
  const t = pickToday(ALL, have(1), 44, '2027-02-10', [], [4])
  assert.equal(t.own?.n, 44)
  assert.equal(t.ids.filter((n) => shelfOf(n) === 4).length, 1)
})
test('the scarf has a stripe for every story', () => {
  const fills = (n: number) => scarfPieces(Array.from({ length: n }, (_, i) => i % 6), 'sitting').filter((p) => p.fill).length
  assert.equal(fills(60) - fills(0), 60)
  assert.ok(scarfPieces(Array.from({ length: 60 }, () => 1), 'lying').every((p) => !p.d.includes('NaN')))
})
