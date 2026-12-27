import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Diagram } from '../Diagram'
import { SUBJECTS, art, preload, subjectKey } from '../lib/art'
import { type Trouble, gatherExtras, pictureFor } from '../lib/lesson'
import { fetchReply } from '../lib/api'
import { firmTap, softTap } from '../lib/native'
import { play } from '../lib/sound'
import { patchJourney, useLook, useStore } from '../lib/store'
import type { Journey, Lesson, LessonCard, Picture } from '../lib/types'
import { ExtraButton, ExtraSheet } from './Extra'
import { Btn, Cat, Field, H, LiveCat, Opt, P, Quiet, Scene, Screen, TopBar, Yarn, t, u } from '../ui'

const RIGHT = ['Knew it. Well, you knew it.', 'You had it all along.', 'Spot on. My whiskers agree.']
const WRONG = ['I’d have guessed that too.', 'Good guess. It fooled me first.', 'That’s what I thought as well.']

interface Ways {
  onLeave: () => void
  onDone: () => void
  onTrouble: (t: Trouble) => void
}

export function Learn({ onLeave, onDone, onTrouble }: Ways) {
  const { journey } = useStore()
  if (!journey?.lesson || !journey.picture) return null
  return <Lessons journey={journey} lesson={journey.lesson} picture={journey.picture} onLeave={onLeave} onDone={onDone} onTrouble={onTrouble} />
}

