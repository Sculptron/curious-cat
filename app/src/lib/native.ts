import { Capacitor, SystemBars, SystemBarsStyle, registerPlugin } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Haptics, ImpactStyle } from '@capacitor/haptics'
import { LocalNotifications } from '@capacitor/local-notifications'
import { Share } from '@capacitor/share'
import { getState } from './store'
import { blendEdges } from './web'

const onPhone = Capacitor.isNativePlatform()
// None of these are worth stopping for if the phone says no.
const quietly = (p: Promise<unknown>) => void p.catch(() => {})

// ---------- touch ----------
/** iPhones don't let a website make them vibrate. */
export const canBuzz = onPhone || 'vibrate' in navigator
const tap = (style: ImpactStyle) => {
  if (getState().settings.touch) quietly(Haptics.impact({ style }))
}
export const tick = () => tap(ImpactStyle.Light)
export const softTap = () => tap(ImpactStyle.Medium)
export const firmTap = () => tap(ImpactStyle.Heavy)
export function revealPulses() {
  softTap()
  setTimeout(firmTap, 540)
}

// ---------- status bar ----------
/**
 * `dark` screens get light clock and battery icons. `paint` goes behind the
 * page, where older phones would show a black strip under those icons. On the
 * website the top of the screen's `picture` decides, when it has one.
 */
export function setBars(dark: boolean, paint = '', picture?: HTMLImageElement | null) {
  if (!onPhone) return void blendEdges(paint, picture)
  quietly(SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }))
  const [color] = paint.match(/#[0-9a-f]{6}/i) ?? []
  if (color) quietly(CatPhone.paint({ color }))
}

// ---------- our own small plugin ----------
interface CatPlugin {
  /** True when the phone is on silent or vibrate. */
  quiet(): Promise<{ quiet: boolean }>
  canListen(): Promise<{ available: boolean }>
  listen(options: { prompt: string }): Promise<{ text: string }>
  paint(options: { color: string }): Promise<void>
}
const CatPhone = registerPlugin<CatPlugin>('CatPhone')

export async function phoneIsQuiet(): Promise<boolean> {
  if (!onPhone) return false
  return (await CatPhone.quiet()).quiet
}

export async function canListen(): Promise<boolean> {
  if (!onPhone) return false
  try {
    return (await CatPhone.canListen()).available
  } catch {
    return false
  }
}
export async function listen(prompt: string): Promise<string> {
  try {
    return (await CatPhone.listen({ prompt })).text
  } catch {
    return ''
  }
}

// ---------- the reminder ----------
/** The December version's next-day gift used this number. */
const OLD_GIFT_ID = 1
const FIRST_ID = 100

/** Websites can't send reminders on their own, so only the app offers them. */
export const canRemind = onPhone

/** Asks the phone for permission. Only ever called after someone picks a time. */
export async function mayRemind(): Promise<boolean> {
  try {
    const { display } = await LocalNotifications.checkPermissions()
    return display === 'granted' || (await LocalNotifications.requestPermissions()).display === 'granted'
  } catch {
    return false
  }
}

let planning: Promise<unknown> = Promise.resolve()
/** Replaces everything planned before with one question a day for the coming week. */
export function planReminders(plan: { n: number; at: Date; question: string }[]) {
  if (!onPhone) return
  planning = planning
    .then(async () => {
      await LocalNotifications.cancel({ notifications: [OLD_GIFT_ID, ...Array.from({ length: 7 }, (_, i) => FIRST_ID + i)].map((id) => ({ id })) })
      if (!plan.length || (await LocalNotifications.checkPermissions()).display !== 'granted') return
      await LocalNotifications.schedule({
        notifications: plan.map(({ n, at, question }, i) => ({
          id: FIRST_ID + i,
          title: question,
          body: 'Tap to find out.',
          extra: { n },
          schedule: { at, allowWhileIdle: true },
          smallIcon: 'ic_stat_cat',
          iconColor: '#C8432F',
          isExactNotification: false,
        })),
      })
    })
    .catch(() => {})
}
/** Calls back with the story of a tapped reminder, also when the tap is what opened the app. */
export function onReminder(open: (n: number) => void) {
  if (!onPhone) return () => {}
  const handle = LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
    const n = Number(notification.extra?.n)
    if (n) open(n)
  })
  return () => void handle.then((h) => h.remove())
}

// ---------- sharing a card ----------
/** Opens the share menu with the card as a picture. Returns a line to show, if any. */
export async function sharePicture(picture: Blob, title: string, text: string): Promise<string> {
  const file = new File([picture], 'curious-cat.png', { type: 'image/png' })
  try {
    if (onPhone) {
      const { uri } = await Filesystem.writeFile({
        path: file.name,
        directory: Directory.Cache,
        data: await toBase64(picture),
      })
      await Share.share({ title, text, files: [uri], dialogTitle: 'Send this picture' })
      return ''
    }
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title, text })
      return ''
    }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(picture)
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
    return 'Saved as a picture'
  } catch (e) {
    const cancelled = /abort|cancel/i.test(`${(e as Error)?.name} ${(e as Error)?.message}`)
    return cancelled ? '' : 'That didn’t work. Try once more.'
  }
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
