import { type CSSProperties, type PointerEvent, useRef, useState } from 'react'
import { art, shownPicture, subjectKey } from '../lib/art'
import { revealPulses, sharePicture, softTap } from '../lib/native'
import { cardPicture } from '../lib/shareCard'
import { play } from '../lib/sound'
import { updateCard } from '../lib/store'
import type { KeptCard } from '../lib/types'
import { Btn, Cat, Close, Cover, H, Icon, KeptCardView, LiveCat, P, Quiet, Screen, t, u } from '../ui'

const WIDTH = 296
const KEPT_WIDTH = 268
const rays = `conic-gradient(${Array.from({ length: 25 }, (_, i) => `rgba(255,${226 - (i % 3) * 30},${150 + (i % 4) * 28},${i % 2 ? 0 : 0.55}) ${i * 15}deg`).join(',')})`
const foil = 'linear-gradient(115deg,transparent 18%,#FFB3C1 30%,#FFE9A3 38%,#B6F2C8 46%,#A6DCFF 54%,#D9B8FF 62%,transparent 76%)'
const mask = 'radial-gradient(circle,#000 20%,transparent 68%)'

function Confetti() {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {Array.from({ length: 34 }, (_, i) => (
        <i
          key={i}
          style={
            {
              position: 'absolute',
              left: '50%',
              top: '42%',
              width: 8 + (i % 3) * 4,
              height: 8 + (i % 3) * 4,
              margin: -6,
              borderRadius: i % 3 ? '50%' : 3,
              background: ['#F6C453', '#E9695A', '#3FB0A6', '#FFF1D9'][i % 4],
              '--x': `${Math.cos(i * 2.399) * (120 + (i % 5) * 26)}px`,
              '--y': `${Math.sin(i * 2.399) * (150 + (i % 4) * 36)}px`,
              opacity: 0,
              animation: `burst 1.3s ${0.62 + (i % 6) * 0.03}s cubic-bezier(.12,.8,.3,1) both`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

/** The card itself: follows a finger, and turns over when tapped. */
export function TiltCard({ card, open, onFlip, drop, width = WIDTH }: { card: KeptCard; open: boolean; onFlip?: () => void; drop?: boolean; width?: number }) {
  const tilt = useRef<HTMLDivElement>(null)
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const el = tilt.current
    if (!el) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
    const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))
    el.classList.add('live')
    const set = (name: string, value: string) => el.style.setProperty(name, value)
    set('--ry', `${(x - 0.5) * 30}deg`)
    set('--rx', `${(0.5 - y) * 24}deg`)
    set('--fx', `${100 - x * 100}%`)
    set('--fy', `${100 - y * 100}%`)
    set('--gx', `${x * 100}%`)
    set('--gy', `${y * 100}%`)
  }
  const rest = () => {
    const el = tilt.current
    if (!el) return
    el.classList.remove('live')
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }
  const w = u(width)
  const { lesson, edge } = card
  const picture = shownPicture(card)
  return (
    <div
      onPointerMove={move}
      onPointerLeave={rest}
      onPointerUp={rest}
      onPointerCancel={rest}
      style={{ '--w': w, alignSelf: 'center', width: w, height: `calc(${w} * 1.467)`, perspective: 1100, touchAction: 'none', filter: 'drop-shadow(0 18px 18px rgba(4,16,28,.5))', animation: !drop ? undefined : lesson.serious ? 'fade 1.2s ease-out both' : 'drop .9s cubic-bezier(.3,.9,.4,1) both' } as CSSProperties}
    >
      <div ref={tilt} className="tilt">
        <button
          type="button"
          className="flip"
          aria-label={open ? `Your card, ${lesson.title}. ${lesson.card_line} Move across it to tilt it.` : 'Turn the card over'}
          onClick={onFlip}
          style={{ '--half': lesson.serious ? '0.7s' : '0.41s', transform: open ? 'rotateY(180deg)' : 'rotateY(0deg)', transitionDuration: lesson.serious ? '1.4s' : undefined, transitionTimingFunction: lesson.serious ? 'ease-in-out' : undefined } as CSSProperties}
        >
          <div className="face" style={{ visibility: open ? 'hidden' : 'visible' }}>
            <img className="fill" src={art(`b-${subjectKey(picture.subject)}`)} alt="" />
          </div>
          <div className="face" style={{ transform: 'rotateY(180deg)', visibility: open ? 'visible' : 'hidden' }}>
            <KeptCardView pic={picture} title={lesson.title} line={lesson.card_line} edge={edge} width={w} />
            <div style={{ position: 'absolute', inset: '2.4% 2.4% 33%', borderRadius: '20px 20px 0 0', background: foil, backgroundSize: '260% 260%', backgroundPosition: 'var(--fx,80%) var(--fy,20%)', mixBlendMode: 'color-dodge', opacity: lesson.serious ? 0.07 : 0.22, pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at var(--gx,30%) var(--gy,20%),rgba(255,255,255,.28),transparent 46%)', mixBlendMode: 'soft-light', pointerEvents: 'none' }} />
            {open && drop && !lesson.serious && <div style={{ position: 'absolute', top: '-20%', bottom: '-20%', width: 90, left: -140, background: 'linear-gradient(90deg,transparent,rgba(255,255,255,.75),transparent)', transform: 'rotate(18deg)', animation: 'sweep 1.1s 1s ease-in-out both', pointerEvents: 'none' }} />}
          </div>
        </button>
      </div>
    </div>
  )
}

export function useShare(card: KeptCard) {
  const [said, setSaid] = useState('')
  const [busy, setBusy] = useState(false)
  const share = async () => {
    if (busy) return
    setBusy(true)
    setSaid('')
    try {
      const picture = await cardPicture(card)
      setSaid(await sharePicture(picture, card.lesson.title, `${card.question} ${card.lesson.card_line}`))
    } catch {
      setSaid('That didn’t work. Try once more.')
    } finally {
      setBusy(false)
    }
  }
  return { said, share }
}
export function ShareButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="b square" aria-label="Share this card" onClick={onClick} style={{ background: 'var(--cream)', boxShadow: '0 5px 0 #D9AE84', color: 'var(--ink)' }}>
      <Icon name="share" size={24} />
    </button>
  )
}

/** The moment a finished lesson becomes a card. */
export function Reveal({ card, onDone }: { card: KeptCard; onDone: () => void }) {
  const [open, setOpen] = useState(false)
  const [run, setRun] = useState(0)
  const { said, share } = useShare(card)
  const calm = card.lesson.serious
  const flip = () => {
    if (open) return
    setOpen(true)
    if (calm) softTap()
    else revealPulses()
    void play(calm ? 'quiet' : 'reveal')
  }
  const wait = (s: number) => ({ animation: `rise .5s ${s}s ease-out both` })
  return (
    <Screen
      bg={calm ? '#2E2648' : '#174C66'}
      behind={
        <>
          <Cover name={calm ? 'quiet' : 'reveal'} />
          {open && !calm && (
            <div key={run} style={{ position: 'absolute', left: '50%', top: '41%', width: u(700), height: u(700), margin: `${u(-350)} 0 0 ${u(-350)}`, animation: 'glowin 1.2s .5s ease-out both' }}>
              <div style={{ width: '100%', height: '100%', borderRadius: '50%', opacity: 0.8, background: rays, WebkitMaskImage: mask, maskImage: mask, animation: 'roll 40s linear infinite' }} />
            </div>
          )}
        </>
      }
      over={
        open && (
          <>
            {!calm && <Confetti key={run} />}
            <div style={{ position: 'absolute', left: `calc(var(--side) + ${u(-22)})`, top: `calc(var(--top) + ${u(502)})`, width: u(150), height: u(150), overflow: 'hidden', pointerEvents: 'none' }}>
              <div style={{ animation: calm ? 'fade 1s 1.6s ease-out both' : 'hop .7s 2.1s cubic-bezier(.3,1.2,.5,1) both' }}>{calm ? <LiveCat pose="calm" size={140} /> : <Cat pose="delighted" size={150} />}</div>
            </div>
          </>
        )
      }
    >
      <div key={`${open}${run}`} className="mid" style={{ marginTop: u(34), minHeight: t(34), ...wait(open ? (calm ? 1.2 : 1.5) : 0.7) }}>
        <H s={28}>{open ? 'That one’s yours to keep.' : calm ? 'Here is your card.' : 'Something for your trouble'}</H>
      </div>
      <div key={run} style={{ display: 'flex', flexDirection: 'column', marginTop: u(28) }}>
        <TiltCard card={card} open={open} onFlip={flip} drop />
      </div>
      {open ? (
        <>
          <div className="push" />
          <div style={wait(calm ? 1.4 : 1.8)}>
            <div role="status" className="mid" style={{ minHeight: 24, marginBottom: 8, fontSize: t(15), fontWeight: 650 }}>
              {said}
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <ShareButton onClick={share} />
              <Btn hush={calm} onClick={onDone}>Put it on my map</Btn>
            </div>
            {!calm && (
              <Quiet
                onClick={() => {
                  setOpen(false)
                  setRun((n) => n + 1)
                }}
                style={{ marginTop: u(8) }}
              >
                <Icon name="replay" size={18} />
                Watch it again
              </Quiet>
            )}
          </div>
        </>
      ) : (
        <P s={18} className="mid" style={{ marginTop: u(34), fontWeight: 650, ...wait(1) }}>
          Tap to turn it over
        </P>
      )}
    </Screen>
  )
}

/** A card taken out of the collection for another look. */
export function CardView({ card: opened, onClose, onRead }: { card: KeptCard; onClose: () => void; onRead: (card: KeptCard) => void }) {
  const [card, setCard] = useState(opened)
  const [reported, setReported] = useState(!!opened.plain)
  const { said, share } = useShare(card)
  const setPlain = (plain: boolean) => {
    updateCard(card, { plain })
    setCard({ ...card, plain })
    setReported(plain)
  }
  return (
    <Screen bg="#4C2F63">
      <div className="bar">
        <Close onClick={onClose} label="Back to your cards" />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: u(22) }} className="enter">
        <TiltCard card={card} open width={KEPT_WIDTH} />
      </div>
      <div className="push" />
      <div role="status" className="mid" style={{ minHeight: 24, marginBottom: 8, fontSize: t(15), fontWeight: 650 }}>
        {said}
      </div>
      <div style={{ display: 'flex', gap: 12 }}>
        <ShareButton onClick={share} />
        <Btn hush={card.lesson.serious} onClick={() => onRead(card)}>Read it again</Btn>
      </div>
      <div style={{ minHeight: t(88), marginTop: u(14), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        {reported ? (
          <>
            <P s={16} className="mid" style={{ fontWeight: 600 }}>
              Thanks. I’ve put up a plain one.
            </P>
            <Quiet onClick={() => setPlain(false)}>
              <span className="link">Undo</span>
            </Quiet>
          </>
        ) : (
          card.picture.object && (
            <Quiet onClick={() => setPlain(true)}>
              <span className="link">This picture looks off</span>
            </Quiet>
          )
        )}
      </div>
    </Screen>
  )
}
