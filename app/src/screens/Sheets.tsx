import { useRef, useState } from 'react'
import { type When, WHEN, shelfOf, SHELF_SIZE } from '../lib/daily'
import { nextOn } from '../lib/cat'
import { dayKey } from '../lib/days'
import { canMoveIn } from '../lib/homeScreen'
import { canBuzz, canRemind, firmTap, mayRemind, softTap, tick } from '../lib/native'
import { play } from '../lib/sound'
import { answerThing, getState, setRemind, setSettings, useStore } from '../lib/store'
import { MADE, SHELVES, STORIES, TOPICS, shelf, thing } from '../lib/stories'
import type { Level } from '../lib/types'
import { isApple, onWeb } from '../lib/web'
import { Go, Pose, Sheet, Soft, Thing } from './Bits'

const clock = (hour: number, minute: number) => new Date(2027, 0, 1, hour, minute).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

/** What stands on a shelf, or what is still missing there. */
export function Label({ n, onClose, onStart, onThing, onSend }: { n: number; onClose: () => void; onStart: (n: number) => void; onThing: (n: number) => void; onSend: (n: number) => void }) {
  const { found, half } = useStore()
  const story = STORIES.get(n)
  const mine = found.find((f) => f.n === n)
  const { name, topic } = thing(n)
  if (!mine || !story)
    return (
      <Sheet label={topic} onClose={onClose}>
        <div className="top">
          <Thing n={n} shadow={!mine} />
          <div>
            <b className="key">{mine ? name : 'Not found yet'}</b>
            <h2>{story?.hook ?? topic}</h2>
          </div>
        </div>
        {story ? <Go onClick={() => onStart(n)}>{half?.n === n ? 'Carry on' : 'Start'}</Go> : <p>This story isn’t ready yet. It will come with an app update.</p>}
        <Soft onClick={onClose}>Back to the cabinet</Soft>
      </Sheet>
    )
  const next = story.leads.topic
  const both = found.some((f) => f.n === next)
  return (
    <Sheet label={name} onClose={onClose}>
      <div className="top">
        <Thing n={n} />
        <div>
          <h2>{name}</h2>
          <p>{mine.gold ? 'You remembered this one' : shelf(n).name}</p>
        </div>
      </div>
      <p>
        <b className="key">What you know now</b>
        {story.now}
      </p>
      <p>
        <b className="key">What nobody knows for sure</b>
        {story.unsure}
      </p>
      <button type="button" className="pair" onClick={() => (tick(), onThing(next))}>
        <Thing n={next} shadow={!both} />
        <span>
          <b className="key">{both ? `Goes with your ${thing(next).name.toLowerCase()}` : 'Leads to'}</b>
          {story.leads.why}
        </span>
      </button>
      <Go onClick={() => onSend(n)}>Tell a friend</Go>
      <Soft onClick={() => onStart(n)}>See the story again</Soft>
      <Soft onClick={onClose}>Back to the cabinet</Soft>
    </Sheet>
  )
}

/** One question about something found a few days ago. */
export function RecallSheet({ n, onClose, onSee }: { n: number; onClose: () => void; onSee: (n: number) => void }) {
  const { now, quiz } = STORIES.get(n)!
  const [pick, setPick] = useState<number | null>(null)
  const after = useRef<HTMLDivElement>(null)
  const right = pick === quiz.answer
  const choose = (i: number) => {
    const good = i === quiz.answer
    setPick(i)
    answerThing(n, good)
    if (good) firmTap()
    else softTap()
    void play(good ? 'right' : 'wrong')
    if (good) void play('edge', 0.6)
    requestAnimationFrame(() => after.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }))
  }
  return (
    <Sheet label={quiz.question} onClose={onClose}>
      <div className="top">
        <Thing n={n} />
        <h2>{quiz.question}</h2>
      </div>
      {quiz.options.map((o, i) => (
        <button key={o} type="button" className={`pick ${pick === null ? '' : i === quiz.answer ? 'right' : i === pick ? 'wrong' : 'off'}`} disabled={pick !== null} onClick={() => choose(i)}>
          {o}
        </button>
      ))}
      {pick !== null ? (
        <div ref={after} role="status">
          <p>
            <b>{right ? 'You still know it.' : 'Not quite, and nothing is lost.'}</b> {right ? 'It gets a gold stand in your cabinet.' : 'The cat will ask again another day.'} {now}
          </p>
          {right ? <Go onClick={() => onSee(n)}>See it</Go> : <Go onClick={onClose}>Done</Go>}
        </div>
      ) : (
        <Soft onClick={onClose}>Not now</Soft>
      )}
    </Sheet>
  )
}

