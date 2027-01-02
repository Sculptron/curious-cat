import { type CSSProperties, type ReactNode, useState } from 'react'
import { art } from '../lib/art'
import { homeRoute, moveIn, useOffer } from '../lib/homeScreen'
import type { Scene, Step, Way } from '../lib/homeSteps'
import { softTap, tick } from '../lib/native'
import { play } from '../lib/sound'
import { useLook, useStore } from '../lib/store'
import { isApple } from '../lib/web'
import { Btn, Cover, H, Icon, LiveCat, P, Quiet, Screen, Yarn, u } from '../ui'

const APP_ICON = `${import.meta.env.BASE_URL}icon-192.png`

/** The signs phones and browsers use, so the drawings look like the real thing. */
function Sign({ name, size }: { name: Step['icon'] | 'copy' | 'compass' | 'paste'; size: number }) {
  if (name === 'add') return <Icon name="check" size={size} />
  if (name === 'share') return <Icon name="share" size={size} />
  if (name === 'copy') return <Icon name="cards" size={size} />
  const d = {
    compass: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM15.500 8.500l-2 5-5 2 2-5z',
    paste: 'M9 3h6v4H9zM9 5H6v16h12V5h-3',
    lines: 'M4 7h16M4 12h16M4 17h9',
    dots: 'M5 12h.01M12 12h.01M19 12h.01',
    kebab: 'M12 5h.01M12 12h.01M12 19h.01',
    more: 'M6 10l6 6 6-6',
    plus: 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM12 8.500v7M8.500 12h7',
  }[name]
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'dots' || name === 'kebab' ? 4 : 2.2} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
      <path d={d} />
    </svg>
  )
}

// ---------- the practice phone ----------
/** A stand-in for whatever else is on the screen: a grey stroke instead of words. */
const Dull = ({ w, h = 9, style }: { w: string; h?: number; style?: CSSProperties }) => <i className="dull" style={{ width: w, height: u(h), ...style }} />

function Target({ step, onTap, children, className = '', style }: { step: Step; onTap: () => void; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <button type="button" className={`target ${className}`} aria-label={step.label} style={style} onClick={(e) => (e.stopPropagation(), onTap())}>
      {children}
    </button>
  )
}

/** The page as it looks behind the browser's menus. */
const Page = () => (
  <div className="mini-page">
    <img src={art('L-peek-head')} alt="" />
    <Dull w="62%" h={13} />
    <Dull w="44%" h={13} />
  </div>
)

function Bar({ way, step, onTap }: { way: Way; step?: Step; onTap: () => void }) {
  const button = way.steps[0].icon as Step['icon']
  const sign = step ? (
    <Target step={step} onTap={onTap} className="round">
      <Sign name={button} size={22} />
    </Target>
  ) : (
    <span className="round">
      <Sign name={button} size={22} />
    </span>
  )
  const spare = <i className="blob" />
  const address = (
    <span className="address">
      {way.x < 0.4 && sign}
      <Dull w="50%" />
    </span>
  )
  return (
    <div className={`mini-bar ${way.edge}`}>
      {way.x === 0.5 ? (
        <>
          {spare}
          {spare}
          {sign}
          {spare}
          {spare}
        </>
      ) : (
        <>
          {way.edge === 'bottom' && spare}
          {address}
          {way.x < 0.4 ? spare : sign}
        </>
      )}
    </div>
  )
}

function Popup({ scene, way, step, onTap }: { scene: Exclude<Scene, { on: 'bar' }>; way: Way; step: Step; onTap: () => void }) {
  const line = (i: number, on: number) =>
    i === on ? (
      <Target key={i} step={step} onTap={onTap} className="mini-row">
        <Sign name={step.icon} size={20} />
        <span>{step.label}</span>
      </Target>
    ) : (
      <span key={i} className="mini-row">
        <i className="blob" />
        <Dull w={`${[46, 58, 38, 52, 42][i % 5]}%`} />
      </span>
    )
  if (scene.on === 'menu')
    return (
      <div className={`mini-menu ${way.edge} ${way.x > 0.6 ? 'right' : 'left'}`}>
        {Array.from({ length: scene.of }, (_, i) => line(i, scene.row))}
      </div>
    )
  if (scene.on === 'ask')
    return (
      <div className={`mini-sheet on-ask ${scene.corner}`}>
        <div className="mini-head">
          <img src={APP_ICON} alt="" />
          <span>Curious Cat</span>
        </div>
        <Target step={step} onTap={onTap} className="pill">
          {step.label}
        </Target>
      </div>
    )
  return (
    <div className={`mini-sheet on-${scene.on}`}>
      <div className="mini-head">
        <img src={APP_ICON} alt="" />
        <Dull w="46%" />
      </div>
      {scene.on === 'sheet' ? (
        <div className="mini-circles">
          {[0, 1, 2].map((i) => (
            <span key={i}>
              <i className="blob" />
              <Dull w="80%" h={7} />
            </span>
          ))}
          <Target step={step} onTap={onTap}>
            <span className="round">
              <Sign name="more" size={24} />
            </span>
            <span>View More</span>
          </Target>
        </div>
      ) : (
        <div className="mini-list">{[0, 1, 2, 3].map((i) => line(i, 3))}</div>
      )}
    </div>
  )
}

