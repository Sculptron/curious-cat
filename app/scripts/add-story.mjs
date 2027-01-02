// Puts a finished story page into the app.
//   node scripts/add-story.mjs <folder with the finished page> <words.json>
// The page needs index.html and art/ (with hero.webp as its cover). The words are
// what the app shows outside the page: topic, hook, now, unsure, leads, quiz, tell.
// The page's own copies of the engine, cat and fonts are left behind: the app has one of each in public/j/.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'

const [from, wordsFile] = process.argv.slice(2).map((p) => resolve(p))
if (!from || !wordsFile) throw new Error('Usage: node scripts/add-story.mjs <folder> <words.json>')
const app = resolve(import.meta.dirname, '..')
const name = basename(from)
const to = join(app, 'public/j', name)

const words = JSON.parse(readFileSync(wordsFile, 'utf8'))
const fail = (why) => {
  throw new Error(`${name}: ${why}`)
}
const number = (n) => Number.isInteger(n) && n >= 1 && n <= 60
if (!number(words.topic)) fail('topic must be 1 to 60')
if (!number(words.leads?.topic) || !words.leads.why) fail('leads needs a topic and a why')
for (const key of ['hook', 'now', 'unsure', 'tell']) if (!words[key]) fail(`${key} is missing`)
if (words.quiz?.options?.length !== 3 || !(words.quiz.answer in words.quiz.options)) fail('quiz needs three options and the position of the right one')
if (!existsSync(join(from, 'art/hero.webp'))) fail('art/hero.webp is missing')

let page = readFileSync(join(from, 'index.html'), 'utf8')
for (const file of ['journey.js', 'journey.css']) {
  const use = new RegExp(`(["'])(?:\\./)?${file.replace('.', '\\.')}\\1`)
  if (!use.test(page)) fail(`the page does not load ${file}`)
  page = page.replace(use, `"../${file}"`)
}
const cats = new Set(readdirSync(join(app, 'public/j/k')).map((f) => f.slice(2, -5)))
for (const [, pose] of page.matchAll(/cat:'(\w+)'/g)) if (!cats.has(pose)) fail(`public/j/k has no cat called ${pose}`)

rmSync(to, { recursive: true, force: true })
mkdirSync(join(to, 'art'), { recursive: true })
writeFileSync(join(to, 'index.html'), page)
const art = readdirSync(join(from, 'art')).filter((f) => !f.startsWith('k-') || page.includes(f))
for (const f of art) cpSync(join(from, 'art', f), join(to, 'art', f))
writeFileSync(join(app, 'src/data/stories', `${name}.json`), `${JSON.stringify({ ...words, files: ['index.html', ...art.map((f) => `art/${f}`)] }, null, 2)}\n`)
console.log(`${name}: topic ${words.topic}, ${art.length} pictures`)
