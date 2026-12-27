import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { SUBJECTS, art, subjectKey } from '../lib/art'
import { tick } from '../lib/native'
import { useLook, useStore } from '../lib/store'
import { Btn, Cat, Cover, H, Icon, LookSwitch, P, Screen, t, u } from '../ui'
import { Nav, type Tab } from './Nav'

// Where islands sit along the yarn, in drawing-board pixels. The pattern of five
// is the one on the approved map, and it repeats further down as the map grows.
const SPOTS = [
  [92, 70],
  [292, 44],
  [182, 196],
  [308, 262],
  [80, 316],
]
const TURN = 372
const spot = (i: number) => [SPOTS[i % 5][0], SPOTS[i % 5][1] + Math.floor(i / 5) * TURN]

export const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

export function WorldMap({ onTab, onSubject }: { onTab: (t: Tab) => void; onSubject: (k: string) => void }) {
  const look = useLook()
  const eve = look === 'eve'
  const { cards } = useStore()
  const [list, setList] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  // Subjects in the order they were first found.
  const islands = useMemo(() => {
    const found = new Map<string, number>()
    for (const c of cards) {
      const k = subjectKey(c.picture.subject)
      found.set(k, (found.get(k) ?? 0) + 1)
    }
    return [...found]
  }, [cards])

  const last = islands.length ? spot(islands.length - 1) : [0, 0]
  const height = last[1] + 330
  useLayoutEffect(() => {
    end.current?.scrollIntoView({ block: 'center' })
  }, [list])

  let d = ''
  for (let i = 1; i < islands.length; i++) {
    const [x0, y0] = spot(i - 1)
    const [x1, y1] = spot(i)
    d += `${i === 1 ? `M${x0} ${y0 + 26}` : ''}C${x0 + (x1 - x0) * 0.2} ${y0 + 78} ${x1 - (x1 - x0) * 0.1} ${y1 - 20} ${x1} ${y1 + 26}`
  }

  // Keeps the tabs readable over whatever lies behind them.
  const shade = <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `calc(var(--bottom) + 100px)`, background: `linear-gradient(transparent, ${eve ? '#15123A' : '#17516C'} 40%)`, pointerEvents: 'none' }} />

  return (
    <Screen
      bg={eve ? 'linear-gradient(#292560,#15123A)' : 'linear-gradient(#2E8296,#17516C)'}
      look={look}
      darkTop
      nav
      style={{ paddingLeft: 'var(--side)', paddingRight: 'var(--side)' }}
      behind={
        islands.length === 0 && (
          <>
            <Cover name="mapnew" night="mapnewn" look={look} />
            {shade}
            {/* Placed on the picture, so the cat always stands on its island. */}
            <div className="cover cream mid">
              <Cat pose="hat" size={188} style={{ position: 'absolute', left: '50%', bottom: '51%', width: '48.2%', height: 'calc(var(--cw) * .482)', translate: '-50% 0' }} />
              <div style={{ position: 'absolute', left: 0, right: 0, top: '53.4%' }}>
                <H s={29} as="h2">
                  Nothing out here yet.
                </H>
                <P s={17} style={{ marginTop: u(8), fontWeight: 600 }}>
                  Each new subject adds an island.
                </P>
              </div>
            </div>
          </>
        )
      }
      over={
        <>
          {islands.length > 0 && shade}
          <div className="cream" style={{ display: 'flex', gap: 6, alignItems: 'center', padding: `var(--top) calc(var(--side) + ${u(14)}) ${u(22)} calc(var(--side) + ${u(24)})`, position: 'absolute', left: 0, right: 0, top: 0, background: islands.length ? `linear-gradient(${eve ? '#292560' : '#2E8296'} 72%, transparent)` : undefined, '--fg': 'var(--cream)', '--track': 'rgba(11,30,52,.45)' } as React.CSSProperties}>
            <H s={34} style={{ marginRight: 'auto' }}>
              Your map
            </H>
            <LookSwitch look={look} />
            {islands.length > 0 && (
              <button type="button" className="icon" aria-label={list ? 'Show the map' : 'Show as a list'} onClick={() => setList(!list)}>
                <Icon name={list ? 'map' : 'list'} size={24} />
              </button>
            )}
          </div>
          <Nav on="map" onTab={onTab} />
        </>
      }
    >
      <div style={{ height: 48 }} />
      {islands.length === 0 ? (
        <div style={{ marginTop: 'auto', padding: `0 ${u(24)}` }}>
          <Btn onClick={() => onTab('ask')}>Ask something</Btn>
        </div>
      ) : list ? (
        <div className="enter" style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: `${u(24)} ${u(20)}` }}>
          {[...islands].reverse().map(([k, n]) => (
            <button key={k} type="button" className="b cream" onClick={() => (tick(), onSubject(k))} style={{ display: 'flex', alignItems: 'center', gap: 14, minHeight: t(66), padding: '6px 16px 6px 8px', borderRadius: 20, background: 'rgba(11,30,52,.34)', fontWeight: 700, fontSize: t(18) }}>
              <img src={art(`m-${k}`)} alt="" style={{ width: 72, height: 56, objectFit: 'contain' }} />
              <span style={{ flex: 1 }}>{SUBJECTS[k].name}</span>
              <span style={{ fontWeight: 600, fontSize: t(15) }}>{many(n, 'card')}</span>
            </button>
          ))}
        </div>
      ) : (
        <div style={{ position: 'relative', width: u(390), height: u(height), alignSelf: 'center', marginTop: u(24) }}>
          <svg aria-hidden="true" viewBox={`0 0 390 ${height}`} fill="none" strokeLinecap="round" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
            {Array.from({ length: Math.ceil(height / 46) }, (_, i) => {
              const x = (i * 137) % 340
              const y = i * 46 + ((i * 29) % 30)
              return <path key={i} d={`M${x} ${y}q9 -9 18 0t18 0`} stroke="#fff" strokeWidth={3} opacity={0.16} />
            })}
            <path d={d} stroke="#0B1E34" strokeWidth={9} opacity={0.35} transform="translate(0 5)" />
            <path d={d} stroke="#E9695A" strokeWidth={8} />
          </svg>
          {[
            [250, 100],
            [70, 150],
            [300, 190],
          ].map(([x, y], i) => (
            <img key={i} src={art(eve ? 'cloud-night' : 'cloud-day')} alt="" className="floaty" style={{ position: 'absolute', left: u(x - 70), top: u(last[1] + y - 10), width: u(140), animationDelay: `${-i * 1.7}s` }} />
          ))}
          {islands.map(([k, n], i) => {
            const [x, y] = spot(i)
            const newest = i === islands.length - 1
            return (
              <div key={k}>
                <button type="button" onClick={() => (tick(), onSubject(k))} aria-label={`${SUBJECTS[k].name}, ${many(n, 'card')}`} style={{ position: 'absolute', left: u(x - 82), top: u(y - 62), width: u(164), color: 'var(--cream)', textAlign: 'center' }}>
                  <img src={art(`m-${k}`)} alt="" style={{ width: '100%', aspectRatio: '180/140' }} />
                  <span style={{ display: 'block', marginTop: u(-4), fontSize: t(14.5), fontWeight: 750, lineHeight: 1.2, textShadow: '0 1px 4px #0B1E34, 0 0 2px #0B1E34' }}>
                    {SUBJECTS[k].name}
                    <br />
                    <span style={{ fontWeight: 600 }}>{many(n, 'card')}</span>
                  </span>
                </button>
                {newest && (
                  <div ref={end} style={{ position: 'absolute', left: u(x > 200 ? x - 128 : x + 52), top: u(y - 26), pointerEvents: 'none' }}>
                    <Cat pose="hat" size={76} />
                  </div>
                )}
              </div>
            )
          })}
          <P s={16} className="mid cream" style={{ position: 'absolute', left: 24, right: 24, bottom: u(24), fontWeight: 650 }}>
            {islands.length < Object.keys(SUBJECTS).length ? 'Ask something new to lift the clouds.' : 'The whole map is yours.'}
          </P>
        </div>
      )}
    </Screen>
  )
}
