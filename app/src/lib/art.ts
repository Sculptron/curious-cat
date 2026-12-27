import data from '../data/subjects.json'
import type { KeptCard, Picture } from './types'

export interface Subject {
  name: string
  day: string
  eve: string
  eveCard: string
  eveEdge: string
  /** Whether the opening's title reads best in light or dark letters. */
  title: 'light' | 'dark'
  back: string
}

export const SUBJECTS = data.subjects as Record<string, Subject>
const FLOATS = new Set<string>(data.float)
const SCALE = data.scale as Record<string, number>

export const art = (name: string) => `${import.meta.env.BASE_URL}art/${name}.webp`

/** A picture the app has no drawing for falls back to the neutral subject. */
export const subjectKey = (key: string) => (key in SUBJECTS ? key : 'any')

const DRAWN = new Set<string>(data.objects)

/** The server can know newer drawings than this build has. Those show the plain scene, never a hole. */
export const drawable = <T extends Picture>(pic: T): T => (pic.object && !DRAWN.has(pic.object) ? { ...pic, object: null } : pic)

/** Things that live under the surface get the underwater picture, not a place in the sky above the waves. */
const DEEP = new Set(['fish', 'shark', 'octopus', 'coral', 'seashell', 'submarine', 'jellyfish', 'crab'])
const isSea = (pic: Picture) => subjectKey(pic.subject) === 'sea'

/** Which drawn background an opening or a card portrait uses. */
export const backdrop = (pic: Picture) => (isSea(pic) && pic.object && DEEP.has(pic.object) ? 'deep' : subjectKey(pic.subject))

/** Where an object stands. `size` is the scale of its 560 x 600 drawing. */
export function place(pic: Picture, frame: 'scene' | 'portrait') {
  const object = pic.object!
  const floating = FLOATS.has(object)
  const sea = isSea(pic)
  const scale = SCALE[object] ?? 0.95
  // A whale swims at the surface, with the waves in front of it.
  if (sea && object === 'whale') return frame === 'scene' ? { x: 205, y: 668, size: scale, shadow: false, floating: false } : { x: 150, y: 372, size: (0.8 * scale) / 0.95, shadow: false, floating: false }
  if (frame === 'scene')
    return sea
      ? { x: 192, y: floating ? 560 : 612, size: scale, shadow: false, floating }
      : { x: 195, y: floating ? 570 : 618, size: scale, shadow: true, floating }
  return sea
    ? { x: 150, y: 318, size: (0.8 * scale) / 0.95, shadow: false, floating }
    : { x: 150, y: floating ? 306 : 332, size: (0.84 * scale) / 0.95, shadow: true, floating }
}

/** The picture on a kept card, unless the person said it looked off. */
export const shownPicture = (card: KeptCard): Picture => (card.plain ? { ...card.picture, object: null } : card.picture)

/** Settles once these are there to be shown, or when it has waited long enough. */
export function gathered(names: string[], patience: number) {
  const all = names.map((name) => {
    const img = new Image()
    img.src = art(name)
    return img.decode().catch(() => {})
  })
  return Promise.race([Promise.all(all), new Promise((go) => setTimeout(go, patience))])
}

export function preload(names: string[]) {
  for (const name of names) new Image().src = art(name)
}
