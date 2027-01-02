import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react'
import { art } from '../lib/art'
import { shelfOf } from '../lib/daily'
import { tick } from '../lib/native'
import { sheetOpen } from '../lib/sheet'
import { press } from '../lib/sound'

// Small parts shared by the cabinet's screens. Their look is in cabinet.css.

/** One of the sixty things, cut from the sheet that holds them all. */
export function Thing({ n, shadow, className = '', style }: { n: number; shadow?: boolean; className?: string; style?: CSSProperties }) {
  return <i className={`thing ${shadow ? 'unlit' : ''} ${className}`} style={{ backgroundPosition: `${(((n - 1) % 10) / 9) * 100}% ${(shelfOf(n) / 5) * 100}%`, ...style }} />
}

export function Go({ onClick, children, disabled, style }: { onClick?: () => void; children: ReactNode; disabled?: boolean; style?: CSSProperties }) {
  return (
    <button
      type="button"
      className="go"
      disabled={disabled}
      style={style}
      onClick={() => {
        tick()
        press(() => onClick?.())
      }}
    >
      {children}
    </button>
  )
}
export function Soft({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="soft" onClick={onClick}>
      {children}
    </button>
  )
}

export const Pose = ({ name, style, className }: { name: string; style?: CSSProperties; className?: string }) => <img className={className} src={art(`cat-${name}`)} alt="" style={style} />

/** Slides up from the bottom. Without `onClose` it has to be answered. */
export function Sheet({ label, onClose, children }: { label: string; onClose?: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    box.current?.focus({ preventScroll: true })
    // The phone's back button closes it, or does nothing while an answer is wanted.
    const letGo = sheetOpen(() => close.current?.())
    return () => {
      letGo()
      before?.focus?.({ preventScroll: true })
    }
  }, [])
  return (
    <>
      <div className="veil" onClick={onClose} />
      <div ref={box} className="slip" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} onKeyDown={(e) => e.key === 'Escape' && onClose?.()}>
        {children}
      </div>
    </>
  )
}
