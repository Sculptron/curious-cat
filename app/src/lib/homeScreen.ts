import { useSyncExternalStore } from 'react'
import { findRoute } from './homeSteps'
import { fromHomeScreen, isApple, onWeb } from './web'

const onAndroid = /Android/.test(navigator.userAgent)

/** Phones and tablets only, and not once it already runs from the home screen. */
export const canMoveIn = () => onWeb && (isApple || onAndroid) && !fromHomeScreen()

export const homeRoute = () => findRoute(navigator.userAgent, isApple, location)

// ---------- one tap, where the browser offers it ----------
interface InstallOffer extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>
}
let offer: InstallOffer | null = null
const listeners = new Set<() => void>()
const tell = (next: InstallOffer | null) => {
  offer = next
  for (const fn of listeners) fn()
}
if (onWeb && onAndroid) {
  addEventListener('beforeinstallprompt', (e) => {
    // Our own button asks, instead of a strip along the bottom.
    e.preventDefault()
    tell(e as InstallOffer)
  })
}

const listen = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
/** True while one tap is enough. */
export const useOffer = () => useSyncExternalStore(listen, () => !!offer)

/** Chrome makes its offer a moment after the page is up. */
function awaitOffer(patience: number): Promise<InstallOffer | null> {
  if (offer) return Promise.resolve(offer)
  return new Promise((done) => {
    const settle = () => {
      stop()
      clearTimeout(timer)
      done(offer)
    }
    const stop = listen(settle)
    const timer = setTimeout(settle, patience)
  })
}

/** Asks the phone to add the app. 'cant' means the steps have to be shown instead. */
export async function moveIn(): Promise<'yes' | 'no' | 'cant'> {
  const ready = await awaitOffer(1500)
  if (ready) {
    // An offer can only be used once. Chrome makes a new one after a no.
    tell(null)
    try {
      return (await ready.prompt()).outcome === 'accepted' ? 'yes' : 'no'
    } catch {
      return 'cant'
    }
  }
  // The newer way, in Chrome from version 158.
  const install = (navigator as { install?: () => Promise<unknown> }).install
  if (!install) return 'cant'
  try {
    await install.call(navigator)
    return 'yes'
  } catch (e) {
    return (e as Error).name === 'AbortError' ? 'no' : 'cant'
  }
}
