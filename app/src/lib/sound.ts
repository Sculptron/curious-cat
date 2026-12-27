import { phoneIsQuiet } from './native'
import { getState } from './store'

const NAMES = ['tap', 'ready', 'right', 'wrong', 'reveal', 'quiet', 'edge', 'gift'] as const
export type Sound = (typeof NAMES)[number]

// These two are timed to the turning card, so a late start skips ahead rather than lagging behind.
const TIMED: Sound[] = ['reveal', 'quiet']
/** Any other sound this late no longer belongs to the press that caused it. */
const TOO_LATE = 0.4
/** An idle audio engine uses battery. */
const REST_AFTER_MS = 20_000

let audio: AudioContext | null = null
let loading: Promise<unknown> | null = null
const clips = new Map<Sound, AudioBuffer>()
let resting = 0
/** Goes up with every sound asked for, so a button knows whether its press already made one. */
let asked = 0

const wanted = () => getState().settings.sounds && document.visibilityState === 'visible'

/** Reads the sounds in before they are needed, so the first press isn't late. */
export function loadSounds() {
  loading ??= (async () => {
    // On iPhones: silent when the phone is, and never in the way of someone's own music.
    const session = (navigator as { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'ambient'
    const context = new AudioContext({ latencyHint: 'interactive' })
    audio = context
    await Promise.allSettled(
      NAMES.map(async (name) => {
        const file = await fetch(`${import.meta.env.BASE_URL}sounds/${name}.mp3`)
        if (file.ok) clips.set(name, await context.decodeAudioData(await file.arrayBuffer()))
      }),
    )
  })().catch(() => {
    // No sound is fine.
  })
  return loading
}

function rest() {
  if (audio?.state === 'running') void audio.suspend().catch(() => {})
}

/** Wakes the audio engine as a finger lands, a moment before the press counts. */
export function wakeSound() {
  if (!wanted()) return
  void loadSounds()
  if (audio?.state === 'suspended') void audio.resume().catch(() => {})
  window.clearTimeout(resting)
  resting = window.setTimeout(rest, REST_AFTER_MS)
}

/** Loads the sounds, and rests the audio engine when the app is out of sight. Returns the way to stop. */
export function watchSound() {
  const hide = () => document.visibilityState === 'hidden' && rest()
  if (getState().settings.sounds) void loadSounds()
  window.addEventListener('pointerdown', wakeSound, true)
  document.addEventListener('visibilitychange', hide)
  return () => {
    window.removeEventListener('pointerdown', wakeSound, true)
    document.removeEventListener('visibilitychange', hide)
  }
}

/** Plays only when sounds are on in settings and the phone is not on silent. */
export async function play(name: Sound, after = 0) {
  asked++
  if (!wanted()) return
  const start = performance.now()
  try {
    wakeSound()
    const [silent] = await Promise.all([phoneIsQuiet(), loadSounds()])
    const clip = clips.get(name)
    if (silent || !audio || !clip) return
    if (audio.state !== 'running') await audio.resume()
    const late = (performance.now() - start) / 1000
    const timed = TIMED.includes(name)
    if (!timed && late > TOO_LATE) return
    const source = audio.createBufferSource()
    source.buffer = clip
    source.connect(audio.destination)
    source.start(audio.currentTime + Math.max(0, after - late), timed ? late : 0)
  } catch {
    // No sound is fine.
  }
}

/** Runs a button's action, with the small knock unless the action brings a sound of its own. */
export function press(action: () => void, hush = false) {
  // Serious lessons stay silent until their card.
  const silent = hush || !!getState().journey?.lesson?.serious
  const before = asked
  action()
  if (!silent && asked === before) void play('tap')
}
