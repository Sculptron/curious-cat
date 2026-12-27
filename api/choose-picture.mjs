// Curious Cat: serverless picture-choice endpoint.
//
// POST { "question": "..." } returns { subject, object, serious, ... }, where
// object is an id from payload/picture_catalog.json or null for a plain scene.
// POST { "question": "...", "object": "id" } runs only the second check on that
// object. Holds ANTHROPIC_API_KEY server-side only.
import Anthropic from "@anthropic-ai/sdk";
import { catalog, checkObject, choosePicture } from "../payload/picture-chooser.mjs";
import { tooMany } from "../payload/request-limit.mjs";

export const config = { maxDuration: 60 };

const MAX_QUESTION_LENGTH = 600;
const objectIds = new Set(catalog.objects.map((o) => o.id));

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const { question, object } = req.body ?? {};
  if (typeof question !== "string" || !question.trim() || question.length > MAX_QUESTION_LENGTH) {
    res.status(400).json({ error: `"question" must be 1 to ${MAX_QUESTION_LENGTH} characters of text` });
    return;
  }
  if (object !== undefined && !objectIds.has(object)) {
    res.status(400).json({ error: '"object" is not in the picture catalogue' });
    return;
  }

  if (await tooMany("choose-picture", req, res)) return;

  try {
    // Two calls in a row have to finish inside maxDuration.
    const client = new Anthropic({ timeout: 25_000, maxRetries: 0 });
    const result = object
      ? await checkObject(client, question.trim(), object)
      : await choosePicture(client, question.trim());
    res.status(200).json(result);
  } catch (e) {
    res.status(502).json({ error: `Picture choice failed: ${e.message}` });
  }
}
