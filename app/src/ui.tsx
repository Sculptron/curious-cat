import { type CSSProperties, type ReactNode, useEffect, useId, useRef } from 'react'
import { SUBJECTS, art, backdrop, place, subjectKey } from './lib/art'
import { setBars, tick } from './lib/native'
import { press } from './lib/sound'
import { flipLook } from './lib/store'
import type { Look } from './lib/look'
import type { Edge, Picture } from './lib/types'

/** Drawing-board pixels, scaled to this phone. */
export const u = (n: number) => `calc(${n} * var(--u))`
export const t = (n: number) => `calc(${n} * var(--t))`

// ---------- screens ----------
export function Screen(props: {
  bg: string
  look?: Look
  /** Set when the status bar's icons should not follow the look. */
  darkTop?: boolean
  vars?: Record<string, string>
  behind?: ReactNode
  over?: ReactNode
  /** Something is open on top, so nothing underneath can be reached. */
  covered?: boolean
  nav?: boolean
  children: ReactNode
  style?: CSSProperties
}) {
  const { bg, look = 'eve', darkTop = look === 'eve', vars, behind, over, covered, nav, children, style } = props
  const screen = useRef<HTMLElement>(null)
  useEffect(() => {
    const seen = (picture: string) => screen.current?.querySelector<HTMLImageElement>(picture)
    setBars(darkTop, bg, (look === 'eve' && seen('.cover > .night > img.fill')) || seen('.cover > img.fill'))
  }, [darkTop, bg, look])
  return (
    <main ref={screen} className={`screen ${look}`} style={{ '--bg': bg, ...vars } as CSSProperties}>
      {behind}
      <div className={nav ? 'body has-nav' : 'body'} style={style} inert={covered}>
        {children}
      </div>
      {over}
    </main>
  )
}

/** Pictures whose sun shines past one edge, and on which side. */
const SHINES: Record<string, number> = { home: 1, studio: 1, meadow: -1, meadown: -1 }

/**
 * What lies beyond a full-screen picture when the screen is wider than it: the
 * same land, mirrored over and over so the hills meet. Hidden on phones.
 */
export function Sides({ name, style }: { name: string; style?: CSSProperties }) {
  if (name === 'reveal') return <img className="sides burst" src={art('x-reveal')} alt="" loading="lazy" />
  // The glow belongs only right beside the sun, or it would shine again further out.
  const plain = name.endsWith('-p')
  const side = plain ? 1 : SHINES[name]
  const far = plain ? name.slice(0, -2) : side ? `${name}-0` : name
  return (
    <div className="sides" style={style}>
      {name.startsWith('mapnew') && <img className="rim" src={art(`x-${name}`)} alt="" loading="lazy" />}
      {[-3, -2, -1, 1, 2, 3].map((i) => (
        <img key={i} src={art(`x-${i === side ? name : far}`)} alt="" loading="lazy" style={{ left: `${i * 100}%`, transform: i % 2 ? 'scaleX(-1)' : undefined }} />
      ))}
    </div>
  )
}

export function Cover({ name, look, night, dusk }: { name: string; look?: Look; night?: string; dusk?: boolean }) {
  const nightly: CSSProperties = { opacity: look === 'eve' ? 1 : 0, animation: dusk ? 'fade .9s ease-in-out' : undefined }
  return (
    <div className="cover">
      {name === 'reveal' && <Sides name={name} />}
      <img className="fill" src={art(name)} alt="" />
      {name !== 'reveal' && <Sides name={name} />}
      {night && (
        <div className="fill night" style={nightly}>
          <img className="fill" src={art(night)} alt="" />
          <Sides name={night} />
        </div>
      )}
    </div>
  )
}

