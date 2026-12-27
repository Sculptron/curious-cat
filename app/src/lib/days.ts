import type { Edge, KeptCard } from './types.ts'

export const DAY_MS = 86_400_000
export const SILVER_AFTER_DAYS = 3
export const GOLD_AFTER_DAYS = 14

/** The calendar day on this phone, as 2026-12-27. */
export function dayKey(at: number): string {
  const d = new Date(at)
  const two = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

/** What a recall answer does to a card. A wrong answer never takes an edge away. */
export function afterRecall(card: KeptCard, right: boolean, now: number): Pick<KeptCard, 'edge' | 'due'> {
  if (!right) return { edge: card.edge, due: now + SILVER_AFTER_DAYS * DAY_MS }
  if (card.edge === 'copper') return { edge: 'silver', due: now + GOLD_AFTER_DAYS * DAY_MS }
  return { edge: 'gold', due: null }
}

export function dueCard(cards: KeptCard[], now: number): KeptCard | null {
  const due = cards.filter((c) => c.due !== null && c.due <= now)
  return due.sort((a, b) => a.due! - b.due!)[0] ?? null
}

export const EDGE_ORDER: Edge[] = ['copper', 'silver', 'gold']

/** The next day at the hour the app was last used, kept between 9:00 and 20:00. */
export function giftTime(now: number): Date {
  const d = new Date(now)
  const hour = Math.min(20, Math.max(9, d.getHours()))
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, hour, hour === d.getHours() ? d.getMinutes() : 0)
}
