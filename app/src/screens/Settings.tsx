import { canMoveIn } from '../lib/homeScreen'
import { canBuzz, tick } from '../lib/native'
import { play } from '../lib/sound'
import { setSettings, useLook, useStore } from '../lib/store'
import type { Level } from '../lib/types'
import { isApple, onWeb } from '../lib/web'
import { Btn, Cat, Close, H, Icon, LookSwitch, P, Screen, t, u } from '../ui'

const LEVELS: [Level, string, string][] = [
  ['novice', 'Novice', 'Start me from the beginning.'],
  ['seeker', 'Seeker', 'I know a bit. Show me how it works.'],
  ['adept', 'Adept', 'Skip to the hard part.'],
]

function Toggle({ on, icon, title, line, onChange }: { on: boolean; icon: 'sound' | 'buzz'; title: string; line: string; onChange: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onChange} style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%', minHeight: t(62), padding: '6px 0' }}>
      <Icon name={icon} size={24} />
      <span style={{ flex: 1 }}>
        <span style={{ display: 'block', fontSize: t(17), fontWeight: 700 }}>{title}</span>
        <span style={{ display: 'block', fontSize: t(14), fontWeight: 550, color: 'var(--mut)' }}>{line}</span>
      </span>
      <span style={{ position: 'relative', width: 56, height: 32, flex: 'none', borderRadius: 16, background: on ? '#2A7F72' : 'var(--off)', transition: 'background-color .25s' }}>
        <span style={{ position: 'absolute', left: 4, top: 4, width: 24, height: 24, borderRadius: 12, background: '#FFF6E6', transform: on ? 'translateX(24px)' : 'none', transition: 'transform .25s' }} />
      </span>
    </button>
  )
}

export function SettingsScreen({ onDone, onMoveIn }: { onDone: () => void; onMoveIn: () => void }) {
  const look = useLook()
  const eve = look === 'eve'
  const { settings, short } = useStore()
  const { level, sounds, touch } = settings
  return (
    <Screen bg={eve ? '#17364F' : '#F3DDB6'} look={look} vars={eve ? { '--card': '#2C5170', '--edge': '#0C2234', '--mut': '#D5DEE6', '--off': '#6F8495', '--tick': '#8FE0CF' } : { '--off': '#A58A78', '--tick': '#2A7F72' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: `0 ${u(-4)} 0 ${u(-14)}` }}>
        <Close onClick={onDone} label="Close settings" />
        <LookSwitch look={look} />
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <H s={31} style={{ flex: 1, paddingBottom: u(18) }}>
          How deep shall we go?
        </H>
        <Cat pose="idle" size={118} style={{ marginBottom: u(-5) }} />
      </div>
      <div role="radiogroup" aria-label="Level" style={{ display: 'flex', flexDirection: 'column', gap: u(short ? 10 : 12), margin: `0 ${u(-4)}` }}>
        {LEVELS.map(([id, title, line]) => (
          <button key={id} type="button" role="radio" aria-checked={level === id} onClick={() => (tick(), setSettings({ level: id }))} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: t(short ? 64 : 76), padding: short ? '5px 18px' : '10px 18px', borderRadius: 22, background: 'var(--card)', color: 'var(--cardfg)', boxShadow: level === id ? 'inset 0 0 0 3px #E9695A' : '0 4px 0 var(--edge)' }}>
            <span style={{ flex: 1 }}>
              <span className="h" style={{ display: 'block', fontSize: t(21), fontWeight: 660 }}>
                {title}
              </span>
              <P s={15} style={{ color: 'var(--mut)', fontWeight: 550, lineHeight: 1.35, marginTop: 3 }}>
                {line}
              </P>
            </span>
            <span style={{ color: 'var(--tick)', opacity: level === id ? 1 : 0 }}>
              <Icon name="check" size={24} />
            </span>
          </button>
        ))}
      </div>
      <div style={{ marginTop: u(short ? 14 : 22), borderTop: '2px dashed var(--rest)', paddingTop: u(10) }}>
        <Toggle on={sounds} icon="sound" title="Sounds" line={onWeb && !isApple ? 'Little knocks as you go' : 'Quiet when your phone is silent'} onChange={() => (setSettings({ sounds: !sounds }), void play('tap'))} />
        {canBuzz && (
          <Toggle
            on={touch}
            icon="buzz"
            title="Touch"
            line="Little taps you can feel"
            onChange={() => {
              setSettings({ touch: !touch })
              tick()
            }}
          />
        )}
        {canMoveIn() && (
          <button type="button" onClick={() => (tick(), onMoveIn())} style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%', minHeight: t(56), fontSize: t(17), fontWeight: 700 }}>
            <Icon name="home" size={24} />
            <span style={{ flex: 1 }}>Keep me on your home screen</span>
            <Icon name="right" size={20} />
          </button>
        )}
      </div>
      <div className="push" />
      <Btn onClick={onDone}>Done</Btn>
    </Screen>
  )
}
