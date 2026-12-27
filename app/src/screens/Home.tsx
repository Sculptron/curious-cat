import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { art } from '../lib/art'
import { canListen, listen, softTap, tick } from '../lib/native'
import { useLook, useStore } from '../lib/store'
import type { Picture } from '../lib/types'
import { Btn, Cover, Field, H, Icon, LiveCat, LookSwitch, Quiet, Screen, Thumb, Yarn, t, u } from '../ui'
import { Nav, type Tab } from './Nav'

export const HOME_BG = { day: '#EE9F6E', eve: '#1A1740' }
export const HOME_VARS = {
  day: { '--card': '#FFEBCB', '--edge': '#B0573F' },
  eve: { '--card': '#46367A', '--edge': '#1C1238' },
}
const MAX_QUESTION = 600

/** Question box with the cat peeking over it. Home and the first launch share it. */
export function AskBox({ onAsk, motion }: { onAsk: (q: string) => void; motion?: { cat?: CSSProperties; box?: CSSProperties; paws?: CSSProperties } }) {
  const [text, setText] = useState('')
  const [mic, setMic] = useState(false)
  const { short } = useStore()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => void canListen().then(setMic), [])

  const ask = () => {
    const question = text.replace(/\s+/g, ' ').trim()
    if (question) return onAsk(question)
    softTap()
    box.current?.animate({ transform: ['none', 'translateX(-7px)', 'translateX(5px)', 'none'] }, { duration: 400, easing: 'ease-out' })
    box.current?.querySelector('textarea')?.focus()
  }
  const paws = <img src={art('L-peek-arm')} alt="" style={{ position: 'absolute', left: '50%', top: u(-125), width: u(200), height: u(200), marginLeft: u(-100), pointerEvents: 'none', ...motion?.paws }} />

  return (
    <div style={{ position: 'relative', marginTop: u(137) }}>
      <div style={{ position: 'absolute', left: '50%', top: u(-125), marginLeft: u(-100), ...motion?.cat }}>
        <LiveCat pose="peek" size={200} />
      </div>
      <div ref={box} style={{ position: 'relative', margin: `0 ${u(-4)}`, ...motion?.box }}>
        <div style={{ borderRadius: 28, background: 'var(--card)', color: 'var(--cardfg)', boxShadow: '0 6px 0 var(--edge)', padding: `${u(26)} 16px 16px`, transition: 'background-color .7s' }}>
          <Field label="Your question" value={text} onChange={setText} onEnter={ask} placeholder="Ask me anything" rows={2} max={MAX_QUESTION} style={{ fontSize: t(text.length > 46 ? 21 : 25), height: short ? '1.4em' : '2.6em', padding: '0 6px', outlineOffset: 6 }} />
          <div style={{ display: 'flex', gap: 10, marginTop: u(12) }}>
            {mic && (
              <button type="button" className="b square" aria-label="Say it out loud" style={{ background: 'var(--mic)' }} onClick={() => (tick(), void listen().then((said) => said && setText(said.slice(0, MAX_QUESTION))))}>
                <Icon name="mic" size={24} />
              </button>
            )}
            <Btn onClick={ask}>Find out</Btn>
          </div>
        </div>
      </div>
      {paws}
    </div>
  )
}

function Row({ pic, children, onClick }: { pic: Picture; children: ReactNode; onClick: () => void }) {
  const { short } = useStore()
  return (
    <button type="button" className="b" onClick={() => (tick(), onClick())} style={{ display: 'flex', alignItems: 'center', gap: 14, minHeight: t(short ? 58 : 64), padding: `${short ? 4 : 7}px 14px ${short ? 4 : 7}px 8px`, borderRadius: 20, background: 'rgba(255,241,217,.15)', color: 'var(--cream)', fontSize: t(16), lineHeight: 1.25, fontWeight: 650, width: '100%' }}>
      <Thumb pic={pic} size={50} radius={14} />
      <span style={{ flex: 1, minWidth: 0 }}>{children}</span>
    </button>
  )
}

