import type { Picture } from './types'

export interface Spark extends Picture {
  question: string
}

/**
 * Questions to browse. Every picture here was chosen for this exact question
 * in the picture test and read by eye, so none of them can be off.
 */
export const SPARKS: Spark[] = (
  [
    ['How do black holes form?', 'space', 'blackhole'],
    ['Why do cats purr?', 'animals', 'greycat'],
    ['Where did pizza come from?', 'food', 'pizza'],
    ['Why are manhole covers round?', 'cities', 'manhole'],
    ['Why do songs get stuck in our heads?', 'music', 'musicnotes'],
    ['What was the Terracotta Army for?', 'ancient', 'claywarrior'],
    ['Why is the sea salty?', 'sea', 'saltshaker'],
    ['How do planes stay up?', 'physics', 'airplane'],
    ['Why do we dream?', 'mind', 'mindgarden'],
    ['How do whales sing?', 'animals', 'whale'],
    ['Who invented paper money?', 'money', 'banknote'],
    ['How do diamonds form?', 'earth', 'diamond'],
    ['Why do onions make you cry?', 'food', 'onion'],
    ['Why does the Moon change shape?', 'space', 'moon'],
    ['How did writing begin?', 'ancient', 'claytablet'],
    ['How do lifts work?', 'industry', 'lift'],
    ['Why does thunder follow lightning?', 'weather', 'lightning'],
    ['Is chess a sport?', 'sport', 'chesspawn'],
    ['Why do our fingers wrinkle in water?', 'body', 'hand'],
    ['Who owns a photo taken by a monkey?', 'law', 'camera'],
    ['How does the Venus flytrap catch flies?', 'living', 'flytrap'],
    ['Why do countries have flags?', 'borders', 'flags'],
    ['How does encryption work?', 'computing', 'padlock'],
    ['How do fireworks get their colours?', 'chemistry', 'fireworks'],
    ['What was tulip mania?', 'money', 'tulip'],
    ['Why do golf balls have dimples?', 'sport', 'golfball'],
    ['How do babies learn to talk?', 'language', 'speechbubbles'],
    ['How deep does the ocean go?', 'sea', 'submarine'],
    ['Why did people wear wigs in the 1700s?', 'history', 'powderedwig'],
    ['Why does popcorn pop?', 'food', 'popcorn'],
    ['Should robots have rights?', 'philosophy', 'robot'],
    ['How does the Eiffel Tower stay up?', 'cities', 'latticetower'],
    ['Why does time speed up as we get older?', 'mind', 'hourglass'],
    ['How do mushrooms talk underground?', 'living', 'mushroom'],
    ['How does snow form?', 'weather', 'snowflake'],
    ['Who was Ada Lovelace?', 'computing', 'brasscalculator'],
    ['How do scientists tell how old rocks are?', 'earth', 'rocklayers'],
    ['Why do we shake hands?', 'any', 'handshake'],
    ['Why isn’t Pluto a planet any more?', 'space', 'dwarfplanet'],
    ['How do geckos stick to walls?', 'animals', 'lizard'],
  ] as const
).map(([question, subject, object]) => ({ question, subject, object }))

/** Starts at a different spark each day, so Home shows a new pair every morning. */
export function sparksFrom(day: string, skip: Set<string> = new Set()): Spark[] {
  const [y, m, d] = day.split('-').map(Number)
  const start = (Math.floor(Date.UTC(y, m - 1, d) / 86_400_000) * 2) % SPARKS.length
  const turned = [...SPARKS.slice(start), ...SPARKS.slice(0, start)]
  const fresh = turned.filter((s) => !skip.has(s.question))
  return fresh.length >= 2 ? fresh : turned
}
