import { App as Phone } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { shownPicture } from './lib/art'
import { fit } from './lib/fit'
import { canMoveIn } from './lib/homeScreen'
import type { Trouble } from './lib/lesson'
import { closeSheet } from './lib/sheet'
import { watchSound } from './lib/sound'
import { askedHome, getState, keepCard, load, patchJourney, setJourney, setShort, touchClock, useStore } from './lib/store'
import type { KeptCard } from './lib/types'
import { followKeyboard, isApple } from './lib/web'
import { Build, LostThread, NoLesson } from './screens/Build'
import { Recall } from './screens/Comeback'
import { Learn } from './screens/Learn'
import { Main, type Tab } from './screens/Main'
import { MoveIn } from './screens/MoveIn'
import { Next } from './screens/Next'
import { CardView, Reveal } from './screens/Reveal'

type At =
  | { screen: 'main'; tab: Tab; drawer?: boolean }
  | { screen: 'move' | 'build' | 'learn' }
  | { screen: 'trouble'; trouble: Trouble }
  | { screen: 'reveal' | 'next' | 'recall' | 'card'; card: KeptCard }

const TODAY: At = { screen: 'main', tab: 'today' }
const ASK: At = { screen: 'main', tab: 'ask' }
const DRAWER: At = { screen: 'main', tab: 'cabinet', drawer: true }

/**
 * An iPhone keeps what was found in the browser apart from the home screen app,
 * so only there the way to the home screen comes before the first story.
 */
const firstScreen = (): At => (isApple && canMoveIn() && !getState().homeAsked && !getState().found.length ? { screen: 'move' } : TODAY)

/** Sizes one drawing-board pixel for this screen. See the top of app.css. */
function useBoard(frame: React.RefObject<HTMLDivElement | null>) {
  const settled = useRef({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const el = frame.current
    if (!el) return
    let later = 0
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = el
      if (!width || !height) return
      const field = document.activeElement?.tagName === 'TEXTAREA' ? document.activeElement : null
      const last = settled.current
      window.clearTimeout(later)
      // The keyboard makes the frame shorter. Pictures should not shrink with it.
      const short = last.width === width && height < last.height * 0.8
      if (!short) settled.current = { width, height }
      // Shorter with nothing to type in is a split screen, once the keyboard has had time to go.
      else if (!field)
        later = window.setTimeout(() => {
          settled.current = { width: 0, height: 0 }
          measure()
        }, 700)
      const h = settled.current.height
      el.classList.toggle('typing', short)
      if (short && field) requestAnimationFrame(() => field.scrollIntoView({ block: 'center' }))
      const { unit, type, column, cover, short: low } = fit(width, h)
      setShort(low)
      const set = (name: string, px: number) => el.style.setProperty(name, `${px}px`)
      set('--u', unit)
      set('--t', type)
      set('--col', column)
      set('--side', (width - column) / 2)
      set('--cw', cover * 390)
      el.classList.toggle('wide', width > cover * 390 + 1)
      set('--ch', cover * 844)
      set('--cx', (width - cover * 390) / 2)
      set('--cy', (h - cover * 844) / 2)
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    const letGo = followKeyboard(el)
    return () => {
      letGo()
      watch.disconnect()
      window.clearTimeout(later)
    }
  }, [frame])
}