// ---------- words ----------
export function H({ s, children, as: Tag = 'h1', style, className = '' }: { s: number; children: ReactNode; as?: 'h1' | 'h2'; style?: CSSProperties; className?: string }) {
  return (
    <Tag className={`h ${className}`} style={{ fontSize: t(s), ...style }}>
      {children}
    </Tag>
  )
}
export function P({ s = 19, children, style, className = '' }: { s?: number; children: ReactNode; style?: CSSProperties; className?: string }) {
  return (
    <p className={`p ${className}`} style={{ fontSize: t(s), ...style }}>
      {children}
    </p>
  )
}

// ---------- icons ----------
const ICONS = {
  sun: 'M7.8 12a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  moon: 'M20 14.2A8.3 8.3 0 1 1 9.8 4a6.6 6.6 0 0 0 10.2 10.2z',
  x: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  up: 'M6 14l6-6 6 6',
  right: 'M9 5l7 7-7 7',
  book: 'M12 6.500C10 4.800 7 4.300 3.500 4.500v13.500c3.500-.2 6.500.3 8.500 2 2-1.700 5-2.200 8.500-2V4.500C17 4.300 14 4.800 12 6.500zM12 6.500V20',
  lens: 'M4 10.500a6.500 6.500 0 1 0 13 0a6.500 6.500 0 1 0 -13 0M15.500 15.500L21 21',
  back: 'M15 5l-7 7 7 7',
  mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  share: 'M12 15V3M8 7l4-4 4 4M5 13v7h14v-7',
  tune: 'M4 7h9M18.7 7H20M4 17h1.300M10.7 17H20M13.3 7a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0M5.3 17a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0',
  sound: 'M4 10v4h3.500L12 18V6L7.5 10zM15.5 9.500a4 4 0 0 1 0 5M18 7a7.5 7.5 0 0 1 0 10',
  buzz: 'M10 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM4.5 9v6M19.5 9v6',
  replay: 'M4 12a8 8 0 1 0 8-8H7M10 1L7 4l3 3',
  home: 'M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 7.5v6.500M9.200 11.300L12 14l2.800-2.700',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  ask: 'M8.5 9a3.5 3.5 0 1 1 7 0c0 2.5-3.5 3-3.5 5.5M12 19h.01',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
  cards: 'M6 7h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM8 4h9a3 3 0 0 1 3 3v10',
}
export function Icon({ name, size = 22 }: { name: keyof typeof ICONS; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
      <path d={ICONS[name]} />
    </svg>
  )
}

// ---------- buttons ----------
/** The main button of a screen. `hush` keeps it silent where a sound would be out of place. */
export function Btn({ onClick, children, style, hush }: { onClick: () => void; children: ReactNode; style?: CSSProperties; hush?: boolean }) {
  return (
    <button
      type="button"
      className="b btn"
      style={style}
      onClick={() => {
        tick()
        press(onClick, hush)
      }}
    >
      {children}
    </button>
  )
}
export function Quiet({ onClick, children, style, outline }: { onClick: () => void; children: ReactNode; style?: CSSProperties; outline?: boolean }) {
  return (
    <button type="button" className={outline ? 'quiet outline' : 'quiet'} style={style} onClick={onClick}>
      {children}
    </button>
  )
}
export function Opt({ children, mark = '', onClick }: { children: ReactNode; mark?: '' | 'right' | 'miss' | 'off'; onClick?: () => void }) {
  return (
    <button type="button" className={`b opt ${mark}`} onClick={onClick} disabled={!onClick}>
      <span>{children}</span>
      {mark === 'right' && <Icon name="check" />}
      {mark === 'miss' && <Icon name="x" />}
    </button>
  )
}
export function Close({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" className="icon" aria-label={label} onClick={onClick}>
      <Icon name="x" size={24} />
    </button>
  )
}

