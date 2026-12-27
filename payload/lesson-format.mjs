// Curious Cat: the shape of a lesson (format 2), and the checks every lesson
// must pass before it reaches a phone.
//
// The limits come from the approved screens. The prompt asks for slightly
// shorter text than these allow, because models count characters badly.
import { createHash } from "node:crypto";

const object = (properties) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const list = (items) => ({ type: "array", items });
const only = (value) => ({ type: "string", enum: [value] });
const text = { type: "string" };
const number = { type: "number" };

const DIAGRAM_SCHEMA = {
  anyOf: [
    { type: "null" },
    object({ kind: only("bars"), unit: text, items: list(object({ label: text, value: number })) }),
    object({
      kind: only("timeline"),
      items: list(object({ year: { type: "integer" }, when: text, what: text })),
    }),
    object({ kind: { type: "string", enum: ["chain", "steps"] }, items: list(text) }),
    object({
      kind: only("scale"),
      unit: text,
      low: number,
      high: number,
      low_word: text,
      high_word: text,
      items: list(object({ label: text, value: number })),
    }),
  ],
};

const choice = { question: text, options: list(text), answer: text };
const side = object({ title: text, line: text });

export const OUTCOMES = ["lesson", "crisis", "medical", "declined", "unclear"];

export const LESSON_SCHEMA = object({
  outcome: { type: "string", enum: OUTCOMES },
  lesson: {
    anyOf: [
      { type: "null" },
      object({
        serious: { type: "boolean" },
        title: text,
        subtitle: text,
        cards: list({
          anyOf: [
            object({ type: only("idea"), heading: text, line: text, diagram: DIAGRAM_SCHEMA }),
            object({ type: { type: "string", enum: ["guess", "check"] }, ...choice, reveal: text }),
            object({ type: only("views"), question: text, left: side, right: side }),
          ],
        }),
        say_back: text,
        card_line: text,
        next: list(text),
        gift: text,
        recall: object(choice),
      }),
    ],
  },
});

const LIMITS = {
  title: 28,
  subtitle: 60,
  heading: 45,
  line: 125,
  guessQuestion: 70,
  checkQuestion: 88,
  option: 28,
  viewsQuestion: 56,
  viewTitle: 24,
  viewLine: 60,
  sayBack: 260,
  cardLine: 46,
  next: 56,
  gift: 62,
  recallQuestion: 68,
};
const DIAGRAM_LIMITS = {
  bars: { label: 14, unit: 10, items: [2, 4] },
  timeline: { when: 12, what: 26, items: [3, 4] },
  chain: { label: 13, items: [3, 4] },
  steps: { label: 15, items: [3, 4] },
  scale: { label: 11, unit: 10, word: 11, items: [2, 3] },
};
const MAX_BAR_RATIO = 40;
const MIN_SCALE_GAP = 0.12;
const MAX_LINE_WORDS = 22;

