import { useEffect, useRef } from 'react'
import { art } from '../lib/art'
import { tick } from '../lib/native'
import { sheetOpen } from '../lib/sheet'
import type { Extra } from '../lib/types'
import { Btn, Close, H, Icon, LiveCat, P, t, u } from '../ui'

const KINDS = {
  story: { icon: 'book', label: 'True story' },
  closer: { icon: 'lens', label: 'Look closer' },
} as const

export function ExtraButton({ extra, onClick }: { extra: Extra; onClick: () => void }) {
  const { icon, label } = KINDS[extra.kind]
  return (
    <button
      type="button"
      className="b more"
      aria-haspopup="dialog"
      onClick={() => {
        tick()
        onClick()
      }}
    >
      <span className="more-icon">
        <Icon name={icon} size={23} />
      </span>
      <span className="more-words">
        <small>{label}</small>
        {extra.title}
      </span>
      <Icon name="up" size={20} />
    </button>
  )
}

/** A sheet of paper that slides up over the card, with the cat looking over its edge. */
export function ExtraSheet({ extra, serious, open, onClose }: { extra: Extra; serious: boolean; open: boolean; onClose: () => void }) {
  const { icon, label } = KINDS[extra.kind]
  const sheet = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    if (!open) return
    const before = document.activeElement as HTMLElement | null
    sheet.current?.focus({ preventScroll: true })
    const undo = sheetOpen(() => close.current())
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close.current()
    document.addEventListener('keydown', key)
    return () => {
      undo()
      document.removeEventListener('keydown', key)
      // Once the card underneath can be reached again.
      requestAnimationFrame(() => before?.isConnected && before.focus({ preventScroll: true }))
    }
  }, [open])
  return (
    <div className={`layer ${open ? 'on' : ''}`} inert={!open}>
      <div className="dim" onClick={onClose} />
      <div className={`sheet ${serious ? 'calm' : ''}`} ref={sheet} role="dialog" aria-modal="true" aria-label={extra.title} tabIndex={-1}>
        {!serious && (
          <div className="peeker">
            <LiveCat pose="peek" size={182} />
          </div>
        )}
        <div className="paper" />
        {!serious && <img className="paws" src={art('L-peek-arm')} alt="" />}
        <div className="sheet-words">
          <div className="more-kind">
            <Icon name={icon} size={19} />
            {label}
          </div>
          <H s={30} as="h2" style={{ marginTop: u(8) }}>
            {extra.title}
          </H>
          <svg aria-hidden="true" width="120" height="20" viewBox="0 0 120 20" fill="none" stroke="#E9695A" strokeWidth={4.5} strokeLinecap="round" style={{ display: 'block', margin: `${u(12)} 0 ${u(12)}`, overflow: 'visible' }}>
            <path d="M4 10Q17 1 30 10T56 10T82 10T108 10" />
          </svg>
          {extra.lines.map((line, i) => (
            <P key={i} s={18} style={{ marginTop: i ? t(12) : 0 }}>
              {line}
            </P>
          ))}
        </div>
        <Btn onClick={onClose} style={{ marginTop: u(26) }}>
          Back to the lesson
        </Btn>
        <div className="sheet-close">
          <Close onClick={onClose} label="Close" />
        </div>
      </div>
    </div>
  )
}