// ---------- day and evening ----------
export function LookSwitch({ look, small, style }: { look: Look; small?: boolean; style?: CSSProperties }) {
  const label = look === 'eve' ? 'Evening look is on. Switch to day' : 'Day look is on. Switch to evening'
  const flip = () => {
    tick()
    flipLook()
  }
  if (small)
    return (
      <button type="button" className="dot" aria-label={label} onClick={flip} style={style}>
        <Icon name={look === 'eve' ? 'sun' : 'moon'} size={21} />
      </button>
    )
  return (
    <button type="button" className="switch" aria-label={label} onClick={flip} style={style}>
      <i />
      <span>
        <Icon name="sun" size={20} />
      </span>
      <span>
        <Icon name="moon" size={20} />
      </span>
    </button>
  )
}

// ---------- yarn ----------
export function Yarn({ size, spin, style }: { size: string; spin?: boolean; style?: CSSProperties }) {
  return <img className={spin ? 'spin' : undefined} src={art('yarn')} alt="" style={{ width: size, height: size, ...style }} />
}

/** Progress is the ball of yarn unwinding along the top. */
export function Thread({ at, of }: { at: number; of: number }) {
  const W = 240
  const end = 8 + ((W - 16) * at) / of
  const wave = (from: number, to: number) =>
    'M' +
    Array.from({ length: 51 }, (_, i) => {
      const x = from + ((to - from) * i) / 50
      return `${x.toFixed(1)} ${(13 + 4 * Math.sin((x / W) * Math.PI * 7)).toFixed(1)}`
    }).join('L')
  return (
    <div className="thread" role="img" aria-label={`Card ${at} of ${of}`}>
      <svg aria-hidden="true" viewBox={`0 0 ${W} 26`} preserveAspectRatio="none" fill="none" strokeWidth={5} strokeLinecap="round">
        <path d={wave(end, W - 6)} style={{ stroke: 'var(--rest)' }} vectorEffect="non-scaling-stroke" />
        <path d={wave(4, end)} stroke="#E9695A" vectorEffect="non-scaling-stroke" />
      </svg>
      <img src={art('yarn')} alt="" style={{ left: `${(end / W) * 100}%` }} />
    </div>
  )
}

export function TopBar({ at, of, onClose, look }: { at: number; of: number; onClose: () => void; look?: Look }) {
  return (
    <div className="bar">
      <Close onClick={onClose} label="Leave this lesson" />
      <Thread at={at} of={of} />
      {look && <LookSwitch look={look} small />}
    </div>
  )
}

// ---------- the cat ----------
export function Cat({ pose, size, style }: { pose: string; size: number; style?: CSSProperties }) {
  return (
    <div className="cat" role="img" aria-label="Curious Cat" style={{ width: u(size), height: u(size), ...style }}>
      <img src={art(`cat-${pose}`)} alt="" />
    </div>
  )
}
const LAYERS = {
  peek: ['tail', 'head', 'blink'],
  thinking: ['rest', 'tail', 'head', 'blink', 'arm'],
  calm: ['rest', 'head', 'blink'],
}
/** A cat that is alive: tail sways, head bobs, eyes blink. The calm one only blinks. */
export function LiveCat({ pose, size, style }: { pose: keyof typeof LAYERS; size: number; style?: CSSProperties }) {
  return (
    <div className={`cat ${pose}`} role="img" aria-label="Curious Cat" style={{ width: u(size), height: u(size), ...style }}>
      {LAYERS[pose].map((part) => (
        <img key={part} className={part} src={art(`L-${pose}-${part}`)} alt="" />
      ))}
    </div>
  )
}

// ---------- subject pictures ----------
function Standing({ pic, frame }: { pic: Picture; frame: 'scene' | 'portrait' }) {
  if (!pic.object) return null
  const [w, h] = frame === 'scene' ? [390, 844] : [300, 380]
  const { x, y, size, shadow, floating } = place(pic, frame)
  const pct = (n: number, of: number) => `${(n / of) * 100}%`
  const ground = frame === 'scene' ? 622 : 334
  const sw = (floating ? 150 : 230) * size
  return (
    <>
      {shadow && <span className="shadow" style={{ left: pct(x - sw / 2, w), width: pct(sw, w), top: pct(ground - 9 * size, h), height: pct(22 * size, h) }} />}
      <img
        className={frame === 'scene' && floating ? 'stand floaty' : 'stand'}
        src={art(`o-${pic.object}`)}
        alt=""
        style={{ left: pct(x - 280 * size, w), top: pct(y - 550 * size, h), width: pct(560 * size, w), height: pct(600 * size, h) }}
      />
    </>
  )
}

