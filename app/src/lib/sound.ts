import { phoneIsQuiet } from './native'
import { getState } from './store'

// Every sound is a few soft notes made on the phone, so there are no files to load.
let audio: AudioContext | null = null

function note(at: number, hz: number, length: number, loud: number) {
  if (!audio) return
  const start = audio.currentTime + at
  const volume = audio.createGain()
  volume.gain.setValueAtTime(0, start)
  volume.gain.linearRampToValueAtTime(loud, start + 0.012)
  volume.gain.exponentialRampToValueAtTime(0.0001, start + length)
  volume.connect(audio.destination)
  for (const [times, share] of [
    [1, 1],
    [2.01, 0.25],
  ]) {
    const tone = audio.createOscillator()
    const part = audio.createGain()
    part.gain.value = share
    tone.type = 'triangle'
    tone.frequency.value = hz * times
    tone.connect(part).connect(volume)
    tone.start(start)
    tone.stop(start + length)
  }
}

const TUNES = {
  right: () => [523, 659, 784].forEach((hz, i) => note(i * 0.09, hz, 0.5, 0.13)),
  wrong: () => [330, 294].forEach((hz, i) => note(i * 0.12, hz, 0.4, 0.09)),
  reveal: () => [392, 523, 659, 784, 1047].forEach((hz, i) => note(0.45 + i * 0.08, hz, 1.1, 0.11)),
  quiet: () => note(0.3, 392, 1.2, 0.07),
}

/** Plays only when sounds are on in settings and the phone is not on silent. */
export async function play(tune: keyof typeof TUNES) {
  if (!getState().settings.sounds) return
  try {
    // Made during the tap, which is when a phone allows sound to start.
    audio ??= new AudioContext()
    if (audio.state === 'suspended') await audio.resume()
    if (!(await phoneIsQuiet())) TUNES[tune]()
  } catch {
    // No sound is fine.
  }
}
