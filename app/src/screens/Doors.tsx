import { useEffect, useState } from 'react'
import { cab } from '../lib/stories'
import { Pose } from './Bits'

/** The cabinet's doors swing open onto the app. Slower the first time, and a tap skips the wait. */
export function Doors({ first, onOpen }: { first: boolean; onOpen: () => void }) {
  const [step, setStep] = useState<'shut' | 'peek' | 'open'>('shut')
  useEffect(() => {
    let here = true
    const door = new Image()
    door.src = cab('door')
    // On a slow connection the doors wait for their own picture, but not for long.
    void Promise.race([door.decode().catch(() => {}), new Promise((go) => setTimeout(go, 3000))]).then(() => here && setStep('peek'))
    return () => {
      here = false
    }
  }, [])
  useEffect(() => {
    if (step === 'shut') return
    const timer = step === 'peek' ? setTimeout(() => setStep('open'), first ? 2200 : 700) : setTimeout(onOpen, 1250)
    return () => clearTimeout(timer)
  }, [step, first, onOpen])
  return (
    <div className={`doors ${step}`} onClick={() => setStep('open')}>
      <i className="door" style={{ backgroundImage: `url(${cab('door')})` }} />
      <i className="door right" style={{ backgroundImage: `url(${cab('door')})` }} />
      <div className="plate">
        Curious Cat
        <small>True stories you’ll want to tell someone</small>
      </div>
      <Pose name="peek" className="greeter" />
    </div>
  )
}
