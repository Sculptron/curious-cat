import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { SIDES, SIDE_AT, character, countShelves } from '../lib/cat'
import { type Found, SHELF_SIZE, shelfOf } from '../lib/daily'
import { firmTap, tick } from '../lib/native'
import { sheetOpen } from '../lib/sheet'
import { play } from '../lib/sound'
import { dressCat, followShelf, meet, nameCat, openParcel, seeSides, useStore } from '../lib/store'
import { MADE, SHELVES, cab, thing } from '../lib/stories'
import { Go, Sheet, Soft, Thing } from './Bits'
import { type CatHandle, TheCat, useSides } from './TheCat'

const pic = (name: string) => `${import.meta.env.BASE_URL}cat/${name}.webp`
const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
/** The phone's back button leaves the scene. */
function useBack(leave: () => void) {
  const way = useRef(leave)
  way.current = leave
  useEffect(() => sheetOpen(() => way.current()), [])
}

/** Once: yarn runs from what was found to the scarf, and becomes its stripe. */
export function ScarfScene({ n, onDone }: { n: number; onDone: () => void }) {
  const { found } = useStore()
  const { worn } = useSides()
  const desk = useRef<HTMLDivElement>(null)
  const cat = useRef<CatHandle>(null)
  const [thread, setThread] = useState('')
  const [knit, setKnit] = useState(false)
  useBack(onDone)
  useLayoutEffect(() => {
    const [d, t, c] = ['', '.thing', '.the-cat'].map((s) => (s ? desk.current!.querySelector(s)! : desk.current!).getBoundingClientRect())
    const [x0, y0] = [t.right - d.left - 14, t.top - d.top + 30]
    const [x1, y1] = [c.left - d.left + c.width * 0.375, c.top - d.top + c.height * 0.65]
    setThread(`M${x0} ${y0}C${x0 + 50} ${y0 - 90} ${x0 - 10} ${y0 + 40} ${x1} ${y1}`)
    meet('scarf')
  }, [])
  useEffect(() => {
    const timer = setTimeout(() => {
      setKnit(true)
      cat.current?.make('soft', 1500)
      tick()
    }, 1850)
    return () => clearTimeout(timer)
  }, [])
  return (
    <div className="over scene" role="dialog" aria-modal="true" aria-label="A new stripe">
      <div ref={desk} className={`desk ${knit ? 'knit' : ''}`}>
        <i className="plank" style={{ backgroundImage: `url(${cab('board')})` }} />
        <Thing n={n} />
        <TheCat ref={cat} found={knit ? found : found.filter((f) => f.n !== n)} worn={worn} looking={!knit} />
        <svg className="strand" aria-hidden="true">
          <path d={thread} pathLength={1} style={{ stroke: SIDES[shelfOf(n)].yarn }} />
        </svg>
      </div>
      <h1>A stripe for every story you finish</h1>
      <Go onClick={onDone}>Done</Go>
    </div>
  )
}

/** Once: a third story from one shelf, and the first thing for the cat to wear. */
export function ParcelScene({ side, onPage, onDone }: { side: number; onPage: () => void; onDone: () => void }) {
  const { found } = useStore()
  const [open, setOpen] = useState(false)
  const cat = useRef<CatHandle>(null)
  const { found: name, trait } = SIDES[side]
  useBack(onDone)
  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => cat.current?.use(side), 400)
    return () => clearTimeout(timer)
  }, [open, side])
  const unwrap = () => {
    openParcel(side)
    setOpen(true)
    firmTap()
    void play('gift')
  }
  return (
    <div className="over scene" role="dialog" aria-modal="true" aria-label="A parcel">
      <small>
        {WORDS[countShelves(found)[side]]} from {SHELVES[side].name}
      </small>
      {open ? (
        <div className="parcel opened">
          <TheCat ref={cat} found={found} worn={[side]} />
        </div>
      ) : (
        <button type="button" className="parcel" aria-label="Open the parcel" onClick={unwrap}>
          <img src={pic('cat-gift')} alt="" />
          <i className="pulse" />
        </button>
      )}
      <div role="status">
        <h1>{open ? name : 'It found something'}</h1>
        <p>{open ? `Your cat is ${trait} now.` : ' '}</p>
      </div>
      <div className={open ? '' : 'wait'} inert={!open}>
        <Go onClick={onPage}>See your cat’s page</Go>
      </div>
    </div>
  )
}

/** What following this shelf will do, which depends on whether it has anything left to play. */
function whatFollows(shelf: number, found: Found[], others: number) {
  const have = new Set(found.map((f) => f.n))
  const ready = MADE.some((n) => shelfOf(n) === shelf && !have.has(n))
  if (!ready) return 'You’ve finished every story here so far. When an app update brings new ones, one of them will be in your three.'
  return `From tomorrow, one of your three stories comes from this shelf, as long as it has new ones.${others ? ' The shelves you follow take turns.' : ''}`
}

