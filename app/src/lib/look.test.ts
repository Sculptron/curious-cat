import assert from 'node:assert/strict'
import test from 'node:test'
import { currentLook, sunLook, sunTimes } from './look.ts'
import { DAY_MS, afterRecall, dayKey, dueCard, giftTime } from './days.ts'
import type { KeptCard } from './types.ts'

const near = (a: number, b: number, min: number) => assert.ok(Math.abs(a - b) < min * 60_000, `${new Date(a).toISOString()} vs ${new Date(b).toISOString()}`)

test('sunset matches published times', () => {
  // timeanddate.com: London 21 Jun 2026 sunrise 04:43 BST, sunset 21:21 BST.
  const london = sunTimes(Date.UTC(2026, 5, 21, 12), 51.5, -0.13)
  assert.ok(typeof london === 'object')
  near(london.rise, Date.UTC(2026, 5, 21, 3, 43), 5)
  near(london.set, Date.UTC(2026, 5, 21, 20, 21), 5)
})

test('evening comes on after sunset and goes at sunrise', () => {
  const z = 'Asia/Kolkata'
  assert.equal(sunLook(Date.UTC(2026, 11, 27, 6), z).look, 'day')
  assert.equal(sunLook(Date.UTC(2026, 11, 27, 16), z).look, 'eve')
  assert.equal(sunLook(Date.UTC(2026, 11, 27, 22), z).look, 'eve')
})

test('every zone gives a look at every hour and a change ahead of now', () => {
  for (const z of ['Pacific/Auckland', 'Pacific/Honolulu', 'America/New_York', 'Europe/Oslo', 'Arctic/Longyearbyen', 'Not/AZone', 'Pacific/Kiritimati'])
    for (let h = 0; h < 24 * 366; h += 7) {
      const at = Date.UTC(2026, 0, 1) + h * 3_600_000
      const s = sunLook(at, z)
      assert.ok(s.until > at && s.until - at < 1.1 * DAY_MS, `${z} ${new Date(at).toISOString()} ${new Date(s.until).toISOString()}`)
    }
})

test('a look picked by hand ends at the next change', () => {
  const at = Date.UTC(2026, 11, 27, 16)
  const auto = sunLook(at, 'Asia/Kolkata')
  const picked = { look: 'day' as const, until: auto.until }
  assert.equal(currentLook(at, 'Asia/Kolkata', picked), 'day')
  assert.equal(currentLook(auto.until + 12 * 3_600_000, 'Asia/Kolkata', picked), 'eve')
})

const card = (over: Partial<KeptCard>) => ({ id: 'a', edge: 'copper', due: 0, ...over }) as KeptCard

test('recall turns a card silver, then gold, and never takes an edge away', () => {
  const silver = afterRecall(card({}), true, 0)
  assert.deepEqual(silver, { edge: 'silver', due: 14 * DAY_MS })
  assert.deepEqual(afterRecall(card({ edge: 'silver' }), true, 0), { edge: 'gold', due: null })
  assert.deepEqual(afterRecall(card({ edge: 'silver' }), false, 0), { edge: 'silver', due: 3 * DAY_MS })
})

test('the card that has waited longest comes back first', () => {
  const cards = [card({ id: 'late', due: 50 }), card({ id: 'early', due: 10 }), card({ id: 'gold', due: null }), card({ id: 'future', due: 999 })]
  assert.equal(dueCard(cards, 100)?.id, 'early')
  assert.equal(dueCard(cards, 5), null)
})

test('the gift arrives the next day at a polite hour', () => {
  const night = giftTime(new Date(2026, 11, 31, 23, 40).getTime())
  assert.equal(dayKey(night.getTime()), '2027-01-01')
  assert.equal(night.getHours(), 20)
  assert.equal(giftTime(new Date(2026, 11, 27, 3, 5).getTime()).getHours(), 9)
})
