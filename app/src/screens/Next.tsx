import { useEffect, useState } from 'react'
import { pictureFor } from '../lib/lesson'
import { tick } from '../lib/native'
import { useLook, useStore } from '../lib/store'
import type { KeptCard, Picture } from '../lib/types'
import { Cat, Cover, H, LiveCat, LookSwitch, P, Quiet, Screen, Thumb, t, u } from '../ui'

function NextQuestion({ question, onAsk }: { question: string; onAsk: () => void }) {
  const { short } = useStore()
  const [pic, setPic] = useState<Picture | null>(null)
  useEffect(() => {
    let here = true
    void pictureFor(question).then((p) => here && setPic(p))
    return () => {
      here = false
    }
  }, [question])
  return (
    <button type="button" className="b h" onClick={() => (tick(), onAsk())} style={{ display: 'flex', alignItems: 'center', gap: 15, minHeight: t(short ? 84 : 94), padding: '8px 16px 8px 8px', borderRadius: 26, background: 'var(--card)', boxShadow: '0 5px 0 var(--edge)', color: 'var(--cardfg)', fontSize: t(20), lineHeight: 1.18, width: '100%' }}>
      <Thumb key={pic ? 'pic' : 'plain'} pic={pic} size={short ? 68 : 78} radius={19} />
      <span style={{ flex: 1, minWidth: 0 }}>{question}</span>
    </button>
  )
}

export function Next({ card, onAsk, onDone }: { card: KeptCard; onAsk: (q: string) => void; onDone: () => void }) {
  const look = useLook()
  const eve = look === 'eve'
  const { short } = useStore()
  const size = short ? 112 : 150
  return (
    <Screen
      bg={eve ? '#1A1740' : '#C9694F'}
      look={look}
      vars={eve ? { '--card': '#46367A', '--edge': '#17102F' } : { '--edge': '#A9503F' }}
      behind={<Cover name="closing" night="closingn" look={look} />}
    >
      <LookSwitch look={look} style={{ alignSelf: 'flex-end', marginRight: u(-4) }} />
      <H s={34} className="mid" style={{ marginTop: u(8) }}>
        Want to ask one of these?
      </H>
      <div className="enter" style={{ display: 'flex', flexDirection: 'column', gap: u(14), margin: `${u(24)} ${u(-4)} 0` }}>
        {card.lesson.next.map((q) => (
          <NextQuestion key={q} question={q} onAsk={() => onAsk(q)} />
        ))}
      </div>
      <div className="push" />
      <div className="cream" style={{ display: 'flex', alignItems: 'center', gap: 12, margin: `${u(8)} 0 ${u(16)} ${u(-10)}` }}>
        {card.lesson.serious ? <LiveCat pose="calm" size={size} /> : <Cat pose="waving" size={size} />}
        <P s={17} style={{ fontWeight: 600 }}>
          Or stop here. Your card goes in the drawer under your cabinet.
        </P>
      </div>
      <Quiet outline onClick={onDone} style={{ color: 'var(--cream)' }}>
        Done for today
      </Quiet>
    </Screen>
  )
}
