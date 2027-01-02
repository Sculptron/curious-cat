import { type Found, shelfOf } from './daily.ts'

// Who the cat has become. It all follows from what was found, so nothing here is stored.

/** One side of the cat for each shelf, and the thing that comes with it. */
export const SIDES = [
  { trait: 'patient', about: 'It takes its time and looks under everything.', thing: 'Field hat', found: 'A field hat', wear: 'hat', slot: 'head', yarn: '#EBC273' },
  { trait: 'stubborn', about: 'It won’t let go of a subject until it’s settled.', thing: 'Reading glasses', found: 'Reading glasses', wear: 'glasses', slot: 'face', yarn: '#B5476F' },
  { trait: 'watchful', about: 'It watches people closely.', thing: 'Pocket watch', found: 'A pocket watch', wear: 'watch', slot: 'neck', yarn: '#8670DB' },
  { trait: 'caring', about: 'It wants to know how you’re doing inside.', thing: 'Stethoscope', found: 'A stethoscope', wear: 'steth', slot: 'neck', yarn: '#F0705F' },
  { trait: 'doubtful', about: 'It never takes the first answer.', thing: 'Magnifying glass', found: 'A magnifying glass', wear: 'mag', slot: 'paw', yarn: '#4BA0CC' },
  { trait: 'bold', about: 'It goes first where it’s dark.', thing: 'Head lamp', found: 'A head lamp', wear: 'lamp', slot: 'head', yarn: '#6DB368' },
] as const

/** This many finished stories from one shelf bring out its side. */
export const SIDE_AT = 3
/** The cat wears this many things at once. */
export const WEARS = 2

/** Stories about illness and death. Nothing playful comes straight after them. */
const SERIOUS = new Set([13, 15, 18, 20, 35, 42, 46, 47, 57])
export const isSerious = (n: number) => SERIOUS.has(n)

/** How many stories were finished from each shelf. */
export function countShelves(found: Found[]): number[] {
  const counts = SIDES.map(() => 0)
  for (const f of found) counts[shelfOf(f.n)]++
  return counts
}

/** The sides that have come out, the most read shelf first. */
export function sidesOf(found: Found[]): number[] {
  const counts = countShelves(found)
  return SIDES.map((_, i) => i)
    .filter((i) => counts[i] >= SIDE_AT)
    .sort((a, b) => counts[b] - counts[a] || a - b)
}

/** Puts one more thing on. Whatever was in its place comes off, and then the oldest one. */
export function putOn(worn: number[], side: number): number[] {
  const rest = worn.filter((i) => i !== side && SIDES[i].slot !== SIDES[side].slot)
  return [...rest.slice(-(WEARS - 1)), side]
}

/** What the cat wears: what someone chose, or the things of its strongest sides. Something new always shows. */
export function wornOf(sides: number[], chosen: number[] | null, seen: number[]): number[] {
  let worn: number[] = []
  if (chosen) worn = chosen.filter((i) => sides.includes(i))
  else for (const i of sides) if (worn.length < WEARS && !worn.some((j) => SIDES[j].slot === SIDES[i].slot)) worn.push(i)
  for (const i of sides) if (!seen.includes(i) && !worn.includes(i)) worn = putOn(worn, i)
  return worn
}

/** The cat's character in two words at most. */
export const character = (sides: number[]) =>
  sides
    .slice(0, 2)
    .map((i) => SIDES[i].trait)
    .join(' and ')

// ---------- showing new things ----------
/** What the cat shows once, each on a day of its own. */
export type Lesson = 'scarf' | 'tap' | 'follow' | 'shadow' | 'side'
/** The day each of them was shown. */
export type Met = Partial<Record<Lesson, string>>

/** Something new may be shown if it wasn't yet, and if nothing else was today. */
export const mayShow = (what: Lesson, met: Met, day: string) => !met[what] && !Object.values(met).includes(day)

/** The shelf to offer for following once a story was put away: that story's own, if two or more came from it. */
export function shelfToOffer(n: number, found: Found[], made: number[], follow: number[]): number | null {
  const s = shelfOf(n)
  const have = new Set(found.map((f) => f.n))
  const more = made.some((m) => shelfOf(m) === s && !have.has(m))
  return more && !follow.includes(s) && countShelves(found)[s] >= 2 ? s : null
}

/** The next story to play on a shelf, lowest number first. */
export const nextOn = (shelf: number, made: number[], found: Found[]): number | null => made.find((n) => shelfOf(n) === shelf && !found.some((f) => f.n === n)) ?? null
