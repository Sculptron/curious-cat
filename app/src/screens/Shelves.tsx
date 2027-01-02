import { type RefObject, useEffect, useRef, useState } from 'react'
import { shownPicture } from '../lib/art'
import { SHELF_SIZE } from '../lib/daily'
import { tick } from '../lib/native'
import { press } from '../lib/sound'
import { useStore } from '../lib/store'
import { SHELVES, TOPICS, cab, thing } from '../lib/stories'
import type { KeptCard } from '../lib/types'
import { KeptCardView } from '../ui'
import { Pose, Thing } from './Bits'

/** Scrolls a shelf place into the middle of the page. */
export function lookAt(page: RefObject<HTMLElement | null>, n: number) {
  const box = page.current
  const place = box?.querySelector(`[data-n="${n}"]`)
  if (!box || !place) return
  const [p, b] = [place.getBoundingClientRect(), box.getBoundingClientRect()]
  box.scrollTo({ top: box.scrollTop + p.top - b.top - b.height * 0.42, behavior: 'smooth' })
}

interface Props {
  page: RefObject<HTMLElement | null>
  /** The empty place waiting for what was just found. */
  slot: number
  /** The thing that was just put down. */
  dropped: number
  drawerOpen: boolean
  onPlace: () => void
  onThing: (n: number) => void
  onDays: () => void
  onSettings: () => void
  onCard: (c: KeptCard) => void
}

export function Shelves({ page, slot, dropped, drawerOpen, onPlace, onThing, onDays, onSettings, onCard }: Props) {
  const { found, days, cards } = useStore()
  const [drawer, setDrawer] = useState(drawerOpen)
  const pulled = useRef<HTMLDivElement>(null)
  const have = new Map(found.map((f) => [f.n, f]))
  const all = found.length >= TOPICS
  useEffect(() => {
    if (drawer) pulled.current?.scrollIntoView({ block: drawerOpen ? 'center' : 'nearest', behavior: 'smooth' })
  }, [drawer, drawerOpen])

  const place = (n: number) => {
    const f = have.get(n)
    const name = n === slot ? `Put it here: ${thing(n).name}` : f ? thing(n).name : `Not found yet: ${thing(n).topic}`
    return (
      <button
        key={n}
        type="button"
        data-n={n}
        aria-label={name}
        className={n === slot ? 'slot' : n === dropped ? 'drop' : f?.gold ? 'gold' : ''}
        onClick={() => {
          if (slot) return n === slot ? onPlace() : lookAt(page, slot)
          tick()
          press(() => onThing(n))
        }}
      >
        <Thing n={n} shadow={!f} />
      </button>
    )
  }

  return (
    <section ref={page} className="page cabinet" aria-label="Your cabinet">
      <header>
        <div>
          <h1>Your cabinet</h1>
          <p>{all ? `All ${TOPICS} found` : `${found.length} of ${TOPICS} found`}</p>
        </div>
        <button type="button" className="chip" onClick={onDays} inert={!!slot}>
          <b>{days.length}</b>
          {days.length === 1 ? 'curious day' : 'curious days'}
        </button>
        <button type="button" className="chip gear" aria-label="Settings" onClick={onSettings} inert={!!slot}>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
            <circle cx="16" cy="7" r="2.6" />
            <circle cx="8" cy="17" r="2.6" />
          </svg>
        </button>
      </header>
      {SHELVES.map(({ name, colour }, s) => {
        const places = Array.from({ length: SHELF_SIZE }, (_, i) => s * SHELF_SIZE + i + 1)
        const count = places.filter((n) => have.has(n)).length
        return (
          <section key={name} className={`shelf ${count > 2 ? 'lit' : ''} ${count === SHELF_SIZE ? 'full' : ''}`} style={{ '--c': colour } as React.CSSProperties}>
            {count === SHELF_SIZE && (!all || s === 0) && <Pose name="asleep" className="resident" />}
            <h2>
              {name}
              <span>
                {count} of {SHELF_SIZE}
              </span>
            </h2>
            {[places.slice(0, 5), places.slice(5)].map((half) => (
              <div key={half[0]} className="board" style={{ backgroundImage: `url(${cab('board')})` }}>
                <div>{half.map(place)}</div>
              </div>
            ))}
          </section>
        )
      })}
      <button type="button" className="drawer" style={{ backgroundImage: `url(${cab('drawer')})` }} aria-expanded={drawer} onClick={() => setDrawer(!drawer)} inert={!!slot}>
        Your own questions
      </button>
      {drawer && (
        <div ref={pulled} className="inside">
          {cards.length === 0 && <p>Nothing here yet. Ask the cat anything, and the answer is kept here.</p>}
          {[...cards].reverse().map((c) => (
            <button key={c.id} type="button" aria-label={`${c.lesson.title}${c.edge === 'gold' ? ', gold edge' : ''}`} onClick={() => (tick(), press(() => onCard(c)))}>
              <KeptCardView pic={shownPicture(c)} title={c.lesson.title} edge={c.edge} width="148px" />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