function Lessons({ journey, lesson, picture, onLeave, onDone, onTrouble }: Ways & { journey: Journey; lesson: Lesson; picture: Picture }) {
  const look = useLook()
  const { step, picks } = journey
  const k = subjectKey(picture.subject)
  const total = lesson.cards.length + 1
  const go = (to: number) => patchJourney({ step: to })
  useEffect(() => {
    preload([`g-${k}`, `t-${k}`, `i-${k}-1`, `i-${k}-2`, 'L-thinking-rest', 'L-thinking-head', 'cat-delighted', 'cat-encouraging', 'cat-listening'])
    // Pictures for the three questions at the end are chosen while you learn.
    if (step > 0) {
      lesson.next.forEach((q) => void pictureFor(q))
      void gatherExtras()
    }
  }, [k, step > 0]) // eslint-disable-line react-hooks/exhaustive-deps

  // Idea cards without a diagram take turns through the subject's plain pictures.
  const plainNumber = useMemo(() => {
    let n = 0
    return lesson.cards.map((c) => (c.type === 'idea' && !c.diagram ? (n++ % 3) + 1 : 0))
  }, [lesson])

  if (step === 0) return <Opening lesson={lesson} picture={picture} onGo={() => go(1)} onLeave={onLeave} />

  const card = lesson.cards[step - 1] as LessonCard | undefined
  const s = SUBJECTS[k]
  const paper = {
    bg: look === 'eve' ? s.eve : s.day,
    look,
    vars: look === 'eve' ? { '--card': s.eveCard, '--edge': s.eveEdge } : undefined,
  } as const
  const bar = <TopBar at={step} of={total} onClose={onLeave} look={look} />
  const next = () => go(step + 1)

  if (!card) return <SayBack key="say" paper={paper} bar={bar} question={journey.question} lesson={lesson} onDone={onDone} onTrouble={onTrouble} />

  if (card.type === 'idea') {
    const panel = (
      <>
        <img className="fill" src={art(card.diagram ? `g-${k}` : `i-${k}-${plainNumber[step - 1]}`)} alt="" />
        {card.diagram && <Diagram data={card.diagram} />}
      </>
    )
    return <Idea key={step} paper={paper} bar={bar} panel={panel} card={card} at={step - 1} serious={lesson.serious} onNext={next} />
  }

  if (card.type === 'views')
    return (
      <Screen key={step} {...paper}>
        {bar}
        <div className="enter">
          <div className="panel" style={{ height: u(230) }}>
            <img className="fill" src={art('cross')} alt="" />
          </div>
          <H s={32} style={{ margin: `${u(26)} ${u(4)} 0` }}>
            {card.question}
          </H>
          <div style={{ display: 'flex', gap: 12, margin: `${u(22)} ${u(-4)} 0` }}>
            {[card.left, card.right].map((view, i) => (
              <div key={i} style={{ flex: 1, minWidth: 0, borderRadius: 24, background: 'var(--card)', color: 'var(--cardfg)', borderTop: `10px solid ${i ? '#F6C453' : '#E9695A'}`, padding: '14px 14px 18px', boxShadow: '0 4px 0 var(--edge)' }}>
                <H s={22} as="h2">
                  {view.title}
                </H>
                <P s={16} style={{ marginTop: 8, color: 'var(--mut)', fontWeight: 550 }}>
                  {view.line}
                </P>
              </div>
            ))}
          </div>
        </div>
        <div className="push" />
        <Btn onClick={next}>Go on</Btn>
      </Screen>
    )

  const pick = picks[step]
  const choose = (option: string) => {
    const good = option === card.answer
    if (good) firmTap()
    else softTap()
    if (!lesson.serious) void play(good ? 'right' : 'wrong')
    patchJourney({ picks: { ...picks, [step]: option } })
  }

  if (card.type === 'check') {
    const right = pick === card.answer
    return (
      <Screen key={step} bg="#1B3346">
        <TopBar at={step} of={total} onClose={onLeave} />
        <div className="enter" style={{ padding: `${u(36)} ${u(4)} 0` }}>
          <H s={card.question.length > 70 ? 30 : 34}>{card.question}</H>
        </div>
        <div className="opts enter" style={{ marginTop: u(28), '--card': '#FFF1D9', '--cardfg': 'var(--ink)', '--edge': '#0C1C28' } as React.CSSProperties}>
          {card.options.map((o) => (
            <Opt key={o} mark={!pick ? '' : o === card.answer ? 'right' : o === pick ? 'miss' : 'off'} onClick={pick ? undefined : () => choose(o)}>
              {o}
            </Opt>
          ))}
        </div>
        {pick ? (
          <>
            <div className="enter" role="status" style={{ padding: `${u(26)} ${u(4)} 0` }}>
              {!lesson.serious && <H s={26} as="h2">{right ? 'Quite right.' : 'Not quite.'}</H>}
              <P s={19} style={{ marginTop: lesson.serious ? 0 : u(8), fontWeight: 550 }}>
                {card.reveal}
              </P>
            </div>
            <div className="push" />
            <Btn onClick={next}>Go on</Btn>
          </>
        ) : (
          <>
            <div className="push" />
            {!lesson.serious && <LiveCat pose="thinking" size={200} style={{ alignSelf: 'flex-end', marginRight: u(-6) }} />}
          </>
        )}
      </Screen>
    )
  }

  // Wrong and right have a screen of their own.
  if (pick) {
    const right = pick === card.answer
    const said = lesson.serious ? (right ? 'Yes, that’s it.' : 'It was something else.') : (right ? RIGHT : WRONG)[lesson.title.length % 3]
    return (
      <Screen key={`${step}-said`} bg={right ? '#1C6068' : '#4C2F63'}>
        <TopBar at={step} of={total} onClose={onLeave} />
        {lesson.serious ? (
          <LiveCat pose="calm" size={250} style={{ alignSelf: 'center', marginTop: u(12), animation: 'fade .4s' }} />
        ) : (
          <Cat pose={right ? 'delighted' : 'encouraging'} size={right ? 290 : 260} style={{ alignSelf: 'center', marginTop: u(8), animation: right ? 'leapin .6s cubic-bezier(.3,1.6,.5,1)' : 'nudge .4s ease-out' }} />
        )}
        <div className="mid" role="status" style={{ marginTop: u(14), padding: `0 ${u(4)}` }}>
          <H s={35}>{said}</H>
          <P style={{ marginTop: u(12) }}>{card.reveal}</P>
        </div>
        <div style={{ marginTop: u(24) }}>
          <Opt mark="right">{card.answer}</Opt>
        </div>
        <div className="push" />
        <Btn onClick={next}>Go on</Btn>
      </Screen>
    )
  }

  return (
    <Screen key={step} {...paper}>
      {bar}
      <div className="enter">
        <div style={{ position: 'relative' }}>
          <div className="panel" style={{ height: u(214) }}>
            <img className="fill" src={art(`t-${k}`)} alt="" />
          </div>
          <LiveCat pose={lesson.serious ? 'calm' : 'thinking'} size={150} style={{ position: 'absolute', right: u(12), bottom: u(-24) }} />
        </div>
        <H s={card.question.length > 50 ? 28 : 31} style={{ margin: `${u(32)} ${u(4)} 0` }}>
          {card.question}
        </H>
      </div>
      <div className="opts enter" style={{ marginTop: u(24) }}>
        {card.options.map((o) => (
          <Opt key={o} onClick={() => choose(o)}>
            {o}
          </Opt>
        ))}
      </div>
    </Screen>
  )
}

