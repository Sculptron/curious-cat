import { Icon } from '../ui'

export type Tab = 'ask' | 'map' | 'cards'
const TABS: [Tab, string][] = [
  ['ask', 'Ask'],
  ['map', 'Map'],
  ['cards', 'Cards'],
]

export function Nav({ on, onTab }: { on: Tab; onTab: (t: Tab) => void }) {
  return (
    <nav className="nav">
      {TABS.map(([id, label]) => (
        <button key={id} type="button" aria-current={id === on ? 'page' : undefined} onClick={() => onTab(id)}>
          <span>
            <Icon name={id} />
          </span>
          {label}
        </button>
      ))}
    </nav>
  )
}
