// Curious Cat: picks the picture for a question.
//
// A picture is a subject background plus, only when it clearly fits, one drawn
// object. The model may only name ids listed in picture_catalog.json. A second,
// separate call then sees the question and the object's description, and the
// object is dropped unless that call says it is fine. Any failure on the way
// ends in a plainer picture, never in a guess.
import { readFileSync } from "node:fs";

const read = (name) => readFileSync(new URL(`./${name}`, import.meta.url), "utf8");

export const catalog = JSON.parse(read("picture_catalog.json"));
export const NEUTRAL_SUBJECT = "any";
const NO_OBJECT = "none";
const MODEL = "claude-opus-5-6";

const subjects = new Map(catalog.subjects.map((s) => [s.id, s]));
const objects = new Map(catalog.objects.map((o) => [o.id, o]));

const CHOOSE_SYSTEM = read("choose-picture-prompt.txt")
  .replace("{{subjects}}", () => catalog.subjects.map((s) => `${s.id}: ${s.covers}`).join("\n"))
  .replace("{{objects}}", () =>
    catalog.objects.map((o) => `${o.id}: ${o.shows} | ${o.fits} | ${o.never}`).join("\n")
  );
const CHECK_SYSTEM = read("check-picture-prompt.txt");

const schema = (properties) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

const CHOOSE_SCHEMA = schema({
  subject: { type: "string", enum: [...subjects.keys()] },
  serious: { type: "boolean" },
  object: { type: "string", enum: [NO_OBJECT, ...objects.keys()] },
  reason: { type: "string" },
});
const CHECK_SCHEMA = schema({
  verdict: { type: "string", enum: ["fine", "odd", "unsure"] },
  reason: { type: "string" },
});

// The question is wrapped in tags in the prompt, so it must not be able to close them.
const asTopic = (question) => `<question>${question.replace(/[<>]/g, " ")}</question>`;

class Refused extends Error {}

async function ask(client, system, content, outputSchema) {
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content }],
    output_config: { effort: "low", format: { type: "json_schema", schema: outputSchema } },
  });
  if (response.stop_reason === "refusal") throw new Refused("refused");
  if (response.stop_reason !== "end_turn") {
    throw new Error(`no usable answer (${response.stop_reason})`);
  }
  const text = response.content.filter((block) => block.type === "text").at(-1)?.text ?? "";
  return { answer: JSON.parse(text), usage: response.usage };
}

export async function checkObject(client, question, objectId) {
  const object = objects.get(objectId);
  if (!object) throw new Error(`Unknown object "${objectId}"`);
  const { answer, usage } = await ask(
    client,
    CHECK_SYSTEM,
    `${asTopic(question)}\nObject shown: ${object.shows}`,
    CHECK_SCHEMA
  );
  return { verdict: answer.verdict, reason: answer.reason, usage };
}

const REFUSED_PICTURE = {
  subject: NEUTRAL_SUBJECT,
  object: null,
  serious: true,
  proposed: null,
  reason: "The question was declined",
  check: null,
  usage: [],
};

export async function choosePicture(client, question) {
  let chosen;
  try {
    chosen = await ask(client, CHOOSE_SYSTEM, asTopic(question), CHOOSE_SCHEMA);
  } catch (e) {
    if (e instanceof Refused) return { ...REFUSED_PICTURE };
    throw e;
  }
  const { answer, usage } = chosen;
  const picture = {
    subject: subjects.has(answer.subject) ? answer.subject : NEUTRAL_SUBJECT,
    object: null,
    serious: answer.serious !== false,
    proposed: objects.has(answer.object) ? answer.object : null,
    reason: answer.reason,
    check: null,
    usage: [usage],
  };
  if (!picture.proposed) return picture;

  try {
    const { usage: checkUsage, ...check } = await checkObject(client, question, picture.proposed);
    picture.check = check;
    picture.usage.push(checkUsage);
    if (check.verdict === "fine") {
      picture.object = picture.proposed;
      // Some objects only make sense in one place: a whale belongs in the sea, not over hills.
      picture.subject = objects.get(picture.object).subject ?? picture.subject;
    }
  } catch (e) {
    picture.check = { verdict: "unsure", reason: `Check failed: ${e.message}` };
  }
  return picture;
}
