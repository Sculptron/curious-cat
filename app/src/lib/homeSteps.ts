// How to put the website on this phone's home screen. Every browser hides it
// somewhere else, and the phone makers move it about: the steps were last
// checked against their guides in December 2026.

/** The button in the browser's own bar that everything starts with. */
export type BarButton = 'lines' | 'dots' | 'kebab' | 'share'

/** What the little practice phone shows, with the one thing to tap on it. */
export type Scene =
  | { on: 'bar'; button: BarButton }
  | { on: 'menu'; row: number; of: number }
  | { on: 'sheet' }
  | { on: 'list' }
  | { on: 'ask'; corner: 'top' | 'bottom' }

export interface Step {
  /** The full instruction, above the practice phone. */
  say: string
  /** What to look for, in the words the phone uses. */
  label: string
  icon: BarButton | 'more' | 'plus' | 'add'
  scene: Scene
}

export interface Way {
  /** Where the first button sits: how far along the screen, and at which edge. */
  x: number
  edge: 'top' | 'bottom'
  steps: Step[]
}

export type Route =
  /** Steps to follow. The later ways are for people whose buttons look different. */
  | { kind: 'steps'; ways: Way[]; oneTap: boolean }
  /** This browser can't do it, but it can be left for one that can. */
  | { kind: 'elsewhere'; browser: 'Safari' | 'Chrome'; link?: string; way?: Way }

const BUTTONS: Record<BarButton, string> = { lines: 'Three lines', dots: 'Three dots', kebab: 'Three dots', share: 'Share' }
const bar = (button: BarButton, say: string): Step => ({ say, label: BUTTONS[button], icon: button, scene: { on: 'bar', button } })
const row = (label: string, row: number, of: number, icon: Step['icon'] = 'plus', say = `Tap ${label}`): Step => ({ say, label, icon, scene: { on: 'menu', row, of } })
const confirm = (label: string, corner: 'top' | 'bottom'): Step => ({ say: `Tap ${label}`, label, icon: 'add', scene: { on: 'ask', corner } })

const SHARE_ROW = row('Share', 0, 5, 'share')
const VIEW_MORE: Step = { say: 'Tap View More', label: 'View More', icon: 'more', scene: { on: 'sheet' } }
const TO_HOME: Step = { say: 'Tap Add to Home Screen', label: 'Add to Home Screen', icon: 'plus', scene: { on: 'list' } }
const SHEET = [VIEW_MORE, TO_HOME, confirm('Add', 'top')]

function iphone(version: number, tablet: boolean): Way[] {
  const share = (x: number, edge: Way['edge']): Way => ({ x, edge, steps: [bar('share', 'Tap the share button'), ...SHEET] })
  if (tablet) return [share(0.86, 'top')]
  // Before 2025 the list opened at full length.
  if (version < 26) return [{ x: 0.5, edge: 'bottom', steps: [bar('share', 'Tap the share button'), { ...TO_HOME, say: 'Scroll down to Add to Home Screen' }, confirm('Add', 'top')] }]
  const menu: Way =
    version === 26
      ? { x: 0.9, edge: 'bottom', steps: [bar('dots', 'Tap the three dots'), SHARE_ROW, ...SHEET] }
      : { x: 0.25, edge: 'bottom', steps: [bar('lines', 'Tap the three lines'), SHARE_ROW, ...SHEET] }
  return [menu, share(0.5, 'bottom')]
}

const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|Messenger|Barcelona|Line\/|Snapchat|TikTok|musical_ly|Bytedance|Twitter|LinkedInApp|Pinterest|GSA\/|WhatsApp|Telegram|MicroMessenger/i

export function findRoute(agent: string, apple: boolean, address: { host: string; pathname: string }): Route {
  if (apple) {
    if (/Instagram|FBAN|FBAV|Barcelona/.test(agent)) {
      const out = row('Open in external browser', 2, 5, 'share')
      return { kind: 'elsewhere', browser: 'Safari', way: { x: 0.92, edge: 'top', steps: [bar('dots', 'Tap the three dots'), out] } }
    }
    if (/CriOS/.test(agent)) {
      const chrome = (edge: Way['edge']): Way => ({ x: 0.9, edge, steps: [bar('share', 'Tap the share button'), ...SHEET] })
      return { kind: 'steps', ways: [chrome('top'), chrome('bottom')], oneTap: false }
    }
    // Only Safari itself, and what hides behind its name, gives a version and nothing else.
    const version = Number(agent.match(/Version\/(\d+)/)?.[1])
    if (!version || IN_APP.test(agent) || /EdgiOS|FxiOS|DuckDuckGo|OPT\/|OPiOS/.test(agent)) return { kind: 'elsewhere', browser: 'Safari' }
    return { kind: 'steps', ways: iphone(version, !/iPhone|iPod/.test(agent)), oneTap: false }
  }
  const menu = (x: number, edge: Way['edge'], ...rest: Step[]): Way => ({ x, edge, steps: [bar('kebab', 'Tap the three dots'), ...rest] })
  if (!IN_APP.test(agent) && !/; wv\)/.test(agent)) {
    if (/SamsungBrowser/.test(agent)) {
      const rest = [row('Add page to', 3, 5), row('Home screen', 2, 4), confirm('Add', 'bottom')]
      const lines: Way = { x: 0.92, edge: 'bottom', steps: [bar('lines', 'Tap the three lines'), ...rest] }
      return { kind: 'steps', ways: [menu(0.92, 'bottom', ...rest), lines], oneTap: true }
    }
    if (/Firefox/.test(agent)) {
      const rest = [row('More', 4, 5, 'more'), row('Add app to Home screen', 3, 5), confirm('Add to home screen', 'bottom')]
      return { kind: 'steps', ways: [menu(0.94, 'top', ...rest), menu(0.94, 'bottom', ...rest)], oneTap: true }
    }
    if (/Chrome\//.test(agent) && !/EdgA|OPR\/|DuckDuckGo|YaBrowser|UCBrowser|MiuiBrowser|HeyTapBrowser|VivoBrowser/.test(agent)) {
      const rest = [row('Install and create shortcut', 3, 5), row('Install', 0, 2, 'add'), { ...confirm('Install', 'bottom'), say: 'Tap Install again' }]
      return { kind: 'steps', ways: [menu(0.94, 'top', ...rest), menu(0.94, 'bottom', ...rest)], oneTap: true }
    }
  }
  return { kind: 'elsewhere', browser: 'Chrome', link: `intent://${address.host}${address.pathname}#Intent;scheme=https;package=com.android.chrome;end` }
}
