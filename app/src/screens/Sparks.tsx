import { useEffect, useRef, useState } from 'react'
import { SUBJECTS } from '../lib/art'
import { setBars, tick } from '../lib/native'
import { getState, useStore } from '../lib/store'
import { Btn, Close, H, Icon, Scene, t, u } from '../ui'

/** Three questions side by side. New ones come each time the app is opened. */
export function Sparks({ onAsk, onClose }: { onAsk: (q: string) => void; onClose: () => void }) {
  const [sparks] = useState(() => getState().sparks.more)
  const [at, setAt] = useState(0)
  const { short } = useStore()
  const row = useRef<HTMLDivElement>(null)
  const dark = SUBJECTS[sparks[at].subject].title === 'dark'
  useEffect(() => setBars(!dark, SUBJECTS[sparks[at].subject].back), [dark, sparks, at])
  const go = (to: number) => {
    tick()
    row.current?.scrollTo({ left: to * row.current.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
  const arrow = (to: number, label: string, icon: 'back' | 'right') => (
    <button type="button" className="icon" aria-label={label} onClick={() => go(to)} style={{ visibility: sparks[to] ? 'visible' : 'hidden' }}>
      <Icon name={icon} size={26} />
    </button>
  )
  return (
    <main className="screen eve" style={{ background: '#120F33' }}>
      <div
        ref={row}
        className="across"
        onScroll={(e) => setAt(Math.min(sparks.length - 1, Math.max(0, Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))))}
      >
        {sparks.map((s, i) => (
          <section key={s.question} aria-label={`Question ${i + 1} of ${sparks.length}`} inert={i !== at}>
            <Scene pic={s} raised="high" />
            <div className="body" style={{ color: SUBJECTS[s.subject].title === 'dark' ? 'var(--ink)' : 'var(--cream)' }}>
              <H s={short ? 29 : 35} className="mid" style={{ marginTop: u(short ? 56 : 58) }}>
                {s.question}
              </H>
            </div>
          </section>
        ))}
      </div>
      <div className="cream" style={{ position: 'absolute', left: 'var(--side)', right: 'var(--side)', bottom: `calc(var(--bottom) + ${u(12)})`, padding: `0 ${u(10)}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: u(6) }}>
          {arrow(at - 1, 'The question before', 'back')}
          <Btn style={{ flex: 1 }} onClick={() => onAsk(sparks[at].question)}>
            Find out
          </Btn>
          {arrow(at + 1, 'Another question', 'right')}
        </div>
        <div className="mid" style={{ fontSize: t(15), fontWeight: 650, marginTop: u(14) }}>
          <div className="dots" aria-hidden="true">
            {sparks.map((s, i) => (
              <i key={s.question} className={i === at ? 'on' : ''} />
            ))}
          </div>
          {at === sparks.length - 1 ? 'New ones next time' : 'Swipe for another'}
        </div>
      </div>
      <div style={{ position: 'absolute', left: `calc(var(--side) + ${u(10)})`, top: 'var(--top)', color: dark ? 'var(--ink)' : 'var(--cream)' }}>
        <Close onClick={onClose} label="Back to the start" />
      </div>
    </main>
  )
}
