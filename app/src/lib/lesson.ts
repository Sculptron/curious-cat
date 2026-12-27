import { OfflineError, fetchLesson, fetchPicture } from './api'
import { getState, patchJourney, setJourney } from './store'
import type { Message, Picture } from './types'

export type Trouble = { kind: 'offline' | 'failed' } | { kind: 'message'; outcome: string; message: Message; question?: string }

// The lesson in the making. It lives outside the screens so that moving from
// the hunch to the waiting screen, or leaving and coming back, never asks twice.
let building: { question: string; done: Promise<Trouble | null> } | null = null

export function buildLesson(question: string): Promise<Trouble | null> {
  if (building?.question === question) return building.done
  const done = run(question)
  building = { question, done }
  void done.then(() => {
    if (building?.done === done) building = null
  })
  return done
}

async function run(question: string): Promise<Trouble | null> {
  const stillWanted = () => getState().journey?.question === question
  try {
    const reply = await fetchLesson(question, getState().settings.level)
    if (reply.outcome === 'lesson') {
      if (stillWanted()) patchJourney({ lesson: reply.lesson, picture: reply.picture })
      return null
    }
    // No lesson means nothing to carry on with, and nothing kept on the phone.
    if (stillWanted()) setJourney(null)
    return { kind: 'message', outcome: reply.outcome, message: reply.message, question: reply.outcome === 'unclear' ? question : undefined }
  } catch (e) {
    return { kind: e instanceof OfflineError ? 'offline' : 'failed' }
  }
}

// ---------- pictures for the questions offered next ----------
const pictures = new Map<string, Promise<Picture | null>>()

/** Asks for a picture in the background. Null means show the plain one. */
export function pictureFor(question: string): Promise<Picture | null> {
  let p = pictures.get(question)
  if (!p) {
    p = fetchPicture(question).then(
      ({ subject, object }) => ({ subject, object }),
      () => {
        pictures.delete(question)
        return null
      },
    )
    pictures.set(question, p)
  }
  return p
}