/** What putting a thing down changed on its shelf. */
export function PlacedSheet({ n, onDone, onAnother }: { n: number; onDone: () => void; onAnother: (n: number) => void }) {
  const { found } = useStore()
  const s = shelfOf(n)
  const count = found.filter((f) => shelfOf(f.n) === s).length
  // The first day stays as simple as it can be.
  const another = dayKey(found[0].at) !== dayKey(Date.now()) && nextOn(s, MADE, found)
  const { name } = SHELVES[s]
  if (found.length === TOPICS || count === SHELF_SIZE)
    return (
      <Sheet label={`${name} is complete`} onClose={onDone}>
        <div className="top">
          <Pose name="delighted" />
          <h2>{found.length === TOPICS ? `You found all ${TOPICS}` : `${name} is complete`}</h2>
        </div>
        <p>{found.length === TOPICS ? 'Every shelf is full. Everything stays here, and you can play any story again.' : `You found all ${SHELF_SIZE}. This shelf keeps its gold edge, and the cat has moved in.`}</p>
        <Go onClick={onDone}>See the shelf</Go>
      </Sheet>
    )
  return (
    <Sheet label={name} onClose={onDone}>
      <h2>
        {count} of {SHELF_SIZE} in {name}
      </h2>
      <p>{count === 3 ? 'Three found, so this shelf’s light is on.' : count < 3 ? `Find ${3 - count} more and this shelf lights up.` : `${SHELF_SIZE - count} to go.`}</p>
      <Go onClick={onDone}>Done</Go>
      {another && <Soft onClick={() => onAnother(another)}>Another from this shelf</Soft>}
    </Sheet>
  )
}

function Times({ on, onPick }: { on?: When | null; onPick: (w: When) => void }) {
  return WHEN.map(({ id, label, hour, minute }) => (
    <button key={id} type="button" className={`pick time ${on === id ? 'right' : ''}`} aria-pressed={on === undefined ? undefined : on === id} onClick={() => (tick(), onPick(id))}>
      {label}
      <small>{clock(hour, minute)}</small>
    </button>
  ))
}

/** After the very first thing is on its shelf: the reminder, where there can be one, and then the way on. */
export function FirstSheet({ onMore, onLook, onMoveIn }: { onMore: () => void; onLook: () => void; onMoveIn: () => void }) {
  const { today, found } = useStore()
  const [answer, setAnswer] = useState<'ask' | 'yes' | 'refused' | 'no'>(canRemind && !getState().remind ? 'ask' : 'no')
  const left = (today?.ids ?? []).filter((n) => !found.some((f) => f.n === n)).length
  const choose = async (when: When) => {
    const may = await mayRemind()
    if (may) setRemind(when)
    setAnswer(may ? 'yes' : 'refused')
  }
  if (answer === 'ask')
    return (
      <Sheet key="ask" label="When do you usually end up scrolling?">
        <h2>When do you usually end up scrolling?</h2>
        <p>The cat can send you one question at that time. Nothing else.</p>
        <Times onPick={(w) => void choose(w)} />
        <Soft onClick={() => setAnswer('no')}>No reminders</Soft>
      </Sheet>
    )
  return (
    <Sheet key="bye" label="Your first thing is in its place" onClose={onLook}>
      <div className="top">
        <Pose name="waving" />
        <h2>{answer === 'yes' ? 'See you then' : 'See you whenever'}</h2>
      </div>
      {answer === 'refused' && <p>Your phone isn’t letting the cat send reminders. You can allow notifications in the phone’s settings.</p>}
      <p>
        You have {found.length} of {TOPICS}. {left ? `${left === 1 ? 'One more is' : 'Two more are'} waiting today, or you can stop here.` : 'You can stop here for today.'}
      </p>
      {left > 0 && <Go onClick={onMore}>{left === 1 ? 'See today’s other story' : 'See today’s other two'}</Go>}
      {canMoveIn() && <Soft onClick={onMoveIn}>Put Curious Cat on your home screen</Soft>}
      <Soft onClick={onLook}>Look around the cabinet</Soft>
    </Sheet>
  )
}

