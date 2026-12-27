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
import { EFFORTS, LEVELS, MODELS, writeLesson } from "../payload/lesson-writer.mjs";
import { MESSAGES } from "../payload/lesson-messages.mjs";
import { NEUTRAL_SUBJECT, choosePicture } from "../payload/picture-chooser.mjs";

export const config = { maxDuration: 60 };

const MAX_QUESTION_LENGTH = 600;
const TIME_BUDGET_MS = 55_000;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  // model and effort are here so that models can be compared on the live server.
  const { question, level = "novice", model = MODELS[0], effort = "medium" } = req.body ?? {};
  if (typeof question !== "string" || !question.trim() || question.length > MAX_QUESTION_LENGTH) {
    res.status(400).json({ error: `"question" must be 1 to ${MAX_QUESTION_LENGTH} characters of text` });
    return;
  }
  if (!LEVELS.includes(level) || !MODELS.includes(model) || !EFFORTS.includes(effort)) {
    res.status(400).json({ error: '"level", "model" or "effort" is not one of the allowed values' });
    return;
  }

  const started = Date.now();
  const asked = question.trim();
  const client = new Anthropic({ timeout: 25_000, maxRetries: 0 });
  // A lesson without its picture is still a good lesson.
  const plain = { subject: NEUTRAL_SUBJECT, object: null, serious: false, usage: [] };

  try {
    const [written, picture] = await Promise.all([
      writeLesson(client, asked, { level, model, effort, deadline: started + TIME_BUDGET_MS }),
      choosePicture(client, asked).catch(() => plain),
    ]);
    const { outcome, lesson, repairs, usage } = written;
    const test = { ms: Date.now() - started, repairs, usage, pictureUsage: picture.usage };
    if (outcome !== "lesson") {
      res.status(200).json({ format: 2, outcome, question: asked, level, message: MESSAGES[outcome], test });
      return;
    }
    test.writerSerious = lesson.serious;
    lesson.serious ||= picture.serious;
    res.status(200).json({
      format: 2,
      outcome,
      question: asked,
      level,
      lesson,
      picture: { subject: picture.subject, object: picture.object },
      test,
    });
  } catch (e) {
    res.status(502).json({ error: `Lesson failed: ${e.message}` });
  }
}
