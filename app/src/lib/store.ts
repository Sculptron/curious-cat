import { Preferences } from '@capacitor/preferences'
import { useSyncExternalStore } from 'react'
import { DAY_MS, SILVER_AFTER_DAYS, dayKey } from './days'
import { type PickedLook, currentLook, phoneZone, sunLook } from './look'
import { type Deal, HOME_SPARKS, MORE_SPARKS, pickSparks } from './sparks'
import type { Journey, KeptCard, Settings } from './types'

// Everything the app remembers lives on the phone: one entry for the small
// things, and one entry per card so finishing a lesson never rewrites the rest.
const STATE_KEY = 'cc2.state'
const CARD_PREFIX = 'cc2.card.'

export interface Gift {
  question: string
  /** The day it was picked. It turns up on any later day. */
  day: string
}

interface Saved {
  introSeen: boolean
  /** The website offered to move to the home screen, and was told not now. */
  homeAsked?: boolean
  look: PickedLook | null
  days: string[]
  gift: Gift | null
  journey: Journey | null
  settings: Settings
  /** Suggested questions already offered, so each opening brings new ones. */
  shown: string[]
  /** Set once sounds were switched on for everyone. After that the choice in settings stands. */
  soundsCame: true
}

export interface State extends Saved {
  ready: boolean
  cards: KeptCard[]
  sparks: Deal
  /** The screen is too low for Home at its usual size. */
  short: boolean
  /** Moves once a minute, so the evening look comes on while the app is open. */
  now: number
}

let state: State = {
  ready: false,
  introSeen: false,
  look: null,
  days: [],
  gift: null,
  journey: null,
  settings: { level: 'novice', sounds: true, touch: true },
  shown: [],
  soundsCame: true,
  cards: [],
  sparks: { home: [], more: [] },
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
  const { introSeen, homeAsked, look, days, gift, journey, settings, shown, soundsCame } = state
  write(STATE_KEY, { introSeen, homeAsked, look, days, gift, journey, settings, shown, soundsCame } satisfies Saved)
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
    dealSparks()
    set({ ready: true, now: Date.now() })
  }
}

export const setShort = (short: boolean) => {
  if (short !== state.short) set({ short })
}
export const touchClock = () => set({ now: Date.now() })

// ---------- questions to start from ----------
/** Android keeps the app alive for days, so coming back after this long counts as opening it. */
const AWAY_MS = 30 * 60_000
let asleepSince = 0

function pick(count: number) {
  const { picked, shown } = pickSparks(count, new Set(state.cards.map((c) => c.question)), state.shown)
  save({ shown })
  return picked
}
function dealSparks() {
  const picked = pick(HOME_SPARKS + MORE_SPARKS)
  set({ sparks: { home: picked.slice(0, HOME_SPARKS), more: picked.slice(HOME_SPARKS) } })
}
/** An answered question makes room for a new one. */
function replaceSpark(question: string) {
  const { home, more } = state.sparks
  if (![...home, ...more].some((s) => s.question === question)) return
  const [next] = pick(1)
  const swap = (s: (typeof home)[number]) => (s.question === question ? next : s)
  set({ sparks: { home: home.map(swap), more: more.map(swap) } })
}
export const sleep = () => {
  asleepSince = Date.now()
}
export function wake() {
  if (state.ready && asleepSince && Date.now() - asleepSince > AWAY_MS) dealSparks()
  asleepSince = 0
  touchClock()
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
export const finishIntro = () => save({ introSeen: true })
export const setJourney = (journey: Journey | null) => save({ journey })
export function patchJourney(patch: Partial<Journey>) {
  if (state.journey) save({ journey: { ...state.journey, ...patch } })
}

/** Turns the finished lesson into a card, and picks up tomorrow's gift. */
export function keepCard(): KeptCard | null {
  const { journey, cards, days } = state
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
    due: now + SILVER_AFTER_DAYS * DAY_MS,
  }
  saveCard(card)
  const today = dayKey(now)
  save({
    journey: null,
    days: days.includes(today) ? days : [...days, today],
    gift: { question: card.lesson.gift, day: today },
  })
  replaceSpark(card.question)
  return card
}

export const updateCard = (card: KeptCard, patch: Partial<KeptCard>) => saveCard({ ...card, ...patch })
export const setSettings = (patch: Partial<Settings>) => save({ settings: { ...state.settings, ...patch } })
export const setGift = (gift: Gift | null) => save({ gift })
