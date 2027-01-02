import { useEffect, useRef, useState } from 'react'
import { canListen, listen, softTap, tick } from '../lib/native'
import { setWaiting, useStore } from '../lib/store'
import { Field, Icon, Thumb } from '../ui'
import { Go, Pose, Soft } from './Bits'

const MAX_QUESTION = 600

export function useOnline() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const look = () => setOnline(navigator.onLine)
    window.addEventListener('online', look)
    window.addEventListener('offline', look)
    return () => {
      window.removeEventListener('online', look)
      window.removeEventListener('offline', look)
    }
  }, [])
  return online
}

/** Typing a question of your own. `onAsk` is only called with a connection. */
export function Ask({ onAsk, onCarryOn }: { onAsk: (q: string) => void; onCarryOn: () => void }) {
  const { journey, waiting } = useStore()
  const online = useOnline()
  const [text, setText] = useState('')
  const [mic, setMic] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => void canListen().then(setMic), [])

  const ask = () => {
    const question = text.replace(/\s+/g, ' ').trim()
    if (!question) {
      softTap()
      box.current?.animate({ transform: ['none', 'translateX(-7px)', 'translateX(5px)', 'none'] }, { duration: 400, easing: 'ease-out' })
      box.current?.querySelector('textarea')?.focus()
    } else if (online) onAsk(question)
    else {
      setWaiting(question)
      setText('')
    }
  }
  return (
    <section className="page ask" aria-label="Ask">
      <h1>Ask your own question</h1>
      <p>The cat writes you a shorter lesson. It takes about half a minute, and what you learn goes in your drawer.</p>
      {waiting ? (
        <div className="note" role="status">
          <small>{online ? 'Ready to send' : 'You’re offline. Your question is saved, and you can send it when you’re back online.'}</small>
          {waiting}
          {online && <Go onClick={() => onAsk(waiting)}>Ask it now</Go>}
          <Soft onClick={() => setWaiting(null)}>Remove it</Soft>
        </div>
      ) : (
        !online && <div className="note">You’re offline. You can write your question now and send it when you’re back online.</div>
      )}
      {journey && (
        <button type="button" className="note half" onClick={() => (tick(), onCarryOn())}>
          <Thumb pic={journey.picture ?? null} size={50} radius={14} />
          <span>
            <small>Carry on with</small>
            {journey.lesson?.title ?? journey.question}
          </span>
        </button>
      )}
      <div ref={box} className="paper">
        <Field label="Your question" value={text} onChange={setText} onEnter={ask} placeholder="What do you want to know?" rows={3} max={MAX_QUESTION} />
        {mic && (
          <button type="button" aria-label="Say it out loud" onClick={() => (tick(), void listen('What do you want to know?').then((said) => said && setText(said.slice(0, MAX_QUESTION))))}>
            <Icon name="mic" size={24} />
          </button>
        )}
      </div>
      <Go onClick={ask}>{online ? 'Ask the cat' : 'Save it for later'}</Go>
      <Pose name="thinking" />
    </section>
  )
}
