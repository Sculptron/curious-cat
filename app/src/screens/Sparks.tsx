import { useEffect, useState } from 'react'
import { SUBJECTS } from '../lib/art'
import { dayKey } from '../lib/days'
import { setBars } from '../lib/native'
import { sparksFrom } from '../lib/sparks'
import { getState } from '../lib/store'
import { Btn, Close, H, Icon, Scene, t, u } from '../ui'

/** Full-screen questions to swipe through. */
export function Sparks({ onAsk, onClose }: { onAsk: (q: string) => void; onClose: () => void }) {
  const [sparks] = useState(() => sparksFrom(dayKey(Date.now()), new Set(getState().cards.map((c) => c.question))))
  const [at, setAt] = useState(0)
  const dark = SUBJECTS[sparks[at].subject].title === 'dark'
  useEffect(() => setBars(!dark), [dark])
  return (
    <main className="screen eve" style={{ background: '#120F33' }}>
      <div
        onScroll={(e) => setAt(Math.min(sparks.length - 1, Math.max(0, Math.round(e.currentTarget.scrollTop / e.currentTarget.clientHeight))))}
        style={{ position: 'absolute', inset: 0, overflow: 'hidden auto', scrollSnapType: 'y mandatory', scrollbarWidth: 'none', overscrollBehavior: 'contain' }}
      >
        {sparks.map((s, i) => {
          const ink = SUBJECTS[s.subject].title === 'dark' ? 'var(--ink)' : 'var(--cream)'
          return (
            <section key={s.question} style={{ position: 'relative', height: '100%', overflow: 'hidden', scrollSnapAlign: 'start', scrollSnapStop: 'always' }}>
              {Math.abs(i - at) < 3 && <Scene pic={s} />}
              <div className="body" style={{ color: ink }}>
                <H s={35} className="mid" style={{ marginTop: u(58) }}>
                  {s.question}
                </H>
                <div className="push" />
                <Btn onClick={() => onAsk(s.question)}>Find out</Btn>
                <div className="cream" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, fontSize: t(15), fontWeight: 650 }}>
                  {i < sparks.length - 1 ? (
                    <>
                      <Icon name="up" size={18} />
                      Swipe for another
                    </>
                  ) : (
                    'That’s all of them, for now'
                  )}
                </div>
              </div>
            </section>
          )
        })}
      </div>
      <div style={{ position: 'absolute', left: u(10), top: 'var(--top)', color: dark ? 'var(--ink)' : 'var(--cream)' }}>
        <Close onClick={onClose} label="Back to the start" />
      </div>
    </main>
  )
}
