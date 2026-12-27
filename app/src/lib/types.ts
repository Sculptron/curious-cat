// Lesson format 2, as /api/lesson returns it (see payload/lesson-format.mjs).
export type Diagram =
  | { kind: 'bars'; unit: string; items: { label: string; value: number }[] }
  | { kind: 'timeline'; items: { year: number; when: string; what: string }[] }
  | { kind: 'chain' | 'steps'; items: string[] }
  | {
      kind: 'scale'
      unit: string
      low: number
      high: number
      low_word: string
      high_word: string
      items: { label: string; value: number }[]
    }

export interface Choice {
  question: string
  options: string[]
  answer: string
}

export type LessonCard =
  | { type: 'idea'; heading: string; line: string; diagram: Diagram | null }
  | ({ type: 'guess' | 'check'; reveal: string } & Choice)
  | { type: 'views'; question: string; left: View; right: View }

export interface View {
  title: string
  line: string
}

export interface Lesson {
  serious: boolean
  title: string
  subtitle: string
  cards: LessonCard[]
  say_back: string
  card_line: string
  next: string[]
  gift: string
  recall: Choice
}

/** Something more to open on one card, as /api/extras returns it. */
export interface Extra {
  /** Position in lesson.cards, from 0. */
  card: number
  kind: 'story' | 'closer'
  title: string
  lines: string[]
}

export interface Picture {
  subject: string
  object: string | null
}

export interface Message {
  title: string
  line: string
  urgent: string | null
  link: { label: string; url: string } | null
}

export type SayBackReply = { result: 'crisis'; message: Message } | { result: string; line: string }

export type LessonReply =
  | { outcome: 'lesson'; lesson: Lesson; picture: Picture }
  | { outcome: 'crisis' | 'medical' | 'declined' | 'unclear'; message: Message }

export type Edge = 'copper' | 'silver' | 'gold'

/** A finished lesson, kept on the phone. */
export interface KeptCard {
  id: string
  question: string
  lesson: Lesson
  picture: Picture
  madeAt: number
  edge: Edge
  /** When the recall question comes back, or null once the card is gold. */
  due: number | null
  /** The person said the picture looked off, so the plain one is shown. */
  plain?: boolean
  /** Kept with the card, so reading it again never asks for them twice. */
  extras?: Extra[]
}

export type Level = 'novice' | 'seeker' | 'adept'

export interface Settings {
  level: Level
  sounds: boolean
  touch: boolean
}

/** The lesson the person is in the middle of. */
export interface Journey {
  question: string
  hunch: string
  startedAt: number
  /** Missing until the lesson has arrived. */
  lesson?: Lesson
  picture?: Picture
  /** Missing until the answer has arrived, empty when there are none. */
  extras?: Extra[]
  /** 0 is the opening, then one per card, then say it back. */
  step: number
  /** The option picked on each guess or check, by card number. */
  picks: Record<number, string>
  /** Set when an old card is being read again, so it is not kept twice. */
  again?: string
}
