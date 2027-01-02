import { useEffect, useRef, useState } from 'react'
import { daysBetween, dueThing, shelfOf } from '../lib/daily'
import { dueCard, dayKey } from '../lib/days'
import { tick } from '../lib/native'
import { press } from '../lib/sound'
import { SIDES, character, mayShow } from '../lib/cat'
import catLines from '../data/catLines.json'
import { meet, tappedCat, useStore } from '../lib/store'
import { MADE, STORIES, TOPICS, cover, shelf } from '../lib/stories'
import type { KeptCard } from '../lib/types'
import { Thumb } from '../ui'
import { Go, Pose, Thing } from './Bits'
import { TheCat, useSides } from './TheCat'

const yarn = `${import.meta.env.BASE_URL}cat/yarn.webp`
const WORDS = ['none', 'one', 'two', 'three']

/** What the top of the page says, and which cat says it. */
function useGreeting(first: boolean): [title: string, line: string, pose: string] {
  const { today, found, back } = useStore()
  const have = new Set(found.map((f) => f.n))
  const ids = today?.ids ?? []
  const left = ids.filter((n) => !have.has(n)).length
  const more = MADE.some((n) => !have.has(n))
  if (first) return ['Pick one you want to know', 'Three true stories. Each takes a few minutes.', 'waving']
  if (today?.again)
    return found.length >= TOPICS
      ? [`You found all ${TOPICS}`, 'Play an old favourite, or ask the cat something of your own.', 'delighted']
      : ['You’ve found every story so far', 'New ones come with app updates. Play one again, or ask your own question.', 'delighted']
  if (!left) return [`That’s today’s ${WORDS[ids.length]}`, more ? 'New ones arrive tomorrow. Your cabinet is always open.' : 'That was the last story for now. New ones come with app updates.', 'asleep']
  if (back) return ['Good to see you again', 'Everything is where you left it. Here are new stories.', 'waving']
  if (left < ids.length) return ['Another one?', 'Or come back tomorrow for new ones.', 'idle']
  return [`Today’s ${WORDS[ids.length]}`, ids.length > 1 ? 'Pick one, or play them all.' : 'The last new story for now.', 'idle']
}

/** What the cat can tell: one true line for each finished story, the ones about what it wears first. */
function useTalk(worn: number[]) {
  const { found } = useStore()
  const turn = useRef(0)
  return () => {
    const mine = [...found].reverse().sort((a, b) => +worn.includes(shelfOf(b.n)) - +worn.includes(shelfOf(a.n)))
    const told = mine.flatMap(({ n }) => {
      const s = STORIES.get(n)
      const own = (catLines as Record<string, Said>)[n]
      return own ? [own] : s ? [{ line: s.now.split(/(?<=\.) /)[0], from: s.hook }] : []
    })
    return told.length ? told[turn.current++ % told.length] : null
  }
}
interface Said {
  line: string
  from?: string
}

const ago = (days: number) => (days === 1 ? 'From yesterday' : `From ${days} days ago`)

