// Curious Cat: serverless reply to "What would you say now?", for format 2 lessons.
//
// POST { question, say_back, answer, serious } where say_back and serious come
// from the lesson. Returns { result, line }, or { result: "crisis", message }.
// The app skips this call when the reader writes nothing.
// Holds ANTHROPIC_API_KEY server-side only.
import Anthropic from "@anthropic-ai/sdk";
import { MESSAGES } from "../payload/lesson-messages.mjs";
import { tooMany } from "../payload/request-limit.mjs";
import { replyToAnswer } from "../payload/say-back.mjs";

export const config = { maxDuration: 30 };

const LIMITS = { question: 600, say_back: 260, answer: 400 };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const body = req.body ?? {};
  for (const [name, max] of Object.entries(LIMITS)) {
    const value = body[name];
    if (typeof value !== "string" || !value.trim() || value.length > max) {
      res.status(400).json({ error: `"${name}" must be 1 to ${max} characters of text` });
      return;
    }
  }

  if (await tooMany("say-back", req, res)) return;

  try {
    const client = new Anthropic({ timeout: 12_000, maxRetries: 1 });
    const { result, line } = await replyToAnswer(client, {
      question: body.question.trim(),
      mainPoint: body.say_back.trim(),
      answer: body.answer.trim(),
      serious: body.serious === true,
    });
    res.status(200).json(result === "crisis" ? { result, message: MESSAGES.crisis } : { result, line });
  } catch (e) {
    res.status(502).json({ error: `Reply failed: ${e.message}` });
  }
}
