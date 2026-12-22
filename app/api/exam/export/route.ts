import { z } from "zod";
import { mergeReviewed, reviewedSet } from "@/lib/server/exam-library";
import { identity, json, privateHeaders, validOrigin } from "@/lib/server/supabase";

const request = z.strictObject({ owner: z.uuid(), sets: reviewedSet.array().min(1).max(20) });

export async function POST(req: Request) {
  if (!validOrigin(req)) return json({ error: "origin" }, 403);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return json({ error: "format" }, 415);
  if (Number(req.headers.get("content-length")) > 1_000_000)
    return json({ error: "too_large" }, 413);
  try {
    const { db, user } = await identity(req);
    if (!user || !db) return json({ error: "sign_in_required" }, 401);
    const role = await db.rpc("voca_catalog");
    if (role.error) return json({ error: "unavailable" }, 503);
    if (role.data?.admin !== true) return json({ error: "admin_required" }, 403);
    const body = request.safeParse(await req.json().catch(() => null));
    if (!body.success) return json({ error: "invalid_request" }, 400);
    if (body.data.owner !== user.id) return json({ error: "account_changed" }, 401);
    return new Response(JSON.stringify(mergeReviewed(body.data.sets), null, 2) + "\n", {
      headers: {
        ...privateHeaders,
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="reviewed-questions.json"',
      },
    });
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}
