import { z } from "zod";
import { identity, json, validOrigin } from "@/lib/server/supabase";
import { exampleRequest, translationRequest } from "@/lib/word-notes";
import {
  generateReviewedExample,
  translateSelection,
} from "@/lib/server/ollama";

const requestSchema = z.union([
  exampleRequest.extend({ owner: z.uuid() }),
  translationRequest.extend({ owner: z.uuid() }),
]);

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

    const options = {
      key,
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(25_000)]),
    };
    const result =
      "action" in parsed.data
        ? await translateSelection(parsed.data.text, options)
        : await generateReviewedExample(parsed.data, options);
    return "data" in result
      ? json(result.data)
      : json({ error: result.error }, 502);
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}