/** How far a half-done lesson has come. */
function Along({ part }: { part: number }) {
  const wave = 'M3 7q8-6 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0'
  return (
    <svg aria-hidden="true" width={166} height={14} fill="none" strokeWidth={4} strokeLinecap="round" style={{ display: 'block', marginTop: 3 }}>
      <path d={wave} stroke="rgba(255,241,217,.35)" />
      <path d={wave} pathLength={100} strokeDasharray="100 200" strokeDashoffset={100 - part * 100} stroke="#F2796A" />
      <circle cx={3 + 160 * part} cy={7} r={6} fill="#F2796A" />
    </svg>
  )
}

/** Questions to start from. */
export function Suggestions({ max, onAsk }: { max: number; onAsk: (q: string) => void }) {
  const { journey, sparks } = useStore()
  return sparks.home
    .filter((s) => s.question !== journey?.question)
    .slice(0, max)
    .map((s) => (
      <Row key={s.question} pic={s} onClick={() => onAsk(s.question)}>
        {s.question}
      </Row>
    ))
}

export function Home(props: { welcome: boolean; onAsk: (q: string) => void; onCarryOn: () => void; onSparks: () => void; onSettings: () => void; onTab: (t: Tab) => void }) {
  const { welcome, onAsk, onCarryOn, onSparks, onSettings, onTab } = props
  const look = useLook()
  const { journey, short } = useStore()
  // A half-done lesson takes a row of its own, and half a split screen has room for only one.
  const low = window.innerHeight
  const room = journey ? (low < 520 ? 0 : 1) : low < 600 ? 1 : 2
  // The short welcome: yarn rolls by, the card slides up, the cat pops up behind it.
  const go = (animation: string): CSSProperties | undefined => (welcome ? { animation: `${animation} backwards` } : undefined)

  return (
    <Screen
      bg={HOME_BG[look]}
      look={look}
      vars={HOME_VARS[look]}
      nav
      behind={<Cover name="home" night="homen" look={look} />}
      over={
        <>
          <Nav on="ask" onTab={onTab} />
          {welcome && <Yarn size={u(36)} style={{ position: 'absolute', left: '108%', top: u(318), animation: 'across 1s .25s ease-in backwards', pointerEvents: 'none' }} />}
        </>
      }
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', margin: `0 ${u(-4)}` }}>
        <button type="button" className="dot" aria-label="Settings" onClick={onSettings}>
          <Icon name="tune" />
        </button>
        <LookSwitch look={look} />
      </div>
      <div className="mid" style={{ marginTop: u(12), ...go('rise .5s .35s ease-out') }}>
        <H s={short ? 27 : 38}>What are you wondering?</H>
      </div>
      <AskBox onAsk={onAsk} motion={{ cat: go('popup .5s .75s cubic-bezier(.3,1.5,.5,1)'), box: go('slideup .6s cubic-bezier(.2,1.1,.4,1)'), paws: go('fade .15s 1.15s linear') }} />
      <div className="push" />
      <div className="rows" style={{ display: 'flex', flexDirection: 'column', gap: u(9), margin: `0 ${u(-4)}`, ...go('rise .5s .7s ease-out') }}>
        {journey && (
          <Row pic={journey.picture ?? { subject: 'any', object: null }} onClick={onCarryOn}>
            <span style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Carry on: {journey.lesson?.title ?? journey.question}</span>
            <Along part={journey.lesson ? Math.min(1, (journey.step + 0.5) / (journey.lesson.cards.length + 1.5)) : 0.03} />
          </Row>
        )}
        <Suggestions max={room} onAsk={onAsk} />
        <Quiet onClick={onSparks} style={{ color: 'var(--cream)', minHeight: 44 }}>
          <Icon name="up" size={18} />
          More to wonder about
        </Quiet>
      </div>
    </Screen>
  )
}
