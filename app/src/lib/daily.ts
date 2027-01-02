import { DAY_MS, RECALL_AFTER_DAYS } from './days.ts'

/** A thing on a shelf. `n` is its topic, 1 to 60. */
export interface Found {
  n: number
  at: number
  /** When the question about it comes back, or null once it was answered right. */
  due: number | null
  /** Answered right, so it stands on gold. */
  gold: boolean
}

/** The stories of one day. `again` means everything made so far was found, so these are old ones to replay. */
export interface Today {
  day: string
  ids: number[]
  again?: boolean
  /** The one that is there because of the reader: from a shelf they follow, or the one they read most. */
  own?: { n: number; why: 'follow' | 'usual' }
}

export const PER_DAY = 3
export const SHELF_SIZE = 10
/** What someone meets on the very first page: an eye trick, a scandal and a mystery. */
export const FIRST_THREE = [30, 19, 47]

export const shelfOf = (n: number) => Math.floor((n - 1) / SHELF_SIZE)

/** The same day always gives the same order, and the next day another. */
function shuffle(ids: number[], day: string) {
  const weight = (n: number) => {
    let h = 2166136261
    for (const c of `${day}/${n}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    return (h ^ (h >>> 13)) >>> 0
  }
  return [...ids].sort((a, b) => weight(a) - weight(b))
}

/** The shelf that one of the day's stories comes from, and why. Followed shelves take turns. */
function ownShelf(open: number[], found: Found[], follow: number[], day: string): { s: number; why: 'follow' | 'usual' } | null {
  const ready = new Set(open.map(shelfOf))
  const mine = follow.filter((s) => ready.has(s))
  if (mine.length) return { s: mine[Math.round(Date.parse(day) / DAY_MS || 0) % mine.length], why: 'follow' }
  const count = new Map<number, number>()
  for (const f of found) count.set(shelfOf(f.n), (count.get(shelfOf(f.n)) ?? 0) + 1)
  // One story from a shelf can be chance. Two are the start of a habit. The latest shelf wins a tie.
  const last = (s: number) => Math.max(...found.filter((f) => shelfOf(f.n) === s).map((f) => f.at))
  const [top] = [...count].filter(([s, k]) => k > 1 && ready.has(s)).sort((a, b) => b[1] - a[1] || last(b[0]) - last(a[0]))
  return top ? { s: top[0], why: 'usual' } : null
}

/**
 * Three stories for a day. A half-finished one comes first. One comes from a shelf
 * the reader follows or reads most, and the others from different shelves while
 * there is a choice.
 */
export function pickToday(made: number[], found: Found[], half: number | null, day: string, before: number[] = [], follow: number[] = []): Today {
  const have = new Set(found.map((f) => f.n))
  const open = made.filter((n) => !have.has(n))
  if (!open.length) {
    const old = [...found].filter((f) => made.includes(f.n)).sort((a, b) => a.at - b.at)
    return { day, ids: shuffle(old.map((f) => f.n), day).slice(0, PER_DAY), again: true }
  }
  if (!found.length && !half) {
    const first = FIRST_THREE.filter((n) => open.includes(n))
    if (first.length === PER_DAY) return { day, ids: first }
  }
  const mixed = shuffle(open, day)
  // What was passed over yesterday waits behind what hasn't been offered.
  const order = [...mixed.filter((n) => !before.includes(n)), ...mixed.filter((n) => before.includes(n))]
  const ids = half && open.includes(half) ? [half] : []
  const own = ownShelf(open, found, follow, day)
  const mine = own && (ids.find((n) => shelfOf(n) === own.s) ?? order.find((n) => shelfOf(n) === own.s))
  if (mine && !ids.includes(mine)) ids.push(mine)
  const used = (n: number) => ids.some((m) => shelfOf(m) === shelfOf(n))
  // The rest are surprises, so the other followed shelves wait for their turn.
  for (const fits of [(n: number) => !used(n) && !follow.includes(shelfOf(n)), (n: number) => !used(n), () => true])
    for (const n of order) {
      if (ids.length === PER_DAY) break
      if (!ids.includes(n) && fits(n)) ids.push(n)
    }
  return own && mine ? { day, ids, own: { n: mine, why: own.why } } : { day, ids }
}

export const newlyFound = (n: number, now: number): Found => ({ n, at: now, due: now + RECALL_AFTER_DAYS * DAY_MS, gold: false })

/** What an answer does. A wrong one takes nothing away, and the question comes back another day. */
export const afterAnswer = (f: Found, right: boolean, now: number): Found =>
  right ? { ...f, gold: true, due: null } : { ...f, due: f.gold ? null : now + RECALL_AFTER_DAYS * DAY_MS }

export function dueThing(found: Found[], now: number): Found | null {
  const due = found.filter((f) => f.due !== null && f.due <= now)
  return due.sort((a, b) => a.due! - b.due!)[0] ?? null
}

export const daysBetween = (from: number, to: number) => {
  const noon = (at: number) => new Date(at).setHours(12, 0, 0, 0)
  return Math.round((noon(to) - noon(from)) / DAY_MS)
}

// ---------- the phone reminder ----------
export type When = 'way' | 'break' | 'evening' | 'bed'
export const WHEN: { id: When; label: string; hour: number; minute: number }[] = [
  { id: 'way', label: 'On my way somewhere', hour: 8, minute: 0 },
  { id: 'break', label: 'On a break', hour: 12, minute: 30 },
  { id: 'evening', label: 'In the evening', hour: 19, minute: 30 },
  { id: 'bed', label: 'In bed', hour: 22, minute: 0 },
]
/** After this many days without a visit the cat stops writing. */
export const REMIND_DAYS = 7

/**
 * One question a day for the coming week, each about another story. Stories not
 * played yet come first, today's before the rest. Nothing today once a story was finished.
 */
export function remindersFor(when: When, made: number[], found: Found[], today: Today, playedToday: boolean, now: number): { n: number; at: Date }[] {
  const have = new Set(found.map((f) => f.n))
  const open = made.filter((n) => !have.has(n))
  const mine = today.ids.filter((n) => open.includes(n))
  const old = found.filter((f) => !f.gold && made.includes(f.n)).map((f) => f.n)
  const queue = [...mine, ...shuffle(open.filter((n) => !mine.includes(n)), today.day), ...old]
  const { hour, minute } = WHEN.find((w) => w.id === when)!
  const d = new Date(now)
  const plan: { n: number; at: Date }[] = []
  for (let i = 0; i < REMIND_DAYS && queue.length; i++) {
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i, hour, minute)
    if (at.getTime() <= now || (i === 0 && playedToday)) continue
    plan.push({ n: queue.shift()!, at })
  }
  return plan
}