/** The home screen, with one gap that the app drops into. */
function HomeGrid() {
  return (
    <div className="mini-home">
      {Array.from({ length: 12 }, (_, i) =>
        i === 9 ? (
          <span key={i} className="gap">
            <img src={APP_ICON} alt="" />
            <b>Curious Cat</b>
          </span>
        ) : (
          <i key={i} />
        ),
      )}
    </div>
  )
}

/** Something for the cat to look over, holding on with both paws. */
function Perch({ children }: { children: ReactNode }) {
  return (
    <div className="perch">
      <div className="perch-cat">
        <LiveCat pose="peek" size={180} />
      </div>
      {children}
      <img className="perch-cat" src={art('L-peek-arm')} alt="" />
    </div>
  )
}

function Phone({ children, onMiss }: { children: ReactNode; onMiss?: () => void }) {
  return (
    <Perch>
      <div className="mini" onClick={onMiss}>
        {children}
      </div>
    </Perch>
  )
}

// ---------- for real ----------
const YARN = 'M32 8C54 20 12 36 32 50S38 76 32 88M14 70L32 90L50 70'
/** A strand of yarn that points at the browser's own button, just past the edge of the page. */
function Pointer({ way }: { way: Way }) {
  return (
    <div className={`pointer ${way.edge}`} style={{ left: `min(${way.x * 100}%, 100% - ${u(36)})` }}>
      <svg aria-hidden="true" viewBox="0 0 64 100" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={YARN} stroke="#FFF1D9" strokeWidth={15} />
        <path d={YARN} stroke="#E9695A" strokeWidth={9} />
      </svg>
    </div>
  )
}

/** The same taps as a list. It stays near the top, where the phone's own menus cover it last. */
function Steps({ steps }: { steps: { label: string; icon: Parameters<typeof Sign>[0]['name'] }[] }) {
  return (
    <Perch>
      <ol className="to-do">
        {steps.map((s, i) => (
          <li key={i}>
            <span className="round">
              <Sign name={s.icon} size={21} />
            </span>
            {s.label}
          </li>
        ))}
      </ol>
    </Perch>
  )
}

const BY_HAND: Parameters<typeof Steps>[0]['steps'] = [
  { label: 'Copy the link', icon: 'copy' },
  { label: 'Open Safari', icon: 'compass' },
  { label: 'Paste it at the top', icon: 'paste' },
]

function CopyLink() {
  const [copied, setCopied] = useState<boolean | null>(null)
  const copy = () =>
    void navigator.clipboard
      ?.writeText(`https://${location.host}`)
      .then(() => setCopied(true))
      .catch(() => setCopied(false))
  return (
    <>
      <Btn onClick={copy}>{copied ? 'Copied' : 'Copy the link'}</Btn>
      <P s={15} className="mid cream address-text">
        {copied === false ? 'Hold a finger on this to copy it: ' : ''}
        {location.host}
      </P>
    </>
  )
}

const BG = { day: '#F1A777', eve: '#1A1740' }

/**
 * Puts the website on the home screen, where it opens like any other app. The
 * person first tries the taps on a paper phone, then follows them for real.
 * Where the browser allows it, one tap does it all.
 */
