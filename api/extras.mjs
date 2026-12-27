// Curious Cat: serverless endpoint for the optional extras on a format 2 lesson.
//
// POST { question, level, lesson }, where lesson is what /api/lesson returned,
// gives { extras: [{ card, kind: "story" | "closer", title, lines: [a, b] }] }
// with none to two extras. `card` is the position in lesson.cards, from 0.
// The app calls this in the background after "Show me" and shows a button only
// on the cards that got one. If the call fails, the lesson is still complete.
// Holds ANTHROPIC_API_KEY server-side only.
import Anthropic from "@anthropic-ai/sdk";
import { isLesson, writeExtras } from "../payload/extras.mjs";
import { LEVELS } from "../payload/lesson-writer.mjs";
import { tooMany } from "../payload/request-limit.mjs";

export const config = { maxDuration: 60 };

const MAX_QUESTION_LENGTH = 600;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const { question, level = "novice", lesson } = req.body ?? {};
  if (typeof question !== "string" || !question.trim() || question.length > MAX_QUESTION_LENGTH) {
    res.status(400).json({ error: `"question" must be 1 to ${MAX_QUESTION_LENGTH} characters of text` });
    return;
  }
  if (!LEVELS.includes(level)) {
    res.status(400).json({ error: '"level" is not one of the allowed values' });
    return;
  }
  if (!isLesson(lesson)) {
    res.status(400).json({ error: '"lesson" is not a lesson from /api/lesson' });
    return;
  }

  if (await tooMany("extras", req, res)) return;

  try {
    const client = new Anthropic({ timeout: 40_000, maxRetries: 0 });
    res.status(200).json({ extras: await writeExtras(client, { question: question.trim(), level, lesson }) });
  } catch (e) {
    res.status(502).json({ error: `Extras failed: ${e.message}` });
  }
}