export function DaysSheet({ onClose }: { onClose: () => void }) {
  const { length } = useStore().days
  return (
    <Sheet label="Curious days" onClose={onClose}>
      <h2>
        {length} curious {length === 1 ? 'day' : 'days'}
      </h2>
      <p>Every day you finish something adds one. Missing a day takes nothing away, and the number never goes back to zero.</p>
      <Go onClick={onClose}>Okay</Go>
    </Sheet>
  )
}

const LEVELS: [Level, string][] = [
  ['novice', 'Start from the beginning'],
  ['seeker', 'I know a bit already'],
  ['adept', 'Skip to the hard part'],
]

function Switch({ on, title, line, onChange }: { on: boolean; title: string; line: string; onChange: () => void }) {
  return (
    <button type="button" className="line" role="switch" aria-checked={on} onClick={onChange}>
      <span>
        {title}
        <small>{line}</small>
      </span>
      <i />
    </button>
  )
}

export function SettingsSheet({ onClose, onMoveIn }: { onClose: () => void; onMoveIn: () => void }) {
  const { settings, remind } = useStore()
  const { sounds, touch, level } = settings
  const [view, setView] = useState<'all' | 'remind' | 'level'>('all')
  const [refused, setRefused] = useState(false)
  const pick = async (when: When) => {
    const may = await mayRemind()
    setRefused(!may)
    if (may) setRemind(when)
    setView('all')
  }
  if (view === 'remind')
    return (
      <Sheet key={view} label="Reminder" onClose={() => setView('all')}>
        <h2>When should the cat remind you?</h2>
        <Times on={remind} onPick={(w) => void pick(w)} />
        <button type="button" className={`pick ${remind ? '' : 'right'}`} aria-pressed={!remind} onClick={() => (tick(), setRemind(null), setView('all'))}>
          Off
        </button>
      </Sheet>
    )
  if (view === 'level')
    return (
      <Sheet key={view} label="Your own questions" onClose={() => setView('all')}>
        <h2>How should the cat explain your own questions?</h2>
        {LEVELS.map(([id, label]) => (
          <button key={id} type="button" className={`pick ${level === id ? 'right' : ''}`} aria-pressed={level === id} onClick={() => (tick(), setSettings({ level: id }), setView('all'))}>
            {label}
          </button>
        ))}
      </Sheet>
    )
  const time = WHEN.find((w) => w.id === remind)
  return (
    <Sheet key={view} label="Settings" onClose={onClose}>
      <h2>Settings</h2>
      <Switch on={sounds} title="Sounds" line={onWeb && !isApple ? 'Small sounds as you go' : 'Quiet when your phone is silent'} onChange={() => (setSettings({ sounds: !sounds }), void play('tap'))} />
      {canBuzz && <Switch on={touch} title="Vibration" line="A light buzz when something lands" onChange={() => (setSettings({ touch: !touch }), tick())} />}
      {canRemind && (
        <button type="button" className="line" onClick={() => setView('remind')}>
          <span>
            Reminder
            <small>{refused ? 'Your phone said no. Allow notifications in its settings first.' : 'One question, at a time you choose'}</small>
          </span>
          <em>{time ? clock(time.hour, time.minute) : 'Off'}</em>
        </button>
      )}
      <button type="button" className="line" onClick={() => setView('level')}>
        <span>
          Your own questions
          <small>{LEVELS.find(([id]) => id === level)![1]}</small>
        </span>
        <em>Change</em>
      </button>
      {canMoveIn() && (
        <button type="button" className="line" onClick={onMoveIn}>
          <span>
            Put it on your home screen
            <small>Opens like any other app</small>
          </span>
          <em>Show me</em>
        </button>
      )}
      <p>
        <b className="key">Where your cabinet is kept</b>
        {onWeb ? 'In this browser only. Clearing its data deletes your cabinet too.' : 'On this phone only. Deleting the app deletes it too.'}
      </p>
      <Go onClick={onClose}>Done</Go>
    </Sheet>
  )
}
