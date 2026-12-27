// Curious Cat: writes the optional "True story" and "Look closer" extras.
//
// The app asks for these in the background once the reader has started the
// lesson, so the lesson never waits for them. They are a bonus: an extra that
// breaks a rule is dropped, not repaired, and a card without one is normal.
import { readFileSync } from "node:fs";
import { hasPlainText, tidy } from "./lesson-format.mjs";

const SYSTEM = readFileSync(new URL("./extras-prompt.txt", import.meta.url), "utf8");
const MODEL = "claude-opus-5-6";
// Nobody waits for this call, so it gets the care of the lesson writer. "low"
// told a fact backwards there, and a story is easier to get wrong.
const EFFORT = "medium";

export const KINDS = ["story", "closer"];
const MAX_EXTRAS = 2;
// The prompt asks for slightly less, because models count characters badly.
const LIMITS = { title: 28, first: 175, second: 175 };
const MAX_LESSON_LENGTH = 8_000;

const text = { type: "string" };
const SCHEMA = {
  type: "object",
  properties: {
    extras: {
      type: "array",
      items: {
        type: "object",
        properties: { card: { type: "integer" }, kind: { type: "string", enum: KINDS }, title: text, first: text, second: text },
        required: ["card", "kind", "title", "first", "second"],
        additionalProperties: false,
      },
    },
  },
  required: ["extras"],
  additionalProperties: false,
};

// What a stranger typed must not be able to close its own tags.
const plain = (value) => value.replace(/[<>]/g, " ");

/** Only idea cards carry an extra, and never the first: the lesson has to get going before it offers a detour. */
export const allowedCards = (lesson) => lesson.cards.flatMap((card, i) => (i > 0 && card.type === "idea" ? [i] : []));

/** True when this has the parts of a lesson used here. It comes back from the phone, so nothing about it is certain. */
export function isLesson(lesson) {
  const words = (...values) => values.every((value) => typeof value === "string");
  const cardFits = (card) => {
    if (card?.type === "idea") return words(card.heading, card.line);
    if (card?.type === "views") return words(card.question);
    return ["guess", "check"].includes(card?.type) && words(card.question, card.answer, card.reveal);
  };
  return (
    typeof lesson?.serious === "boolean" &&
    words(lesson.title, lesson.subtitle) &&
    Array.isArray(lesson.cards) &&
    lesson.cards.length <= 8 &&
    lesson.cards.every(cardFits) &&
    JSON.stringify(lesson).length <= MAX_LESSON_LENGTH
  );
}

const describeCard = (card, i) => {
  if (card.type === "idea") {
    const diagram = card.diagram ? ` Diagram: ${JSON.stringify(card.diagram)}` : "";
    return `${i} idea: ${card.heading}. ${card.line}${diagram}`;
  }
  if (card.type === "views") return `${i} views: ${card.question}`;
  return `${i} ${card.type}: ${card.question} Answer: ${card.answer}. ${card.reveal}`;
};

/** Returns [{ card, kind, title, lines }], in card order. `card` counts from 0. */
export async function writeExtras(client, { question, level, lesson }) {
  const allowed = allowedCards(lesson);
  if (!allowed.length) return [];

  const cards = lesson.cards.map(describeCard).join("\n");
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 8_000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
    messages: [
      {
        role: "user",
        content:
          `<question>${plain(question)}</question>\n<level>${level}</level>\n<serious>${lesson.serious}</serious>\n` +
          `<lesson>\n${plain(`${lesson.title}. ${lesson.subtitle}\n${cards}`)}\n</lesson>\n<allowed>${allowed.join(", ")}</allowed>`,
      },
    ],
    output_config: { effort: EFFORT, format: { type: "json_schema", schema: SCHEMA } },
  });
  if (response.stop_reason === "refusal") return [];
  if (response.stop_reason !== "end_turn") throw new Error(`no usable answer (${response.stop_reason})`);

  const { extras } = JSON.parse(response.content.filter((block) => block.type === "text").at(-1)?.text ?? "");
  const taken = new Set();
  return extras
    .map(tidy)
    .filter((extra) => {
      if (taken.has(extra.card) || !keeps(extra, lesson, allowed)) return false;
      taken.add(extra.card);
      return true;
    })
    .slice(0, MAX_EXTRAS)
    .sort((a, b) => a.card - b.card)
    .map(({ card, kind, title, first, second }) => ({ card, kind, title, lines: [first, second] }));
}

function keeps(extra, lesson, allowed) {
  if (!allowed.includes(extra.card)) return false;
  if (lesson.serious && extra.kind === "story") return false;
  if (!Object.entries(LIMITS).every(([name, max]) => hasPlainText(extra[name], max))) return false;
  return !givesAway(extra, lesson);
}

const simple = (value) =>
  ` ${value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()} `;

/** True when it holds the answer to a question the reader has not reached yet. */
function givesAway(extra, lesson) {
  const said = simple(`${extra.title} ${extra.first} ${extra.second}`);
  return lesson.cards
    .slice(extra.card + 1)
    .some((card) => card.answer && said.includes(simple(card.answer.replace(/^(the|an?) /i, ""))));
}
