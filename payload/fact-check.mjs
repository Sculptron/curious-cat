// Curious Cat: a second reader that looks only for wrong statements in a lesson.
//
// The writer's checks (lesson-format.mjs) cover shape and length. They can't see
// a fact told backwards, so this reads the finished lesson again.
import { readFileSync } from "node:fs";
import { tidy } from "./lesson-format.mjs";

const SYSTEM = readFileSync(new URL("./fact-check-prompt.txt", import.meta.url), "utf8");
const MODEL = "claude-opus-5-6";

const SCHEMA = {
  type: "object",
  properties: {
    errors: {
      type: "array",
      items: {
        type: "object",
        properties: { path: { type: "string" }, why: { type: "string" }, text: { type: "string" } },
        required: ["path", "why", "text"],
        additionalProperties: false,
      },
    },
  },
  required: ["errors"],
  additionalProperties: false,
};

// Neither the question nor the lesson may close its own tags.
const plain = (text) => text.replace(/[<>]/g, " ");

/** Returns { errors, usage }. `errors` is empty when nothing is wrong. */
export async function checkFacts(client, { question, lesson, effort }) {
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 12_000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
    messages: [
      {
        role: "user",
        content: `<question>${plain(question)}</question>\n<lesson>${plain(JSON.stringify(lesson))}</lesson>`,
      },
    ],
    output_config: { effort, format: { type: "json_schema", schema: SCHEMA } },
  });
  if (response.stop_reason !== "end_turn") throw new Error(`no usable answer (${response.stop_reason})`);

  const { errors } = JSON.parse(response.content.filter((block) => block.type === "text").at(-1)?.text ?? "");
  return { errors: tidy(errors), usage: response.usage };
}
