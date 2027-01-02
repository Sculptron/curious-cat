import { type Ref, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { SIDES, wornOf, sidesOf } from '../lib/cat'
import { type Found, shelfOf } from '../lib/daily'
import { softTap, tick } from '../lib/native'
import { scarfPieces } from '../lib/scarf'
import { useStore } from '../lib/store'
import { Thing } from './Bits'

// The cat that can be tapped. Its pictures lie on one 400 by 400 board, so any face,
// scarf and things fit together. Its look and movements are in cabinet.css.

const pic = (name: string) => `${import.meta.env.BASE_URL}cat/${name}.webp`
const FACES = ['open', 'closed', 'soft', 'happy', 'wide', 'left', 'right', 'up', 'cross'] as const
export type Face = (typeof FACES)[number]
const OTHERS = ['body1', 'swat', 'w-magup', 'w-lampon', 'back', 'asleep', 'asleep1']
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** What the cat is doing. Resting is none of it. */
interface Act {
  face: Face
  /** Class names for the movement. */
  move: string
  /** The paw it lifts, as a picture. */
  paw?: string
  lit?: boolean
  turned?: boolean
  /** Asleep, with one eye open. */
  peeking?: boolean
}
const REST: Act = { face: 'open', move: '' }
type Step = [ms: number, change: Partial<Act>]
const HEARTBEATS = [0, 220, 850, 1070, 1700, 1920]

/** What it does with each thing it wears, by side, and how long that takes. */
const HABITS: [steps: Step[], ms: number][] = [
  [[[0, { face: 'up', move: 'tip' }]], 1900],
  [[[0, { face: 'cross', move: 'over nod' }], [1300, { face: 'soft' }]], 1900],
  [[[0, { face: 'right', move: 'swing' }], [600, { face: 'left' }], [1200, { face: 'right' }], [1750, { face: 'left' }], [2350, { face: 'wide' }]], 3000],
  [[[0, { face: 'closed', move: 'beat nod' }], [2500, { face: 'happy' }]], 3100],
  [[[0, { face: 'open', move: 'nod', paw: 'w-magup' }]], 2200],
  [[[250, { face: 'happy', lit: true }]], 2400],
]
const ON_TAP: Record<'head' | 'tummy' | 'tail', [Step[], number]> = {
  head: [[[0, { face: 'soft', move: 'lean' }], [350, { face: 'closed' }], [1250, { face: 'soft' }]], 1700],
  tummy: [[[0, { face: 'cross', move: 'swat', paw: 'swat' }]], 1250],
  tail: [[[0, { face: 'right', move: 'flick' }], [900, { face: 'cross' }]], 1500],
}

export interface CatHandle {
  /** Uses the thing of this side. */
  use: (side: number) => void
  /** Makes a face for a moment. */
  make: (face: Face, ms: number) => void
}

interface Props {
  ref?: Ref<CatHandle>
  /** The finished stories, in order. They make the scarf. */
  found: Found[]
  worn: number[]
  asleep?: boolean
  /** Something lies to its left, so it looks there. */
  looking?: boolean
  /** Every other time it is tapped it has something to tell. */
  onTalk?: () => void
  onSay?: (line: string) => void
  onTap?: () => void
  onLamp?: (on: boolean) => void
  /** What it says when woken. */
  sleepy?: string
}

/** The sides that are out, and what the cat wears. Nothing until the first parcel was opened. */
export function useSides() {
  const { found, wear, sidesSeen, met } = useStore()
  return useMemo(() => {
    const sides = met.side ? sidesOf(found) : []
    return { sides, worn: wornOf(sides, wear, sidesSeen), fresh: sides.filter((i) => !sidesSeen.includes(i)) }
  }, [found, wear, sidesSeen, met.side])
}

export function TheCat({ ref, found, worn, asleep, looking, onTalk, onSay, onTap, onLamp, sleepy }: Props) {
  const [act, setAct] = useState<Act>(REST)
  const [blink, setBlink] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])
  const busy = act !== REST
  const taps = useRef({ all: 0, quick: 0, last: 0, hat: 0 })
  const lamp = useRef(onLamp)
  lamp.current = onLamp
  const pieces = useMemo(() => scarfPieces(found.map((f) => shelfOf(f.n)), asleep ? 'lying' : 'sitting'), [found, asleep])
  // The hat hides things from its own shelf.
  const hidden = found.filter((f) => shelfOf(f.n) === 0)
  const [under, setUnder] = useState(0)

  const stop = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }, [])
  const perform = useCallback(
    (steps: Step[], ms: number) => {
      stop()
      // A movement that is already running only starts over if it was gone for a moment.
      flushSync(() => setAct(REST))
      void box.current?.offsetWidth
      const later = (at: number, fn: () => void) => void timers.current.push(window.setTimeout(fn, at))
      for (const [at, change] of steps) {
        const go = () => setAct((a) => ({ ...a, ...change }))
        if (at) later(at, go)
        else go()
      }
      later(ms, () => setAct(REST))
    },
    [stop],
  )
  const show = useCallback(
    (side: number) => {
      if (side === 0) setUnder(taps.current.hat++)
      const [steps, ms] = HABITS[side]
      perform(steps, ms)
      if (side === 3) for (const at of HEARTBEATS) timers.current.push(window.setTimeout(softTap, at))
    },
    [perform],
  )
  useImperativeHandle(ref, () => ({ use: show, make: (face, ms) => perform([[0, { face }]], ms) }), [show, perform])

  useEffect(() => stop, [stop])
  useEffect(() => {
    for (const name of [...FACES.map((f) => `h-${f}`), ...OTHERS]) new Image().src = pic(name)
  }, [])
  useEffect(() => {
    if (busy || asleep || calm()) return
    const timer = setTimeout(() => setBlink(!blink), blink ? 150 : 3600 + Math.random() * 1800)
    return () => clearTimeout(timer)
  }, [busy, asleep, blink])
  const lit = !!act.lit
  useEffect(() => {
    lamp.current?.(lit)
    return () => lamp.current?.(false)
  }, [lit])

  const tap = (where: keyof typeof ON_TAP) => {
    if (act.turned) return
    tick()
    onTap?.()
    const t = taps.current
    const now = Date.now()
    t.quick = now - t.last < 480 ? t.quick + 1 : 1
    t.last = now
    if (asleep) {
      perform([[0, { peeking: true }]], 1700)
      if (sleepy) onSay?.(sleepy)
      return
    }
    if (t.quick >= 4) {
      t.quick = 0
      perform([[0, { turned: true }]], 2600)
      onSay?.('That’s enough for now.')
      return
    }
    t.all++
    if (t.all % 3 === 0 && worn.length) return show(worn[(t.all / 3 - 1) % worn.length])
    if (t.all % 3 === 1) onTalk?.()
    perform(...ON_TAP[where])
  }

  const wears = (i: number) => worn.includes(i)
  const img = (name: string, className?: string) => <img className={className} src={pic(name)} alt="" draggable={false} />
  const scarf = (
    <svg viewBox="0 0 400 400" aria-hidden="true">
      {pieces.map(({ d, fill = 'none', stroke = 'none', width, opacity, dash }, i) => (
        <path key={i} d={d} style={{ fill, stroke, strokeWidth: width }} opacity={opacity} strokeDasharray={dash} />
      ))}
    </svg>
  )
  const zone = (where: keyof typeof ON_TAP, label: string, className: string = where) => <button type="button" className={`zone at-${className}`} aria-label={label} onClick={() => tap(where)} />
  const put = (i: number, className: string) => (wears(i) ? img(`w-${SIDES[i].wear}`, className) : null)

  if (asleep)
    return (
      <div ref={box} className="the-cat">
        {scarf}
        {img(act.peeking ? 'asleep1' : 'asleep')}
        {zone('head', 'The sleeping cat', 'lying')}
      </div>
    )
  if (act.turned)
    return (
      <div ref={box} className="the-cat">
        {img('back')}
        {scarf}
        {put(0, '')}
      </div>
    )
  const face = busy ? act.face : blink ? 'closed' : looking ? 'left' : 'open'
  const shown = hidden[under % hidden.length]
  return (
    <div ref={box} className={`the-cat ${act.move}`}>
      {img('tail', 'swish')}
      {img(act.paw ? 'body1' : 'body')}
      {scarf}
      {img('scarf')}
      {put(2, 'neck')}
      {put(3, 'neck')}
      {wears(3) && <i className="ring" />}
      <div className="crown">
        {wears(0) && shown && <Thing n={shown.n} className="under" />}
        {img(`h-${face}`)}
        {put(1, 'glasses')}
        {wears(5) && img(act.lit ? 'w-lampon' : 'w-lamp')}
        {put(0, 'hat')}
      </div>
      {wears(4) && act.paw !== 'w-magup' && img('w-mag')}
      {act.paw && img(act.paw, 'paw')}
      {zone('head', 'Tap the cat’s head')}
      {zone('tummy', 'Tap the cat’s tummy')}
      {zone('tail', 'Tap the cat’s tail', 'behind')}
    </div>
  )
}
