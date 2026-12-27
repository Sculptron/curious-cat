import { type CSSProperties, useEffect, useState } from 'react'
import { art } from '../lib/art'
import { type Trouble, buildLesson } from '../lib/lesson'
import { play } from '../lib/sound'
import { patchJourney, useStore } from '../lib/store'
import { Btn, Cat, Cover, Field, H, LiveCat, P, Quiet, Screen, Yarn, t, u } from '../ui'

// Any question can be behind this screen, a sad one too, so no jokes that could hurt.
const WAITING = ['Let me go and look.', 'Reading it. Then reading it again.', 'Mixing the colours. I’m fussy.', 'Checking the small print.', 'Pulling the threads together.', 'Some threads are longer than others.']
const LINE_SECONDS = 5
/** When each part of the card is painted. */
const PAINTED_AT = [3, 8, 13, 18]
/** How far the yarn has rolled, by second. It slows down but never stops. */
const YARN = [
  [0, 0],
  [6.4, 30],
  [19, 68],
  [27, 82],
  [32, 88],
  [70, 99],
]
const LEAVE_AFTER = 30
/** Answers that are not lessons come back within this, so nobody in trouble is asked to guess. */
const BREATH_SECONDS = 3.2

function useSeconds(since: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(timer)
  }, [])
  return Math.max(0, (now - since) / 1000)
}

/** From the question to the first card: a breath, the hunch, the wait, and what can go wrong. */
export function Build({ onReady, onTrouble, onLeave }: { onReady: () => void; onTrouble: (t: Trouble) => void; onLeave: () => void }) {
  const { journey, short } = useStore()
  // Kept from the start: a question with no lesson is forgotten before its words are shown.
  const [{ question, startedAt: started }] = useState(() => journey ?? { question: '', startedAt: 0 })
  const [hunch, setHunch] = useState(journey?.hunch ?? '')
  const [asked, setAsked] = useState(!!journey?.hunch)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const breath = useSeconds(started) < BREATH_SECONDS

  useEffect(() => {
    if (!question || journey?.lesson) return
    let here = true
    void buildLesson(question).then((t) => {
      if (here && t) setTrouble(t)
    })
    return () => {
      here = false
    }
    // Only the question starts a lesson.
  }, [question]) // eslint-disable-line react-hooks/exhaustive-deps

  const ready = !!journey?.lesson
  const serious = !!journey?.lesson?.serious
  const [hadLesson] = useState(ready)
  useEffect(() => {
    if (ready && !hadLesson && !serious) void play('ready')
  }, [ready]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!trouble) return
    // Fixed words go up at once, even over a half-typed hunch.
    if (asked || breath || trouble.kind === 'message') onTrouble(trouble)
  }, [trouble, asked]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (asked && ready) onReady()
  }, [asked, ready]) // eslint-disable-line react-hooks/exhaustive-deps

  const move = (text: string) => {
    patchJourney({ hunch: text.trim() })
    setAsked(true)
  }
  if (asked) return <Wait started={started} hunch={hunch.trim()} onLeave={onLeave} />
  return (
    <Screen bg="#2A2558" vars={BOX} behind={<Cover name="hunch" />}>
      <H key={String(breath)} s={36} className="mid enter" style={{ marginTop: u(26) }}>
        {breath ? 'Let me see.' : 'What’s your hunch?'}
      </H>
      <LiveCat pose="thinking" size={266} style={{ alignSelf: 'center', marginTop: u(short ? 62 : 86) }} />
      {!breath && (
        <div className="enter">
          <Field className="boxed" label="Your hunch" value={hunch} onChange={setHunch} onEnter={() => move(hunch)} rows={2} max={200} placeholder="Any guess will do" style={{ marginTop: u(22), minHeight: t(94) }} />
          <div style={{ marginTop: u(28) }}>
            <Btn onClick={() => move(hunch)}>Keep my hunch</Btn>
            <Quiet onClick={() => move('')} style={{ marginTop: u(10) }}>
              No idea yet
            </Quiet>
          </div>
        </div>
      )}
      <div className="push" />
      <div role="status" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, minHeight: 32 }}>
        <Yarn size="26px" spin={!ready} />
        <span style={{ fontSize: t(15), fontWeight: 650 }}>{ready ? 'Found it. Whenever you’re ready.' : 'Reading up on it now'}</span>
      </div>
    </Screen>
  )
}
const BOX = { '--card': '#FFEBCB', '--cardfg': 'var(--ink)', '--edge': '#24102E', '--ph': '#7A5262' }

