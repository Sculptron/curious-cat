import { type CSSProperties, useEffect, useState } from 'react'
import { art, gathered, preload } from '../lib/art'
import { useLook } from '../lib/store'
import { Cover, H, LookSwitch, P, Quiet, Screen, Sides, Yarn, u } from '../ui'
import { AskBox, HOME_BG, HOME_VARS, Suggestions } from './Home'

const QUESTION_MARK = 'M195 500C195 440 262 420 272 352C282 280 236 238 190 240C146 242 116 272 112 316'
/** Seconds into the intro when the question box arrives. */
const BOX_AT = 9.1
/** The film has no picture to spare, so it waits a moment for them on a slow connection. */
const FILM_PICTURES = ['intro', 'home', 'yarn', 'cat-pounce', 'L-waving-rest', 'L-waving-head', 'L-waving-arm', 'cat-hat']
const PATIENCE_MS = 6000

function Film({ onSkip }: { onSkip: () => void }) {
  const fill: CSSProperties = { position: 'absolute', inset: 0 }
  const stroke = { pathLength: 100, d: QUESTION_MARK, strokeDasharray: '100 120', style: { animation: 'draw 1s 1.15s ease-in-out backwards' } }
  const say = (line: string, delay: number, cat: React.ReactNode) => (
    <div style={{ ...fill, opacity: 0, animation: `inout 2.7s ${delay}s ease-in-out both`, textAlign: 'center' }}>
      <div style={{ position: 'absolute', left: '6%', right: '6%', top: '14%' }}>
        <H s={40}>{line}</H>
      </div>
      {cat}
    </div>
  )
  const layer = (part: string, style?: CSSProperties) => <img className="fill" src={art(`L-waving-${part}`)} alt="" style={style} />
  return (
    <>
      <div className="cover middle">
        <img className="fill" src={art('intro')} alt="" />
        <Sides name="homen" />
        <div className="fill" style={{ animation: 'fade 1.3s 3s ease-in-out backwards' }}>
          <img className="fill" src={art('home')} alt="" />
          <Sides name="home" />
        </div>
        <div style={{ ...fill, transformOrigin: '50% 61.6%', animation: 'qout .5s 3.05s ease-in forwards' }}>
          <svg aria-hidden="true" viewBox="0 0 390 844" fill="none" strokeLinecap="round" style={{ ...fill, width: '100%', height: '100%' }}>
            <path {...stroke} stroke="#A93A44" strokeWidth={20} transform="translate(2 5)" />
            <path {...stroke} stroke="#E9695A" strokeWidth={19} />
            <path {...stroke} stroke="#F79A84" strokeWidth={4} transform="translate(-4 -3)" />
          </svg>
        </div>
        <div style={{ ...fill, animation: 'ballhit .55s 3.05s ease-out both, fade .1s 3.5s linear reverse forwards' }}>
          <img src={art('yarn')} alt="" style={{ position: 'absolute', left: '43.3%', top: '62.8%', width: '13.4%', animation: 'ballin 1.15s cubic-bezier(.2,.7,.4,1) backwards' }} />
        </div>
        <img src={art('cat-pounce')} alt="" style={{ position: 'absolute', left: '103%', top: '51%', width: '77%', opacity: 0, animation: 'leap 1s 2.45s cubic-bezier(.4,.1,.6,1) backwards' }} />
        {say(
          'Hi. I’m the Curious Cat.',
          3.7,
          <div style={{ position: 'absolute', left: '9%', top: '29.6%', width: '82%', aspectRatio: '1' }}>
            {layer('rest')}
            {layer('head')}
            {layer('arm', { transformOrigin: '60% 58%', animation: 'wave .5s 4.1s 4 ease-in-out' })}
          </div>,
        )}
        {say('You wonder. I go find out.', 6.4, <img src={art('cat-hat')} alt="" style={{ position: 'absolute', left: '7.7%', top: '28.2%', width: '84.6%' }} />)}
      </div>
      <Quiet onClick={onSkip} style={{ position: 'absolute', right: 12, top: 'var(--top)', width: 76, minHeight: 44, height: 44, borderRadius: 22, background: 'rgba(58,27,51,.62)', color: 'var(--cream)' }}>
        Skip
      </Quiet>
    </>
  )
}

/** The nine-second hello on the very first launch, ending on the first question. */
export function Launch({ onAsk }: { onAsk: (q: string) => void }) {
  const look = useLook()
  const [film, setFilm] = useState(true)
  const [skipped, setSkipped] = useState(false)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    void gathered(FILM_PICTURES, PATIENCE_MS).then(() => {
      setReady(true)
      preload(['homen', 'L-peek-tail', 'L-peek-head', 'L-peek-blink', 'L-peek-arm'])
    })
  }, [])
  useEffect(() => {
    if (!film || !ready) return
    const timer = setTimeout(() => setFilm(false), BOX_AT * 1000)
    return () => clearTimeout(timer)
  }, [film, ready])

  if (film)
    return (
      <Screen bg="#1A1740" look="day" darkTop over={ready ? <Film onSkip={() => (setSkipped(true), setFilm(false))} /> : <div className="hold" />}>
        {null}
      </Screen>
    )
  const go = (animation: string): CSSProperties | undefined => (skipped ? undefined : { animation: `${animation} cubic-bezier(.3,1.3,.5,1) backwards` })
  return (
    <Screen
      bg={HOME_BG[look]}
      look={look}
      vars={HOME_VARS[look]}
      behind={<Cover name="home" night="homen" look={look} dusk={!skipped} />}
    >
      <LookSwitch look={look} style={{ alignSelf: 'flex-end', marginRight: u(-4), ...go('fade .55s .9s') }} />
      <div className="mid" style={{ marginTop: u(12), ...go('rise .55s 0s') }}>
        <H s={33}>What have you been wondering about?</H>
      </div>
      <AskBox onAsk={onAsk} motion={{ cat: go('popup .55s .35s'), box: go('slideup .55s 0s'), paws: go('fade .2s .75s') }} />
      <div className="push" />
      <div className="rows" style={{ display: 'flex', flexDirection: 'column', gap: u(9), margin: `0 ${u(-4)}`, ...go('rise .55s .6s') }}>
        <P s={16} className="mid cream" style={{ fontWeight: 650, marginBottom: u(4) }}>
          Or start with one of these
        </P>
        <Suggestions max={window.innerHeight < 700 ? 1 : 2} onAsk={onAsk} />
      </div>
      <P s={14} className="mid cream" style={{ fontWeight: 600, marginTop: u(14) }}>
        No account needed. Your cards are saved on this phone.
      </P>
      <Quiet onClick={() => (setSkipped(false), setFilm(true))} style={{ color: 'var(--cream)' }}>
        <Yarn size="22px" />
        Watch it again
      </Quiet>
    </Screen>
  )
}
