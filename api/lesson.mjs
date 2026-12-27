// Curious Cat: serverless lesson endpoint, format 2.
//
// POST { "question": "...", "level": "novice" | "seeker" | "adept" } returns
//   { format: 2, outcome: "lesson", question, level, lesson, picture }
// or, when there should be no lesson,
//   { format: 2, outcome: "crisis" | "medical" | "declined" | "unclear", question, level, message }
//
// `picture` is { subject, object } for the opening and the keepsake card. Guess
// cards and idea cards without a diagram use the subject's plain art, so no
// picture can give an answer away. The app asks /api/choose-picture for each
// `next` and `gift` question while the reader is learning.
//
// The old app keeps using /api/generate-journey, which this does not touch.
// Holds ANTHROPIC_API_KEY server-side only.
import Anthropic from "@anthropic-ai/sdk";
import { LEVELS, writeLesson } from "../payload/lesson-writer.mjs";
import { MESSAGES } from "../payload/lesson-messages.mjs";
import { NEUTRAL_SUBJECT, choosePicture } from "../payload/picture-chooser.mjs";
import { tooMany } from "../payload/request-limit.mjs";

export const config = { maxDuration: 60 };

const MAX_QUESTION_LENGTH = 600;
const TIME_BUDGET_MS = 55_000;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const { question, level = "novice" } = req.body ?? {};
  if (typeof question !== "string" || !question.trim() || question.length > MAX_QUESTION_LENGTH) {
    res.status(400).json({ error: `"question" must be 1 to ${MAX_QUESTION_LENGTH} characters of text` });
    return;
  }
  if (!LEVELS.includes(level)) {
    res.status(400).json({ error: '"level" is not one of the allowed values' });
    return;
  }

  if (await tooMany("lesson", req, res)) return;

  const deadline = Date.now() + TIME_BUDGET_MS;
  const asked = question.trim();
  const client = new Anthropic({ timeout: 25_000, maxRetries: 0 });
  // A lesson without its picture is still a good lesson.
  const plain = { subject: NEUTRAL_SUBJECT, object: null, serious: false };

  try {
    const [written, picture] = await Promise.all([
      writeLesson(client, asked, { level, deadline }),
      choosePicture(client, asked).catch(() => plain),
    ]);
    const { outcome, lesson } = written;
    if (outcome !== "lesson") {
      res.status(200).json({ format: 2, outcome, question: asked, level, message: MESSAGES[outcome] });
      return;
    }
    lesson.serious ||= picture.serious;
    res.status(200).json({
      format: 2,
      outcome,
      question: asked,
      level,
      lesson,
      picture: { subject: picture.subject, object: picture.object },
    });
  } catch (e) {
    res.status(502).json({ error: `Lesson failed: ${e.message}` });
  }
}
