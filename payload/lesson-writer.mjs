// Curious Cat: writes one lesson (format 2, see lesson-format.mjs).
//
// One call writes the lesson. If only some text is too long, a small second
// call rewrites just those pieces. If the lesson is broken in any other way it
// is written again. Nothing that fails the checks is ever returned.
import { readFileSync } from "node:fs";
import { LESSON_SCHEMA, checkLesson, replaceText, shuffleOptions, tidy } from "./lesson-format.mjs";

const SYSTEM = readFileSync(new URL("./lesson-prompt.txt", import.meta.url), "utf8");

export const LEVELS = ["novice", "seeker", "adept"];
export const MODELS = ["claude-opus-5-6", "claude-sonnet-5-6", "claude-haiku-5-5"];
export const EFFORTS = ["low", "medium", "high"];
// Haiku has no server-side fallback for refusals.
const NO_FALLBACK = new Set(["claude-haiku-5-5"]);

const MAX_TOKENS = 12_000;
const MIN_TIME_FOR_REPAIR_MS = 6_000;
const MIN_TIME_FOR_REWRITE_MS = 18_000;
const MAX_ROUNDS = 3;

const FIX_SCHEMA = {
  type: "object",
  properties: {
    fixes: {
      type: "array",
      items: {
        type: "object",
        properties: { path: { type: "string" }, text: { type: "string" } },
        required: ["path", "text"],
        additionalProperties: false,
      },
    },
  },
  required: ["fixes"],
  additionalProperties: false,
};
const FIX_SYSTEM =
  "You fix pieces of text in a short lesson that did not fit its screen. For each path listed, write a replacement " +
  "that keeps the meaning, every fact and the tone, in the same language, and sits comfortably under the limit. " +
  "Cut words instead of squeezing them. Use plain text with no emoji, markdown or em dashes. Return only the paths listed.";

class Refused extends Error {}

export async function writeLesson(client, question, { level, model, effort, deadline }) {
  const usage = [];
  const timeLeft = () => deadline - Date.now();

  const ask = async (system, content, schema, askEffort) => {
    const response = await client.beta.messages.create(
      {
        model,
        max_tokens: MAX_TOKENS,
        ...(NO_FALLBACK.has(model)
          ? {}
          : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" }),
        system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content }],
        output_config: { effort: askEffort, format: { type: "json_schema", schema } },
      },
      { timeout: Math.max(timeLeft(), 1_000), maxRetries: 0 }
    );
    usage.push(response.usage);
    if (response.stop_reason === "refusal") throw new Refused("refused");
    if (response.stop_reason !== "end_turn") throw new Error(`no usable answer (${response.stop_reason})`);
    return JSON.parse(response.content.filter((block) => block.type === "text").at(-1)?.text ?? "");
  };

  // The question must not be able to close its own tags.
  const task = `<question>${question.replace(/[<>]/g, " ")}</question>\n<level>${level}</level>`;
  const repairs = [];
  let lesson = null;
  let problems = [];
  let fixable = false;

  try {
    for (let round = 1; round <= MAX_ROUNDS; round++) {
      if (lesson && fixable) {
        const { fixes } = await ask(
          FIX_SYSTEM,
          `Lesson:\n${JSON.stringify(lesson)}\n\nFix these:\n${describe(problems)}`,
          FIX_SCHEMA,
          "low"
        );
        const listed = new Set(problems.map((problem) => problem.path));
        for (const { path, text } of fixes) if (listed.has(path)) replaceText(lesson, path, tidy(text));
      } else {
        const retry = problems.length ? `\n\nAn earlier try failed these checks, so avoid them:\n${describe(problems)}` : "";
        const answer = await ask(SYSTEM, task + retry, LESSON_SCHEMA, effort);
        if (answer.outcome !== "lesson") return { outcome: answer.outcome, lesson: null, repairs, usage };
        if (!answer.lesson) throw new Error("the lesson was missing");
        lesson = tidy(answer.lesson);
      }

      ({ problems, fixable } = checkLesson(lesson));
      if (!problems.length) return { outcome: "lesson", lesson: shuffleOptions(lesson), repairs, usage };
      repairs.push(problems);
      if (timeLeft() < (fixable ? MIN_TIME_FOR_REPAIR_MS : MIN_TIME_FOR_REWRITE_MS)) break;
    }
  } catch (e) {
    if (e instanceof Refused) return { outcome: "declined", lesson: null, repairs, usage };
    throw e;
  }
  throw new Error(`the lesson did not pass its checks: ${describe(problems)}`);
}

const describe = (problems) => problems.map(({ path, reason }) => `${path} ${reason}`).join("\n");