/** The opening scene of a subject, with the object standing in it when there is one. */
export function Scene({ pic, raised }: { pic: Picture; raised?: 'high' | 'low' }) {
  const k = backdrop(pic)
  return (
    <div className={`cover middle ${raised ?? ''}`}>
      <img className="fill" src={art(`s-${k}-${pic.object ? 'ob' : 'plain'}`)} alt="" />
      <Sides name={`s-${k}${pic.object || k === 'sea' ? '' : '-p'}`} />
      <Standing pic={pic} frame="scene" />
      <img className="fill" src={art(`s-${k}-front`)} alt="" />
    </div>
  )
}

/** A small square picture, for lists of questions. */
export function Thumb({ pic, size, radius }: { pic: Picture | null; size: number; radius: number }) {
  const k = subjectKey(pic?.subject ?? 'any')
  return (
    <span style={{ position: 'relative', width: t(size), height: t(size), flex: 'none', borderRadius: radius, overflow: 'hidden', background: SUBJECTS[k].back }}>
      <img className="fill" src={art(`t-${k}`)} alt="" />
      {pic?.object && <img src={art(`o-${pic.object}`)} alt="" style={{ position: 'absolute', left: '-14%', top: '-31%', width: '128%', height: '137%' }} />}
    </span>
  )
}

// ---------- the card you keep ----------
export function KeptCardView({ pic, title, line, edge = 'copper', width }: { pic: Picture; title: string; line?: string; edge?: Edge; width: string }) {
  const k = backdrop(pic)
  // Long titles step down so they never push the line off the card.
  const size = line ? (title.length > 20 ? 0.077 : 0.087) : 0.095
  return (
    <div className={`kept ${edge}`} style={{ '--w': width } as CSSProperties}>
      <div className="kept-in">
        <div className="portrait">
          <img className="fill" src={art(`p-${k}-${pic.object ? 'ob' : 'plain'}`)} alt="" loading="lazy" />
          <Standing pic={pic} frame="portrait" />
          {pic.object && <img className="fill" src={art(`p-${k}-front`)} alt="" loading="lazy" />}
        </div>
        <div className="kept-foot">
          <svg aria-hidden="true" viewBox="0 0 286 18" preserveAspectRatio="none">
            <path d="M0 18V10Q24 -4 48 10T96 10T144 10T192 10T240 10T288 10V18Z" fill="#FFF1D9" />
          </svg>
          <div className="kept-title" style={{ fontSize: `calc(var(--w) * ${size})` }}>
            {title}
          </div>
          {line && <div className="kept-line">{line}</div>}
        </div>
      </div>
    </div>
  )
}

// ---------- typing ----------
export function Field(props: { label: string; value: string; onChange: (v: string) => void; onEnter?: () => void; placeholder?: string; rows: number; max: number; style?: CSSProperties; className?: string }) {
  const id = useId()
  const { label, value, onChange, onEnter, placeholder, rows, max, style, className } = props
  return (
    <>
      <label className="sr" htmlFor={id}>
        {label}
      </label>
      <textarea
        id={id}
        className={`field h ${className ?? ''}`}
        rows={rows}
        maxLength={max}
        value={value}
        placeholder={placeholder}
        enterKeyHint={onEnter ? 'go' : undefined}
        style={style}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (onEnter && e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault()
            onEnter()
          }
        }}
      />
    </>
  )
}