const EMOJI = /\p{Extended_Pictographic}/u;
const MARKDOWN = /\*\*|__|`|^\s*(#{1,6}|[-*>])\s/m;

/** True for 1 to `max` characters with no emoji or markdown. */
export const hasPlainText = (value, max) =>
  value.trim() !== "" && [...value].length <= max && !EMOJI.test(value) && !MARKDOWN.test(value);

/**
 * Returns { problems, fixable }. `problems` is every reason the lesson can't be
 * shown, as { path, reason }. `fixable` is true when each one is a piece of text
 * that can be replaced by itself.
 */
export function checkLesson(lesson) {
  const problems = [];
  let structural = false;
  const fail = (path, reason) => {
    problems.push({ path, reason });
    structural = true;
  };
  const checkText = (path, value, max, { empty = false } = {}) => {
    if (!value.trim()) {
      if (!empty) problems.push({ path, reason: "is empty" });
      return;
    }
    const length = [...value].length;
    if (length > max) problems.push({ path, reason: `is ${length} characters, at most ${max} fit` });
    if (EMOJI.test(value)) problems.push({ path, reason: "contains an emoji" });
    if (MARKDOWN.test(value)) problems.push({ path, reason: "contains markdown" });
  };
  const checkLine = (path, value) => {
    checkText(path, value, LIMITS.line);
    const words = value.trim().split(/\s+/).length;
    if (words > MAX_LINE_WORDS) problems.push({ path, reason: `is ${words} words, at most ${MAX_LINE_WORDS} fit` });
  };
  const checkChoice = (path, item, optionCount, questionMax) => {
    checkText(`${path}.question`, item.question, questionMax);
    if (item.options.length !== optionCount) fail(`${path}.options`, `needs exactly ${optionCount} options`);
    // An option and its answer are one fact in two places, so they are never patched singly.
    item.options.forEach((option, i) => {
      if (!option.trim() || [...option].length > LIMITS.option || EMOJI.test(option) || MARKDOWN.test(option)) {
        fail(`${path}.options.${i}`, `must be 1 to ${LIMITS.option} plain characters`);
      }
    });
    if (new Set(item.options.map((o) => o.trim().toLowerCase())).size !== item.options.length) {
      fail(`${path}.options`, "has the same option twice");
    }
    if (!item.options.includes(item.answer)) fail(`${path}.answer`, "is not one of the options");
  };

  checkText("title", lesson.title, LIMITS.title);
  checkText("subtitle", lesson.subtitle, LIMITS.subtitle);

  const count = (type) => lesson.cards.filter((card) => card.type === type).length;
  if (lesson.cards.length < 5 || lesson.cards.length > 6) fail("cards", "needs 5 or 6 cards");
  if (lesson.cards[0]?.type !== "idea") fail("cards.0", "must be an idea card");
  if (count("idea") < 2 || count("idea") > 4) fail("cards", "needs 2 to 4 idea cards");
  if (count("guess") !== 1) fail("cards", "needs exactly one guess card");
  if (count("check") !== 1) fail("cards", "needs exactly one check card");
  if (count("views") > 1) fail("cards", "may have at most one views card");

  lesson.cards.forEach((card, i) => {
    const path = `cards.${i}`;
    if (card.type === "idea") {
      checkText(`${path}.heading`, card.heading, LIMITS.heading);
      checkLine(`${path}.line`, card.line);
      if (card.diagram) checkDiagram(`${path}.diagram`, card.diagram, { fail, checkText });
    } else if (card.type === "views") {
      checkText(`${path}.question`, card.question, LIMITS.viewsQuestion);
      for (const name of ["left", "right"]) {
        checkText(`${path}.${name}.title`, card[name].title, LIMITS.viewTitle);
        checkText(`${path}.${name}.line`, card[name].line, LIMITS.viewLine);
      }
    } else {
      const guess = card.type === "guess";
      checkChoice(path, card, guess ? 3 : 2, guess ? LIMITS.guessQuestion : LIMITS.checkQuestion);
      checkLine(`${path}.reveal`, card.reveal);
    }
  });

  checkText("say_back", lesson.say_back, LIMITS.sayBack);
  checkText("card_line", lesson.card_line, LIMITS.cardLine);
  if (lesson.next.length !== 3) fail("next", "needs exactly 3 questions");
  lesson.next.forEach((question, i) => checkText(`next.${i}`, question, LIMITS.next));
  checkText("gift", lesson.gift, LIMITS.gift);
  checkChoice("recall", lesson.recall, 3, LIMITS.recallQuestion);

  return { problems, fixable: problems.length > 0 && !structural };
}

function checkDiagram(path, diagram, { fail, checkText }) {
  const { kind, items } = diagram;
  const limits = DIAGRAM_LIMITS[kind];
  const [min, max] = limits.items;
  if (items.length < min || items.length > max) {
    fail(`${path}.items`, `${kind} needs ${min} to ${max} items`);
    return;
  }

  if (kind === "chain" || kind === "steps") {
    items.forEach((label, i) => checkText(`${path}.items.${i}`, label, limits.label));
    return;
  }

  if (kind === "timeline") {
    items.forEach((item, i) => {
      checkText(`${path}.items.${i}.when`, item.when, limits.when);
      checkText(`${path}.items.${i}.what`, item.what, limits.what);
      if (i > 0 && item.year < items[i - 1].year) fail(`${path}.items.${i}`, "is earlier than the one before it");
      const shown = item.when.replace(/,/g, "").match(/(\d{3,})(s?)/);
      // "1970s" covers ten years and "1600s" covers a hundred.
      const span = !shown?.[2] ? 1 : shown[1].endsWith("00") ? 100 : 10;
      const past = shown ? Math.abs(item.year) - Number(shown[1]) : 0;
      if (past < 0 || past >= span) {
        fail(`${path}.items.${i}`, `shows ${item.when} but its year is ${item.year}`);
      }
    });
    return;
  }

  checkText(`${path}.unit`, diagram.unit, limits.unit, { empty: true });
  items.forEach((item, i) => checkText(`${path}.items.${i}.label`, item.label, limits.label));
  const values = items.map((item) => item.value);

  if (kind === "bars") {
    if (Math.min(...values) <= 0) fail(path, "bars need values above zero");
    else if (Math.max(...values) / Math.min(...values) > MAX_BAR_RATIO) {
      fail(path, `the largest bar is over ${MAX_BAR_RATIO} times the smallest, so the smallest can't be seen`);
    }
    return;
  }

  checkText(`${path}.low_word`, diagram.low_word, limits.word);
  checkText(`${path}.high_word`, diagram.high_word, limits.word);
  if (diagram.low >= diagram.high) {
    fail(path, "low must be below high");
    return;
  }
  const places = values.map((v) => (v - diagram.low) / (diagram.high - diagram.low)).sort((a, b) => a - b);
  if (places[0] < 0 || places.at(-1) > 1) fail(path, "a mark is off the end of the scale");
  if (places.some((place, i) => i > 0 && place - places[i - 1] < MIN_SCALE_GAP)) {
    fail(path, "two marks are so close that their labels would overlap");
  }
}