/** One thought. Some of these offer something more to open, which "Go on" never waits for. */
function Idea({ paper, bar, panel, card, at, serious, onNext }: { paper: Paper; bar: React.ReactNode; panel: React.ReactNode; card: { heading: string; line: string }; at: number; serious: boolean; onNext: () => void }) {
  const { journey, short } = useStore()
  const extra = journey?.extras?.find((e) => e.card === at)
  const [open, setOpen] = useState(false)
  // The room is kept from the start while an extra may still come, so nothing moves under the reader's eyes.
  const [roomy] = useState(!!extra || (at > 0 && !journey?.extras && !journey?.again))
  return (
    <Screen {...paper} covered={open} over={extra && <ExtraSheet extra={extra} serious={serious} open={open} onClose={() => setOpen(false)} />}>
      {bar}
      <div className="enter">
        <div className="panel" style={{ height: u(!roomy ? 330 : short ? 262 : 280) }}>
          {panel}
        </div>
        <div style={{ padding: `${u(roomy ? 24 : 30)} ${u(4)} 0` }}>
          <H s={33}>{card.heading}</H>
          <P style={{ marginTop: u(roomy ? 12 : 14) }}>{card.line}</P>
        </div>
      </div>
      <div className="push" />
      {extra && <ExtraButton extra={extra} onClick={() => setOpen(true)} />}
      <Btn onClick={onNext}>Go on</Btn>
    </Screen>
  )
}

const TITLE_SIZES = [46, 38, 33, 29]
/** The title steps down in size until it takes two lines, so it never pushes the words into the picture. */
function OpeningTitle({ title }: { title: string }) {
  const [step, setStep] = useState(title.length > 20 ? 1 : 0)
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const h = box.current?.firstElementChild
    if (!h || step === TITLE_SIZES.length - 1) return
    if (h.getBoundingClientRect().height > parseFloat(getComputedStyle(h).lineHeight) * 2.5) setStep(step + 1)
  }, [step, title])
  return (
    <div ref={box}>
      <H s={TITLE_SIZES[step]}>{title}</H>
    </div>
  )
}

function Opening({ lesson, picture, onGo, onLeave }: { lesson: Lesson; picture: Picture; onGo: () => void; onLeave: () => void }) {
  const { short } = useStore()
  const dark = SUBJECTS[subjectKey(picture.subject)].title === 'dark'
  return (
    <Screen
      bg="#2A1430"
      darkTop={!dark}
      behind={
        <div style={{ position: 'absolute', inset: 0, animation: lesson.serious ? 'fade .8s ease-out' : 'zoom .8s cubic-bezier(.2,.8,.3,1)' }}>
          <Scene pic={picture} raised={subjectKey(picture.subject) === 'sea' ? 'low' : undefined} />
        </div>
      }
    >
      <div style={{ color: dark ? 'var(--ink)' : 'var(--cream)', display: 'contents' }}>
        <div className="bar" style={{ color: dark ? 'var(--ink)' : 'var(--cream)' }}>
          <button type="button" className="sr" onClick={onLeave}>
            Leave this lesson
          </button>
        </div>
        <div className="mid" style={{ marginTop: u(short ? -38 : -10), animation: 'rise .8s .3s backwards ease-out', color: dark ? 'var(--ink)' : 'var(--cream)' }}>
          <OpeningTitle title={lesson.title} />
          <P s={18} style={{ marginTop: u(short ? 8 : 12), fontWeight: 650 }}>
            {lesson.subtitle}
          </P>
        </div>
        <div className="push" />
        <Btn onClick={onGo}>Show me</Btn>
      </div>
    </Screen>
  )
}

