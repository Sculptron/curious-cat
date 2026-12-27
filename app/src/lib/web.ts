import { Capacitor } from '@capacitor/core'

/** The website, as opposed to the Android app. */
export const onWeb = !Capacitor.isNativePlatform()

/** iPads call themselves Macs, but no Mac has a touch screen. */
export const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

/** Opened from the home screen, so without the browser's own bars. */
export const fromHomeScreen = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

let latest: object | null = null

/**
 * Colours what lies above and below the page, the strip behind the clock
 * included, like the top of the picture on screen. Browsers read either the
 * theme colour or the page's own background, so both are set.
 */
export async function blendEdges(background: string, picture?: HTMLImageElement | null) {
  const mine = (latest = {})
  const paint = (colour: string) => {
    if (latest !== mine) return
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour)
    document.documentElement.style.background = document.body.style.background = colour
  }
  // Of a gradient, the colour it starts with.
  paint(background.match(/#[0-9a-f]{6}/i)?.[0] ?? background)
  if (!picture) return
  try {
    await picture.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const c = canvas.getContext('2d', { willReadFrequently: true })!
    // The topmost row in sight, squeezed into one dot.
    const { top, height } = picture.getBoundingClientRect()
    c.drawImage(picture, 0, (Math.max(0, -top) / height) * picture.naturalHeight, picture.naturalWidth, 4, 0, 0, 1, 1)
    const [r, g, b, a] = c.getImageData(0, 0, 1, 1).data
    if (a === 255) paint(`#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`)
  } catch {
    // The plain colour stays.
  }
}

/**
 * Keeps the page in the part of the screen that the keyboard leaves free.
 * iPhones lay the keyboard over the page, where it would hide the button.
 */
export function followKeyboard(frame: HTMLElement) {
  const view = window.visualViewport
  if (!onWeb || !view) return () => {}
  const move = () => {
    const covered = view.scale < 1.05 && window.innerHeight - view.height > 120
    frame.style.height = covered ? `${view.height}px` : ''
    frame.style.transform = covered && view.offsetTop ? `translateY(${view.offsetTop}px)` : ''
  }
  view.addEventListener('resize', move)
  view.addEventListener('scroll', move)
  return () => {
    view.removeEventListener('resize', move)
    view.removeEventListener('scroll', move)
  }
}
