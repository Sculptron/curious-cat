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

/** Three stories for a day, from different shelves while there is a choice. A half-finished one comes first. */
export function pickToday(made: number[], found: Found[], half: number | null, day: string, before: number[] = []): Today {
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
  for (const fresh of [true, false])
    for (const n of order) {
      if (ids.length === PER_DAY) break
      if (ids.includes(n) || (fresh && ids.some((m) => shelfOf(m) === shelfOf(n)))) continue
      ids.push(n)
    }
  return { day, ids }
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

