import { SIDES } from './cat.ts'

// The loose end of the cat's scarf. It gets one stripe for every finished story,
// so it is drawn here and not kept as a picture. Everything is on the 400 by 400
// board that the cat's pictures share.

interface Spot {
  x: number
  y: number
  /** Half the width of the scarf here. */
  w: number
  /** The way along the scarf up to here. */
  l: number
  nx: number
  ny: number
}
/** Where the scarf runs, as x, y and half its width. */
const SITTING = [[176, 212, 10], [156, 244, 13], [146, 290, 14], [138, 332, 14], [112, 366, 13], [60, 379, 13], [-20, 376, 13], [-110, 379, 13], [-220, 377, 13]]
const LYING = [[150, 366, 10], [70, 374, 13], [-20, 376, 13], [-120, 378, 13], [-220, 376, 13], [-330, 377, 13]]

const TEAL = '#1F8A86'
/** The plain teal part before the first stripe, and the width of one stripe. */
const PLAIN = 48
const STRIPE = 6.3

/** A smooth line through the points. */
function run(points: number[][]): Spot[] {
  const line: number[][] = []
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]]
    for (let k = 0; k < 24; k++) {
      const t = k / 24
      line.push([0, 1, 2].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t)))
    }
  }
  let l = 0
  return line.map(([x, y, w], i) => {
    const a = line[Math.max(0, i - 1)]
    const b = line[Math.min(line.length - 1, i + 1)]
    const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    if (i) l += Math.hypot(x - a[0], y - a[1])
    return { x, y, w, l, nx: -(b[1] - a[1]) / m, ny: (b[0] - a[0]) / m }
  })
}
const RUNS = { sitting: run(SITTING), lying: run(LYING) }

export interface Piece {
  d: string
  fill?: string
  stroke?: string
  width?: number
  opacity?: number
  dash?: string
}

/** The pieces to draw, from the back to the front. `shelves` are the shelves of the finished stories, in order. */
export function scarfPieces(shelves: number[], how: keyof typeof RUNS): Piece[] {
  const spots = RUNS[how]
  const at = (l: number): Spot => {
    let i = spots.findIndex((s) => s.l >= l)
    if (i < 1) i = i < 0 ? spots.length - 1 : 1
    const [a, b] = [spots[i - 1], spots[i]]
    const t = Math.min(1, (l - a.l) / (b.l - a.l))
    const mix = (k: keyof Spot) => a[k] + (b[k] - a[k]) * t
    return { x: mix('x'), y: mix('y'), w: mix('w'), l, nx: mix('nx'), ny: mix('ny') }
  }
  /** A spot `o` of the half width away from the middle line. */
  const off = (s: Spot, o: number) => `${(s.x + s.nx * s.w * o).toFixed(1)} ${(s.y + s.ny * s.w * o).toFixed(1)}`
  const band = (from: number, to: number, o0 = -1, o1 = 1) => {
    const near: string[] = []
    const far: string[] = []
    for (let l = from; ; l = Math.min(to, l + 4)) {
      const s = at(l)
      near.push(off(s, o0))
      far.unshift(off(s, o1))
      if (l >= to) break
    }
    return `M${near.join('L')}L${far.join('L')}Z`
  }
  const end = PLAIN + shelves.length * STRIPE
  const pieces: Piece[] = [{ d: band(0, PLAIN + 0.6), fill: TEAL }]
  shelves.forEach((s, i) => pieces.push({ d: band(PLAIN + i * STRIPE, PLAIN + (i + 1) * STRIPE + 0.5), fill: SIDES[s].yarn }))
  for (let l = 10; l < end - 2; l += STRIPE) pieces.push({ d: `M${off(at(l), -0.55)}L${off(at(l), 0.55)}`, stroke: '#fff', opacity: 0.3, width: 1.6, dash: '3 4' })
  pieces.push({ d: band(0, end, -1, -0.45), fill: '#1a0a20', opacity: 0.22 })
  const last = shelves.at(-1)
  const [e, f] = [at(end), at(end + 13)]
  for (const o of [-0.75, -0.25, 0.25, 0.75]) pieces.push({ d: `M${off(e, o)}L${off(f, o * 1.15)}`, stroke: last === undefined ? TEAL : SIDES[last].yarn, width: 4 })
  return pieces
}