/** After pressing Follow on a shelf. */
export function FollowedSheet({ shelf, onDone }: { shelf: number; onDone: () => void }) {
  const { found, follow } = useStore()
  return (
    <Sheet label={`Following ${SHELVES[shelf].name}`} onClose={onDone}>
      <h2>You follow {SHELVES[shelf].name}</h2>
      <p>{whatFollows(shelf, found, follow.length - 1)}</p>
      <p>You can change this on any shelf in the cabinet.</p>
      <Go onClick={onDone}>Okay</Go>
    </Sheet>
  )
}

/** Once: the offer to follow a shelf, right after another story from it. */
export function OfferSheet({ n, onFollowed, onDone }: { n: number; onFollowed: (shelf: number) => void; onDone: () => void }) {
  const { found } = useStore()
  const shelf = shelfOf(n)
  const { name } = SHELVES[shelf]
  useEffect(() => meet('follow'), [])
  return (
    <Sheet label={`Follow ${name}`} onClose={onDone}>
      <div className="top">
        <Thing n={n} />
        <div>
          <b className="key">{thing(n).name} is on your shelf</b>
          <h2>
            That’s {WORDS[countShelves(found)[shelf]]} from {name}
          </h2>
        </div>
      </div>
      <p>Want one of these in your three every day?</p>
      <Go
        onClick={() => {
          followShelf(shelf, true)
          onFollowed(shelf)
        }}
      >
        Yes, follow this shelf
      </Go>
      <Soft onClick={onDone}>No, keep surprising me</Soft>
    </Sheet>
  )
}

/** Who the cat has become, why, and what it wears. */
export function CatPage({ onClose }: { onClose: () => void }) {
  const { found, catName, met, tapped, fromShelf } = useStore()
  const { sides, worn } = useSides()
  const [name, setName] = useState(catName)
  const counts = countShelves(found)
  useBack(onClose)
  useEffect(seeSides, [])
  const why = sides.slice(0, 2).map((i) => `${WORDS[counts[i]]} from ${SHELVES[i].name}`)
  const known = [
    'Its scarf gets a stripe for every story you finish.',
    (tapped || met.tap) && 'Tap its head, tummy or tail. If you keep going, it uses what it wears.',
    met.follow && 'Follow a shelf in the cabinet to get more of its stories.',
    (fromShelf || met.shadow) && 'A glowing shadow in the cabinet has a story ready to start.',
    'Three stories from one shelf bring out a new side.',
  ].filter((line) => typeof line === 'string')
  return (
    <div className="over cat-page" role="dialog" aria-modal="true" aria-label="Your cat">
      <div className="hero">
        <div className="big-cat">
          <TheCat found={found} worn={worn} />
        </div>
        <label>
          Its name
          <input value={name} maxLength={14} autoComplete="off" enterKeyHint="done" placeholder="Give it a name" onChange={(e) => (setName(e.target.value), nameCat(e.target.value.trim()))} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        </label>
        <h1>{sides.length ? character(sides) : 'Still getting to know you'}</h1>
        <p>{sides.length ? `Because you’ve finished ${why.join(' and ')}.` : 'What you read decides what it becomes.'}</p>
      </div>
      <section>
        <h2>Its things</h2>
        <p>{sides.length ? 'It wears up to two. Tap one to put it on or take it off.' : 'It gets one of these when you finish three stories from the same shelf.'}</p>
        <div className="things">
          {SIDES.map(({ thing: label, wear, trait }, i) => {
            const has = sides.includes(i)
            const on = worn.includes(i)
            const left = SIDE_AT - counts[i]
            return (
              <button key={wear} type="button" disabled={!has} aria-pressed={has ? on : undefined} onClick={() => (tick(), dressCat(i, !on))}>
                <img src={pic(`i-${wear}`)} alt="" />
                {has ? label : SHELVES[i].name}
                <small>{has ? (on ? 'Wearing it' : trait) : left > 0 ? `${left} more ${left === 1 ? 'story' : 'stories'}` : 'On its way'}</small>
              </button>
            )
          })}
        </div>
        {sides.length > 0 && (
          <>
            <h2>Its sides</h2>
            <ul>
              {sides.map((i) => (
                <li key={i}>
                  <b>{SIDES[i].trait}</b> {SIDES[i].about}
                </li>
              ))}
            </ul>
          </>
        )}
        <h2>Its scarf</h2>
        <div className="bars">
          {SHELVES.map(({ name: label }, i) => (
            <div key={label}>
              <span>{label}</span>
              <i>
                <b style={{ width: `${(counts[i] / SHELF_SIZE) * 100}%`, '--c': SIDES[i].yarn } as React.CSSProperties} />
              </i>
              {counts[i]}
            </div>
          ))}
        </div>
        <h2>What you know about your cat</h2>
        <ul>
          {known.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <Go onClick={onClose}>Done</Go>
      </section>
    </div>
  )
}
