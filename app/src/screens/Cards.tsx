import { SUBJECTS, art, shownPicture, subjectKey } from '../lib/art'
import { tick } from '../lib/native'
import { useStore } from '../lib/store'
import type { KeptCard } from '../lib/types'
import { Btn, H, Icon, KeptCardView, LiveCat, P, Screen, Yarn, u } from '../ui'
import { many } from './Map'
import { Nav, type Tab } from './Nav'

/** Two cards side by side, with 24 at the edges and 18 between them. */
const HALF = `calc((var(--col) - ${u(66)}) / 2)`

export function Cards({ subject, onSubject, onTab, onOpen }: { subject: string | null; onSubject: (k: string | null) => void; onTab: (t: Tab) => void; onOpen: (c: KeptCard) => void }) {
  const { cards, days } = useStore()
  const shown = (subject ? cards.filter((c) => subjectKey(c.picture.subject) === subject) : cards).slice().reverse()
  return (
    <Screen
      bg="#4C2F63"
      nav
      over={
        <>
          {shown.length > 0 && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 'calc(var(--bottom) + 116px)', background: 'linear-gradient(transparent,#3E2350 45%)', pointerEvents: 'none' }} />}
          <Nav on="cards" onTab={onTab} />
        </>
      }
    >
      <div style={{ display: 'flex', alignItems: 'center', marginTop: u(8), minHeight: 48 }}>
        {subject && (
          <button type="button" className="icon" aria-label="All your cards" onClick={() => onSubject(null)} style={{ marginLeft: u(-14) }}>
            <Icon name="back" size={24} />
          </button>
        )}
        <H s={34}>{subject ? SUBJECTS[subject].name : 'Your cards'}</H>
      </div>
      {!subject && days.length > 0 && (
        <P s={16} style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 650 }}>
          <Yarn size="20px" />
          {many(days.length, 'curious day')} so far
        </P>
      )}
      {shown.length === 0 ? (
        <>
          <div style={{ position: 'relative', alignSelf: 'center', width: u(228), marginTop: u(146) }}>
            <LiveCat pose="peek" size={200} style={{ position: 'absolute', left: u(14), top: u(-125) }} />
            <div className="mid" style={{ position: 'relative', height: u(292), borderRadius: 24, background: '#5C3D75', border: '3px dashed rgba(255,241,217,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: `${u(24)} ${u(22)} 0` }}>
              <H s={26} as="h2">
                Your first card goes here.
              </H>
            </div>
            <img src={art('L-peek-arm')} alt="" style={{ position: 'absolute', left: u(14), top: u(-125), width: u(200) }} />
          </div>
          <div className="push" />
          <Btn onClick={() => onTab('ask')}>Ask something</Btn>
        </>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,auto)', justifyContent: 'space-between', rowGap: u(18), marginTop: u(20), paddingBottom: u(20) }}>
          {shown.map((c) => (
            <button key={c.id} type="button" className="b" aria-label={`${c.lesson.title}, ${c.edge} edge`} onClick={() => (tick(), onOpen(c))} style={{ filter: 'drop-shadow(0 6px 8px rgba(20,8,30,.35))', contentVisibility: 'auto', containIntrinsicSize: `${HALF} calc(${HALF} * 1.467)` }}>
              <KeptCardView pic={shownPicture(c)} title={c.lesson.title} edge={c.edge} width={HALF} />
            </button>
          ))}
        </div>
      )}
    </Screen>
  )
}
