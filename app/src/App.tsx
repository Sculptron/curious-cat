import { App as Phone } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { dayKey, dueCard, giftTime } from './lib/days'
import { fit } from './lib/fit'
import { canMoveIn } from './lib/homeScreen'
import { followKeyboard } from './lib/web'
import { watchSound } from './lib/sound'
import type { Trouble } from './lib/lesson'
import { cancelGift, scheduleGift } from './lib/native'
import { askedHome, finishIntro, getState, keepCard, load, patchJourney, setGift, setJourney, setShort, sleep, touchClock, wake, useStore } from './lib/store'
import type { KeptCard } from './lib/types'
import { Build, LostThread, NoLesson } from './screens/Build'
import { shownPicture } from './lib/art'
import { Cards } from './screens/Cards'
import { GiftScreen, Recall } from './screens/Comeback'
import { Home } from './screens/Home'
import { Launch } from './screens/Launch'
import { Learn } from './screens/Learn'
import { WorldMap } from './screens/Map'
import { MoveIn } from './screens/MoveIn'
import type { Tab } from './screens/Nav'
import { Next } from './screens/Next'
import { CardView, Reveal } from './screens/Reveal'
import { SettingsScreen } from './screens/Settings'
import { Sparks } from './screens/Sparks'
import { closeSheet } from './lib/sheet'

type At =
  | { screen: 'launch' | 'build' | 'learn' | 'sparks' | 'map' | 'gift' | 'settings' }
  | { screen: 'move'; settled: boolean }
  | { screen: 'home'; welcome?: boolean }
  | { screen: 'trouble'; trouble: Trouble }
  | { screen: 'reveal' | 'next' | 'recall'; card: KeptCard }
  | { screen: 'cards'; subject: string | null }
  | { screen: 'card'; card: KeptCard; subject: string | null }

