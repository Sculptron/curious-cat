import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FIRST_THREE, type Found, afterAnswer, daysBetween, dueThing, newlyFound, pickToday, remindersFor, shelfOf } from './daily.ts'
import { DAY_MS } from './days.ts'

const SIX = [9, 19, 30, 31, 47, 60]
const ALL = Array.from({ length: 60 }, (_, i) => i + 1)
const now = new Date(2027, 0, 5, 15, 0).getTime()
const have = (...ids: number[]): Found[] => ids.map((n, i) => newlyFound(n, now - (i + 1) * DAY_MS))

test('the first day is always the same three', () => {
  assert.deepEqual(pickToday(SIX, [], null, '2027-01-05'), { day: '2027-01-05', ids: FIRST_THREE })
})
test('later days give three new ones from three shelves', () => {
  for (let d = 1; d < 29; d++) {
    const { ids, again } = pickToday(ALL, have(30, 1, 2, 3), null, `2027-02-${d}`)
    assert.equal(new Set(ids.map(shelfOf)).size, 3)
    assert.ok(!again && ids.every((n) => ![30, 1, 2, 3].includes(n)))
  }
})
test('a half-finished story comes first', () => {
  assert.equal(pickToday(ALL, have(30), 44, '2027-01-05').ids[0], 44)
  assert.ok(pickToday(SIX, [], 9, '2027-01-05').ids.includes(9))
})
test('the last few come from one shelf if they must', () => {
  const found = have(...ALL.filter((n) => n > 2))
  assert.deepEqual(pickToday(ALL, found, null, 'x').ids.sort(), [1, 2])
})
test('with everything found, old ones come back to replay', () => {
  const t = pickToday(SIX, have(...SIX), null, 'x')
  assert.ok(t.again)
  assert.equal(t.ids.length, 3)
})
test('sixty stories last twenty days, none twice', () => {
  const found: Found[] = []
  let before: number[] = []
  for (let d = 0; d < 20; d++) {
    const { ids } = pickToday(ALL, found, null, `day${d}`, before)
    found.push(...ids.map((n) => newlyFound(n, now)))
    before = ids
  }
  assert.equal(new Set(found.map((f) => f.n)).size, 60)
})
test('the question comes back after three days, and a right answer ends it', () => {
  const [f] = have(9)
  assert.equal(dueThing([f], now), null)
  assert.equal(dueThing([f], now + 2 * DAY_MS)?.n, 9)
  assert.deepEqual(afterAnswer(f, true, now), { ...f, gold: true, due: null })
  const wrong = afterAnswer(f, false, now)
  assert.ok(!wrong.gold && wrong.due === now + 3 * DAY_MS)
})
test('reminders: one a day, another story each time, none today after playing', () => {
  const today = pickToday(SIX, have(30), null, '2027-01-05')
  const plan = remindersFor('evening', SIX, have(30), today, false, now)
  assert.equal(plan[0].at.getTime(), new Date(2027, 0, 5, 19, 30).getTime())
  assert.equal(new Set(plan.map((p) => p.n)).size, plan.length)
  assert.equal(plan.at(-1)!.n, 30)
  assert.equal(remindersFor('evening', SIX, have(30), today, true, now)[0].at.getDate(), 6)
  assert.equal(remindersFor('way', SIX, have(30), today, false, now)[0].at.getDate(), 6)
  assert.ok(remindersFor('bed', ALL, [], today, false, now).length === 7)
})
test('days are counted by the calendar, not by 24 hours', () => {
  assert.equal(daysBetween(new Date(2027, 0, 4, 23, 50).getTime(), new Date(2027, 0, 5, 0, 10).getTime()), 1)
  assert.equal(daysBetween(new Date(2027, 2, 13, 9).getTime(), new Date(2027, 2, 15, 9).getTime()), 2)
})
