import { SUBJECTS, art, backdrop, place, shownPicture, subjectKey } from './art'
import type { KeptCard } from './types'

const EDGES = {
  copper: ['#FFD9B8', '#C4703F', '#FFE9D6', '#A9552F', '#FFD2AC'],
  silver: ['#F4F7F8', '#A9B7BD', '#FFFFFF', '#93A3AA', '#E9EFF1'],
  gold: ['#FFE29A', '#D9962F', '#FFF1C4', '#C9802B', '#FFE29A'],
}

/** Where the head sits in its drawing. */
const HEAD = { x: 132, y: 117, w: 528, h: 397 }

const load = (name: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = art(name)
  })

function wrap(c: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = []
  // Break by word, and inside a word only when it is wider than the card.
  for (const word of text.split(/\s+/)) {
    const last = lines[lines.length - 1]
    if (last !== undefined && c.measureText(`${last} ${word}`).width <= width) lines[lines.length - 1] = `${last} ${word}`
    else {
      let rest = word
      while (c.measureText(rest).width > width) {
        let n = rest.length - 1
        while (n > 1 && c.measureText(rest.slice(0, n)).width > width) n--
        lines.push(rest.slice(0, n))
        rest = rest.slice(n)
      }
      lines.push(rest)
    }
  }
  return lines
}

/** The same number of lines, but as even as they go. */
export function balance(c: CanvasRenderingContext2D, text: string, width: number): string[] {
  const count = wrap(c, text, width).length
  let narrow = width
  while (narrow > width * 0.5 && wrap(c, text, narrow - 12).length === count) narrow -= 12
  return wrap(c, text, narrow)
}

/** Draws the kept card as a 1080 x 1440 picture for sharing. */
export async function cardPicture(card: KeptCard): Promise<Blob> {
  const { lesson, edge } = card
  const picture = shownPicture(card)
  const k = subjectKey(picture.subject)
  const obj = picture.object
  const scene = backdrop(picture)
  const [back, behind, front, object, cat] = await Promise.all([
    load(lesson.serious ? 'quiet' : 'reveal'),
    load(`p-${scene}-${obj ? 'ob' : 'plain'}`),
    obj ? load(`p-${scene}-front`) : null,
    obj ? load(`o-${obj}`) : null,
    load('L-peek-head'),
  ])
  await document.fonts.load("640 60px 'Fraunces Variable'").catch(() => {})
  await document.fonts.load("600 32px 'Plus Jakarta Sans Variable'").catch(() => {})

  const [W, H] = [1080, 1440]
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d')!
  c.fillStyle = SUBJECTS[k].back
  c.fillRect(0, 0, W, H)
  const bh = (W * back.height) / back.width
  c.drawImage(back, 0, (H - bh) * 0.35, W, bh)

  const w = 800
  const h = w * 1.467
  const x = (W - w) / 2
  const y = 96
  const z = w / 300
  c.save()
  c.shadowColor = 'rgba(4,16,28,.5)'
  c.shadowBlur = 50
  c.shadowOffsetY = 26
  const shine = c.createLinearGradient(x, y, x + w, y + h)
  EDGES[edge].forEach((colour, i) => shine.addColorStop([0, 0.3, 0.48, 0.7, 1][i], colour))
  c.fillStyle = shine
  c.beginPath()
  c.roundRect(x, y, w, h, 26 * z)
  c.fill()
  c.restore()

  const p = 7 * z
  const iw = w - 2 * p
  const ih = h - 2 * p
  c.save()
  c.translate(x + p, y + p)
  c.beginPath()
  c.roundRect(0, 0, iw, ih, 20 * z)
  c.clip()
  c.fillStyle = '#FFF1D9'
  c.fillRect(0, 0, iw, ih)
  const s = iw / 300
  const py = -0.13 * w
  c.drawImage(behind, 0, py, iw, 380 * s)
  if (object && front) {
    const o = place(picture, 'portrait')
    c.drawImage(object, (o.x - 280 * o.size) * s, py + (o.y - 550 * o.size) * s, 560 * o.size * s, 600 * o.size * s)
    c.drawImage(front, 0, py, iw, 380 * s)
  }
  const foot = ih * 0.685
  c.fillStyle = '#FFF1D9'
  c.fillRect(0, foot, iw, ih - foot)
  const wave = iw / 6
  c.beginPath()
  c.moveTo(0, foot + 2)
  for (let i = 0; i < 6; i++) c.quadraticCurveTo(wave * (i + 0.5), foot - (i % 2 ? 6 : 40), wave * (i + 1), foot - 18)
  c.lineTo(iw, foot + 2)
  c.fill()

  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const titleSize = lesson.title.length > 20 ? 60 : 68
  c.font = `680 ${titleSize}px 'Fraunces Variable', Georgia, serif`
  const title = balance(c, lesson.title, iw - 80)
  const lineFont = "550 37px 'Plus Jakarta Sans Variable', system-ui, sans-serif"
  c.font = lineFont
  const line = balance(c, lesson.card_line, iw - 90)
  const total = title.length * titleSize * 1.1 + 18 + line.length * 50
  let ty = foot + (ih - foot - total) / 2 - 4
  c.font = `680 ${titleSize}px 'Fraunces Variable', Georgia, serif`
  c.fillStyle = '#3A1B33'
  for (const l of title) {
    c.fillText(l, iw / 2, ty + titleSize * 0.55)
    ty += titleSize * 1.1
  }
  ty += 18
  c.font = lineFont
  c.fillStyle = '#6B4456'
  for (const l of line) {
    c.fillText(l, iw / 2, ty + 25)
    ty += 50
  }
  c.restore()

  // Signed by the cat.
  c.fillStyle = '#FFF1D9'
  c.textAlign = 'left'
  c.font = "640 46px 'Fraunces Variable', Georgia, serif"
  const name = 'Curious Cat'
  const nw = c.measureText(name).width
  const left = (W - nw - 110) / 2
  if (!lesson.serious) c.drawImage(cat, HEAD.x, HEAD.y, HEAD.w, HEAD.h, left - 14, 1306, 118, (118 * HEAD.h) / HEAD.w)
  c.fillText(name, lesson.serious ? (W - nw) / 2 : left + 112, 1366)

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No picture'))), 'image/png'))
}
