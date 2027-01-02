import { art } from './art'
import { balance } from './shareCard'
import { cab, shelf, thing } from './stories'

const load = async (src: string) => {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

/** Draws what was found, with one fact about it, as a 1080 x 1350 picture for sharing. */
export async function storyPicture(n: number, tell: string): Promise<Blob> {
  const [W, H] = [1080, 1350]
  const [big, cat] = await Promise.all([load(cab(`big-${n}`)), load(art('cat-idle')), document.fonts.load("640 60px 'Fraunces Variable'"), document.fonts.load("600 40px 'Plus Jakarta Sans Variable'")])
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d')!
  c.fillStyle = shelf(n).colour
  c.fillRect(0, 0, W, H)
  const shade = c.createLinearGradient(0, H * 0.35, 0, H)
  shade.addColorStop(0, 'rgba(42,18,51,0)')
  shade.addColorStop(1, '#2A1233')
  c.fillStyle = shade
  c.fillRect(0, 0, W, H)
  const glow = c.createRadialGradient(W / 2, 400, 0, W / 2, 400, 560)
  glow.addColorStop(0, 'rgba(255,217,138,.75)')
  glow.addColorStop(1, 'rgba(255,217,138,0)')
  c.fillStyle = glow
  c.fillRect(0, 0, W, H)
  c.drawImage(big, W / 2 - 270, 110, 540, 540)

  c.fillStyle = '#FFF1D9'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = "600 40px 'Plus Jakarta Sans Variable', system-ui, sans-serif"
  c.fillText(thing(n).name, W / 2, 700)
  // The fact steps down in size until it fits above the signature.
  let size = 66
  let lines: string[]
  do {
    size -= 4
    c.font = `640 ${size}px 'Fraunces Variable', Georgia, serif`
    lines = balance(c, tell, W - 150)
  } while (size > 38 && lines.length * size * 1.2 > 400)
  const top = 955 - (lines.length * size * 1.2) / 2
  lines.forEach((l, i) => c.fillText(l, W / 2, top + (i + 0.5) * size * 1.2))

  c.font = "600 38px 'Plus Jakarta Sans Variable', system-ui, sans-serif"
  const sign = 'Found on Curious Cat'
  const left = (W - c.measureText(sign).width - 130) / 2
  c.drawImage(cat, left, 1186, 120, 120)
  c.textAlign = 'left'
  c.fillText(sign, left + 130, 1252)
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No picture'))), 'image/png'))
}