type Paper = { bg: string; look: 'day' | 'eve'; vars?: Record<string, string> }

/** The reader puts it in their own words, and the cat answers. "Go on" never waits for it. */
function SayBack({ paper, bar, question, lesson, onDone, onTrouble }: { paper: Paper; bar: React.ReactNode; question: string; lesson: Lesson; onDone: () => void; onTrouble: (t: Trouble) => void }) {
  const [text, setText] = useState('')
  const [said, setSaid] = useState('')
  const [reply, setReply] = useState<{ result: string; line: string } | 'none' | null>(null)
  const { serious, say_back } = lesson
  const { short } = useStore()

  const send = () => {
    const answer = text.replace(/\s+/g, ' ').trim()
    if (!answer) return onDone()
    ;(document.activeElement as HTMLElement | null)?.blur()
    setSaid(answer)
    fetchReply({ question, say_back, answer, serious }).then(
      (r) => {
        if ('message' in r) onTrouble({ kind: 'message', outcome: 'crisis', message: r.message })
        else setReply(r.line ? r : 'none')
      },
      () => setReply('none'),
    )
  }

  if (!said)
    return (
      <Screen {...paper}>
        {bar}
        {serious ? <LiveCat pose="calm" size={230} style={{ alignSelf: 'center', marginTop: u(10) }} /> : <Cat pose="listening" size={240} style={{ alignSelf: 'center' }} />}
        <H s={34} className="mid" style={{ marginTop: u(16) }}>
          What would you say now?
        </H>
        <Field className="boxed" label="Your answer" value={text} onChange={setText} rows={4} max={400} placeholder="In your own words" style={{ marginTop: u(20), minHeight: t(short ? 128 : 150), fontSize: t(21) }} />
        <div className="push" />
        <Btn onClick={send}>That’s my answer</Btn>
        <Quiet onClick={onDone} style={{ marginTop: u(10) }}>
          Skip
        </Quiet>
      </Screen>
    )

  const answered = reply && reply !== 'none' ? reply : null
  const pose = answered?.result === 'got_it' ? 'delighted' : answered ? 'idle' : 'listening'
  return (
    <Screen {...paper}>
      {bar}
      {serious ? (
        <LiveCat pose="calm" size={230} style={{ alignSelf: 'center', marginTop: u(10) }} />
      ) : (
        <Cat key={pose} pose={pose} size={240} style={{ alignSelf: 'center', animation: answered ? 'popin .5s cubic-bezier(.3,1.5,.5,1)' : undefined }} />
      )}
      <div role="status" className="mid" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: u(190), padding: `${u(8)} ${u(4)}` }}>
        {answered ? (
          <H s={answered.line.length > 90 ? 24 : 27} className="enter" style={{ lineHeight: 1.18 }}>
            {answered.line}
          </H>
        ) : reply === 'none' ? null : (
          <>
            <span className="sr">The cat is reading your answer</span>
            <Yarn size="44px" spin />
          </>
        )}
      </div>
      <div className="enter" style={{ borderRadius: 24, background: 'var(--card)', color: 'var(--cardfg)', boxShadow: '0 4px 0 var(--edge)', padding: '14px 20px 16px', margin: `0 ${u(-4)}` }}>
        <P s={14} style={{ fontWeight: 700, color: 'var(--mut)' }}>
          You said
        </P>
        <p className="h" style={{ fontSize: t(18), fontWeight: 540, lineHeight: 1.35, marginTop: 3, letterSpacing: 0, textWrap: 'wrap', display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 3, overflow: 'hidden' }}>{said}</p>
      </div>
      <div className="push" />
      <Btn onClick={onDone}>Go on</Btn>
    </Screen>
  )
}