function rolled(seconds: number) {
  const i = YARN.findIndex(([at]) => at > seconds)
  if (i < 0) return 99
  const [[a, from], [b, to]] = [YARN[i - 1], YARN[i]]
  return from + ((to - from) * (seconds - a)) / (b - a)
}

/** The cat paints a card, part by part, while the lesson is written. */
function Wait({ started, hunch, onLeave }: { started: number; hunch: string; onLeave: () => void }) {
  const seconds = useSeconds(started)
  const done = rolled(seconds)
  const line = WAITING[Math.min(WAITING.length - 1, Math.floor(seconds / LINE_SECONDS))]
  const wave = 'M4 22Q20 10 40 22T76 22T112 22T148 22T184 22T220 22T256 22T298 22'
  const layer = (name: string, className?: string, style?: CSSProperties) => <img key={name} className={className} src={art(name)} alt="" style={style} />
  return (
    <Screen bg="#8A4150" behind={<Cover name="studio" />}>
      <div className="cat" role="img" aria-label="Curious Cat painting a card" style={{ width: u(334), height: u(334), alignSelf: 'center', marginTop: u(154) }}>
        {layer('L-painter-rest')}
        {layer('L-painter-head', 'head')}
        {layer('L-painter-blink', 'blink')}
        {layer('L-paint-c0')}
        {PAINTED_AT.map((at, i) => layer(`L-paint-c${i + 1}`, undefined, { opacity: seconds >= at ? 1 : 0, transition: 'opacity 2.4s ease-in-out' }))}
        {layer('L-paint-paw')}
        {layer('L-paint-brush', undefined, { transformOrigin: '57% 58%', animation: 'dab 1.7s ease-in-out infinite' })}
      </div>
      <div role="status" key={line} className="mid enter" style={{ marginTop: u(28), minHeight: t(62), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <H s={28}>{line}</H>
      </div>
      <div aria-hidden="true" style={{ position: 'relative', height: 44, width: u(302), alignSelf: 'center', marginTop: u(14), flexShrink: 0 }}>
        <svg viewBox="0 0 302 44" preserveAspectRatio="none" fill="none" strokeWidth={5} strokeLinecap="round" style={{ position: 'absolute', width: '100%', height: '100%' }}>
          <path d={wave} stroke="rgba(255,241,217,.28)" />
          <path pathLength={100} d={wave} stroke="#E9695A" strokeDasharray="100 200" strokeDashoffset={100 - done} style={{ transition: 'stroke-dashoffset .3s linear' }} />
        </svg>
        <div style={{ position: 'absolute', top: 4, left: `calc(${done * 0.97}% - 18px)`, transition: 'left .3s linear' }}>
          <Yarn size="36px" spin />
        </div>
      </div>
      <div style={{ marginTop: u(6), minHeight: 48, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {seconds < LEAVE_AFTER ? (
          <P s={15} className="mid" style={{ fontWeight: 600 }}>
            Usually about 20 seconds.
          </P>
        ) : (
          <Quiet onClick={onLeave}>
            <span className="link enter">Ask something else</span>
          </Quiet>
        )}
      </div>
      <div className="push" />
      {hunch && (
        <div className="mid" style={{ borderTop: '2px dashed rgba(255,241,217,.28)', paddingTop: u(14), margin: `0 ${u(10)}` }}>
          <P s={14} style={{ fontWeight: 700 }}>
            Your hunch
          </P>
          <p className="h" style={{ fontSize: t(18), fontWeight: 560, lineHeight: 1.3, letterSpacing: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{hunch}</p>
        </div>
      )}
    </Screen>
  )
}

const LOST = {
  offline: { size: 36, title: 'I’ve lost the thread.', line: 'No connection. Your question is safe with me.' },
  failed: { size: 34, title: 'That one slipped away.', line: 'Something went wrong on my side. Your question is safe with me.' },
  soon: { size: 34, title: 'I need a little nap.', line: 'So many questions at once. Your question is safe with me. Try again in ten minutes.' },
  tomorrow: { size: 34, title: 'I’m all wondered out.', line: 'That’s all the lessons I can make today. Your question is safe with me until tomorrow.' },
}

/** No connection, a lesson that never came, or too many questions for one day. The question is kept either way. */
export function LostThread({ kind, onRetry, onCards, onHome }: { kind: keyof typeof LOST; onRetry: () => void; onCards: () => void; onHome: () => void }) {
  const { size, title, line } = LOST[kind]
  // Asking again won't help before tomorrow.
  const spent = kind === 'tomorrow'
  return (
    <Screen bg="#2A2558" behind={<Cover name="hunch" />}>
      {kind === 'failed' ? (
        <Cat pose="tangle" size={260} style={{ alignSelf: 'center', marginTop: u(132) }} />
      ) : (
        <Cat pose="asleep" size={290} style={{ alignSelf: 'center', marginTop: u(146), transformOrigin: '50% 92%', animation: 'breathe 3.8s ease-in-out infinite' }} />
      )}
      <div className="mid" style={{ marginTop: u(28) }}>
        <H s={size}>{title}</H>
        <P s={18} style={{ marginTop: u(12), fontWeight: 550 }}>
          {line}
        </P>
      </div>
      <div className="push" />
      <Btn onClick={spent ? onCards : onRetry}>{spent ? 'Look through my cards' : 'Try again'}</Btn>
      <Quiet onClick={kind === 'failed' || spent ? onHome : onCards} style={{ marginTop: u(12) }}>
        {spent ? 'Back to Home' : kind === 'failed' ? 'Ask something else' : 'Look through my cards'}
      </Quiet>
    </Screen>
  )
}

const SOFT: CSSProperties = { background: 'var(--cream)', color: 'var(--ink)', boxShadow: '0 5px 0 #1B1630', textDecoration: 'none' }

/** Crisis, medical, declined and unclear: fixed words from the server, and a calm cat. */
export function NoLesson({ trouble, onHome, onAsk }: { trouble: Extract<Trouble, { kind: 'message' }>; onHome: () => void; onAsk: (q: string) => void }) {
  const { message, outcome, question = '' } = trouble
  const [text, setText] = useState(question)
  if (outcome === 'unclear') {
    const again = () => text.trim() && onAsk(text.trim())
    return (
      <Screen bg="#2A2558" vars={BOX} behind={<Cover name="hunch" />}>
        <Cat pose="tangle" size={256} style={{ alignSelf: 'center', marginTop: u(52) }} />
        <div className="mid" style={{ marginTop: u(16) }}>
          <H s={34}>{message.title}</H>
          <P s={19} style={{ marginTop: u(12), fontWeight: 550 }}>
            {message.line}
          </P>
        </div>
        <Field className="boxed" label="Your question" value={text} onChange={setText} onEnter={again} rows={2} max={600} placeholder="Ask me anything" style={{ marginTop: u(34), minHeight: t(94) }} />
        <div className="push" />
        <Btn onClick={again}>Try again</Btn>
        <Quiet onClick={onHome} style={{ marginTop: u(12) }}>
          Back to Home
        </Quiet>
      </Screen>
    )
  }

  const urgent = message.urgent && (
    <div style={{ border: '2px solid #FFD9A8', borderRadius: 20, padding: '14px 18px', textAlign: 'left', marginTop: u(20) }}>
      <P s={18} style={{ fontWeight: 700, lineHeight: 1.4 }}>
        {message.urgent}
      </P>
    </div>
  )
  const crisis = outcome === 'crisis'
  return (
    <Screen bg="#2E2648" behind={<Cover name="quiet" />}>
      <LiveCat pose="calm" size={message.urgent ? 220 : 270} style={{ alignSelf: 'center', marginTop: u(message.urgent ? 18 : 76) }} />
      <div className="mid" style={{ marginTop: u(14), animation: 'fade .8s ease-out backwards' }}>
        <H s={33}>{message.title}</H>
        {/* With a symptom, the emergency line comes before anything else. */}
        {!crisis && urgent}
        <P s={message.urgent ? 18 : 19} style={{ marginTop: u(14), fontWeight: 550 }}>
          {message.line}
        </P>
        {message.link && (
          <a className="b btn" href={message.link.url} target="_blank" rel="noopener noreferrer" style={{ ...SOFT, marginTop: u(20) }}>
            {message.link.label}
          </a>
        )}
        {crisis && urgent}
      </div>
      <div className="push" />
      {crisis ? (
        <Quiet onClick={onHome}>Back to Home</Quiet>
      ) : (
        <Btn hush onClick={onHome} style={SOFT}>
          Ask something else
        </Btn>
      )}
    </Screen>
  )
}