export function Today({ first, onStart, onSee, onRecall, onRecallCard, covered, onCat }: { first: boolean; covered: boolean; onCat: () => void; onStart: (n: number) => void; onSee: (n: number) => void; onRecall: (n: number) => void; onRecallCard: (c: KeptCard) => void }) {
  const { today, found, half, cards, now, met, tapped, catName } = useStore()
  const ids = today?.ids ?? []
  const have = new Set(found.map((f) => f.n))
  const [title, line, pose] = useGreeting(first)
  const { sides, worn, fresh } = useSides()
  const talk = useTalk(worn)
  const [said, setSaid] = useState<Said | null>(null)
  const [lamp, setLamp] = useState(false)
  const asleep = pose === 'asleep'
  useEffect(() => {
    if (!said) return
    const timer = setTimeout(() => setSaid(null), said.from ? 5200 : 2400)
    return () => clearTimeout(timer)
  }, [said])
  // From the second day on, yarn shows that the cat is worth a tap. It stays until someone tries.
  const day = dayKey(now)
  const later = found.length > 0 && dayKey(found[0].at) !== day
  const invite = !first && !asleep && !tapped && later && (!!met.tap || mayShow('tap', met, day))
  useEffect(() => {
    if (invite && !covered) meet('tap')
  }, [invite, covered])
  const row = useRef<HTMLDivElement>(null)
  const start = Math.max(0, half && ids.includes(half.n) ? ids.indexOf(half.n) : ids.findIndex((n) => !have.has(n)))
  const [at, setAt] = useState(start)
  /** How far apart two covers are. */
  const step = () => {
    const [a, b] = (row.current?.children ?? []) as unknown as HTMLElement[]
    return b ? b.offsetLeft - a.offsetLeft : 1
  }
  const slide = (i: number, behavior: ScrollBehavior = 'smooth') => row.current?.scrollTo({ left: i * step(), behavior })
  const key = ids.join()
  // Opens on the one to play next, and moves on once a story is finished.
  useEffect(() => {
    setAt(start)
    slide(start, 'instant')
  }, [key, start]) // eslint-disable-line react-hooks/exhaustive-deps

  const thing = first ? null : dueThing(found.filter((f) => STORIES.has(f.n)), now)
  const card = first || thing ? null : dueCard(cards, now)
  const asks = thing ? { days: daysBetween(thing.at, now), open: () => onRecall(thing.n) } : card ? { days: daysBetween(card.madeAt, now), open: () => onRecallCard(card) } : null

  // Once someone knows about following, each cover says why it's there.
  const kind = (n: number) => (!met.follow || !today?.own || half?.n === n ? '' : n !== today.own.n ? 'A surprise: ' : today.own.why === 'follow' ? 'You follow: ' : 'Your usual: ')

  return (
    <section className={`page today ${lamp ? 'lamplit' : ''}`} aria-label="Today">
      {asks && (
        <button type="button" className="remember" onClick={() => (tick(), press(asks.open))}>
          {thing ? <Thing n={thing.n} /> : card && <Thumb pic={card.picture} size={48} radius={14} />}
          <span>
            <small>{ago(asks.days)}</small>
            Do you still know this one?
          </span>
        </button>
      )}
      <header className={first ? '' : 'with-cat'}>
        <div className={said ? 'hushed' : ''}>
          <h1>{title}</h1>
          <p>{line}</p>
          {!first && (
            <button type="button" className="about" onClick={() => (tick(), onCat())}>
              {catName || 'Your cat'}
              {fresh.length ? ` is now ${SIDES[fresh[0]].trait} too` : sides.length ? `: ${character(sides)}` : ''}&nbsp;›
              {fresh.length > 0 && <img src={yarn} alt="" />}
            </button>
          )}
        </div>
        {first ? (
          <Pose name={pose} />
        ) : (
          <div className="spot">
            <TheCat found={found} worn={worn} asleep={asleep} looking={invite} onTap={tappedCat} onTalk={() => setSaid(talk())} onSay={(line) => setSaid({ line })} onLamp={setLamp} sleepy={MADE.some((n) => !have.has(n)) ? 'Tomorrow. Your cabinet is open.' : 'Your cabinet is open.'} />
            {invite && (
              <>
                <i className="pulse" />
                <img className="ball" src={yarn} alt="" />
              </>
            )}
          </div>
        )}
        <div className="says" role="status">
          {said && (
            <p>
              {said.line}
              {said.from && <small>From “{said.from}”</small>}
            </p>
          )}
        </div>
      </header>
      <div
        ref={row}
        className="covers"
        tabIndex={0}
        aria-label="Today’s stories"
        onScroll={() => setAt(Math.max(0, Math.min(ids.length - 1, Math.round(row.current!.scrollLeft / step()))))}
        onKeyDown={(e) => {
          const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
          if (d) {
            e.preventDefault()
            slide(Math.max(0, Math.min(ids.length - 1, at + d)))
          }
        }}
      >
        {ids.map((n) => {
          const s = STORIES.get(n)!
          const got = have.has(n)
          const begun = half?.n === n
          return (
            <article key={n} className={got && !today?.again ? 'got' : ''} style={{ backgroundImage: `url(${cover(s)})` }}>
              <div>
                <span>{kind(n)}{shelf(n).name}</span>
                <h2>{s.hook}</h2>
              </div>
              {got && <Thing n={n} />}
              {begun && (
                <div className="along" role="img" aria-label={`Place ${half.at + 1} of ${half.of}`}>
                  <b style={{ width: `${(half.at / (half.of - 1)) * 100}%` }} />
                </div>
              )}
              {got && !today?.again ? <Go onClick={() => onSee(n)}>See it in your cabinet</Go> : <Go onClick={() => onStart(n)}>{got ? 'Play again' : begun ? 'Carry on' : 'Start'}</Go>}
            </article>
          )
        })}
      </div>
      {ids.length > 1 && (
        <div className="pips">
          {ids.map((n, i) => (
            <button key={n} type="button" aria-label={`Story ${i + 1} of ${ids.length}`} aria-current={i === at} onClick={() => slide(i)} />
          ))}
        </div>
      )}
    </section>
  )
}
