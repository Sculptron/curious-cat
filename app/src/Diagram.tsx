import type { ReactNode } from 'react'
import { spread, twoLines, withUnit } from './lib/diagram'
import type { Diagram as Data } from './lib/types'

// All five forms are drawn on a 358 x 330 board from the lesson's own words and
// numbers. Shapes stay plain on purpose: a drawn object could be the wrong one.
const W = 358
const CREAM = '#FFF1D9'
const INK = '#3A1B33'
const CORAL = '#E9695A'
const GOLD = '#F6C453'
const FILLS = ['#E9695A', '#F6C453', '#3FB0A6', '#B79AE8']

/** Rough width of bold text, in board units. */
const wide = (text: string, size: number) => [...text].reduce((n, c) => n + (/[iljtf.,'’ I]/.test(c) ? 0.34 : /[mwMW%@]/.test(c) ? 0.92 : /[A-Z0-9]/.test(c) ? 0.68 : c.charCodeAt(0) > 0x2e80 ? 1.02 : 0.58), 0) * size

function Words({ x, y, text, size, max = 99, fill = CREAM, weight = 750, anchor = 'middle', width }: { x: number; y: number; text: string; size: number; max?: number; fill?: string; weight?: number; anchor?: 'start' | 'middle' | 'end'; width?: number }) {
  const lines = twoLines(text, max)
  // One very long word shrinks a little instead of spilling over its neighbour.
  const fit = width ? Math.min(1, width / Math.max(...lines.map((l) => wide(l, size)))) : 1
  const s = size * fit
  return (
    <text x={x} textAnchor={anchor} fontSize={s} fontWeight={weight} fill={fill}>
      {lines.map((line, i) => (
        <tspan key={line + i} x={x} y={y + (i - (lines.length - 1) / 2) * s * 1.16 + s * 0.35}>
          {line}
        </tspan>
      ))}
    </text>
  )
}

function Bars({ unit, items }: Extract<Data, { kind: 'bars' }>) {
  const top = Math.max(...items.map((i) => Math.abs(i.value)), 1e-9)
  const col = (W - 32) / items.length
  const bar = Math.min(74, col - 16)
  const base = 262
  const tall = 190
  return (
    <>
      <rect x={16} y={base} width={W - 32} height={5} rx={2.5} fill={CREAM} opacity={0.75} />
      {items.map((item, i) => {
        const h = Math.max(4, (Math.abs(item.value) / top) * tall)
        const x = 16 + col * (i + 0.5)
        const value = withUnit(item.value, unit)
        // A long unit drops to a second line, above the bar.
        const split = wide(value, 17) > col - 6
        return (
          <g key={i}>
            <rect x={x - bar / 2} y={base - h} width={bar} height={h} rx={Math.min(12, h / 2)} fill={FILLS[i % 4]} />
            <rect x={x - bar / 2} y={base - Math.min(h, 12)} width={bar} height={Math.min(h, 12)} fill={FILLS[i % 4]} />
            <Words x={x} y={base - h - (split ? 24 : 15)} text={value} size={17} max={split ? 1 : 99} width={col - 6} />
            <Words x={x} y={base + 32} text={item.label} size={14.5} max={Math.floor(col / 8.4)} width={col - 8} weight={650} />
          </g>
        )
      })}
    </>
  )
}

function Timeline({ items }: Extract<Data, { kind: 'timeline' }>) {
  const step = items.length > 3 ? 74 : 92
  const y0 = 165 - ((items.length - 1) * step) / 2
  const at = (i: number) => y0 + i * step
  const path = `M46 ${at(0) - 60}` + items.map((_, i) => `S${i % 2 ? 62 : 30} ${at(i) - step / 2} 46 ${at(i)}`).join('') + `S62 ${at(items.length - 1) + 40} 46 ${at(items.length - 1) + 64}`
  return (
    <>
      <path d={path} fill="none" stroke={CORAL} strokeWidth={6} strokeLinecap="round" />
      {items.map((item, i) => (
        <g key={i}>
          <circle cx={46} cy={at(i)} r={13} fill={CREAM} />
          <circle cx={46} cy={at(i)} r={6.5} fill={CORAL} />
          <text x={80} y={at(i) - 2} fontSize={27} fontWeight={680} fill={CREAM} style={{ fontFamily: 'var(--serif)' }}>
            {item.when}
          </text>
          <Words x={80} y={at(i) + 17} text={item.what} size={16.5} anchor="start" width={W - 94} weight={650} />
        </g>
      ))}
    </>
  )
}

function Blob({ x, y, text, fill, w = 142 }: { x: number; y: number; text: string; fill: string; w?: number }) {
  return (
    <g>
      <rect x={x - w / 2} y={y - 40} width={w} height={84} rx={30} fill="#1A0D1E" opacity={0.25} />
      <rect x={x - w / 2} y={y - 42} width={w} height={84} rx={30} fill={fill} stroke={CREAM} strokeWidth={4} />
      <Words x={x} y={y} text={text} size={18} max={10} fill={INK} width={w - 22} />
    </g>
  )
}

function Chain({ items }: { items: string[] }) {
  // Reads left to right, then down, and never loops back to the start.
  const spots = items.length > 3 ? [[90, 88], [268, 88], [268, 242], [90, 242]] : [[90, 88], [268, 88], [179, 242]]
  const arrows = items.length > 3 ? ['M164 88H184', 'M268 134V178', 'M194 242H174'] : ['M164 88H184', 'M250 134L222 176']
  const fills = ['#F6C453', '#F3A27C', '#8FD0C4', '#C9B6F2']
  return (
    <>
      {arrows.map((d) => (
        <path key={d} d={d} fill="none" stroke={CREAM} strokeWidth={6} strokeLinecap="round" markerEnd="url(#tip)" />
      ))}
      {items.map((text, i) => (
        <Blob key={i} x={spots[i][0]} y={spots[i][1]} text={text} fill={fills[i]} />
      ))}
    </>
  )
}

function Steps({ items }: { items: string[] }) {
  const step = items.length > 3 ? 72 : 88
  const y0 = 165 - ((items.length - 1) * step) / 2
  const dx = items.length > 3 ? 30 : 38
  const at = (i: number) => [46 + i * dx, y0 + i * step]
  return (
    <>
      {items.slice(1).map((_, i) => {
        const [x, y] = at(i)
        const [x2, y2] = at(i + 1)
        return <path key={i} d={`M${x} ${y}C${x} ${y + step * 0.75} ${x2} ${y2 - step * 0.75} ${x2} ${y2}`} fill="none" stroke={CORAL} strokeWidth={6} />
      })}
      {items.map((text, i) => {
        const [x, y] = at(i)
        const w = Math.min(W - x - 40, wide(text, 19) + 36)
        return (
          <g key={i}>
            <rect x={x + 6} y={y - 25} width={w + 16} height={50} rx={25} fill={CREAM} />
            <Words x={x + 32} y={y} text={text} size={19} anchor="start" fill={INK} width={w - 22} />
            <circle cx={x} cy={y} r={23} fill={GOLD} stroke={CREAM} strokeWidth={3} />
            <Words x={x} y={y} text={String(i + 1)} size={21} fill={INK} weight={800} />
          </g>
        )
      })}
    </>
  )
}

function Scale({ unit, low, high, low_word, high_word, items }: Extract<Data, { kind: 'scale' }>) {
  const [x0, x1, y] = [26, W - 26, 196]
  const at = (v: number) => x0 + 10 + ((v - low) / (high - low || 1)) * (x1 - x0 - 20)
  const text = items.map((i) => ({ label: i.label, value: withUnit(i.value, unit) }))
  // Three wide labels shrink together until they fit side by side.
  const full = text.map((i) => Math.max(wide(i.label, 15), wide(i.value, 17)) + 22)
  const room = W - 16 - 6 * (items.length - 1)
  const k = Math.min(1, room / full.reduce((a, b) => a + b, 0))
  const widths = full.map((w) => w * k)
  // Cold to hot only means something for temperatures; on any other scale it would mislead.
  const heat = /°\s*[CF]\b|^K$/i.test(unit.trim())
  const spots = spread(items.map((i) => at(i.value)), widths, 8, W - 8)
  return (
    <>
      <defs>
        <linearGradient id="heat">
          <stop offset="0" stopColor={heat ? '#3FB0A6' : '#B79AE8'} />
          {heat && <stop offset=".5" stopColor="#F6C453" />}
          <stop offset="1" stopColor={heat ? '#E9695A' : '#D9C7F7'} />
        </linearGradient>
      </defs>
      <rect x={x0 - 6} y={y - 6} width={x1 - x0 + 12} height={40} rx={20} fill="#1A0D1E" opacity={0.4} />
      <rect x={x0} y={y} width={x1 - x0} height={28} rx={14} fill="url(#heat)" />
      {items.map((item, i) => (
        <g key={i}>
          <path d={`M${spots[i]} 128L${at(item.value)} ${y + 2}`} stroke={CREAM} strokeWidth={4} strokeLinecap="round" />
          <circle cx={at(item.value)} cy={y + 14} r={9} fill={CREAM} />
          <rect x={spots[i] - widths[i] / 2} y={76} width={widths[i]} height={54} rx={16} fill={CREAM} />
          <Words x={spots[i]} y={93} text={text[i].value} size={17 * k} fill={INK} width={widths[i] - 12} />
          <Words x={spots[i]} y={114} text={text[i].label} size={15 * k} fill={INK} weight={600} width={widths[i] - 12} />
        </g>
      ))}
      <Words x={x0} y={y + 54} text={low_word} size={17} anchor="start" />
      <Words x={x1} y={y + 54} text={high_word} size={17} anchor="end" />
    </>
  )
}

/** The same facts in words, for anyone using a screen reader. */
function inWords(d: Data): string {
  switch (d.kind) {
    case 'bars':
    case 'scale':
      return d.items.map((i) => `${i.label}: ${withUnit(i.value, d.unit)}`).join('. ')
    case 'timeline':
      return d.items.map((i) => `${i.when}: ${i.what}`).join('. ')
    default:
      return d.items.join(', then ')
  }
}

export function Diagram({ data }: { data: Data }) {
  let inside: ReactNode
  if (data.kind === 'bars') inside = <Bars {...data} />
  else if (data.kind === 'timeline') inside = <Timeline {...data} />
  else if (data.kind === 'scale') inside = <Scale {...data} />
  else if (data.kind === 'chain') inside = <Chain items={data.items} />
  else inside = <Steps items={data.items} />
  return (
    <svg role="img" aria-label={inWords(data)} viewBox="0 0 358 330" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', fontFamily: 'var(--sans)' }}>
      <defs>
        <marker id="tip" viewBox="0 0 10 10" refX={5} refY={5} markerWidth={3.4} markerHeight={3.4} orient="auto">
          <path d="M1 1L9 5L1 9Z" fill={CREAM} stroke={CREAM} strokeWidth={1.5} strokeLinejoin="round" />
        </marker>
      </defs>
      {inside}
    </svg>
  )
}
