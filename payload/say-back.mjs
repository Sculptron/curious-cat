// Curious Cat: replies to the reader's own words at the end of a lesson.
//
// It is a kindness, not a gate: nothing in the app waits on the result, and if
// this fails the app moves on to the card without a reply.
import { readFileSync } from "node:fs";
import { tidy } from "./lesson-format.mjs";

const SYSTEM = readFileSync(new URL("./say-back-prompt.txt", import.meta.url), "utf8");
const MODEL = "claude-opus-5-6";
const MAX_LINE = 120;

export const RESULTS = ["got_it", "nearly", "not_yet", "no_answer", "crisis"];

const SCHEMA = {
  type: "object",
  properties: { result: { type: "string", enum: RESULTS }, line: { type: "string" } },
  required: ["result", "line"],
  additionalProperties: false,
};

// What a stranger typed must not be able to close its own tags.
const plain = (text) => text.replace(/[<>]/g, " ");

export async function replyToAnswer(client, { question, mainPoint, answer, serious }) {
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 2000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content:
          `<question>${plain(question)}</question>\n<main_point>${plain(mainPoint)}</main_point>\n` +
          `<serious>${serious}</serious>\n<answer>${plain(answer)}</answer>`,
      },
    ],
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
  });
  if (response.stop_reason !== "end_turn") throw new Error(`no usable answer (${response.stop_reason})`);

  const reply = JSON.parse(response.content.filter((block) => block.type === "text").at(-1)?.text ?? "");
  if (reply.result === "crisis") return { result: "crisis", line: null, usage: response.usage };
  const line = tidy(reply.line);
  if (!line || [...line].length > MAX_LINE) throw new Error(`the reply is ${[...line].length} characters`);
  return { result: reply.result, line, usage: response.usage };
}
