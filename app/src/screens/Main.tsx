import { useCallback, useEffect, useRef, useState } from 'react'
import { preload } from '../lib/art'
import { remindersFor } from '../lib/daily'
import { dayKey } from '../lib/days'
import { firmTap, onReminder, planReminders, setBars, tick } from '../lib/native'
import { play } from '../lib/sound'
import { findThing, getState, setWaiting, useStore } from '../lib/store'
import { MADE, STORIES, cab, keepOffline } from '../lib/stories'
import type { KeptCard } from '../lib/types'
import { Ask } from './Ask'
import { Doors } from './Doors'
import { FoundScreen, SendPicture } from './Found'
import { DaysSheet, FirstSheet, Label, PlacedSheet, RecallSheet, SettingsSheet } from './Sheets'
import { Shelves, lookAt } from './Shelves'
import { StoryPlayer } from './Story'
import { Today } from './Today'

export type Tab = 'today' | 'cabinet' | 'ask'
const TABS: [Tab, string, string][] = [
  ['today', 'Today', 'M9 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM2.5 7v10M21.5 7v10'],
  ['cabinet', 'Cabinet', 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM3 12h18M8 12V8M15 12V6M9 21v-5M16 21v-4'],
  ['ask', 'Ask', 'M4 5h16v11H11l-5 4v-4H4zM10 9a2 2 0 1 1 2.5 2v1'],
]

/** At most one thing is open on top of a page. */
type Top =
  | { is: 'label' | 'recall' | 'placed' | 'send' | 'story' | 'found'; n: number }
  | { is: 'first' | 'days' | 'settings' }
  | null

interface Props {
  tab: Tab
  drawer?: boolean
  doors: boolean
  onDoorsOpen: () => void
  /** Tells App which tab shows, for the phone's back button. */
  onTab: (tab: Tab) => void
  onAsk: (question: string) => void
  onCarryOn: () => void
  onCard: (c: KeptCard) => void
  onRecallCard: (c: KeptCard) => void
  onMoveIn: () => void
}

/** Today, the cabinet and Ask, with everything that opens on top of them. */
export function Main({ tab, drawer, doors, onDoorsOpen, onTab, onAsk, onCarryOn, onCard, onRecallCard, onMoveIn }: Props) {
  const { found, today, remind, days } = useStore()
  // The very first story, up to the moment its thing is on the shelf and the first questions are answered.
  const [first, setFirst] = useState(found.length === 0)
  const [top, setTop] = useState<Top>(null)
  const [slot, setSlot] = useState(0)
  const [dropped, setDropped] = useState(0)
  const [said, setSaid] = useState('')
  const page = useRef<HTMLElement>(null)
  const shut = () => setTop(null)

  useEffect(() => setBars(true, '#4A2145'), [tab, top])
  useEffect(() => {
    new Image().src = cab('things')
    new Image().src = cab('shadows')
    preload(['cat-present', 'cat-waving', 'cat-asleep'])
  }, [])
  useEffect(() => {
    if (!doors && today) void keepOffline(today.ids)
  }, [doors, today])
  useEffect(() => {
    if (!said) return
    const timer = setTimeout(() => setSaid(''), 2600)
    return () => clearTimeout(timer)
  }, [said])

  // The reminders follow what has been played, and start over at every visit.
  useEffect(() => {
    const now = Date.now()
    const plan = remind && today ? remindersFor(remind, MADE, found, today, days.includes(dayKey(now)), now) : []
    planReminders(plan.map((p) => ({ ...p, question: STORIES.get(p.n)!.quiz.question })))
  }, [remind, today, found, days])

  const see = (n: number) => {
    setTop(null)
    onTab('cabinet')
    setTimeout(() => lookAt(page, n), 60)
  }
  const start = (n: number) => setTop({ is: 'story', n })
  const reminded = useRef<(n: number) => void>(() => {})
  reminded.current = (n) => {
    // Something just found has to reach its shelf first.
    if (slot || top?.is === 'found' || !STORIES.has(n)) return
    onDoorsOpen()
    const mine = getState().found.find((f) => f.n === n)
    if (!mine) start(n)
    else if (mine.gold) setTop({ is: 'label', n })
    else setTop({ is: 'recall', n })
  }
  useEffect(() => onReminder((n) => reminded.current(n)), [])

  const leaveStory = useCallback(() => {
    setTop(null)
    if (getState().half) setSaid('Saved. You can carry on later.')
  }, [])
  const endStory = (n: number) => {
    if (found.some((f) => f.n === n)) return see(n)
    setTop({ is: 'found', n })
    void play('gift')
  }
  const carry = (n: number) => {
    setTop(null)
    setSlot(n)
    onTab('cabinet')
    setTimeout(() => lookAt(page, n), 60)
  }
  const place = () => {
    const n = slot
    findThing(n)
    setSlot(0)
    setDropped(n)
    firmTap()
    void play('edge')
    setTimeout(() => setTop(first ? { is: 'first' } : { is: 'placed', n }), first ? 1200 : 900)
  }
  const ask = (question: string) => {
    if (question === getState().waiting) setWaiting(null)
    onAsk(question)
  }
  const endFirst = (next: Tab) => {
    setFirst(false)
    setTop(null)
    onTab(next)
  }

  const bare = first || !!slot
  const covered = doors || !!top
  return (
    <main className={`cc ${bare ? 'bare' : ''}`}>
      <div className="under" inert={covered}>
        {tab === 'today' && <Today first={first} onStart={start} onSee={see} onRecall={(n) => setTop({ is: 'recall', n })} onRecallCard={onRecallCard} />}
        {tab === 'cabinet' && <Shelves page={page} slot={slot} dropped={dropped} drawerOpen={!!drawer} onPlace={place} onThing={(n) => setTop({ is: 'label', n })} onDays={() => setTop({ is: 'days' })} onSettings={() => setTop({ is: 'settings' })} onCard={onCard} />}
        {tab === 'ask' && <Ask onAsk={ask} onCarryOn={onCarryOn} />}
        {!bare && (
          <nav>
            {TABS.map(([id, name, d]) => (
              <button key={id} type="button" aria-current={id === tab ? 'page' : undefined} onClick={() => (tick(), setDropped(0), onTab(id))}>
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d={d} />
                </svg>
                {name}
              </button>
            ))}
          </nav>
        )}
      </div>

      {top?.is === 'story' && <StoryPlayer key={top.n} n={top.n} onExit={leaveStory} onEnd={() => endStory(top.n)} />}
      {top?.is === 'found' && <FoundScreen n={top.n} first={first} onPut={() => carry(top.n)} />}
      {top?.is === 'send' && <SendPicture n={top.n} onClose={shut} />}
      {top?.is === 'label' && <Label key={top.n} n={top.n} onClose={shut} onStart={start} onSend={(n) => setTop({ is: 'send', n })} onThing={(n) => (lookAt(page, n), setTop({ is: 'label', n }))} />}
      {top?.is === 'recall' && <RecallSheet n={top.n} onClose={shut} onSee={see} />}
      {top?.is === 'placed' && <PlacedSheet n={top.n} onDone={shut} />}
      {top?.is === 'first' && <FirstSheet onMore={() => endFirst('today')} onLook={() => endFirst('cabinet')} onMoveIn={onMoveIn} />}
      {top?.is === 'days' && <DaysSheet onClose={shut} />}
      {top?.is === 'settings' && <SettingsSheet onClose={shut} onMoveIn={onMoveIn} />}
      {slot > 0 && !top && (
        <p className="toast" role="status">
          Tap the glowing space
        </p>
      )}
      {said && !top && (
        <p className="toast high" role="status">
          {said}
        </p>
      )}
      {doors && <Doors first={first} onOpen={onDoorsOpen} />}
    </main>
  )
}
