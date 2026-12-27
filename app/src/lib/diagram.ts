/** Splits a short label over at most two lines, as evenly as it can. */
export function twoLines(text: string, max: number): string[] {
  if (text.length <= max || !/[\s-]/.test(text.trim())) return [text]
  const words = text.split(/(?<=-)|\s+/)
  let best: string[] = [text]
  let bestWidth = Infinity
  for (let i = 1; i < words.length; i++) {
    const join = (part: string[]) => part.reduce((a, w) => (a && !a.endsWith('-') ? `${a} ${w}` : a + w), '')
    const lines = [join(words.slice(0, i)), join(words.slice(i))]
    const width = Math.max(...lines.map((l) => l.length))
    if (width < bestWidth) [best, bestWidth] = [lines, width]
  }
  return best
}

const CURRENCY = /^[$£€¥₹]/

/** 1234.5 and "km" become "1,234.5 km"; "%", "°C" and "x" sit close to the number; pH comes first. */
export function withUnit(value: number, unit: string): string {
  const u = unit.trim()
  // Years are the one kind of number that never takes a comma.
  const number = Math.abs(value).toLocaleString('en-GB', { maximumFractionDigits: 3 })
  const sign = value < 0 ? '−' : ''
  if (!u) return sign + number
  if (u === 'pH') return `pH ${sign}${number}`
  if (CURRENCY.test(u)) return `${sign}${u[0]}${number}${u.slice(1) ? ` ${u.slice(1).trim()}` : ''}`
  return /^(%|°|x\b|×)/.test(u) ? `${sign}${number}${u}` : `${sign}${number} ${u}`
}

/** Pushes labels apart so that none overlap, keeping their order and staying inside. */
export function spread(at: number[], widths: number[], low: number, high: number, gap = 6): number[] {
  const order = at.map((_, i) => i).sort((a, b) => at[a] - at[b])
  const out = at.map((x, i) => Math.min(high - widths[i] / 2, Math.max(low + widths[i] / 2, x)))
  for (let round = 0; round < 60; round++) {
    let moved = false
    for (let i = 1; i < order.length; i++) {
      const [a, b] = [order[i - 1], order[i]]
      const over = (widths[a] + widths[b]) / 2 + gap - (out[b] - out[a])
      if (over > 0.01) {
        out[a] -= over / 2
        out[b] += over / 2
        moved = true
      }
    }
    for (const i of order) out[i] = Math.min(high - widths[i] / 2, Math.max(low + widths[i] / 2, out[i]))
    if (!moved) break
  }
  return out
}
