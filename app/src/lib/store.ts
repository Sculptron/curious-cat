import { Preferences } from '@capacitor/preferences'
import { useSyncExternalStore } from 'react'
import { type Lesson, type Met, putOn, sidesOf, wornOf } from './cat'
import { type Found, type Today, type When, afterAnswer, daysBetween, newlyFound, pickToday } from './daily'
import { DAY_MS, RECALL_AFTER_DAYS, dayKey } from './days'
import { type PickedLook, currentLook, phoneZone, sunLook } from './look'
import { MADE } from './stories'
import type { Journey, KeptCard, Settings } from './types'

// Everything the app remembers lives on the phone: one entry for the small
// things, and one entry per card so finishing a lesson never rewrites the rest.
const STATE_KEY = 'cc2.state'
const CARD_PREFIX = 'cc2.card.'

/** A story left before its end. */
export interface Half {
  n: number
  at: number
  of: number
}

interface Saved {
  /** The website offered to move to the home screen, and was told not now. */
  homeAsked?: boolean
  look: PickedLook | null
  days: string[]
  journey: Journey | null
  /** A question asked without a connection, sent as soon as there is one. */
  waiting: string | null
  settings: Settings
  found: Found[]
  half: Half | null
  today: Today | null
  /** When the cat writes, or null for never. */
  remind: When | null
  /** The last day the app was open. */
  seen: string | null
  /** Set once sounds were switched on for everyone. After that the choice in settings stands. */
  soundsCame: true
  /** The shelves someone follows, in the order they chose them. */
  follow: number[]
  /** The cat's own name, or empty. */
  catName: string
  /** The things someone chose for the cat to wear, or null while it chooses for itself. */
  wear: number[] | null
  /** The sides someone has seen on the cat's page. */
  sidesSeen: number[]
  /** What the cat has shown so far, and when. */
  met: Met
  /** They found out on their own that the cat can be tapped. */
  tapped: boolean
  /** They have started a story from the cabinet. */
  fromShelf: boolean
}

export interface State extends Saved {
  ready: boolean
  cards: KeptCard[]
  /** Back after a few days away, until the first story of the visit. */
  back: boolean
  /** The screen is too low for everything at its usual size. */
  short: boolean
  /** Moves once a minute, so the evening look comes on while the app is open. */
  now: number
}

let state: State = {
  ready: false,
  look: null,
  days: [],
  journey: null,
  waiting: null,
  found: [],
  half: null,
  today: null,
  remind: null,
  seen: null,
  settings: { level: 'novice', sounds: true, touch: true },
  soundsCame: true,
  follow: [],
  catName: '',
  wear: null,
  sidesSeen: [],
  met: {},
  tapped: false,
  fromShelf: false,
  cards: [],
  back: false,
  short: false,
  now: Date.now(),
}
const listeners = new Set<() => void>()

