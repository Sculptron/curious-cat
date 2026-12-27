import type { Picture } from './types.ts'

export interface Spark extends Picture {
  question: string
}

/** What is offered each time the app is opened: two on Home, three more behind "More to wonder about". */
export interface Deal {
  home: Spark[]
  more: Spark[]
}
export const HOME_SPARKS = 2
export const MORE_SPARKS = 3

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
    ['How do whales sing?', 'sea', 'whale'],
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
    ['How do cats always land on their feet?', 'animals', 'greycat'],
    ['Why is the sky blue?', 'weather', 'bluesky'],
    ['Who built the pyramids of Egypt?', 'ancient', 'egyptpyramid'],
    ['Is a hot dog a sandwich?', 'food', 'hotdog'],
    ['What causes earthquakes?', 'earth', 'crackedground'],
    ['How do astronauts sleep in space?', 'space', 'astronaut'],
    ['Why do prices end in 99?', 'money', 'pricetag'],
    ['How does noise cancelling work?', 'physics', 'headphones'],
    ['Why do we hiccup?', 'body', 'lungs'],
    ['Why is art so expensive?', 'music', 'paintingframe'],
    ['How do submarines go up and down?', 'sea', 'submarine'],
    ['What is the trolley problem?', 'philosophy', 'forkedtrack'],
    ['How do zips work?', 'industry', 'zipper'],
    ['Why do leaves change colour?', 'living', 'leaf'],
    ['What is the Rosetta Stone?', 'ancient', 'inscribedstone'],
    ['How does Wi-Fi go through walls?', 'physics', 'wifi'],
    ['Why does bread turn brown when toasted?', 'food', 'bread'],
    ['How do penalty shootouts affect goalkeepers?', 'sport', 'football'],
    ['Why do dogs wag their tails?', 'animals', 'dog'],
    ['How long is a million years, really?', 'philosophy', 'hourglass'],
    ['Why does metal rust?', 'chemistry', 'rustynail'],
    ['How does GPS find you?', 'space', 'satellite'],
    ['Who invented the birthday cake?', 'food', 'birthdaycake'],
    ['Why do juries have 12 people?', 'law', 'gavel'],
    ['How did the Grand Canyon form?', 'earth', 'canyon'],
    ['Why do minor chords sound sad?', 'music', 'musicnotes'],
    ['How do trees drink water from the ground?', 'living', 'fruittree'],
    ['Is maths discovered or invented?', 'philosophy', 'mathsigns'],
    ['Why do our ears pop on airplanes?', 'body', 'ear'],
    ['Why is concrete so strong?', 'chemistry', 'cementmixer'],
    ['How did people send messages before telephones?', 'history', 'letter'],
    ['Why is it windy at the beach?', 'weather', 'windycloud'],
    ['How do computers beat humans at chess?', 'computing', 'chesspawn'],
    ['What did Socrates teach?', 'philosophy', 'marblebust'],
    ['If icebergs melt, does the sea rise?', 'sea', 'iceberg'],
    ['How is chocolate made?', 'food', 'chocolate'],
    ['Why is English spelling so odd?', 'language', 'letterblocks'],
    ['How do marathon runners avoid getting tired?', 'sport', 'runningshoe'],
    ['Why is Mount Everest still growing?', 'earth', 'mountain'],
    ['How does soap clean things?', 'chemistry', 'soapbubbles'],
    ['Why do we like surprises?', 'mind', 'giftbox'],
    ['How do banks make money?', 'money', 'bankbuilding'],
    ['What gives money its value?', 'money', 'banknote'],
    ['How do film makers fake snow?', 'music', 'clapperboard'],
    ['Why are cities hotter than the countryside?', 'cities', 'skyline'],
    ['Why do people collect things?', 'mind', 'stampalbum'],
    ['How did the ancient Greeks measure the Earth?', 'ancient', 'globe'],
    ['What makes a country a country?', 'borders', 'flags'],
    ['Why do phones slow down with age?', 'computing', 'smartphone'],
    ['Why do some words sound like what they mean?', 'language', 'speechbubbles'],
  ] as const
).map(([question, subject, object]) => ({ question, subject, object }))

/**
 * Picks the next questions in the list that were neither offered nor asked
 * before, and starts the list again once it runs out.
 */
export function pickSparks(count: number, asked: Set<string>, shown: string[]): { picked: Spark[]; shown: string[] } {
  const seen = new Set(shown)
  const fresh = SPARKS.filter((s) => !asked.has(s.question) && !seen.has(s.question))
  if (fresh.length >= count) {
    const picked = fresh.slice(0, count)
    return { picked, shown: [...shown, ...picked.map((s) => s.question)] }
  }
  const have = new Set(fresh)
  // Not asked yet comes first, and someone who asked them all still gets an offer.
  const again = [...SPARKS.filter((s) => !asked.has(s.question)), ...SPARKS.filter((s) => asked.has(s.question))].filter((s) => !have.has(s))
  const picked = [...fresh, ...again.slice(0, count - fresh.length)]
  return { picked, shown: picked.map((s) => s.question) }
}
