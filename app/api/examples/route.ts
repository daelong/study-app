import { z } from "zod";
import { identity, json, validOrigin } from "@/lib/server/supabase";
import { exampleRequest, meaningRequest, translationRequest } from "@/lib/word-notes";
import {
  generateReviewedExample,
  lookupMeaning,
  translateSelection,
} from "@/lib/server/ollama";

const requestSchema = z.union([
  exampleRequest.extend({ owner: z.uuid() }),
  meaningRequest.extend({ owner: z.uuid() }),
  translationRequest.extend({ owner: z.uuid() }),
]);

export const maxDuration = 60;

export async function POST(req: Request) {
  if (!validOrigin(req)) return json({ error: "origin" }, 403);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return json({ error: "format" }, 415);
  if (Number(req.headers.get("content-length")) > 4096)
    return json({ error: "too_large" }, 413);

  try {
    const { user, db } = await identity(req);
    if (!user || !db) return json({ error: "sign_in_required" }, 401);
    const parsed = requestSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "invalid_word" }, 400);
    if (parsed.data.owner !== user.id)
      return json({ error: "account_changed" }, 401);

    const key = process.env.OLLAMA_API_KEY?.trim();
    if (!key) return json({ error: "not_configured" }, 503);
    const { data, error } = await db.rpc("reserve_voca_example");
    if (error || typeof data !== "boolean")
      return json({ error: "quota_unavailable" }, 503);
    if (!data) return json({ error: "daily_limit" }, 429);

    const input = parsed.data;
    const singleCall = "action" in input;
    const signal = AbortSignal.any([
      req.signal,
      AbortSignal.timeout(singleCall ? 25_000 : 50_000),
    ]);
    const result = !singleCall
      ? await generateReviewedExample(input, { db, key, signal })
      : input.action === "meaning"
        ? await lookupMeaning(input.word, input.exampleEn, { key, signal })
        : await translateSelection(input.text, { key, signal });
    return "data" in result && result.data !== undefined
      ? json(result.data)
      : json({ error: result.error }, 502);
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}