export const getState = () => state
export function useStore(): State {
  return useSyncExternalStore((fn) => {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, getState)
}

function set(next: Partial<State>) {
  state = { ...state, ...next }
  for (const fn of listeners) fn()
}

// Writes go one after another, so a slow one can't land on top of a newer one.
let writing: Promise<unknown> = Promise.resolve()
function write(key: string, value: unknown) {
  const text = JSON.stringify(value)
  writing = writing.then(() => Preferences.set({ key, value: text })).catch(() => {})
}
function save(next: Partial<Saved>) {
  set(next)
  const { homeAsked, look, days, journey, waiting, settings, found, half, today, remind, seen, soundsCame, follow, catName, wear, sidesSeen, met, tapped, fromShelf } = state
  write(STATE_KEY, { homeAsked, look, days, journey, waiting, settings, found, half, today, remind, seen, soundsCame, follow, catName, wear, sidesSeen, met, tapped, fromShelf } satisfies Saved)
}
function saveCard(card: KeptCard) {
  const others = state.cards.filter((c) => c.id !== card.id)
  set({ cards: [...others, card].sort((a, b) => a.madeAt - b.madeAt) })
  write(CARD_PREFIX + card.id, card)
}

function parse<T>(text: string | null): T | null {
  try {
    return text ? (JSON.parse(text) as T) : null
  } catch {
    return null
  }
}

export async function load() {
  try {
    const { keys } = await Preferences.keys()
    const read = async <T>(key: string) => parse<T>((await Preferences.get({ key })).value)
    const [saved, cards] = await Promise.all([
      read<Partial<Saved>>(STATE_KEY),
      Promise.all(keys.filter((k) => k.startsWith(CARD_PREFIX)).map((k) => read<KeptCard>(k))),
    ])
    const good = cards.filter((c): c is KeptCard => !!c?.lesson)
    const settings = { ...state.settings, ...saved?.settings }
    // Up to 0.2.3 sounds were off unless asked for, so an old "off" was nobody's choice.
    if (saved && !saved.soundsCame) settings.sounds = true
    set({ ...saved, soundsCame: true, settings, cards: good.sort((a, b) => a.madeAt - b.madeAt) })
  } finally {
    openDay()
    set({ ready: true })
  }
}

export const setShort = (short: boolean) => {
  if (short !== state.short) set({ short })
}
export function touchClock() {
  set({ now: Date.now() })
  if (state.ready) openDay()
}

// ---------- today's stories ----------
/** Away for this many days counts as coming back. */
const BACK_AFTER_DAYS = 4

/** Lays out three stories when a new day has begun, and tops up after an app update brought new ones. */
function openDay() {
  const now = Date.now()
  const day = dayKey(now)
  const { today, found, half, seen, follow } = state
  const stale = today?.again && MADE.some((n) => !found.some((f) => f.n === n))
  if (today?.day === day && !stale && today.ids.every((n) => MADE.includes(n))) {
    if (seen !== day) save({ seen: day })
    return
  }
  const last = seen ? daysBetween(new Date(`${seen}T12:00`).getTime(), now) : 0
  set({ back: found.length > 0 && last >= BACK_AFTER_DAYS, now })
  save({ today: pickToday(MADE, found, half?.n ?? null, day, today?.ids, follow), seen: day })
}

/** Remembers the place reached in a story, for carrying on later. The first place needs no remembering. */
export function reachStory(n: number, at: number, of: number) {
  if (state.found.some((f) => f.n === n)) return
  if (at > 0) save({ half: { n, at, of } })
  else if (state.half?.n === n) save({ half: null })
}

/** Puts a story's thing on its shelf, and counts the day. */
export function findThing(n: number) {
  const now = Date.now()
  const { found, half } = state
  if (found.some((f) => f.n === n)) return
  set({ back: false })
  save({ found: [...found, newlyFound(n, now)], half: half?.n === n ? null : half, days: withToday(now) })
}
export function answerThing(n: number, right: boolean) {
  save({ found: state.found.map((f) => (f.n === n ? afterAnswer(f, right, Date.now()) : f)) })
}
const withToday = (now: number) => {
  const day = dayKey(now)
  return state.days.includes(day) ? state.days : [...state.days, day]
}
export const setRemind = (remind: When | null) => save({ remind })
export const setWaiting = (waiting: string | null) => save({ waiting })

// ---------- the cat ----------
/** Starts or stops following a shelf. It counts from the next day on. */
export function followShelf(shelf: number, on: boolean) {
  const rest = state.follow.filter((s) => s !== shelf)
  save({ follow: on ? [...rest, shelf] : rest })
}
export const nameCat = (catName: string) => save({ catName })
/** Remembers the day something was shown, so the next new thing waits for another. */
export function meet(what: Lesson) {
  if (!state.met[what]) save({ met: { ...state.met, [what]: dayKey(Date.now()) } })
}
export function tappedCat() {
  if (!state.tapped) save({ tapped: true })
}
export function startedFromShelf() {
  if (!state.fromShelf) save({ fromShelf: true })
}
/** The first thing to wear. Any others that are due stay new until the cat's page is opened. */
export function openParcel(side: number) {
  meet('side')
  save({ sidesSeen: [side], wear: [side] })
}
/** The cat's page was opened. What it has just started to wear stays on. */
export function seeSides() {
  // Before the first parcel there is nothing to have seen.
  if (!state.met.side) return
  const sides = sidesOf(state.found)
  if (sides.every((i) => state.sidesSeen.includes(i))) return
  save({ wear: wornOf(sides, state.wear, state.sidesSeen), sidesSeen: sides })
}
export function dressCat(side: number, on: boolean) {
  const worn = wornOf(sidesOf(state.found), state.wear, state.sidesSeen)
  save({ wear: on ? putOn(worn, side) : worn.filter((i) => i !== side) })
}

// ---------- day and evening ----------
export const useLook = () => {
  const { now, look } = useStore()
  return currentLook(now, phoneZone(), look)
}
export function flipLook() {
  const now = Date.now()
  const auto = sunLook(now, phoneZone())
  const showing = currentLook(now, phoneZone(), state.look)
  const wanted = showing === 'day' ? 'eve' : 'day'
  set({ now })
  // Going back to what the sun says needs no memory.
  save({ look: wanted === auto.look ? null : { look: wanted, until: auto.until } })
}

// ---------- the lesson in hand ----------
export const askedHome = () => save({ homeAsked: true })
export const setJourney = (journey: Journey | null) => save({ journey })
export function patchJourney(patch: Partial<Journey>) {
  if (state.journey) save({ journey: { ...state.journey, ...patch } })
}

/** Turns the finished lesson into a card for the drawer. */
export function keepCard(): KeptCard | null {
  const { journey, cards } = state
  if (!journey?.lesson || !journey.picture) return null
  const old = cards.find((c) => c.id === journey.again)
  if (old) {
    save({ journey: null })
    return old
  }
  const now = Date.now()
  const card: KeptCard = {
    id: `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    question: journey.question,
    lesson: journey.lesson,
    picture: journey.picture,
    extras: journey.extras,
    madeAt: now,
    edge: 'copper',
    due: now + RECALL_AFTER_DAYS * DAY_MS,
  }
  saveCard(card)
  save({ journey: null, days: withToday(now) })
  return card
}

export const updateCard = (card: KeptCard, patch: Partial<KeptCard>) => saveCard({ ...card, ...patch })
export const setSettings = (patch: Partial<Settings>) => save({ settings: { ...state.settings, ...patch } })