export default function App() {
  const frame = useRef<HTMLDivElement>(null)
  useBoard(frame)
  const { ready, journey } = useStore()
  const [at, setAt] = useState<At | null>(null)
  // The doors open once each time the app starts.
  const [doors, setDoors] = useState(true)
  const doorsOpen = useCallback(() => setDoors(false), [])

  useEffect(() => {
    void load().then(() => setAt(firstScreen()))
    const clock = setInterval(touchClock, 60_000)
    const turn = () => document.visibilityState === 'visible' && touchClock()
    document.addEventListener('visibilitychange', turn)
    return () => {
      clearInterval(clock)
      document.removeEventListener('visibilitychange', turn)
    }
  }, [])

  useEffect(() => (ready ? watchSound() : undefined), [ready])

  const toAsk = () => setAt(ASK)
  const ask = (question: string) => {
    setJourney({ question, hunch: '', startedAt: Date.now(), step: 0, picks: {} })
    setAt({ screen: 'build' })
  }
  const carryOn = () => {
    if (!getState().journey) return toAsk()
    if (getState().journey?.lesson) return setAt({ screen: 'learn' })
    patchJourney({ startedAt: Date.now() })
    setAt({ screen: 'build' })
  }

  // The phone's back button does what the screen's own way out does.
  const back = useRef<() => boolean>(() => false)
  back.current = () => {
    if (closeSheet()) return true
    if (!at) return false
    if (at.screen === 'main') {
      if (at.tab === 'today') return false
      setAt(TODAY)
    } else if (at.screen === 'reveal') setAt({ screen: 'next', card: at.card })
    else if (at.screen === 'card' || at.screen === 'next') setAt(DRAWER)
    else if (at.screen === 'recall' || at.screen === 'move') setAt(TODAY)
    else toAsk()
    return true
  }
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const handle = Phone.addListener('backButton', () => {
      if (!back.current()) void Phone.exitApp()
    })
    return () => void handle.then((h) => h.remove())
  }, [])

  const show = () => {
    if (!ready || !at) return null
    switch (at.screen) {
      case 'move':
        return (
          <MoveIn
            settled={getState().found.length > 0}
            onDone={() => {
              askedHome()
              setAt(TODAY)
            }}
          />
        )
      case 'main':
        return (
          <Main
            tab={at.tab}
            drawer={at.drawer}
            doors={doors}
            onDoorsOpen={doorsOpen}
            onTab={(tab) => setAt({ screen: 'main', tab })}
            onAsk={ask}
            onCarryOn={carryOn}
            onCard={(card) => setAt({ screen: 'card', card })}
            onRecallCard={(card) => setAt({ screen: 'recall', card })}
            onMoveIn={() => setAt({ screen: 'move' })}
          />
        )
      case 'build':
        return <Build onReady={() => setAt({ screen: 'learn' })} onTrouble={(trouble) => setAt({ screen: 'trouble', trouble })} onLeave={toAsk} />
      case 'trouble':
        return at.trouble.kind === 'message' ? <NoLesson trouble={at.trouble} onHome={toAsk} onAsk={ask} /> : <LostThread kind={at.trouble.kind} onRetry={carryOn} onStories={() => setAt(TODAY)} onHome={toAsk} />
      case 'learn':
        return (
          <Learn
            onLeave={toAsk}
            onTrouble={(trouble) => {
              // Words like these are not something to keep a card of.
              setJourney(null)
              setAt({ screen: 'trouble', trouble })
            }}
            onDone={() => {
              const again = !!journey?.again
              const card = keepCard()
              if (!card) toAsk()
              else setAt({ screen: again ? 'card' : 'reveal', card })
            }}
          />
        )
      case 'reveal':
        return <Reveal card={at.card} onDone={() => setAt({ screen: 'next', card: at.card })} />
      case 'next':
        return <Next card={at.card} onAsk={ask} onDone={() => setAt(DRAWER)} />
      case 'card':
        return (
          <CardView
            card={at.card}
            onClose={() => setAt(DRAWER)}
            onRead={(card) => {
              const { id, question, lesson, extras } = card
              const picture = shownPicture(card)
              setJourney({ question, hunch: '', startedAt: Date.now(), lesson, picture, extras, step: 0, picks: {}, again: id })
              setAt({ screen: 'learn' })
            }}
          />
        )
      case 'recall':
        return <Recall card={at.card} onCards={() => setAt(DRAWER)} onHome={() => setAt(TODAY)} />
    }
  }
  return (
    <div className="frame" ref={frame}>
      {show()}
    </div>
  )
}