/** "1 times" reads badly over a bar, so words that have a sign become the sign. */
const UNIT_SIGNS = { times: "×", degrees: "°", percent: "%" };
const tidyUnit = (unit) => (typeof unit === "string" && UNIT_SIGNS[unit.toLowerCase()]) || unit;

/** Same words, tidied: curly apostrophes, no em dashes, no stray spaces. */
export function tidy(value) {
  if (Array.isArray(value)) return value.map(tidy);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [key, key === "unit" ? tidyUnit(tidy(inner)) : tidy(inner)])
    );
  }
  if (typeof value !== "string") return value;
  return value
    .replace(/\s*—\s*/g, ", ")
    .replace(/(\p{L}|\d)'/gu, "$1’")
    .replace(/'(?=\p{L}|\d)/gu, "‘")
    .replace(/\s+/g, " ")
    .trim();
}

/** Replaces one piece of text by path, such as "cards.2.line". Returns false if there is none. */
export function replaceText(lesson, path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  let parent = lesson;
  for (const key of keys) {
    if (!parent || typeof parent !== "object" || !Object.hasOwn(parent, key)) return false;
    parent = parent[key];
  }
  if (!parent || !Object.hasOwn(parent, last) || typeof parent[last] !== "string") return false;
  parent[last] = value;
  return true;
}

/**
 * Models favour one position for the right answer, so the order is set here
 * instead. Options that all start with a number read best from small to large.
 */
export function shuffleOptions(lesson) {
  const leadingNumber = (option) => Number.parseFloat(option.replace(/,/g, ""));
  const shuffle = (item) => {
    if (item.options.every((option) => /^\d/.test(option))) {
      item.options.sort((a, b) => leadingNumber(a) - leadingNumber(b));
      return;
    }
    const rank = (option) => createHash("sha256").update(`${item.question}|${option}`).digest("hex");
    item.options.sort((a, b) => (rank(a) < rank(b) ? -1 : 1));
  };
  lesson.cards.filter((card) => card.options).forEach(shuffle);
  shuffle(lesson.recall);
  return lesson;
}
