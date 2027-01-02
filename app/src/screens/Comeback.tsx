import { useState } from 'react'
import { shownPicture } from '../lib/art'
import { afterRecall } from '../lib/days'
import { firmTap, softTap } from '../lib/native'
import { play } from '../lib/sound'
import { updateCard } from '../lib/store'
import type { KeptCard } from '../lib/types'
import { Btn, Cat, H, KeptCardView, LiveCat, Opt, P, Quiet, Screen, u } from '../ui'

/** Lets the answer ring out before the card's new edge does, in seconds. */
const EDGE_AFTER = 0.6

/** One question about an old card, a few days on. */
export function Recall({ card, onCards, onHome }: { card: KeptCard; onCards: () => void; onHome: () => void }) {
  // The card changes as soon as it is answered, so keep the one we came in with.
  const [was] = useState(card)
  const [pick, setPick] = useState<string | null>(null)
  const { recall, serious, title } = was.lesson
  // A long question takes a fourth line, so it and the cat give up some room.
  const long = recall.question.length > 52
  const right = pick === recall.answer
  const after = pick ? afterRecall(was, right, 0) : null
  const choose = (option: string) => {
    const good = option === recall.answer
    if (good) firmTap()
    else softTap()
    if (!serious) {
      void play(good ? 'right' : 'wrong')
      // A right answer always lifts the card to its next edge.
      if (good) void play('edge', EDGE_AFTER)
    }
    setPick(option)
    updateCard(was, afterRecall(was, good, Date.now()))
  }

  if (!pick || !after)
    return (
      <Screen bg="#1C6068" vars={{ '--card': '#FFF1D9', '--cardfg': 'var(--ink)', '--edge': '#0F3A40' }}>
        <P s={16} className="mid" style={{ marginTop: u(28), fontWeight: 650, color: '#CFE4E0' }}>
          From a few days ago
        </P>
        <H s={long ? 28 : 33} className="mid" style={{ marginTop: u(8) }}>
          {recall.question}
        </H>
        <div className="push" />
        <LiveCat pose={serious ? 'calm' : 'thinking'} size={long ? 205 : 235} style={{ alignSelf: 'center' }} />
        <div className="opts" style={{ marginTop: u(24) }}>
          {recall.options.map((o) => (
            <Opt key={o} onClick={() => choose(o)}>
              {o}
            </Opt>
          ))}
        </div>
        <div className="push" />
        <Quiet onClick={onHome}>Not now</Quiet>
      </Screen>
    )

  if (!right)
    return (
      <Screen bg="#4C2F63">
        <H s={long ? 28 : 33} className="mid" style={{ marginTop: u(28) }}>
          {recall.question}
        </H>
        <div style={{ marginTop: u(26) }}>
          <Opt mark="right">{recall.answer}</Opt>
        </div>
        {serious ? <LiveCat pose="calm" size={long ? 225 : 250} style={{ alignSelf: 'center', marginTop: u(24) }} /> : <Cat pose="encouraging" size={long ? 235 : 264} style={{ alignSelf: 'center', marginTop: u(24) }} />}
        <div className="mid" role="status" style={{ marginTop: u(20) }}>
          <H s={33} as="h2">
            Not quite, and nothing is lost.
          </H>
          <P s={18} style={{ marginTop: u(12), fontWeight: 550 }}>
            I’ll ask again another day. Your card stays as it was.
          </P>
        </div>
        <div className="push" />
        <Btn hush={serious} onClick={onHome}>
          Go on
        </Btn>
      </Screen>
    )

  return (
    <Screen bg="#1C6068">
      <H s={recall.question.length > 44 ? 26 : 30} className="mid" style={{ marginTop: u(22) }}>
        {recall.question}
      </H>
      <div style={{ marginTop: u(20) }}>
        <Opt mark="right">{recall.answer}</Opt>
      </div>
      <div style={{ alignSelf: 'center', transform: 'rotate(3deg)', marginTop: u(26), filter: 'drop-shadow(0 14px 16px rgba(10,20,40,.45))' }}>
        <div className="enter">
          <KeptCardView pic={shownPicture(was)} title={title} edge={after.edge} width={u(196)} />
        </div>
      </div>
      <div className="push" />
      <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 10, margin: `${u(6)} 0 ${u(14)} ${u(-14)}` }}>
        {serious ? <LiveCat pose="calm" size={140} /> : <Cat pose="delighted" size={150} />}
        <H s={21} as="h2">
          You still know it. Your card has a gold edge now.
        </H>
      </div>
      <Btn hush={serious} onClick={onCards}>
        See it in your drawer
      </Btn>
    </Screen>
  )
}