/** What the app opens on: on the website the way to the home screen, the hello once, then at most one surprise, then Home. */
function firstScreen(): At {
  const { introSeen, homeAsked, cards, gift, journey } = getState()
  // Before anything else: an iPhone keeps what was made in the browser apart from the home screen.
  if (!introSeen && !homeAsked && canMoveIn()) return { screen: 'move', settled: false }
  if (!introSeen) return { screen: 'launch' }
  // Halfway through something is no time for a surprise.
  if (!journey) {
    const now = Date.now()
    const due = dueCard(cards, now)
    if (due) return { screen: 'recall', card: due }
    if (gift && gift.day < dayKey(now)) return { screen: 'gift' }
  }
  return { screen: 'home', welcome: true }
}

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
  const { ready, journey, gift } = useStore()
  const [at, setAt] = useState<At | null>(null)

  useEffect(() => {
    void load().then(() => setAt(firstScreen()))
    const clock = setInterval(touchClock, 60_000)
    const turn = () => (document.visibilityState === 'visible' ? wake() : sleep())
    document.addEventListener('visibilitychange', turn)
    return () => {
      clearInterval(clock)
      document.removeEventListener('visibilitychange', turn)
    }
  }, [])

  useEffect(() => (ready ? watchSound() : undefined), [ready])

  const home = useCallback(() => setAt({ screen: 'home' }), [])
  const tab = (t: Tab) => setAt(t === 'ask' ? { screen: 'home' } : t === 'map' ? { screen: 'map' } : { screen: 'cards', subject: null })
  const ask = (question: string) => {
    if (!getState().introSeen) finishIntro()
    setJourney({ question, hunch: '', startedAt: Date.now(), step: 0, picks: {} })
    setAt({ screen: 'build' })
  }
  const carryOn = () => {
    if (!getState().journey) return home()
    if (getState().journey?.lesson) return setAt({ screen: 'learn' })
    patchJourney({ startedAt: Date.now() })
    setAt({ screen: 'build' })
  }

  // The phone's back button does what the screen's own way out does.
  const back = useRef<() => boolean>(() => false)
  back.current = () => {
    if (closeSheet()) return true
    if (!at || at.screen === 'home' || at.screen === 'launch') return false
    if (at.screen === 'reveal') setAt({ screen: 'next', card: at.card })
    else if (at.screen === 'card') setAt({ screen: 'cards', subject: at.subject })
    else if (at.screen === 'cards' && at.subject) setAt({ screen: 'cards', subject: null })
    else home()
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
            settled={at.settled}
            onDone={() => {
              askedHome()
              setAt({ screen: at.settled ? 'settings' : 'launch' })
            }}
          />
        )
      case 'launch':
        return <Launch onAsk={ask} />
      case 'home':
        return <Home welcome={!!at.welcome} onAsk={ask} onCarryOn={carryOn} onSparks={() => setAt({ screen: 'sparks' })} onSettings={() => setAt({ screen: 'settings' })} onTab={tab} />
      case 'build':
        return <Build onReady={() => setAt({ screen: 'learn' })} onTrouble={(trouble) => setAt({ screen: 'trouble', trouble })} onLeave={home} />
      case 'trouble':
        return at.trouble.kind === 'message' ? (
          <NoLesson trouble={at.trouble} onHome={home} onAsk={ask} />
        ) : (
          <LostThread kind={at.trouble.kind} onRetry={carryOn} onCards={() => tab('cards')} onHome={home} />
        )
      case 'learn':
        return (
          <Learn
            onLeave={home}
            onTrouble={(trouble) => {
              // Words like these are not something to keep a card of.
              setJourney(null)
              setAt({ screen: 'trouble', trouble })
            }}
            onDone={() => {
              const again = !!journey?.again
              const card = keepCard()
              if (!card) home()
              else setAt(again ? { screen: 'card', card, subject: null } : { screen: 'reveal', card })
            }}
          />
        )
      case 'reveal':
        return <Reveal card={at.card} onDone={() => setAt({ screen: 'next', card: at.card })} />
      case 'next':
        return (
          <Next
            card={at.card}
            onAsk={ask}
            onDone={() => {
              const now = Date.now()
              // The one place that asks to send a notification, right after the cat offers.
              if (gift) void scheduleGift(gift.question, giftTime(now), true)
              setAt({ screen: 'map' })
            }}
          />
        )
      case 'map':
        return <WorldMap onTab={tab} onSubject={(subject) => setAt({ screen: 'cards', subject })} />
      case 'cards':
        return <Cards subject={at.subject} onSubject={(subject) => setAt({ screen: 'cards', subject })} onTab={tab} onOpen={(card) => setAt({ screen: 'card', card, subject: at.subject })} />
      case 'card':
        return (
          <CardView
            card={at.card}
            onClose={() => setAt({ screen: 'cards', subject: at.subject })}
            onRead={(card) => {
              const { id, question, lesson, extras } = card
              const picture = shownPicture(card)
              setJourney({ question, hunch: '', startedAt: Date.now(), lesson, picture, extras, step: 0, picks: {}, again: id })
              setAt({ screen: 'learn' })
            }}
          />
        )
      case 'gift':
        return gift ? (
          <GiftScreen
            question={gift.question}
            onOpen={() => {
              setGift(null)
              cancelGift()
              ask(gift.question)
            }}
            onLater={() => {
              // It comes back tomorrow, not on the next launch.
              setGift({ ...gift, day: dayKey(Date.now()) })
              home()
            }}
          />
        ) : null
      case 'recall':
        return <Recall card={at.card} onCards={() => tab('cards')} onHome={home} />
      case 'settings':
        return <SettingsScreen onDone={home} onMoveIn={() => setAt({ screen: 'move', settled: true })} />
      case 'sparks':
        return <Sparks onAsk={ask} onClose={home} />
    }
  }
  return (
    <div className="frame" ref={frame}>
      {show()}
    </div>
  )
}
