// Curious Cat: runs the fact check on one lesson, so that it can be measured on
// lessons with known mistakes before /api/lesson relies on it.
//
// POST { question, lesson, effort } returns { errors, ms, usage }.
// TEMPORARY: remove once the check is part of /api/lesson.
// Holds ANTHROPIC_API_KEY server-side only.
import Anthropic from "@anthropic-ai/sdk";
import { checkFacts } from "../payload/fact-check.mjs";
import { EFFORTS } from "../payload/lesson-writer.mjs";

export const config = { maxDuration: 60 };

const MAX_QUESTION_LENGTH = 600;
const MAX_LESSON_LENGTH = 8_000;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const { question, lesson, effort = "medium" } = req.body ?? {};
  if (typeof question !== "string" || !question.trim() || question.length > MAX_QUESTION_LENGTH) {
    res.status(400).json({ error: `"question" must be 1 to ${MAX_QUESTION_LENGTH} characters of text` });
    return;
  }
  if (!Array.isArray(lesson?.cards) || JSON.stringify(lesson).length > MAX_LESSON_LENGTH) {
    res.status(400).json({ error: `"lesson" must be a lesson of at most ${MAX_LESSON_LENGTH} characters` });
    return;
  }
  if (!EFFORTS.includes(effort)) {
    res.status(400).json({ error: '"effort" is not one of the allowed values' });
    return;
  }

  const started = Date.now();
  try {
    const client = new Anthropic({ timeout: 55_000, maxRetries: 0 });
    const { errors, usage } = await checkFacts(client, { question: question.trim(), lesson, effort });
    res.status(200).json({ errors, ms: Date.now() - started, usage });
  } catch (e) {
    res.status(502).json({ error: `Fact check failed: ${e.message}` });
  }
}
