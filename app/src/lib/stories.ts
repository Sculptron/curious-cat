import things from '../data/things.json'
import { shelfOf } from './daily'

/** What the app says about a story outside its own page. Made by scripts/add-story.mjs. */
export interface Story {
  topic: number
  /** The sentence on the cover. */
  hook: string
  now: string
  unsure: string
  leads: { topic: number; why: string }
  quiz: { question: string; options: string[]; answer: number }
  tell: string
  files: string[]
  folder: string
}

const pages = import.meta.glob<Omit<Story, 'folder'>>('../data/stories/*.json', { eager: true, import: 'default' })
/** Every story in this version of the app, by topic. Adding a file adds the story. */
export const STORIES = new Map<number, Story>(Object.entries(pages).map(([path, s]) => [s.topic, { ...s, folder: path.match(/([^/]+)\.json$/)![1] }]))
export const MADE = [...STORIES.keys()].sort((a, b) => a - b)

export const TOPICS = 60
export const thing = (n: number) => things[n - 1]

export const SHELVES = [
  { name: 'Lost worlds', colour: '#A8603C' },
  { name: 'The history they skipped', colour: '#8A3B52' },
  { name: 'The strange mind', colour: '#5B4A9A' },
  { name: 'The body you live in', colour: '#B04A50' },
  { name: 'Real mysteries', colour: '#2F6A80' },
  { name: 'Hidden Earth', colour: '#4A6A4A' },
]
export const shelf = (n: number) => SHELVES[shelfOf(n)]

const base = import.meta.env.BASE_URL
export const cab = (name: string) => `${base}cab/${name}.webp`
export const storyUrl = (s: Story, file = 'index.html') => `${base}j/${s.folder}/${file}`
export const cover = (s: Story) => storyUrl(s, 'art/hero.webp')

const fetched = new Set<number>()
/** Brings today's stories onto the phone, so they play without a connection. Only the website needs it. */
export async function keepOffline(ids: number[]) {
  if (!navigator.serviceWorker?.controller || !navigator.onLine) return
  for (const n of ids) {
    const s = STORIES.get(n)
    if (!s || fetched.has(n)) continue
    fetched.add(n)
    await Promise.all(s.files.map((f) => fetch(storyUrl(s, f)).catch(() => fetched.delete(n))))
  }
}
