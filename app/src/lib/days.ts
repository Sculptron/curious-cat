import type { Edge, KeptCard } from './types.ts'

export const DAY_MS = 86_400_000
/** How long the cat waits before asking whether you still know something. */
export const RECALL_AFTER_DAYS = 3

/** The calendar day on this phone, as 2026-12-27. */
export function dayKey(at: number): string {
  const d = new Date(at)
  const two = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

/** What a recall answer does to a card. One right answer makes it gold, and a wrong one takes nothing away. */
export function afterRecall(card: KeptCard, right: boolean, now: number): { edge: Edge; due: number | null } {
  return right ? { edge: 'gold', due: null } : { edge: card.edge, due: now + RECALL_AFTER_DAYS * DAY_MS }
}

export function dueCard(cards: KeptCard[], now: number): KeptCard | null {
  const due = cards.filter((c) => c.due !== null && c.due <= now)
  return due.sort((a, b) => a.due! - b.due!)[0] ?? null
}
