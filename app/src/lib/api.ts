import { drawable } from './art'
import type { Extra, Lesson, LessonReply, Level, Picture, SayBackReply } from './types'

// On the web the API is same-origin, so the base is empty. The Android build
// (vite --mode android) sets it to the deployed site in .env.android.
const API_BASE = import.meta.env.VITE_API_BASE ?? ''

/** The phone could not reach the server at all, as opposed to a failed lesson. */
export class OfflineError extends Error {}

/** The server has had enough questions for now, from this address or from everyone. */
export class BusyError extends Error {
  readonly tomorrow: boolean
  constructor(tomorrow: boolean) {
    super('Too many questions')
    this.tomorrow = tomorrow
  }
}

async function postJson<T>(path: string, body: unknown, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  // CapacitorHttp ignores AbortSignal, so the time limit is raced instead.
  const tooSlow = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Timed out')), timeoutMs)
  })
  try {
    const request = fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => {
      throw new OfflineError('No connection')
    })
    const response = await Promise.race([request, tooSlow])
    if (response.status === 429) {
      const { scope } = (await Promise.race([response.json(), tooSlow]).catch(() => ({}))) as { scope?: string }
      throw new BusyError(scope !== 'burst')
    }
    if (!response.ok) throw new Error(`Server answered ${response.status}`)
    return (await Promise.race([response.json(), tooSlow])) as T
  } finally {
    clearTimeout(timer)
  }
}

export const LESSON_TIMEOUT_MS = 70_000

export const fetchLesson = (question: string, level: Level) =>
  postJson<LessonReply>('/api/lesson', { question, level }, LESSON_TIMEOUT_MS).then((reply) =>
    'picture' in reply && reply.picture ? { ...reply, picture: drawable(reply.picture) } : reply,
  )

export const fetchReply = (body: { question: string; say_back: string; answer: string; serious: boolean }) =>
  postJson<SayBackReply>('/api/say-back', body, 30_000)

export const fetchExtras = (body: { question: string; level: Level; lesson: Lesson }) =>
  postJson<{ extras: Extra[] }>('/api/extras', body, 50_000).then((reply) => reply.extras)

export const fetchPicture = (question: string) =>
  postJson<Picture>('/api/choose-picture', { question }, 55_000).then(drawable)
