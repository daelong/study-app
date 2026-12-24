import { z } from "zod";
import { daySize, practiceDays, type Subject } from "@/lib/practice";
import { identity, json, validOrigin } from "@/lib/server/supabase";

const dayKey = z.string().regex(/^[1-9]\d*$/).refine((key) => Number(key) <= practiceDays);
const requestSchema = z.strictObject({
  subject: z.enum(["grammar", "reading"]),
  day: z.int().min(1).max(practiceDays),
  sample: z.boolean(),
  previous: z.record(dayKey, z.string().max(daySize).regex(/^[0-3-]+$/)),
});

// Cache only the answer keys of previously scored days, never a learner's picks.
const answerKeys: Record<Subject, string[]> = { grammar: [], reading: [] };

export async function POST(req: Request) {
  if (!validOrigin(req)) return json({ error: "origin" }, 403);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return json({ error: "format" }, 415);
  if (Number(req.headers.get("content-length")) > 8192)
    return json({ error: "too_large" }, 413);
  try {
    const body = requestSchema.safeParse(await req.json().catch(() => null));
    if (!body.success) return json({ error: "invalid_request" }, 400);
    const { subject, day, sample, previous } = body.data;
    if (day in previous || (sample && (day !== 1 || Object.keys(previous).length > 0)))
      return json({ error: "invalid_request" }, 400);
    if (!sample && !(await identity(req)).user)
      return json({ error: "sign_in_required" }, 401);

    const bank = subject === "grammar"
      ? (await import("@/app/grammar/bank")).grammarQuestions
      : (await import("@/app/reading/bank")).readingQuestions;
    let previousCorrect = 0;
    for (const [key, picks] of Object.entries(previous)) {
      const pastDay = Number(key);
      answerKeys[subject][pastDay] ??= bank(pastDay, false).map((q) => q.answer).join("");
      const answers = answerKeys[subject][pastDay];
      for (let i = 0; i < picks.length; i++) {
        if (picks[i] === answers[i]) previousCorrect++;
      }
    }
    const questions = bank(day, sample).map((q) => "lesson" in q && q.lesson
      ? { ...q, lesson: { ...q.lesson, questions: undefined } }
      : q);
    return json({ questions, previousCorrect });
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}