export function MoveIn({ onDone, settled }: { onDone: () => void; settled?: boolean }) {
  const look = useLook()
  const { cards, found, short } = useStore()
  const [route] = useState(homeRoute)
  const [stage, setStage] = useState<'hello' | 'try' | 'learned' | 'real' | 'done'>('hello')
  const [at, setAt] = useState(0)
  const [which, setWhich] = useState(0)
  const [waiting, setWaiting] = useState(false)
  const offered = useOffer()

  const shell = (children: ReactNode, over?: ReactNode) => (
    <Screen bg={BG[look]} look={look} vars={{ '--paper': look === 'eve' ? '#F6E3C5' : '#FFF1D9' }} behind={<Cover name="closing" night="closingn" look={look} />} over={over}>
      <div className={short ? 'move short' : 'move'}>{children}</div>
    </Screen>
  )
  const later = (
    <Quiet onClick={onDone} style={{ color: 'var(--cream)' }}>
      {settled ? 'Back' : 'Not now'}
    </Quiet>
  )

  if (route.kind === 'elsewhere') {
    const { browser, link, way } = route
    return shell(
      <>
        <div className="move-head" style={{ marginTop: way && u(78) }}>
          <H s={33} className="mid">
            Let’s go to {browser} first
          </H>
          <P s={17} className="mid" style={{ marginTop: u(8), fontWeight: 600 }}>
            From there I can move onto your home screen.
          </P>
        </div>
        {link ? (
          <Phone>
            <HomeGrid />
          </Phone>
        ) : (
          <Steps steps={way?.steps ?? BY_HAND} />
        )}
        <div className="push" />
        {link ? (
          <a className="b btn" href={link} onClick={tick}>
            Open in {browser}
          </a>
        ) : (
          !way && <CopyLink />
        )}
        {later}
      </>,
      way && <Pointer way={way} />,
    )
  }

  const { ways, oneTap } = route
  const way = ways[which]
  const step = way.steps[at]
  const begin = () => setStage('try')
  const add = async () => {
    setWaiting(true)
    const answer = await moveIn()
    setWaiting(false)
    if (answer === 'cant') setStage((now) => (now === 'hello' ? 'try' : now))
    else if (answer === 'yes') {
      setStage('done')
      void play('right')
    }
  }
  const next = () => {
    tick()
    if (at + 1 < way.steps.length) {
      void play('tap')
      return setAt(at + 1)
    }
    void play('right')
    softTap()
    setStage('learned')
  }
  const differs = ways.length > 1 && (
    <Quiet onClick={() => (setAt(0), setWhich((which + 1) % ways.length))} style={{ color: 'var(--cream)' }}>
      My buttons look different
    </Quiet>
  )

  if (stage === 'real' && !offered) {
    const top = way.edge === 'top'
    return shell(
      <>
        <H s={33} className="mid" style={{ marginTop: u(top ? 96 : 14) }}>
          Now the real one
        </H>
        <P s={17} className="mid" style={{ marginTop: u(6), fontWeight: 600 }}>
          Follow the yarn, then open me from your home screen.
        </P>
        <Steps steps={way.steps} />
        <div className="push" />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingBottom: top ? 0 : u(92) }}>
          {differs}
          {later}
        </div>
      </>,
      <Pointer way={way} />,
    )
  }

  if (stage === 'try')
    return shell(
      <>
        <div className="move-head">
          <div className="dots" role="img" aria-label={`Step ${at + 1} of ${way.steps.length}`}>
            {way.steps.map((_, i) => (
              <i key={i} className={i <= at ? 'on' : ''} />
            ))}
          </div>
          <div aria-live="polite" className="say">
            <H key={step.say} s={31} className="mid enter">
              {step.say}
            </H>
          </div>
        </div>
        <Phone onMiss={softTap}>
          <Page />
          <Bar way={way} step={step.scene.on === 'bar' ? step : undefined} onTap={next} />
          {step.scene.on !== 'bar' && <Popup key={at} scene={step.scene} way={way} step={step} onTap={next} />}
        </Phone>
        <div className="push" />
        {(at === 0 && differs) || (
          <Quiet onClick={() => setStage('real')} style={{ color: 'var(--cream)' }}>
            Skip the practice
          </Quiet>
        )}
      </>,
    )

  const [title, line, button, act]: [string, string, string, () => void] =
    stage === 'done'
      ? ['I’m on my way', 'Look for me on your home screen, and open me from there.', settled ? 'Done' : 'Stay here for now', onDone]
      : stage === 'learned'
        ? ['That’s all it takes', 'Ready to do it on your own phone?', 'Now for real', () => setStage('real')]
        : ['Keep me on your home screen', (cards.length || found.length) && isApple ? 'I start empty there. What you found here stays here.' : 'I’ll open like a real app, one tap away.', oneTap || offered ? 'Add me' : 'Show me how', oneTap || offered ? () => void add() : begin]
  return shell(
    <>
      <div className="move-head">
        <H s={34} className="mid">
          {title}
        </H>
        <P s={17} className="mid" style={{ marginTop: u(8), fontWeight: 600 }}>
          {line}
        </P>
      </div>
      <Phone>
        <HomeGrid key={stage} />
      </Phone>
      <div className="push" />
      <Btn onClick={waiting ? () => {} : act}>
        {waiting && <Yarn size="24px" spin />}
        {button}
      </Btn>
      {stage === 'done' ? (
        <div style={{ minHeight: 48 }} />
      ) : waiting ? (
        <Quiet onClick={begin} style={{ color: 'var(--cream)' }}>
          Show me the steps instead
        </Quiet>
      ) : (
        later
      )}
    </>,
  )
}
